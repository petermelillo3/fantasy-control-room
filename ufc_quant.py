"""UFC: an Elo rating built from every UFC fight on ESPN since 2021, turned into a win chance by a
logistic model with age and reach (fitted on 2023+ fights, tested out of sample), blended 0.6/0.4 with
the DraftKings moneyline. Total rounds use each fighter's rate of going the distance and the league's
finish-time curve."""
import datetime as dt
import math
import os
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor

import espn
import quant as Q

FIRST_YEAR = 2021


def _date(s):
    return dt.datetime.fromisoformat(s.replace('Z', '+00:00'))


def fights_for_year(gj, year):
    sb = gj(espn.SITE + 'mma/ufc/scoreboard?dates=%d' % year)
    out = []
    for e in sb.get('events', []):
        for c in e.get('competitions', []):
            cs = sorted(c.get('competitors', []), key=lambda x: x.get('order', 0))
            if len(cs) != 2:
                continue
            stt = c.get('status') or {}
            sched = (((c.get('format') or {}).get('regulation') or {}).get('periods')) or 3
            win = None
            if cs[0].get('winner'):
                win = 0
            elif cs[1].get('winner'):
                win = 1
            done = bool((stt.get('type') or {}).get('completed'))
            out.append({'eid': e['id'], 'cid': c['id'], 'date': c.get('date') or e.get('date'), 'event': e.get('name'),
                        'a': cs[0]['id'], 'an': cs[0]['athlete']['displayName'], 'b': cs[1]['id'], 'bn': cs[1]['athlete']['displayName'],
                        'arec': ((cs[0].get('records') or [{}])[0]).get('summary'), 'brec': ((cs[1].get('records') or [{}])[0]).get('summary'),
                        'win': win, 'done': done, 'sched': int(sched), 'per': stt.get('period') or 0, 'clk': stt.get('clock') or 0,
                        'wc': (c.get('type') or {}).get('abbreviation', '')})
    return out


def history(gj, data_dir, log):
    path = os.path.join(data_dir, 'ufc_hist.json')
    store = espn.load_json(path, {})
    now = dt.datetime.now(dt.timezone.utc)
    for y in range(FIRST_YEAR, now.year + 1):
        if str(y) in store and y < now.year:
            continue
        try:
            store[str(y)] = fights_for_year(gj, y)
        except Exception as ex:
            log('UFC %d failed: %s' % (y, ex))
    if now.month == 12:
        try:
            store[str(now.year + 1)] = fights_for_year(gj, now.year + 1)
        except Exception:
            pass
    espn.save_json(path, store)
    allf = [f for y in sorted(store) for f in store[y]]
    allf.sort(key=lambda f: f['date'] or '')
    return allf


def finished(f):
    return f['done'] and f['per'] > 0


def went_distance(f):
    return f['per'] >= f['sched'] and float(f['clk'] or 0) >= 299


def athletes(gj, ids, data_dir, log):
    path = os.path.join(data_dir, 'ufc_athletes.json')
    store = espn.load_json(path, {})
    need = [i for i in ids if i not in store]

    def one(i):
        try:
            d = gj(espn.CORE + 'mma/athletes/%s' % i)
            return i, [d.get('dateOfBirth'), d.get('reach'), d.get('height'), (d.get('stance') or {}).get('text')]
        except Exception:
            return i, [None, None, None, None]
    if need:
        with ThreadPoolExecutor(8) as ex:
            for i, v in ex.map(one, need):
                store[i] = v
        espn.save_json(path, store)
        log('UFC athletes fetched:', len(need))
    return store


def odds_for(gj, f):
    try:
        d = gj(espn.CORE + 'mma/leagues/ufc/events/%s/competitions/%s/odds' % (f['eid'], f['cid']))
    except Exception:
        return None
    it = (d.get('items') or [None])[0]
    if not it:
        return None

    def aid(x):
        r = ((x or {}).get('athlete') or {}).get('$ref', '')
        return r.split('/athletes/')[1].split('?')[0] if '/athletes/' in r else None

    def ml(x):
        cur = (x or {}).get('current') or {}
        v = ((cur.get('moneyLine') or {}).get('american')) or (x or {}).get('moneyLine')
        try:
            return int(float(str(v).replace('+', '')))
        except Exception:
            return None
    h, a = it.get('homeAthleteOdds'), it.get('awayAthleteOdds')
    out = {}
    for side in (h, a):
        i = aid(side)
        if i:
            out[i] = ml(side)
    o = {'ml': out, 'ou': it.get('overUnder'), 'over': it.get('overOdds'), 'under': it.get('underOdds')}
    return o


def age_at(dob, when):
    try:
        b = _date(dob)
        return (when - b).days / 365.25
    except Exception:
        return None


class UFCModel:
    def __init__(self, fights, ath):
        self.f = [f for f in fights if finished(f)]
        self.ath = ath
        self.K, self.fin = 64, 1.25
        self.coef = None

    def run_elo(self, K=None, fin=None, debut=0.0):
        """Walk through history; record each fight's pre-fight ratings."""
        K = K or self.K
        fin = fin or self.fin
        r = defaultdict(lambda: 1500.0)
        n = defaultdict(int)
        rows = []
        for f in self.f:
            ra, rb = r[f['a']] + (debut if n[f['a']] == 0 else 0), r[f['b']] + (debut if n[f['b']] == 0 else 0)
            rows.append((f, ra, rb, n[f['a']], n[f['b']]))
            if f['win'] is None:
                n[f['a']] += 1
                n[f['b']] += 1
                continue
            ea = 1 / (1 + 10 ** ((rb - ra) / 400))
            sa = 1.0 if f['win'] == 0 else 0.0
            k = K * (fin if not went_distance(f) else 1.0)
            r[f['a']] += k * (sa - ea)
            r[f['b']] -= k * (sa - ea)
            n[f['a']] += 1
            n[f['b']] += 1
        self.r, self.n = r, n
        return rows

    def feats(self, f, ra, rb, na, nb, when=None):
        when = when or _date(f['date'])
        A, B = self.ath.get(f['a']) or [None] * 4, self.ath.get(f['b']) or [None] * 4
        aa, ab = age_at(A[0], when), age_at(B[0], when)
        da = (aa - ab) if aa and ab else 0.0
        old = (max(aa - 33, 0) if aa else 0) - (max(ab - 33, 0) if ab else 0)
        dr = (A[1] - B[1]) if A[1] and B[1] else 0.0
        return [1.0, (ra - rb) / 400 * math.log(10), da / 5, old / 3, dr / 4, (1 if na == 0 else 0) - (1 if nb == 0 else 0)]

    def fit(self, log, test_from='2026'):
        best = None
        for K in (32, 48, 64, 96):
            for fin in (1.0, 1.25, 1.5):
                rows = self.run_elo(K, fin)
                ll, m = 0.0, 0
                for f, ra, rb, na, nb in rows:
                    if f['win'] is None or f['date'] < '2023' or f['date'] >= test_from:
                        continue
                    p = 1 / (1 + 10 ** ((rb - ra) / 400))
                    p = min(max(p, 0.02), 0.98)
                    ll += -math.log(p if f['win'] == 0 else 1 - p)
                    m += 1
                if m and (best is None or ll / m < best[0]):
                    best = (ll / m, K, fin)
        _, self.K, self.fin = best
        rows = self.run_elo()
        X, Y, T = [], [], []
        for f, ra, rb, na, nb in rows:
            if f['win'] is None or f['date'] < '2023':
                continue
            x = self.feats(f, ra, rb, na, nb)
            (T if f['date'] >= test_from else X).append((x, 1 if f['win'] == 0 else 0, f))
        self.coef = logreg([x for x, _, _ in X], [y for _, y, _ in X])
        res = {'K': self.K, 'fin': self.fin, 'train': len(X), 'test': len(T), 'coef': [round(c, 3) for c in self.coef]}
        if T:
            pr = [(self.prob(x), y) for x, y, _ in T]
            res['test_brier'] = round(Q.brier(pr), 4)
            res['test_acc'] = round(sum((p >= 0.5) == (y == 1) for p, y in pr) / len(pr), 3)
            res['test_ll'] = round(-sum(math.log(p if y else 1 - p) for p, y in pr) / len(pr), 4)
        # refit on everything for live use
        allx = X + T
        self.coef = logreg([x for x, _, _ in allx], [y for _, y, _ in allx])
        res['coef_all'] = [round(c, 3) for c in self.coef]
        log('UFC model:', res)
        return res, T

    def prob(self, x):
        z = sum(c * v for c, v in zip(self.coef, x))
        return 1 / (1 + math.exp(-z))

    def distance_rate(self, aid, sched):
        fs = [f for f in self.f if aid in (f['a'], f['b'])]
        lg = [went_distance(f) for f in self.f if f['sched'] == sched]
        base = sum(lg) / len(lg) if lg else 0.45
        d = sum(went_distance(f) for f in fs)
        return (d + 4 * base) / (len(fs) + 4), len(fs)

    def late_share(self, sched, line):
        """Among finishes in fights of this length, the share that ended after `line` rounds."""
        fin = [f for f in self.f if f['sched'] == sched and not went_distance(f) and f['per']]
        if not fin:
            return 0.1
        t = lambda f: (f['per'] - 1) * 300 + float(f['clk'] or 0)
        return sum(t(f) > line * 300 for f in fin) / len(fin)


def logreg(X, Y, l2=1.0, iters=30):
    """Plain logistic regression by Newton's method with a small ridge penalty."""
    k = len(X[0])
    w = [0.0] * k
    for _ in range(iters):
        g = [0.0] * k
        H = [[0.0] * k for _ in range(k)]
        for x, y in zip(X, Y):
            z = sum(a * b for a, b in zip(w, x))
            p = 1 / (1 + math.exp(-max(min(z, 30), -30)))
            r = p - y
            s = p * (1 - p)
            for i in range(k):
                g[i] += r * x[i]
                for j in range(k):
                    H[i][j] += s * x[i] * x[j]
        for i in range(1, k):
            g[i] += l2 * w[i]
            H[i][i] += l2
        step = solve(H, g)
        w = [a - b for a, b in zip(w, step)]
        if max(abs(s) for s in step) < 1e-8:
            break
    return w


def solve(A, b):
    n = len(b)
    M = [row[:] + [b[i]] for i, row in enumerate(A)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(M[r][c]))
        M[c], M[p] = M[p], M[c]
        if abs(M[c][c]) < 1e-12:
            continue
        for r in range(n):
            if r != c:
                f = M[r][c] / M[c][c]
                for j in range(c, n + 1):
                    M[r][j] -= f * M[c][j]
    return [M[i][n] / M[i][i] if abs(M[i][i]) > 1e-12 else 0.0 for i in range(n)]


def market_backtest(model, T, gj, data_dir, log, limit=260):
    """Out-of-sample 2026 fights with DraftKings closing moneylines: how the house rules did."""
    path = os.path.join(data_dir, 'ufc_odds.json')
    store = espn.load_json(path, {})
    T = T[-limit:]
    need = [f for _, _, f in T if f['cid'] not in store]

    def one(f):
        return f['cid'], odds_for(gj, f)
    if need:
        with ThreadPoolExecutor(8) as ex:
            for cid, o in ex.map(one, need):
                store[cid] = o
        espn.save_json(path, store)
    trip = []
    for x, y, f in T:
        o = store.get(f['cid'])
        if not o or not o.get('ml'):
            continue
        ma, mb = o['ml'].get(f['a']), o['ml'].get(f['b'])
        if ma is None or mb is None:
            continue
        pk = Q.devig(Q.american_to_prob(ma), Q.american_to_prob(mb))[0]
        trip.append((model.prob(x), pk, y, ma, mb))
    out = Q.summarize_bets(trip, None, 'UFC 2026')
    if trip:
        out['mkt_brier'] = round(Q.brier([(pk, y) for _, pk, y, _, _ in trip]), 4)
        out['model_brier'] = round(Q.brier([(pm, y) for pm, _, y, _, _ in trip]), 4)
        out['blend_brier'] = round(Q.brier([(Q.W_MODEL * pm + (1 - Q.W_MODEL) * pk, y) for pm, pk, y, _, _ in trip]), 4)
        out['w_fit'] = Q.blend_weight([t[:3] for t in trip])
    return out


def run(gj, log, data_dir):
    import games_quant as G
    fights = history(gj, data_dir, log)
    now = dt.datetime.now(dt.timezone.utc)
    upcoming = [f for f in fights if not f['done'] and f['date'] and _date(f['date']) > now - dt.timedelta(hours=6)]
    if upcoming:
        first = min(_date(f['date']) for f in upcoming)
        ev = [f for f in upcoming if f['eid'] == min(upcoming, key=lambda f: f['date'])['eid']]
    else:
        ev = []
    ids = {f['a'] for f in fights if f['date'] and f['date'] >= '2023'} | {f['b'] for f in fights if f['date'] and f['date'] >= '2023'}
    ath = athletes(gj, sorted(ids), data_dir, log)
    model = UFCModel(fights, ath)
    mpath = os.path.join(data_dir, 'ufc_model.json')
    saved = espn.load_json(mpath, {})
    nfin = len(model.f)
    if saved.get('n') == nfin and saved.get('v') == 1:
        model.K, model.fin, model.coef, fitres, mbt = saved['K'], saved['fin'], saved['coef'], saved['fit'], saved['mbt']
    else:
        fitres, T = model.fit(log)
        try:
            mbt = market_backtest(model, T, gj, data_dir, log)
        except Exception as ex:
            log('UFC market backtest failed:', ex)
            mbt = {}
        espn.save_json(mpath, {'v': 1, 'n': nfin, 'K': model.K, 'fin': model.fin, 'coef': model.coef, 'fit': fitres, 'mbt': mbt})
    model.run_elo()
    card = []
    legs = []
    for f in ev:
        o = odds_for(gj, f) or {}
        when = _date(f['date'])
        x = model.feats(f, model.r[f['a']], model.r[f['b']], model.n[f['a']], model.n[f['b']], when)
        pa = model.prob(x)
        A, B = ath.get(f['a']) or [None] * 4, ath.get(f['b']) or [None] * 4
        info = {'a': f['an'], 'b': f['bn'], 'arec': f['arec'], 'brec': f['brec'], 'wc': f['wc'], 'sched': f['sched'],
                'aelo': round(model.r[f['a']]), 'belo': round(model.r[f['b']]), 'an_': model.n[f['a']], 'bn_': model.n[f['b']],
                'aage': round(age_at(A[0], when), 1) if A[0] else None, 'bage': round(age_at(B[0], when), 1) if B[0] else None,
                'areach': A[1], 'breach': B[1], 'pa': round(pa, 3), 'kick': f['date'], 'cid': f['cid']}
        ml = (o.get('ml') or {})
        ma, mb = ml.get(f['a']), ml.get(f['b'])
        info['ama'], info['bma'] = ma, mb
        base = {'sport': 'ufc', 'kick': f['date'], 'gid': f['cid'], 'kind': 'fight', 'mf': 1.0, 'event': f['event']}
        why = 'Elo %d vs %d%s.' % (info['aelo'], info['belo'], (', ages %s vs %s' % (info['aage'], info['bage'])) if info['aage'] and info['bage'] else '')
        if ma is not None and mb is not None:
            pka, pkb = Q.devig(Q.american_to_prob(ma), Q.american_to_prob(mb))
            for nm, opp, pm, pk, od in ((f['an'], f['bn'], pa, pka, ma), (f['bn'], f['an'], 1 - pa, pkb, mb)):
                lg = G._leg(dict(base, p=nm, tm=nm, opp=opp, ha='vs', m='%s to win' % nm, stat='ml'), pm, pk, od, why)
                if min(model.n[f['a']], model.n[f['b']]) == 0:
                    lg['flag'] = 'UFC debut in this fight: the rating has nothing to go on yet.'
                legs.append(lg)
        # total rounds
        ou = o.get('ou')
        try:
            L = float(ou) if ou is not None else None
        except Exception:
            L = None
        if L is not None and o.get('over') is not None and o.get('under') is not None:
            ra, na = model.distance_rate(f['a'], f['sched'])
            rb, nb = model.distance_rate(f['b'], f['sched'])
            pdist = (ra + rb) / 2
            late = model.late_share(f['sched'], L)
            pover = pdist + (1 - pdist) * late
            po, pu = Q.devig(Q.american_to_prob(o['over']), Q.american_to_prob(o['under']))
            note = 'Goes the distance %.0f%% (%s %.0f%%, %s %.0f%%); %.0f%% of finishes come after %g rounds.' % (
                pdist * 100, f['an'].split()[-1], ra * 100, f['bn'].split()[-1], rb * 100, late * 100, L)
            info['dist'] = round(pdist, 3)
            info['pover'] = round(pover, 3)
            info['mover'] = round(po, 3)
            info['rnote'] = note
        info['ou'] = L
        card.append(info)
    return {'event': ev[0]['event'] if ev else None, 'date': ev[0]['date'] if ev else None, 'card': card, 'legs': legs,
            'fit': fitres, 'mbt': mbt, 'nfights': nfin}
