"""NBA legs: ESPN box scores for the season, fitted distributions, defense-vs-position,
pace/game script from DraftKings spreads and totals, back-to-backs, DraftKings player props
(with prices) from ESPN, and a walk-forward backtest plus a check against real closing prices."""
import datetime as dt
import math
import os
from collections import defaultdict

import espn
import matrix as MX
import quant as Q
from quant import COUNT, CONT

STATS = {
    # label: (box key, kind, milestones, game-environment exponent)
    'pts': ('pts', CONT, [10, 15, 20, 25, 30], 0.7),
    'reb': ('reb', COUNT, [4, 6, 8, 10, 12], 0.35),
    'ast': ('ast', COUNT, [3, 4, 6, 8, 10], 0.6),
    '3pm': ('fg3', COUNT, [1, 2, 3, 4, 5], 0.6),
    'pra': ('pra', CONT, [15, 20, 25, 30, 35, 40, 45], 0.6),
}
NAMES = {'pts': 'points', 'reb': 'rebounds', 'ast': 'assists', '3pm': 'threes', 'pra': 'pts + reb + ast'}
MAIN = {'Total Points': 'pts', 'Total Rebounds': 'reb', 'Total Assists': 'ast', 'Total 3-Point Field Goals': '3pm',
        'Total Points, Rebounds, and Assists': 'pra'}
LADDER = {'Points Milestones': 'pts', 'Rebounds Milestones': 'reb', 'Assists Milestones': 'ast',
          '3-Point Field Goals Milestones': '3pm', 'Points + Assists + Rebounds Milestones': 'pra'}
SEASON_START = dt.date(2026, 10, 20)
LEAGUE_TEAM_PTS = 114.0
IDX = {'aid': 0, 'name': 1, 'tm': 2, 'pos': 3, 'min': 4, 'pts': 5, 'reb': 6, 'ast': 7, 'fg3': 8}


def label(stat, threshold=None, line=None, side='over'):
    if threshold is not None:
        return '%d+ %s' % (threshold, NAMES[stat])
    return '%s %g %s' % ('Over' if side == 'over' else 'Under', line, NAMES[stat])


def posgrp(p):
    p = (p or 'F').upper()
    return 'C' if p.startswith('C') else ('G' if p.startswith(('G', 'PG', 'SG')) else 'F')


# ------------------------------------------------------------------ data
def parse_box(s):
    out = []
    for t in (s.get('boxscore') or {}).get('players', []):
        ab = t['team']['abbreviation']
        for grp in t.get('statistics', []):
            keys = grp.get('keys') or []
            for a in grp.get('athletes', []):
                if a.get('didNotPlay') or not a.get('stats'):
                    continue
                v = dict(zip(keys, a['stats']))
                try:
                    mins = int(float(v.get('minutes') or 0))
                except Exception:
                    mins = 0
                if mins <= 0:
                    continue

                def num(k):
                    try:
                        return int(float(v.get(k) or 0))
                    except Exception:
                        return 0
                fg3 = (v.get('threePointFieldGoalsMade-threePointFieldGoalsAttempted') or '0-0').split('-')[0]
                ath = a['athlete']
                out.append([ath['id'], ath['displayName'], ab, posgrp((ath.get('position') or {}).get('abbreviation')), mins,
                            num('points'), num('rebounds'), num('assists'), int(fg3 or 0)])
    return out


def load_season(gj, data_dir, log, today=None):
    """Finished games (box scores and closing lines), cached so each game is fetched once."""
    path = os.path.join(data_dir, 'nba_box.json')
    store = espn.load_json(path, {'done': [], 'games': {}})
    done = set(store['done'])
    today = today or dt.datetime.now(espn_tz()).date()
    d = SEASON_START
    fetched = 0
    while d < today:
        ds = d.strftime('%Y%m%d')
        if ds not in done:
            try:
                sb = gj(espn.SITE + 'basketball/nba/scoreboard?dates=' + ds)
                allfinal = True
                for e in sb.get('events', []):
                    comp = e['competitions'][0]
                    if (e.get('season') or {}).get('type') not in (2, None):
                        continue
                    if not comp['status']['type'].get('completed'):
                        allfinal = False
                        continue
                    if e['id'] in store['games']:
                        continue
                    s = gj(espn.SITE + 'basketball/nba/summary?event=' + e['id'])
                    home = next(c for c in comp['competitors'] if c['homeAway'] == 'home')
                    away = next(c for c in comp['competitors'] if c['homeAway'] == 'away')
                    g = {'d': ds, 'h': home['team']['abbreviation'], 'a': away['team']['abbreviation'],
                         'hs': int(float(home.get('score') or 0)), 'as': int(float(away.get('score') or 0)), 'p': parse_box(s)}
                    pc = (s.get('pickcenter') or [None])[0]
                    ln = espn.game_lines({'odds': [pc], 'competitors': comp['competitors']}) if pc else None
                    if ln:
                        g['hpts'], g['apts'], g['hsp'] = ln.get('home_pts'), ln.get('away_pts'), ln.get('home_spread')
                    store['games'][e['id']] = g
                    fetched += 1
                if allfinal:
                    done.add(ds)
            except Exception as ex:
                log('NBA %s failed: %s' % (ds, ex))
        d += dt.timedelta(days=1)
    store['done'] = sorted(done)
    espn.save_json(path, store)
    log('NBA box scores: %d games (%d new)' % (len(store['games']), fetched))
    return store


def espn_tz():
    from zoneinfo import ZoneInfo
    return ZoneInfo('America/New_York')


# ------------------------------------------------------------------ the model
class NBAModel:
    def __init__(self, store):
        self.games = store['games']
        self.rows = defaultdict(list)   # aid -> [(date, team, opp, {stat: v}, min)]
        self.name, self.pos, self.team = {}, {}, {}
        self.allowed = defaultdict(lambda: defaultdict(float))   # (opp, posgrp, stat) -> {date: total}
        self.opp_dates = defaultdict(set)
        self.pts = defaultdict(dict)
        self.implied = defaultdict(dict)
        self.played = defaultdict(set)
        for eid, g in sorted(self.games.items(), key=lambda x: x[1]['d']):
            ds = g['d']
            self.pts[g['h']][ds], self.pts[g['a']][ds] = g['hs'], g['as']
            self.played[g['h']].add(ds)
            self.played[g['a']].add(ds)
            if g.get('hpts') is not None:
                self.implied[g['h']][ds], self.implied[g['a']][ds] = g['hpts'], g['apts']
            for r in g['p']:
                aid, nm, tm, pos, mins, pts, reb, ast, fg3 = r
                opp = g['a'] if tm == g['h'] else g['h']
                v = {'pts': pts, 'reb': reb, 'ast': ast, '3pm': fg3, 'pra': pts + reb + ast}
                self.rows[aid].append((ds, tm, opp, v, mins))
                self.name[aid], self.pos[aid], self.team[aid] = nm, pos, tm
                for s, x in v.items():
                    self.allowed[(opp, pos, s)][ds] += x
            self.opp_dates[g['h']].add(ds)
            self.opp_dates[g['a']].add(ds)
        for aid in self.rows:
            self.rows[aid].sort()
        self._memo, self._lg = {}, {}
        self.prior = self._priors()
        self.cfg = {'H': 10, 'k': 20, 'env': True}
        self.cal, self.w = None, 0.5

    def _priors(self):
        out = {}
        for s, (_, kind, _, _) in STATS.items():
            xs = []
            for aid, games in self.rows.items():
                v = [g[3][s] for g in games if g[4] >= 20]
                if len(v) < 8:
                    continue
                m = sum(v) / len(v)
                if m < (0.8 if kind == COUNT else 6):
                    continue
                var = sum((x - m) ** 2 for x in v) / (len(v) - 1)
                xs.append(var / m if kind == COUNT else math.sqrt(var) / m)
            xs.sort()
            out[s] = xs[len(xs) // 2] if xs else (1.2 if kind == COUNT else 0.4)
        return out

    def def_factor(self, opp, pos, stat, ds, k):
        if not k:
            return 1.0, None
        key = (opp, pos, stat, ds)
        if key not in self._memo:
            dates = [x for x in self.opp_dates.get(opp, ()) if x < ds]
            if len(dates) < 3:
                self._memo[key] = None
            else:
                a = sum(self.allowed[(opp, pos, stat)].get(x, 0.0) for x in dates) / len(dates)
                lk = (pos, stat, ds)
                if lk not in self._lg:
                    tot, n = 0.0, 0
                    for o, xs in self.opp_dates.items():
                        for x in xs:
                            if x < ds:
                                tot += self.allowed[(o, pos, stat)].get(x, 0.0)
                                n += 1
                    self._lg[lk] = tot / n if n else 0
                self._memo[key] = (a, self._lg[lk], len(dates))
        m = self._memo[key]
        if not m or m[1] <= 0:
            return 1.0, None
        a, lg, nd = m
        return Q.clamp(Q.shrink_ratio(a / lg, nd, k), 0.8, 1.25), (round(a, 1), round(lg, 1))

    def env_factor(self, team, stat, ds, implied=None):
        imp = implied if implied is not None else self.implied.get(team, {}).get(ds)
        f = 1.0
        if imp is not None:
            past = [p for x, p in self.pts.get(team, {}).items() if x < ds]
            base = (sum(past) + 3 * LEAGUE_TEAM_PTS) / (len(past) + 3)
            f = (imp / base) ** STATS[stat][3]
        y = (dt.datetime.strptime(ds, '%Y%m%d') - dt.timedelta(days=1)).strftime('%Y%m%d')
        b2b = y in self.played.get(team, ())
        if b2b:
            f *= 0.97
        return Q.clamp(f, 0.85, 1.15), b2b

    def fit(self, aid, stat, ds, opp, team, cfg=None, implied=None):
        cfg = cfg or self.cfg
        games = [g for g in self.rows[aid] if g[0] < ds]
        vals = [g[3][stat] for g in games]
        pos = self.pos[aid]
        dfac, da = self.def_factor(opp, pos, stat, ds, cfg['k'])
        efac, b2b = self.env_factor(team, stat, ds, implied) if cfg['env'] else (1.0, False)
        dist = Q.fit(STATS[stat][1], vals, cfg['H'], self.prior[stat], factor=dfac * efac)
        return dist, dfac, efac, da, vals, b2b

    def samples(self, min_prior=8, min_minutes=20):
        out = []
        for aid, games in self.rows.items():
            for i, (ds, tm, opp, v, mins) in enumerate(games):
                if i < min_prior:
                    continue
                if sum(g[4] for g in games[max(0, i - 5):i]) / min(5, i) < min_minutes:
                    continue
                for s in STATS:
                    out.append((aid, s, ds, opp, tm, v[s]))
        return out

    def backtest(self, configs):
        smp = self.samples()
        res = {}
        for name, cfg in configs:
            pairs = []
            for aid, s, ds, opp, tm, y in smp:
                dist = self.fit(aid, s, ds, opp, tm, cfg)[0]
                for t in STATS[s][2]:
                    pairs.append((dist.at_least(t), 1 if y >= t else 0))
            res[name] = pairs
        base = []
        for aid, s, ds, opp, tm, y in smp:
            prior = [g[3][s] for g in self.rows[aid] if g[0] < ds]
            for t in STATS[s][2]:
                h = sum(x >= t for x in prior)
                base.append(((h + 1.0) / (len(prior) + 2.0), 1 if y >= t else 0))
        return res, base

    def tune(self, log):
        g1 = [('H%s' % H, {'H': H, 'k': 0, 'env': False}) for H in (5, 10, 20, 0)]
        r1, base = self.backtest(g1)
        H = min(g1, key=lambda g: Q.brier(r1[g[0]]))[1]['H']
        g2 = [('k%s' % k, {'H': H, 'k': k, 'env': False}) for k in (10, 20, 40)] + [('none', {'H': H, 'k': 0, 'env': False})]
        r2, _ = self.backtest(g2)
        k = min(g2, key=lambda g: Q.brier(r2[g[0]]))[1]['k']
        g3 = [('env', {'H': H, 'k': k, 'env': True}), ('noenv', {'H': H, 'k': k, 'env': False})]
        r3, _ = self.backtest(g3)
        env = Q.brier(r3['env']) <= Q.brier(r3['noenv'])
        self.cfg = {'H': H, 'k': k, 'env': env}
        final = r3['env' if env else 'noenv']
        self.cal = Q.isotonic(final)
        cal = [(Q.calibrate(p, self.cal), y) for p, y in final]
        bt = {'n': len(final), 'brier_raw': round(Q.brier(final), 4), 'brier': round(Q.brier(cal), 4), 'base': round(Q.brier(base), 4),
              'calib': Q.calib_table(cal), 'H': H, 'k': k, 'env': env,
              'grid': {a: round(Q.brier(b), 4) for a, b in list(r1.items()) + list(r2.items()) + list(r3.items())}}
        log('NBA model tuned:', self.cfg, 'brier', bt['brier'], 'vs hit-rate', bt['base'])
        return bt


def props_for(gj, eid):
    return espn.parse_props(espn.prop_bets(gj, 'basketball/leagues/nba', eid), MAIN, LADDER)


def props_backtest(model, gj, data_dir, log, days=12):
    """Model vs DraftKings' real prices on recent finished games: fit the blend weight, then
    report how the side the blend liked did at the actual prices."""
    path = os.path.join(data_dir, 'nba_props_hist.json')
    store = espn.load_json(path, {})
    recent = sorted(model.games.items(), key=lambda x: x[1]['d'])
    if recent:
        last = dt.datetime.strptime(recent[-1][1]['d'], '%Y%m%d').date()
        cut = (last - dt.timedelta(days=days)).strftime('%Y%m%d')
        recent = [(e, g) for e, g in recent if g['d'] > cut]
    for eid, g in recent:
        if eid in store:
            continue
        try:
            p = props_for(gj, eid)
            store[eid] = {aid: {s: [v.get('line'), v.get('over'), v.get('under')] for s, v in d.items() if v.get('line') is not None}
                          for aid, d in p.items()}
        except Exception as ex:
            log('NBA props history failed', eid, ex)
    espn.save_json(path, store)
    trip = []
    for eid, g in recent:
        for aid, lines in store.get(eid, {}).items():
            gm = [x for x in model.rows.get(aid, []) if x[0] == g['d']]
            if not gm or len([x for x in model.rows[aid] if x[0] < g['d']]) < 8:
                continue
            ds, tm, opp, v, mins = gm[0]
            for s, (L, oo, uo) in lines.items():
                if s not in STATS or L is None or v[s] == L:
                    continue
                dist = model.fit(aid, s, ds, opp, tm)[0]
                pm = Q.calibrate(dist.over(L), model.cal)
                pk = Q.devig(Q.american_to_prob(oo), Q.american_to_prob(uo))[0] if oo is not None and uo is not None else 0.5
                trip.append((pm, pk, int(v[s] > L), oo, uo))
    model.w = Q.blend_weight([t[:3] for t in trip]) if len(trip) >= 150 else 0.4
    out = Q.summarize_bets(trip, model.w, days)
    out['priced'] = sum(1 for t in trip if t[3] is not None)
    return out


def upcoming(gj, log):
    """Today's games (ET), or the next day with games, with DraftKings lines and the injury report."""
    today = dt.datetime.now(espn_tz()).date()
    for add in range(0, 3):
        d = today + dt.timedelta(days=add)
        try:
            sb = gj(espn.SITE + 'basketball/nba/scoreboard?dates=' + d.strftime('%Y%m%d'))
        except Exception as ex:
            log('NBA schedule failed:', ex)
            return d, []
        evs = [e for e in sb.get('events', []) if e['competitions'][0]['status']['type'].get('state') == 'pre']
        if evs:
            out = []
            for e in evs:
                comp = e['competitions'][0]
                home = next(c for c in comp['competitors'] if c['homeAway'] == 'home')['team']['abbreviation']
                away = next(c for c in comp['competitors'] if c['homeAway'] == 'away')['team']['abbreviation']
                g = {'id': e['id'], 'kick': e.get('date'), 'home': home, 'away': away, 'lines': espn.game_lines(comp) or {}}
                out.append(g)
            return d, out
    return today, []


def injuries(s):
    """{athlete id: status} for both teams in one game summary."""
    out = {}
    for t in s.get('injuries', []) or []:
        for i in t.get('injuries', []):
            a = (i.get('athlete') or {}).get('id')
            if a:
                out[a] = i.get('status') or (i.get('type') or {}).get('description') or ''
    return out


def run(gj, log, data_dir):
    store = load_season(gj, data_dir, log)
    model = NBAModel(store)
    mpath = os.path.join(data_dir, 'nba_model.json')
    saved = espn.load_json(mpath, {})
    stamp = max((g['d'] for g in store['games'].values()), default='')
    if saved.get('stamp') == stamp and saved.get('v') == 3:
        model.cfg, model.cal, model.w, bt, pbt = saved['cfg'], saved['cal'], saved['w'], saved['bt'], saved['pbt']
    else:
        bt = model.tune(log)
        try:
            pbt = props_backtest(model, gj, data_dir, log)
        except Exception as ex:
            log('NBA props backtest failed:', ex)
            pbt = {}
        espn.save_json(mpath, {'v': 3, 'stamp': stamp, 'cfg': model.cfg, 'cal': model.cal, 'w': model.w, 'bt': bt, 'pbt': pbt})
    day, games = upcoming(gj, log)
    ds = day.strftime('%Y%m%d')
    import games_quant as G
    legs = {}
    glegs = []
    slate = []
    for g in games:
        try:
            props = props_for(gj, g['id'])
        except Exception:
            props = {}
        try:
            summ = gj(espn.SITE + 'basketball/nba/summary?event=' + g['id'])
        except Exception:
            summ = {}
        inj = injuries(summ)
        tout = defaultdict(list)
        for a_, st_ in inj.items():
            if st_ in ('Out', 'Doubtful') and model.team.get(a_):
                rs = model.rows.get(a_) or []
                mpg = sum(x[4] for x in rs[-10:]) / max(1, len(rs[-10:]))
                if mpg >= 15:
                    tout[model.team[a_]].append((mpg, '%s (%s, %d min a game)' % (model.name.get(a_, '?'), st_, round(mpg))))
        glegs += G.game_legs(summ, 'nba', g['home'], g['away'], g['kick'], g['id'])
        ln = g['lines']
        slate.append({'id': g['id'], 'kick': g['kick'], 'home': g['home'], 'away': g['away'], 'total': ln.get('total'),
                      'hsp': ln.get('home_spread'), 'hpts': ln.get('home_pts'), 'apts': ln.get('away_pts'),
                      'hml': ln.get('home_ml'), 'aml': ln.get('away_ml'), 'nprops': len(props), 'out': len([1 for v in inj.values() if v == 'Out'])})
        for aid, games_ in model.rows.items():
            tm = model.team[aid]
            if tm not in (g['home'], g['away']) or len(games_) < 8:
                continue
            last5 = games_[-5:]
            if sum(x[4] for x in last5) / len(last5) < 18 and aid not in props:
                continue
            status = inj.get(aid, '')
            if status == 'Out':
                continue
            opp = g['away'] if tm == g['home'] else g['home']
            ha = 'vs' if tm == g['home'] else '@'
            imp = ln.get('home_pts') if tm == g['home'] else ln.get('away_pts')
            out = []
            for s in STATS:
                dist, dfac, efac, da, vals, b2b = model.fit(aid, s, ds, opp, tm, implied=imp)
                if dist.mean < (0.6 if STATS[s][1] == COUNT else 5):
                    continue
                base = {'p': model.name[aid], 'pos': model.pos[aid], 'tm': tm, 'opp': opp, 'ha': ha, 'sport': 'nba',
                        'mf': round(dfac * efac, 3), 'dfac': round(dfac, 3), 'efac': round(efac, 3), 'da': da, 'b2b': b2b,
                        'kick': g['kick'], 'gid': g['id'], 'props': bool(props), 'inj': status, 'tmo': [x[1] for x in sorted(tout.get(tm, []), reverse=True)[:4]],
                        'min': round(sum(x[4] for x in last5) / len(last5), 1)}
                try:
                    base.update(MX.extras(model.rows[aid], opp, ds, s, model, model.pos.get(aid), 'opp_dates'))
                except Exception:
                    pass
                out += Q.build_legs(s, dist, base, (props.get(aid) or {}).get(s), STATS[s][2], vals[-20:] if len(vals) > 20 else vals,
                                    model.cal, model.w, label)
            if status:
                for l in out:
                    l['flag'] = (l.get('flag', '') + ' Listed %s on the injury report.' % status).strip()
                    l['sc'] = Q.grade(l)
                    l['gr'] = Q.letter(l)
            out.sort(key=lambda l: -l['sc'])
            if out:
                legs[model.name[aid]] = out[:4]
    return {'day': day.isoformat(), 'slate': slate, 'legs': legs, 'glegs': glegs, 'bt': bt, 'pbt': pbt, 'cfg': model.cfg,
            'games': len(store['games']), 'prior': {k: round(v, 3) for k, v in model.prior.items()}}
