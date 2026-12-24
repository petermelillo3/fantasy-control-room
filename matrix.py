"""The Matrix: everything the staff knows in one place.

Per-leg facts (recent form against tonight's line, history against this opponent, where the defense ranks,
injuries, relevant news), team records against the spread and the total, how our own picks have hit by type,
and, when an odds key is set, prices from every book it covers. The bots read from it: calibration by bet type
from our own graded legs, a small nudge from recent form, and legs with injury news held out of parlays."""
import datetime as dt
import re
from collections import defaultdict

# ------------------------------------------------------------------ defense ranks
_RANK = {}


def def_rank(model, opp, pos, stat, before, dates_attr):
    """Rank of this defense by what it allows per game to this position and stat (1 = allows the most)."""
    key = (id(model), pos, stat, before)
    if key not in _RANK:
        per = {}
        for team, dates in getattr(model, dates_attr).items():
            ds = [d for d in dates if d < before]
            if len(ds) < 3:
                continue
            per[team] = sum(model.allowed[(team, pos, stat)].get(d, 0.0) for d in ds) / len(ds)
        order = sorted(per, key=lambda t: -per[t])
        _RANK[key] = ({t: i + 1 for i, t in enumerate(order)}, len(order), per)
    ranks, n, per = _RANK[key]
    if opp not in ranks:
        return None
    return {'rk': ranks[opp], 'of': n, 'avg': round(per[opp], 1)}


def extras(rows, opp, before, stat, model, pos, dates_attr):
    """Fields added to a leg's base: values against this opponent and the defense rank."""
    vso = [g[3][stat] for g in rows if g[2] == opp and g[0] < before][-6:]
    out = {'_vso': vso}
    r = def_rank(model, opp, pos, stat, before, dates_attr)
    if r:
        out['drk'], out['dn'] = r['rk'], r['of']
    return out


# ------------------------------------------------------------------ team records
def team_records(games, sport):
    """Straight up, against the spread and over/under for every team, from closing lines and final scores."""
    rec = defaultdict(lambda: {'su': [0, 0], 'ats': [0, 0, 0], 'ou': [0, 0, 0], 'margin': 0.0, 'n': 0, 'last': []})
    rows = sorted(games.values(), key=lambda g: g.get('kick') or g.get('d') or '')
    for g in rows:
        hs, as_ = g.get('hs'), g.get('as')
        if hs is None or as_ is None or (sport == 'nfl' and not g.get('final')):
            continue
        h, a, sp, tot = g.get('home') or g.get('h'), g.get('away') or g.get('a'), g.get('hsp'), g.get('total')
        if tot is None and g.get('hpts') is not None and g.get('apts') is not None:
            tot = g['hpts'] + g['apts']
        for tm, mine, theirs, line in ((h, hs, as_, sp), (a, as_, hs, -sp if sp is not None else None)):
            r = rec[tm]
            r['n'] += 1
            r['su'][0 if mine > theirs else 1] += 1
            res = None
            if line is not None:
                cover = mine - theirs + line
                res = 'W' if cover > 0 else ('L' if cover < 0 else 'P')
                r['ats'][{'W': 0, 'L': 1, 'P': 2}[res]] += 1
                r['margin'] += cover
            if tot is not None:
                pts = hs + as_
                r['ou'][0 if pts > tot else (1 if pts < tot else 2)] += 1
            r['last'] = (r['last'] + [res or '-'])[-5:]
    out = []
    for tm, r in rec.items():
        g = r['ats'][0] + r['ats'][1]
        out.append({'tm': tm, 'su': r['su'], 'ats': r['ats'], 'ou': r['ou'], 'cov': round(r['ats'][0] / g, 3) if g else None,
                    'mvs': round(r['margin'] / max(1, g), 1), 'last': ''.join(r['last'])})
    out.sort(key=lambda x: -(x['cov'] or 0))
    return out


# ------------------------------------------------------------------ our own history
def leg_side(l):
    m = (l.get('m') or '')
    if l.get('side'):
        return l['side']
    if m.startswith('Under'):
        return 'under'
    if m.startswith('Over') or '+' in m:
        return 'over'
    return 'other'


def history_legs(*hists):
    """Every graded leg from ticket history files, once each, with the bot and ticket size."""
    seen, out = set(), []
    for h in hists:
        for k, t in (h or {}).items():
            if k.startswith('_') or not t.get('legs'):
                continue
            for l in t['legs']:
                if l.get('r') not in (0, 1) or l.get('prob') is None:
                    continue
                key = (t.get('id'), l.get('p'), l.get('m'))
                if key in seen:
                    continue
                seen.add(key)
                out.append({'sport': t.get('sport', 'nfl'), 'kind': t.get('kind', ''), 'stat': l.get('stat') or 'game', 'side': leg_side(l),
                            'r': l['r'], 'p': l['prob'], 'n': len(t['legs']), 't': t})
    return out


def calibration(legs, k=15.0, lo=0.9, hi=1.1):
    """How far our model's chances ran from what actually hit, by stat and side, shrunk toward 1."""
    agg = defaultdict(lambda: [0, 0.0, 0])
    for l in legs:
        a = agg[(l['stat'], l['side'])]
        a[0] += l['r']
        a[1] += l['p']
        a[2] += 1
    out = {}
    for key, (h, p, n) in agg.items():
        if n < 8:
            continue
        out[key] = max(lo, min(hi, (h + k) / (p + k)))
    return out


def what_hits(legs, tickets, staff_name):
    """Hit rates by bet type, side, sport, bot and parlay size, with how they compare to what we expected."""
    def grp(keyf):
        g = defaultdict(lambda: [0, 0.0, 0])
        for l in legs:
            k = keyf(l)
            if k is None:
                continue
            a = g[k]
            a[0] += l['r']
            a[1] += l['p']
            a[2] += 1
        rows = [{'k': k, 'hit': a[0], 'n': a[2], 'rate': round(a[0] / a[2], 3), 'exp': round(a[1] / a[2], 3)} for k, a in g.items() if a[2] >= 3]
        rows.sort(key=lambda r: -(r['rate'] - r['exp']))
        return rows
    sizes = defaultdict(lambda: [0, 0])
    for t in tickets:
        if t.get('res') in ('won', 'lost') and t.get('kind') != 'value':
            s = sizes[len(t['legs'])]
            s[0] += t['res'] == 'won'
            s[1] += 1
    return {'type': grp(lambda l: '%s %s %s' % (l['sport'].upper(), l['stat'], l['side'] if l['side'] != 'other' else '')),
            'side': grp(lambda l: '%s %s' % (l['sport'].upper(), l['side'])),
            'bot': grp(lambda l: staff_name(l['t'])),
            'size': [{'k': '%d legs' % n, 'hit': v[0], 'n': v[1], 'rate': round(v[0] / v[1], 3)} for n, v in sorted(sizes.items())],
            'n': len(legs)}


# ------------------------------------------------------------------ news
RISK = re.compile(r"\b(out|ruled out|won't play|will not play|doubtful|questionable|game-time|inactive|injur|limited|illness|sidelined|"
                  r"day-to-day|surgery|concussion|suspend|benched|rest(ing|ed)?)\b", re.I)
# a headline saying he's fine is good news, not a reason to hold him out
CLEAR = re.compile(r"\b(clears?|cleared|will play|expected to play|to start|starting|returns?|returning|activated|available|upgraded|practic(es|ed) fully|full participant)\b", re.I)
# previews, picks and fantasy columns mention lots of players and say nothing about any one of them
NOISE = re.compile(r"\b(best bets?|picks?|predictions?|odds|props?|fantasy|rankings?|start 'em|sit 'em|dfs|parlay|bettors?|lines?|mock|power rankings|takeaways|grades?)\b", re.I)


def news(gj, sport_path, log, hours=72):
    """Recent league headlines from ESPN with the athletes they mention."""
    try:
        d = gj('https://site.api.espn.com/apis/site/v2/sports/%s/news?limit=100' % sport_path)
    except Exception as ex:
        log('news failed', sport_path, ex)
        return []
    now = dt.datetime.now(dt.timezone.utc)
    out = []
    for a in d.get('articles', []):
        try:
            t = dt.datetime.fromisoformat((a.get('published') or '').replace('Z', '+00:00'))
        except Exception:
            continue
        if (now - t).total_seconds() > hours * 3600:
            continue
        names = [c.get('description') for c in a.get('categories', []) if c.get('type') == 'athlete' and c.get('description')]
        txt = (a.get('headline') or '') + '. ' + (a.get('description') or '')
        link = ((a.get('links') or {}).get('web') or {}).get('href')
        out.append({'h': a.get('headline') or '', 'd': a.get('description') or '', 't': a.get('published'), 'names': names,
                    'risk': bool(RISK.search(txt)) and not CLEAR.search(a.get('headline') or ''), 'noise': bool(NOISE.search(txt)), 'url': link if link and link.startswith('https://') else None})
    return out


def news_for(name, items):
    """The newest headline that names this player."""
    low = name.lower()
    last = low.split()[-1] if low.split() else low
    for a in items:
        if a.get('noise') or len(a['names']) > 3:
            continue
        if name in a['names'] or (low in (a['h'] + ' ' + a['d']).lower()):
            return a
        if last and len(last) > 3 and any(n.lower().endswith(last) and n.lower().split()[0][:1] == low[:1] for n in a['names']):
            return a
    return None


def apply_news(legs_by_player, items):
    """Attach the headline to each leg; hold a leg out of parlays when the headline reads like injury news."""
    hits = 0
    for nm, legs in legs_by_player.items():
        a = news_for(nm, items)
        if not a:
            continue
        hits += 1
        for l in legs:
            l['news'] = {'h': a['h'][:160], 't': a['t'], 'risk': a['risk'], 'url': a['url']}
            if a['risk']:
                l['flag'] = (l.get('flag', '') + ' In the news: "%s". Held out of parlays until the status is clear.' % a['h'][:120]).strip()
    return hits


# ------------------------------------------------------------------ every book, when there is a key
def book_board(gj, key, sport_key, log):
    """Moneyline, spread and total from every US book The Odds API covers, with the best price on each side."""
    try:
        data = gj('https://api.the-odds-api.com/v4/sports/%s/odds?apiKey=%s&regions=us&markets=h2h,spreads,totals&oddsFormat=american' % (sport_key, key))
    except Exception as ex:
        log('book board failed', sport_key, ex)
        return None
    out = []
    for ev in data or []:
        row = {'kick': ev.get('commence_time'), 'home': ev.get('home_team'), 'away': ev.get('away_team'), 'books': [], 'best': {}}
        for b in ev.get('bookmakers', []):
            q = {'book': b.get('title')}
            for m in b.get('markets', []):
                for o in m.get('outcomes', []):
                    side = 'h' if o.get('name') == ev.get('home_team') else ('a' if o.get('name') == ev.get('away_team') else o.get('name', '').lower()[:1])
                    k = {'h2h': 'ml', 'spreads': 'sp', 'totals': 'tot'}[m['key']] + side
                    q[k] = [o.get('price'), o.get('point')]
                    cur = row['best'].get(k)
                    if o.get('price') is not None and (cur is None or o['price'] > cur[0]):
                        row['best'][k] = [o['price'], o.get('point'), b.get('title')]
            row['books'].append(q)
        out.append(row)
    return out
