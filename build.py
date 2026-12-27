#!/usr/bin/env python3
"""Fantasy Control Room: pull fresh data, rebuild index.html.

Sources (all public, no logins):
  - Sleeper API: rosters, weekly lineups and points, transaction log
  - nflverse: NFL player game stats
  - ESPN public scoreboard data: NFL schedule, college football box scores
The Eddie Pineiro (ESPN) team is read from data/eddie.json and edited by hand.

If one source fails, the last good copy in data/cache_*.json is used so the page still builds.
"""
import datetime as dt
import glob
import io
import json
import os
import re
import sys
import time
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from zoneinfo import ZoneInfo

import pandas as pd
import requests

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, 'data')
ET = ZoneInfo('America/New_York')
SESSION = requests.Session()
SESSION.headers['User-Agent'] = 'fantasy-control-room'


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def get(url, tries=3):
    err = None
    for i in range(tries):
        try:
            r = SESSION.get(url, timeout=60)
            if r.status_code == 200:
                return r
            err = r.status_code
        except Exception as e:  # network hiccup
            err = e
        time.sleep(2 * (i + 1))
    raise RuntimeError('GET failed %s: %s' % (url, err))


def gj(url):
    return get(url).json()


def cache_path(name):
    return os.path.join(DATA, 'cache_%s.json' % name)


def with_cache(name, fn):
    """Run fn; save the result. On failure fall back to the saved copy."""
    try:
        out = fn()
        with open(cache_path(name), 'w') as f:
            json.dump(out, f, separators=(',', ':'))
        return out
    except Exception as e:
        log('WARNING: %s failed (%s); using cached copy' % (name, e))
        try:
            with open(cache_path(name)) as f:
                return json.load(f)
        except Exception:
            return None


# ----------------------------------------------------------------- Sleeper
SL = 'https://api.sleeper.app/v1/'
SLP = 'https://api.sleeper.com/'
USER = 'pmelillo3'
LEAGUES = [
    ('redraft', 'Melillo Redraft', 'Redraft', 'Redraft', '1385446563223973888'),
    ('mdyn', 'Melillo Dynasty', 'Dynasty PPR', 'Dynasty', '1312897424762626048'),
    ('dphi', 'DPhi Dynasty', 'Dynasty SF PPR', 'DPhi', '1365815149679624192'),
]
SLOTMAP = {'FLEX': 'WRT', 'SUPER_FLEX': 'WRTQ'}
SUFFIXES = {'jr', 'sr', 'ii', 'iii', 'iv', 'v'}
ELIG = {
    'QB': ['QB'], 'RB': ['RB'], 'WR': ['WR'], 'TE': ['TE'],
    'WRT': ['RB', 'WR', 'TE'], 'WRTQ': ['QB', 'RB', 'WR', 'TE'],
    'K': ['K'], 'DEF': ['DEF'],
}


def name_key(first, last, pos):
    last_tokens = [t for t in re.sub(r"[.'’]", '', last or '').split() if t.lower() not in SUFFIXES]
    return '%s %s|%s' % ((first or '?')[:1].lower(), (last_tokens[-1] if last_tokens else '').lower(), pos)


class Players:
    def __init__(self):
        self.p = gj(SL + 'players/nfl')

    def info(self, pid):
        """(display name, position) for a Sleeper player id."""
        p = self.p.get(pid)
        if pid.isalpha() and (p is None or p.get('position') == 'DEF'):
            return '%s D/ST' % pid, 'DEF'
        if not p:
            return 'Player %s' % pid, '?'
        first = (p.get('first_name') or '?')[:1]
        return '%s. %s' % (first, p.get('last_name') or ''), p.get('position') or '?'

    def key(self, pid):
        p = self.p.get(pid) or {}
        return name_key(p.get('first_name'), p.get('last_name'), p.get('position'))


def ordinal(n):
    n = int(n)
    return '%d%s' % (n, 'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th'))


def fmt_date(ms):
    d = dt.datetime.fromtimestamp(ms / 1000, ET)
    return d.strftime('%b ') + str(d.day)


def optimal(week):
    pool = [{'name': x[1], 'pos': x[2], 'pts': x[3] or 0} for x in week['s']]
    pool += [{'name': x[0], 'pos': x[1], 'pts': x[2] or 0} for x in week.get('b') or []]
    slots = [x[0] for x in week['s']]
    used, picks, total = set(), [], 0.0
    for sl in ['QB', 'RB', 'WR', 'TE', 'K', 'DEF', 'WRT', 'WRTQ']:
        for _ in [s for s in slots if s == sl]:
            best = None
            for i, p in enumerate(pool):
                if i in used or p['pos'] not in ELIG[sl]:
                    continue
                if best is None or p['pts'] > pool[best]['pts']:
                    best = i
            if best is not None:
                used.add(best)
                total += pool[best]['pts']
                picks.append((sl, pool[best]['name'], pool[best]['pts']))
    return round(total, 2), picks


def sleeper_team(tid, name, typ, label, lid, players, state):
    league = gj(SL + 'league/%s' % lid)
    users = gj(SL + 'league/%s/users' % lid)
    rosters = gj(SL + 'league/%s/rosters' % lid)
    uid = next(u['user_id'] for u in users if (u.get('display_name') or '').lower() == USER)
    mine = next(r for r in rosters if r.get('owner_id') == uid or uid in (r.get('co_owners') or []))
    rid = mine['roster_id']
    slots = [SLOTMAP.get(x, x) for x in league['roster_positions'] if x != 'BN']
    out_of_play = set(mine.get('reserve') or []) | set(mine.get('taxi') or [])
    done_through = int(state['week']) - 1  # weeks before the current one are final

    weeks = {}
    for w in range(1, done_through + 1):
        ms = gj(SL + 'league/%s/matchups/%d' % (lid, w))
        e = next((m for m in ms if m['roster_id'] == rid), None)
        if not e or not e.get('starters'):
            continue
        sp = e.get('starters_points') or []
        if sum(float(x or 0) for x in sp) == 0:
            continue
        pp = e.get('players_points') or {}
        s = []
        for i, pid in enumerate(e['starters']):
            if pid in (None, '0'):
                continue
            nm, pos = players.info(pid)
            slot = slots[i] if i < len(slots) else 'WRT'
            s.append([slot, nm, pos, round(float(sp[i] or 0), 2)])
        starters = set(e['starters'])
        b = []
        for pid in e.get('players') or []:
            if pid in starters or pid in out_of_play:
                continue
            nm, pos = players.info(pid)
            if pos not in ELIG['WRTQ'] + ['K', 'DEF']:
                continue
            b.append([nm, pos, round(float(pp.get(pid) or 0), 2)])
        weeks[str(w)] = {'s': s, 'b': b}

    team = {'id': tid, 'name': name, 'platform': 'Sleeper', 'type': typ, 'weeks': weeks}

    # roster snapshot (for position depth and parlay tags)
    active = [p for p in (mine.get('players') or []) if p not in out_of_play]
    pos_count = {}
    for pid in active:
        pos = players.info(pid)[1]
        pos_count[pos] = pos_count.get(pos, 0) + 1
    all_keys = [players.key(p) for p in (mine.get('players') or [])]

    # transactions
    rid_user = {}
    uname = {u['user_id']: (u.get('display_name') or u['user_id']) for u in users}
    for r in rosters:
        rid_user[r['roster_id']] = uname.get(r.get('owner_id'), 'team %s' % r['roster_id'])
    txs = []
    for rnd in range(1, int(state['week']) + 2):
        try:
            txs += gj(SL + 'league/%s/transactions/%d' % (lid, rnd))
        except Exception:
            break
    season_start = dt.datetime(int(state['season']), 8, 1, tzinfo=ET).timestamp() * 1000
    seen, lines = set(), []
    for t in sorted(txs, key=lambda x: x.get('created', 0)):
        if t.get('status') != 'complete' or rid not in (t.get('roster_ids') or []) or t.get('created', 0) < season_start:
            continue
        if t['transaction_id'] in seen:
            continue
        seen.add(t['transaction_id'])
        adds = [players.info(p)[0] for p, r in (t.get('adds') or {}).items() if r == rid]
        drops = [players.info(p)[0] for p, r in (t.get('drops') or {}).items() if r == rid]
        if t['type'] == 'trade':
            def pick(p):
                return '%s %s-round pick' % (p['season'], ordinal(p['round']))
            got = adds + [pick(p) for p in t.get('draft_picks') or [] if p['owner_id'] == rid and p['previous_owner_id'] != rid]
            gave = drops + [pick(p) for p in t.get('draft_picks') or [] if p['previous_owner_id'] == rid and p['owner_id'] != rid]
            other = ', '.join(rid_user.get(x, '?') for x in t['roster_ids'] if x != rid)
            txt = '<b>Trade</b> with %s: sent %s, received %s' % (other, ', '.join(gave) or 'nothing', ', '.join(got) or 'nothing')
        else:
            kind = 'Waiver' if t['type'] == 'waiver' else 'Free agent'
            bid = (t.get('settings') or {}).get('waiver_bid')
            parts = []
            if adds:
                parts.append('added ' + ', '.join(adds))
            if drops:
                parts.append('dropped ' + ', '.join(drops))
            txt = '%s: %s%s' % (kind, '; '.join(parts) or 'no change', (' ($%s)' % bid) if bid else '')
        lines.append('%s: %s' % (fmt_date(t['created']), txt))

    st = mine.get('settings') or {}
    record = '%s-%s%s' % (st.get('wins', 0), st.get('losses', 0), ('-%s' % st['ties']) if st.get('ties') else '')
    moves = '<b>%s</b> (%s)' % (name, record)
    moves += ''.join('<br>' + l for l in lines) if lines else ': no roster moves yet'
    rec = ((league.get('scoring_settings') or {}).get('rec')) or 0
    return {
        'team': team, 'moves': moves, 'pos_count': pos_count, 'slots': slots,
        'keys': all_keys, 'label': label, 'record': record,
        'roster': {'active': active, 'starters': [x for x in (mine.get('starters') or []) if x not in (None, '0')], 'rec': rec},
    }


# ---------------------------------------------------------------- insights
def f1(x):
    return '%.1f' % x


def insights_for(res):
    team, slots, pos_count = res['team'], res['slots'], res['pos_count']
    ws = sorted(team['weeks'], key=int)
    if not ws:
        return {'weak': ['No completed weeks yet.'], 'moves': []}
    leaks, beaters, slot_pts = [], {}, {}
    for w in ws:
        wk = team['weeks'][w]
        total, picks = optimal(wk)
        start = sum(x[3] or 0 for x in wk['s'])
        leaks.append((int(w), round(total - start, 2)))
        names = {x[1] for x in wk['s']}
        for sl, nm, pts in picks:
            if nm not in names:
                beaters[nm] = beaters.get(nm, 0) + 1
        for x in wk['s']:
            slot_pts.setdefault(x[0], []).append(x[3] or 0)
    n = len(ws)
    tot = sum(l for _, l in leaks)
    over = sum(1 for _, l in leaks if l >= 10)
    big = max(leaks, key=lambda x: x[1])
    weak = ['Total left on the bench over %d weeks: %s points, with 10 or more in %d of them.' % (n, f1(tot), over),
            'Biggest miss: Week %d, %s points.' % (big[0], f1(big[1]))]
    avg = {k: sum(v) / len(v) for k, v in slot_pts.items()}
    skill = {k: v for k, v in avg.items() if k not in ('K', 'DEF')}
    if skill:
        k = min(skill, key=skill.get)
        label = {'WRT': 'a flex slot', 'WRTQ': 'the superflex slot'}.get(k, 'the %s slot' % k)
        weak.append('The lowest-scoring starting slot is %s, averaging %s a week.' % (label, f1(skill[k])))
    if 'K' in avg or 'DEF' in avg:
        weak.append('Kicker averages %s and D/ST averages %s a week.' % (f1(avg.get('K', 0)), f1(avg.get('DEF', 0))))
    top = sorted(beaters.items(), key=lambda x: -x[1])[:3]
    for nm, c in top:
        if c >= 2:
            weak.append('%s would have been in the best possible lineup in %d of %d weeks.' % (nm, c, n))
    mv = []
    if top and top[0][1] >= 2:
        mv.append('Look at starting %s more often, or trade depth for help at the slot they keep beating.' % ', '.join(nm for nm, c in top if c >= 2))
    qb_slots = max(1, slots.count('QB') + slots.count('WRTQ'))
    te_slots = max(1, slots.count('TE'))
    for pos, n_slots in (('QB', qb_slots), ('TE', te_slots)):
        have = pos_count.get(pos, 0)
        if have >= n_slots + 3:
            mv.append('You carry %d %ss and only %d slot(s) can start one. Packaging a spare for a position of need could help.' % (have, pos, n_slots))
    if avg.get('K', 99) < 7 or avg.get('DEF', 99) < 6:
        mv.append('Stream the kicker and D/ST by matchup each week. They are the cheapest points to improve.')
    mv.append('These ideas come only from your own scoring history. Check who is on waivers and current trade values in your league before acting.')
    return {'weak': weak, 'moves': mv}


# --------------------------------------------------------------------- NFL
def nfl_state():
    return gj(SL + 'state/nfl')


_NFLV = {}


def load_nflverse(season):
    if season not in _NFLV:
        url = 'https://github.com/nflverse/nflverse-data/releases/download/stats_player/stats_player_week_%s.csv' % season
        _NFLV[season] = pd.read_csv(io.BytesIO(get(url).content))
    return _NFLV[season].copy()


def nfl_legs(state, own):
    season = state['season']
    d = load_nflverse(season)
    d = d[(d.season_type == 'REG') & d.position.isin(['QB', 'RB', 'WR', 'TE'])].copy()
    max_week = int(d.week.max())
    d['tot'] = d.rushing_yards + d.receiving_yards
    d['td'] = d.rushing_tds + d.receiving_tds
    allp = d.copy()
    d = d[(d.attempts + d.carries + d.targets) > 0]

    nxt = betting_week(state, max_week)
    sch = {}
    games = []
    fx = {'LAR': 'LA', 'WSH': 'WAS'}
    try:
        sb = gj('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=2&week=%d' % nxt)
        for e in sb.get('events', []):
            comp = e['competitions'][0]['competitors']
            home = next(c for c in comp if c['homeAway'] == 'home')['team']['abbreviation']
            away = next(c for c in comp if c['homeAway'] == 'away')['team']['abbreviation']
            home, away = fx.get(home, home), fx.get(away, away)
            games.append({'home': home, 'away': away, 'kick': e.get('date')})
            sch[home] = (away, 'vs')
            sch[away] = (home, '@')
    except Exception as ex:
        log('WARNING: NFL schedule failed (%s); matchup tags will be missing' % ex)

    SM = {'pass yds': 'passing_yards', 'pass TDs': 'passing_tds', 'rush yds': 'rushing_yards', 'rec': 'receptions',
          'rec yds': 'receiving_yards', 'rush + rec yds': 'tot', 'TD': 'td'}
    dg = allp.groupby('opponent_team').week.nunique()
    allow = {}
    for pos in ['QB', 'RB', 'WR', 'TE']:
        x = allp[allp.position == pos].groupby('opponent_team')[list(set(SM.values()))].sum()
        allow[pos] = x.div(dg, axis=0)

    def mu(pos, label, opp):
        if '+ ' not in label:
            return None
        stat = SM.get(label.split('+ ', 1)[1])
        if stat is None or opp not in allow[pos].index:
            return None
        col = allow[pos][stat]
        rk = int(col.rank(ascending=False, method='min')[opp])
        n = len(col)
        q = round(n / 4)
        return {'a': round(float(col[opp]), 1), 'avg': round(float(col.mean()), 1), 'rk': rk,
                'g': 'soft' if rk <= q else ('tough' if rk > n - q else 'mid')}

    M = {
        'QB': [('passing_yards', 'pass yds', [225, 250, 275, 300]), ('passing_tds', 'pass TDs', [2, 3]), ('rushing_yards', 'rush yds', [30, 40, 50])],
        'RB': [('rushing_yards', 'rush yds', [50, 60, 70, 80, 100]), ('receptions', 'rec', [3, 4, 5, 6]), ('tot', 'rush + rec yds', [70, 80, 100, 120]), ('td', 'TD', [1])],
        'WR': [('receptions', 'rec', [4, 5, 6, 7, 8]), ('receiving_yards', 'rec yds', [50, 60, 70, 80, 100]), ('td', 'TD', [1])],
        'TE': [('receptions', 'rec', [4, 5, 6, 7]), ('receiving_yards', 'rec yds', [40, 50, 60, 70, 80]), ('td', 'TD', [1])],
    }
    out = []
    for _, g in d.groupby('player_id'):
        g = g.sort_values('week')
        n = len(g)
        if n < 4:
            continue
        pos = g.position.iloc[-1]
        ms = []
        for col, lbl, ths in M[pos]:
            v = [int(x) for x in g[col].tolist()]
            best = None
            for t in ths:
                c = sum(x >= t for x in v)
                if c / n >= 0.8:
                    best = (t, c)
            if best:
                ms.append({'m': '%d+ %s' % (best[0], lbl), 'h': best[1], 'n': n, 'v': v})
        if not ms:
            continue
        nm = g.player_display_name.iloc[-1]
        parts = nm.split()
        key = name_key(parts[0], ' '.join(parts[1:]), pos)
        tm = g.team.iloc[-1]
        r = {'p': nm, 'pos': pos, 'tm': tm, 'ms': ms, 'own': sorted(own.get(key, [])), 'opp': None}
        if tm in sch:
            o, ha = sch[tm]
            r['opp'], r['ha'] = o, ha
            for m in ms:
                x = mu(pos, m['m'], o)
                if x:
                    m['mu'] = x
        out.append(r)
    out.sort(key=lambda r: (-sum(m['h'] == m['n'] for m in r['ms']), -len(r['ms'])))
    q = None
    try:
        import nfl_quant
        rzp = None
        try:
            import rz as RZ
            rzp = RZ.load(season, get)
            log('red zone plays:', len(rzp))
        except Exception as ex:
            log('red zone load failed:', ex)
        q = nfl_quant.run(d, nxt, gj, log, DATA, rzp)
        q['legs'] = {k: [slim(l) for l in v[:3]] for k, v in q['legs'].items()}
        q['glegs'] = [slim(l) for l in q.get('glegs', [])]
        q['tds'] = [slim(l) for l in q.get('tds', [])]
        for r in out:
            ls = q['legs'].get(r['p'])
            if ls:
                r['q'] = ls[:2]
    except Exception as ex:
        import traceback
        traceback.print_exc()
        log('NFL quant failed:', ex)
    return {'rows': out, 'week': max_week, 'next': nxt, 'games': games, 'q': q}


def betting_week(state, max_week):
    """The NFL week that still has games left to bet: ESPN's current week if any of its games has not kicked off."""
    try:
        sb = gj('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard')
        wk = int((sb.get('week') or {}).get('number') or 0)
        now = dt.datetime.now(dt.timezone.utc)
        left = [e for e in sb.get('events', []) if dt.datetime.fromisoformat(e['date'].replace('Z', '+00:00')) > now]
        if wk and left:
            return wk
        if wk:
            return wk + 1
    except Exception as ex:
        log('NFL week lookup failed:', ex)
    return max(int(state['week']), max_week + 1)


KEEP = ('p pos tm opp ha m stat prob model mkt odds est be edge ev kelly fair take status why flag proj lo hi line lopen '
        'mf dfac efac da b2b h n kick gid note msrc inj min share g sc sport kind event side playto lupd imp mine plus mx news tmo drk dn mxadj love rzd rzs').split()


def slim(l):
    return {k: l[k] for k in KEEP if k in l and l[k] is not None}


# ----------------------------------------------------------------- college
CFB = 'https://site.api.espn.com/apis/site/v2/sports/football/college-football/'
CONF = {'1': 'ACC', '4': 'Big 12', '5': 'Big Ten', '8': 'SEC'}


def toint(x):
    try:
        return int(float(x))
    except Exception:
        return 0


def college(state):
    today = dt.datetime.now(ET).date()
    season = int(state['season'])
    start = dt.date(season, 8, 22)
    days = []
    d = start
    while d <= today + dt.timedelta(days=7):
        if d.weekday() in (2, 3, 4, 5, 6):  # Wed to Sun
            days.append(d)
        d += dt.timedelta(days=1)

    def board(day):
        try:
            return day, gj(CFB + 'scoreboard?groups=80&dates=%s&limit=400' % day.strftime('%Y%m%d'))
        except Exception:
            return day, {'events': []}

    tc, done, upcoming = {}, {}, []
    with ThreadPoolExecutor(8) as ex:
        boards = list(ex.map(board, days))
    for day, j in boards:
        for e in j.get('events', []):
            comp = e['competitions'][0]['competitors']
            for c in comp:
                cid = str(c['team'].get('conferenceId'))
                if cid in CONF:
                    tc[str(c['team']['id'])] = CONF[cid]
            if e['status']['type']['completed']:
                done[e['id']] = day
            elif day >= today:
                home = next(c for c in comp if c['homeAway'] == 'home')['team']
                away = next(c for c in comp if c['homeAway'] == 'away')['team']
                upcoming.append((day, str(home['id']), str(away['id']), home['shortDisplayName'], away['shortDisplayName'], e.get('date')))

    def summary(eid):
        try:
            return eid, gj(CFB + 'summary?event=%s' % eid)
        except Exception:
            return eid, None

    with ThreadPoolExecutor(8) as ex:
        sums = list(ex.map(summary, list(done)))

    games = []
    for eid, s in sums:
        if not s:
            continue
        pl = (s.get('boxscore') or {}).get('players') or []
        if len(pl) < 2 or not any(str(p['team']['id']) in tc for p in pl):
            continue
        sides = []
        for p in pl:
            side = {'tid': str(p['team']['id']), 'tn': p['team'].get('shortDisplayName'), 'pl': {}, 'py': 0, 'ry': 0, 'ptd': 0}
            for c in p.get('statistics', []):
                if c.get('name') not in ('passing', 'rushing', 'receiving'):
                    continue
                for a in c.get('athletes', []):
                    ath = a['athlete']
                    o = side['pl'].setdefault(str(ath['id']), {'nm': ath.get('displayName'), 'pa': 0, 'py': 0, 'ptd': 0, 'car': 0, 'ry': 0, 'rtd': 0, 'rec': 0, 'cy': 0, 'ctd': 0})
                    v = a.get('stats') or []
                    if c['name'] == 'passing' and len(v) >= 4:
                        o['pa'] = toint(str(v[0]).split('/')[-1]); o['py'] = toint(v[1]); o['ptd'] = toint(v[3])
                        side['py'] += o['py']; side['ptd'] += o['ptd']
                    elif c['name'] == 'rushing' and len(v) >= 4:
                        o['car'] = toint(v[0]); o['ry'] = toint(v[1]); o['rtd'] = toint(v[3])
                        side['ry'] += o['ry']
                    elif c['name'] == 'receiving' and len(v) >= 4:
                        o['rec'] = toint(v[0]); o['cy'] = toint(v[1]); o['ctd'] = toint(v[3])
            sides.append(side)
        games.append({'id': eid, 'd': done[eid], 'sides': sides})
    games.sort(key=lambda g: (g['d'], g['id']))

    tg, P, al = {}, {}, {}
    for g in games:
        for i, side in enumerate(g['sides'][:2]):
            if side['tid'] not in tc:
                continue
            opp = g['sides'][1 - i]
            tg.setdefault(side['tid'], []).append(g['id'])
            x = al.setdefault(side['tid'], {'n': 0, 'py': 0, 'ry': 0, 'ptd': 0, 'tn': side['tn']})
            x['n'] += 1; x['py'] += opp['py']; x['ry'] += opp['ry']; x['ptd'] += opp['ptd']
            for pid, o in side['pl'].items():
                k = (side['tid'], pid)
                P.setdefault(k, {'nm': o['nm'], 'tid': side['tid'], 'tn': side['tn'], 'g': {}})['g'][g['id']] = o

    # defence ranks among Power 5 teams
    teams = list(al)
    rank = {}
    for f in ('py', 'ry', 'ptd'):
        order = sorted(teams, key=lambda t: -(al[t][f] / al[t]['n']))
        for i, t in enumerate(order):
            rank[(t, f)] = i + 1
    N = len(teams)
    q = round(N / 4)

    nxt = {}
    for day, h, a, hn, an, kk in sorted(upcoming, key=lambda x: x[0]):
        nxt.setdefault(h, (an, a, 'vs', kk))
        nxt.setdefault(a, (hn, h, '@', kk))

    MS = [('py', 'pass yds', [250, 300, 350], 'Q'), ('ptd', 'pass TDs', [2, 3], 'Q'), ('ry', 'rush yds', [50, 75, 100], 'R'),
          ('rec', 'rec', [4, 5, 6, 7], 'W'), ('cy', 'rec yds', [50, 75, 100], 'W'),
          ('tot', 'rush + rec yds', [75, 100, 125], 'R'), ('td', 'TD', [1], 'R')]
    out = []
    for (tid, pid), p in P.items():
        gl = tg[tid]
        n = len(gl)
        if n < 5:
            continue
        arr = [p['g'].get(g, {}) for g in gl]
        sm = lambda f: sum(x.get(f, 0) for x in arr)
        pos = 'QB' if sm('pa') >= 20 else ('RB' if sm('car') >= sm('rec') else 'WR/TE')
        ms = []
        for f, lbl, ths, kind in MS:
            if (kind == 'Q' and pos != 'QB') or (kind == 'W' and pos == 'QB') or (f == 'tot' and pos != 'RB') \
                    or (f == 'td' and pos == 'QB') or (f == 'ry' and pos == 'WR/TE'):
                continue
            if f == 'tot':
                v = [x.get('ry', 0) + x.get('cy', 0) for x in arr]
            elif f == 'td':
                v = [x.get('rtd', 0) + x.get('ctd', 0) for x in arr]
            else:
                v = [x.get(f, 0) for x in arr]
            best = None
            for t in ths:
                c = sum(1 for x in v if x >= t)
                if c / n >= 0.8:
                    best = (t, c)
            if best:
                ms.append({'m': '%d+ %s' % (best[0], lbl), 'h': best[1], 'n': n, 'v': v})
        if not ms:
            continue
        r = {'p': p['nm'], 'pos': pos, 'tm': p['tn'], 'cf': tc[tid], 'ms': ms, 'opp': None}
        if tid in nxt:
            opn, oid, ha, kk = nxt[tid]
            r['opp'], r['ha'], r['kick'] = opn, ha, kk
            if oid in al:
                o = al[oid]
                for m in ms:
                    lab = m['m'].split('+ ', 1)[1]
                    if lab in ('pass yds', 'rec', 'rec yds'):
                        rk, txt = rank[(oid, 'py')], 'allows %d pass yds/g' % round(o['py'] / o['n'])
                    elif lab == 'pass TDs':
                        rk, txt = rank[(oid, 'ptd')], 'allows pass TDs'
                    elif lab == 'rush yds':
                        rk, txt = rank[(oid, 'ry')], 'allows %d rush yds/g' % round(o['ry'] / o['n'])
                    else:
                        rk = round((rank[(oid, 'py')] + rank[(oid, 'ry')]) / 2)
                        txt = 'allows %d pass, %d rush yds/g' % (round(o['py'] / o['n']), round(o['ry'] / o['n']))
                    m['mu'] = {'rk': rk, 't': txt, 'g': 'soft' if rk <= q else ('tough' if rk > N - q else 'mid')}
        out.append(r)
    out.sort(key=lambda r: (-sum(m['h'] == m['n'] for m in r['ms']), -len(r['ms'])))
    last = max((g['d'] for g in games), default=today)
    return {'rows': out, 'through': last.strftime('%b ') + str(last.day), 'teams': N}


# ------------------------------------------------------------------- build
OUT_STATUS = {'Out', 'IR', 'PUP', 'Sus', 'Suspended', 'NA', 'COV'}
FX = {'LAR': 'LA', 'WSH': 'WAS', 'JAC': 'JAX'}


def start_context(state):
    """Upcoming week, opponents, matchup ranks and Sleeper projections (all best effort)."""
    season = int(state['season'])
    d = load_nflverse(season)
    d = d[(d.season_type == 'REG') & d.position.isin(['QB', 'RB', 'WR', 'TE'])]
    max_week = int(d.week.max()) if len(d) else 0
    nxt = max(int(state['week']), max_week + 1)
    ctx = {'week': nxt, 'opp': {}, 'rank': {}, 'proj': {}, 'sched': False}
    try:
        sb = gj('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=2&week=%d' % nxt)
        for e in sb.get('events', []):
            cs = e['competitions'][0]['competitors']
            t = [FX.get(c['team']['abbreviation'], c['team']['abbreviation']) for c in cs]
            if len(t) == 2:
                ctx['opp'][t[0]], ctx['opp'][t[1]] = t[1], t[0]
        ctx['sched'] = bool(ctx['opp'])
    except Exception as ex:
        log('start/sit schedule unavailable:', ex)
    try:
        g = d.groupby(['position', 'opponent_team', 'week']).fantasy_points_ppr.sum().reset_index()
        g = g.groupby(['position', 'opponent_team']).fantasy_points_ppr.mean()
        for pos in ['QB', 'RB', 'WR', 'TE']:
            ser = g[pos].sort_values(ascending=False)  # most points allowed first = softest
            ctx['rank'][pos] = {FX.get(t, t): i + 1 for i, t in enumerate(ser.index)}
    except Exception as ex:
        log('start/sit matchup ranks unavailable:', ex)
    try:
        url = SLP + 'projections/nfl/%s/%d?season_type=regular&position[]=QB&position[]=RB&position[]=WR&position[]=TE&position[]=K&position[]=DEF' % (season, nxt)
        for row in gj(url):
            st = row.get('stats') or {}
            if st:
                ctx['proj'][str(row['player_id'])] = st
    except Exception as ex:
        log('start/sit projections unavailable:', ex)
    return ctx


def start_sit(res, players, ctx):
    ro = res['roster']
    rec = ro['rec']
    key = 'pts_ppr' if rec >= 1 else 'pts_half_ppr' if rec >= 0.5 else 'pts_std'
    recent = {}
    for w in sorted(res['team']['weeks'], key=int):
        wk = res['team']['weeks'][w]
        for x in wk['s']:
            recent.setdefault((x[1], x[2]), []).append(x[3])
        for x in wk['b']:
            recent.setdefault((x[0], x[1]), []).append(x[2])
    cands = {}
    for pid in ro['active']:
        p = players.p.get(pid) or {}
        nm, pos = players.info(pid)
        if pos not in ELIG['WRTQ'] + ['K', 'DEF']:
            continue
        team = FX.get(p.get('team') or (pid if pos == 'DEF' else ''), p.get('team') or (pid if pos == 'DEF' else ''))
        inj = p.get('injury_status') or ''
        opp = ctx['opp'].get(team)
        bye = ctx['sched'] and team and opp is None
        st = ctx['proj'].get(pid) or {}
        if key in st:
            base, src = float(st[key]), 'proj'
        else:
            h = (recent.get((nm, pos)) or [])[-3:]
            base, src = (sum(h) / len(h) if h else 0.0), 'avg'
        adj, tag = base, ''
        rk = (ctx['rank'].get(pos) or {}).get(opp)
        if rk and pos in ('QB', 'RB', 'WR', 'TE'):
            if rk <= 8:
                adj, tag = base * 1.05, 'soft'
            elif rk >= 25:
                adj, tag = base * 0.95, 'tough'
        flag = ''
        if bye:
            adj, flag = 0.0, 'bye'
        elif inj in OUT_STATUS:
            adj, flag = 0.0, inj
        elif inj in ('Doubtful',):
            adj, flag = adj * 0.4, 'Doubtful'
        elif inj == 'Questionable':
            adj, flag = adj * 0.9, 'Questionable'
        cands[pid] = {'pid': pid, 'name': nm, 'pos': pos, 'score': adj, 'proj': round(base, 1), 'src': src,
                      'opp': opp or ('BYE' if bye else ''), 'tag': tag, 'flag': flag}
    used, lineup = set(), []
    for sl in ['QB', 'RB', 'WR', 'TE', 'K', 'DEF', 'WRT', 'WRTQ']:
        for _ in [x for x in res['slots'] if x == sl]:
            best = None
            for pid, c in cands.items():
                if pid in used or c['pos'] not in ELIG[sl]:
                    continue
                if best is None or c['score'] > cands[best]['score']:
                    best = pid
            if best:
                used.add(best)
                lineup.append((sl, cands[best]))
    cur = set(ro['starters'])
    rows = [[sl, c['name'], c['pos'], c['proj'], round(c['score'], 1), c['opp'], c['tag'], c['flag'], 'in' if c['pid'] not in cur else ''] for sl, c in lineup]
    changes = []
    ins = [c for _, c in lineup if c['pid'] not in cur]
    outs = [cands[p] for p in cur if p in cands and p not in used]
    for i in sorted(ins, key=lambda c: -c['score']):
        match = next((o for o in sorted(outs, key=lambda o: o['score']) if o['pos'] == i['pos']), None) or \
            (min(outs, key=lambda o: o['score']) if outs else None)
        if not match:
            continue
        outs.remove(match)
        if i['score'] - match['score'] <= 0.05:
            continue
        why = ('%s is %s' % (match['name'], match['flag'] if match['flag'] != 'bye' else 'on a bye')) if match['flag'] else \
            ('%s projects %.1f vs %.1f' % (i['name'], i['score'], match['score']))
        changes.append({'start': i['name'], 'sit': match['name'], 'gain': round(i['score'] - match['score'], 1), 'why': why})
    # close calls: best bench player vs the weakest starter who could be replaced by him
    bench = []
    for pid, c in sorted(cands.items(), key=lambda kv: -kv[1]['score']):
        if pid in used:
            continue
        sl_scores = [x[1]['score'] for x in lineup if x[1]['pos'] == c['pos'] or (x[0] in ('WRT', 'WRTQ') and c['pos'] in ELIG[x[0]])]
        low = min(sl_scores) if sl_scores else None
        close = low is not None and low - c['score'] <= 1.5
        bench.append([c['name'], c['pos'], c['proj'], round(c['score'], 1), c['flag'] or ('close call' if close else '')])
    warn = [x[1] + ' (' + x[7] + ')' for x in rows if x[7]]
    return {'week': ctx['week'], 'lineup': rows, 'changes': changes, 'bench': bench[:8], 'warn': warn,
            'source': 'Sleeper projections' if any(c['src'] == 'proj' for c in cands.values()) else 'recent average'}


def slot_name(kick):
    """Slate label for a kickoff time (ET), or None for odd windows."""
    t = dt.datetime.fromisoformat(kick.replace('Z', '+00:00')).astimezone(ET)
    day, hr = t.strftime('%A'), t.hour + t.minute / 60
    if hr >= 19.5:
        return day + ' Night', True
    if day == 'Sunday':
        return ('Sunday 1 PM slate' if hr < 15.5 else 'Sunday 4 PM slate'), False
    return None, False


def leg_pick(r):
    best = None
    for m in r['ms']:
        if m['h'] / m['n'] < 0.8:
            continue
        g = (m.get('mu') or {}).get('g', 'mid')
        if g == 'tough':
            continue
        rk = (m.get('mu') or {}).get('rk', 40)
        sc = m['h'] / m['n'] + (0.15 if g == 'soft' else 0) + (40 - min(rk, 40)) / 400 + (0.02 if m['n'] >= 6 else 0)
        if not best or sc > best[0]:
            best = (sc, m, g)
    if not best:
        return None
    sc, m, g = best
    return {'sc': sc, 'p': r['p'], 'tm': r['tm'], 'opp': r['opp'], 'ha': r.get('ha', ''), 'm': m['m'], 'h': m['h'], 'n': m['n'], 'g': g}


def make_parlays(nfl):
    if not nfl or not nfl.get('games'):
        return []
    legs = {}
    for r in nfl['rows']:
        if r.get('opp'):
            p = leg_pick(r)
            if p:
                legs.setdefault(r['tm'], []).append(p)
    for v in legs.values():
        v.sort(key=lambda x: -x['sc'])
    by_slot = {}
    out = []
    for g in nfl['games']:
        if not g.get('kick'):
            continue
        name, prime = slot_name(g['kick'])
        if not name:
            continue
        pool = sorted(legs.get(g['home'], [])[:3] + legs.get(g['away'], [])[:3], key=lambda x: -x['sc'])
        pick, cnt = [], {}
        for x in pool:
            if cnt.get(x['tm'], 0) >= 2 or len(pick) >= 3:
                continue
            cnt[x['tm']] = cnt.get(x['tm'], 0) + 1
            pick.append(x)
        by_slot.setdefault(name, []).append((g, pool[0] if pool else None))
        if prime:
            out.append({'id': '%s-%s@%s' % (nfl['next'], g['away'], g['home']), 'kind': 'game', 'title': '%s: %s at %s' % (name, g['away'], g['home']),
                        'kick': g['kick'], 'legs': pick if len(pick) >= 2 else []})
    for name, items in by_slot.items():
        if not name.startswith('Sunday') or 'Night' in name:
            continue
        top = sorted([b for _, b in items if b], key=lambda x: -x['sc'])[:4]
        kick = min(g['kick'] for g, _ in items)
        out.append({'id': '%s-%s' % (nfl['next'], name), 'kind': 'slate', 'title': name + ' (one leg per game)', 'kick': kick, 'legs': top if len(top) >= 2 else []})
    out.sort(key=lambda x: x['kick'])
    for x in out:
        for l in x['legs']:
            l.pop('sc', None)
    return out


STAT_COL = {'pass yds': 'passing_yards', 'pass TDs': 'passing_tds', 'rush yds': 'rushing_yards', 'rec': 'receptions',
            'rec yds': 'receiving_yards', 'rush + rec yds': 'tot', 'TD': 'td'}
# The Odds API market for each milestone type
ODDS_MKT = {'pass yds': 'player_pass_yds', 'pass TDs': 'player_pass_tds', 'rush yds': 'player_rush_yds', 'rec': 'player_receptions',
            'rec yds': 'player_reception_yds', 'rush + rec yds': 'player_rush_reception_yds', 'TD': 'player_anytime_td'}


def parse_leg(m):
    th, label = m.split('+ ', 1)
    return int(th), label


def model_prob(l):
    """Hit rate shrunk toward the middle (add one hit and one miss), nudged 4 points for a soft or tough matchup."""
    p = (l['h'] + 1.0) / (l['n'] + 2.0)
    p += {'soft': 0.04, 'tough': -0.04}.get(l['g'], 0)
    return round(min(0.95, max(0.05, p)), 3)


def implied(odds):
    return round(100.0 / (odds + 100.0) if odds > 0 else -odds / (-odds + 100.0), 3)


def fetch_lines(parlays):
    """{(player lower, market text): {'odds','book','point'}} from data/lines.json plus The Odds API when ODDS_API_KEY is set."""
    out = {}
    try:
        for r in json.load(open(os.path.join(DATA, 'lines.json'))):
            out[(r['p'].lower(), r['m'])] = {'odds': int(r['odds']), 'book': r.get('book', 'manual'), 'point': r.get('point')}
    except Exception:
        pass
    key = os.environ.get('ODDS_API_KEY')
    if not key:
        return out
    now = dt.datetime.now(dt.timezone.utc)
    soon = [x for x in parlays if x['legs'] and dt.timedelta(0) < dt.datetime.fromisoformat(x['kick'].replace('Z', '+00:00')) - now <= dt.timedelta(hours=26)]
    if not soon:
        return out
    base = 'https://api.the-odds-api.com/v4/sports/americanfootball_nfl/'
    try:
        events = gj(base + 'events?apiKey=%s' % key)
    except Exception as ex:
        log('odds events failed:', ex)
        return out
    legs = [l for x in soon for l in x['legs']]
    teams = {l['tm'] for l in legs} | {l['opp'] for l in legs}
    for ev in events:
        kick = dt.datetime.fromisoformat(ev['commence_time'].replace('Z', '+00:00'))
        if not (dt.timedelta(0) < kick - now <= dt.timedelta(hours=26)):
            continue
        mk = sorted({ODDS_MKT[parse_leg(l['m'])[1]] for l in legs})
        try:
            data = gj(base + 'events/%s/odds?apiKey=%s&regions=us&markets=%s&oddsFormat=american' % (ev['id'], key, ','.join(mk)))
        except Exception as ex:
            log('odds failed for event', ev.get('id'), ex)
            continue
        inv = {v: k for k, v in ODDS_MKT.items()}
        for b in data.get('bookmakers', []):
            for mkt in b.get('markets', []):
                label = inv.get(mkt['key'])
                for o in mkt.get('outcomes', []):
                    who = (o.get('description') or '').lower()
                    for l in legs:
                        th, lab = parse_leg(l['m'])
                        if lab != label or l['p'].lower() != who:
                            continue
                        if label == 'TD':
                            if o.get('name') != 'Yes':
                                continue
                            pt = 0.5
                        else:
                            if o.get('name') != 'Over':
                                continue
                            pt = o.get('point')
                        # keep the best price among books for the line closest to our milestone
                        want = th - 0.5
                        k = (who, l['m'])
                        cand = {'odds': int(o['price']), 'book': b['title'], 'point': pt}
                        cur = out.get(k)
                        d_new, d_cur = abs((pt or 0) - want), abs(((cur or {}).get('point') or 0) - want) if cur else 9e9
                        if cur is None or d_new < d_cur or (d_new == d_cur and cand['odds'] > cur['odds']):
                            out[k] = cand
    return out


def grade_legs(nfl_state_week, season):
    """Grade stored picks from finished weeks against nflverse; return record summary."""
    pp = os.path.join(DATA, 'picks.json')
    try:
        picks = json.load(open(pp))
    except Exception:
        picks = []
    try:
        d = load_nflverse(season)
        d = d[d.season_type == 'REG'].copy()
        d['tot'] = d.rushing_yards + d.receiving_yards
        d['td'] = d.rushing_tds + d.receiving_tds
        for x in picks:
            if x.get('res') is not None:
                continue
            row = d[(d.week == x['week']) & (d.player_display_name == x['p'])]
            if row.empty:
                continue
            th, lab = parse_leg(x['m'])
            x['res'] = int(float(row[STAT_COL[lab]].iloc[0]) >= th)
        json.dump(picks, open(pp, 'w'), separators=(',', ':'))
    except Exception as ex:
        log('grading skipped:', ex)
    done = [x for x in picks if x.get('res') is not None]
    lined = [x for x in done if x.get('odds') is not None]
    return {'n': len(done), 'hit': sum(x['res'] for x in done), 'exp': round(sum(x['prob'] for x in done), 1),
            'pending': len(picks) - len(done), 'lined': len(lined)}


def attach_lines(parlays, week):
    lines = fetch_lines(parlays)
    hp = os.path.join(DATA, 'line_history.json')
    try:
        hist = json.load(open(hp))
    except Exception:
        hist = {}
    pp = os.path.join(DATA, 'picks.json')
    try:
        picks = json.load(open(pp))
    except Exception:
        picks = []
    have = {(x['week'], x['p'], x['m']) for x in picks}
    stamp = dt.datetime.now(ET).strftime('%b %d %I:%M %p')
    try:
        notes = json.load(open(os.path.join(DATA, 'research.json')))
    except Exception:
        notes = {}
    for x in parlays:
        for l in x['legs']:
            l['prob'] = model_prob(l)
            if notes.get(l['p'] + '|' + l['m']):
                l['note'] = notes[l['p'] + '|' + l['m']]
            ln = lines.get((l['p'].lower(), l['m']))
            if ln:
                imp = implied(ln['odds'])
                edge = round(l['prob'] - imp, 3)
                l.update({'odds': ln['odds'], 'book': ln['book'], 'imp': imp, 'edge': edge,
                          'pt': ln.get('point'), 'v': 'value' if edge >= 0.05 else ('poor' if edge <= -0.05 else 'fair')})
                h = hist.setdefault(l['p'] + '|' + l['m'], [])
                if not h or h[-1][1] != ln['odds']:
                    h.append([stamp, ln['odds']])
                l['hist'] = h[-6:]
            k = (week, l['p'], l['m'])
            if k not in have:
                picks.append({'week': week, 'p': l['p'], 'm': l['m'], 'prob': l['prob'], 'odds': l.get('odds'), 'res': None})
                have.add(k)
            else:
                for q in picks:
                    if (q['week'], q['p'], q['m']) == k and q.get('odds') is None and l.get('odds') is not None:
                        q['odds'] = l['odds']
    json.dump(hist, open(hp, 'w'), separators=(',', ':'))
    json.dump(picks, open(pp, 'w'), separators=(',', ':'))
    return bool(lines)


def cfb_slot(kick):
    t = dt.datetime.fromisoformat(kick.replace('Z', '+00:00')).astimezone(ET)
    hr = t.hour + t.minute / 60
    if t.strftime('%A') == 'Friday':
        return 'Friday Night'
    if t.strftime('%A') != 'Saturday':
        return None
    return 'Saturday noon' if hr < 14 else ('Saturday afternoon' if hr < 19 else 'Saturday night')


def make_college_parlays(cfb):
    if not cfb or not cfb.get('rows'):
        return []
    by = {}
    for r in cfb['rows']:
        if not r.get('opp') or not r.get('kick'):
            continue
        slot = cfb_slot(r['kick'])
        p = leg_pick(r)
        if not slot or not p:
            continue
        p['gk'] = ' vs '.join(sorted([r['tm'], r['opp']]))
        day = dt.datetime.fromisoformat(r['kick'].replace('Z', '+00:00')).astimezone(ET).strftime('%m%d')
        by.setdefault((day, slot), {'kick': r['kick'], 'legs': []})
        by[(day, slot)]['kick'] = min(by[(day, slot)]['kick'], r['kick'])
        by[(day, slot)]['legs'].append(p)
    out = []
    for (day, slot), v in by.items():
        best = {}
        for p in sorted(v['legs'], key=lambda x: -x['sc']):
            best.setdefault(p['gk'], p)
        top = sorted(best.values(), key=lambda x: -x['sc'])[:4]
        legs = []
        for p in top:
            p.pop('sc', None); p.pop('gk', None)
            legs.append(p)
        out.append({'id': 'cfb-%s-%s' % (day, slot), 'kind': 'slate', 'sport': 'cfb', 'title': ('College %s slate (one leg per game)' % slot) if slot != 'Friday Night' else 'College Friday night slate',
                    'kick': v['kick'], 'legs': legs if len(legs) >= 2 else []})
    out.sort(key=lambda x: x['kick'])
    return out


def board_for(q, sport):
    """Picks, check-why, pass and high-probability alt lists for one sport."""
    if not q:
        return {'picks': [], 'check': [], 'pass': [], 'alts': [], 'games': [], 'bt': None, 'pbt': None}
    if isinstance(q.get('legs'), dict):
        legs = [l for ls in q['legs'].values() for l in ls]
    else:
        legs = list(q.get('legs') or [])
    gl = list(q.get('glegs') or [])
    one = {}
    for l in sorted(legs, key=lambda l: -l['sc']):
        one.setdefault(l['p'], l)
    best = list(one.values())
    picks = [l for l in best if l.get('status') == 'pick' and not l.get('flag')]
    check = [l for l in best if l.get('status') == 'check' or (l.get('status') == 'pick' and l.get('flag'))]
    near = sorted([l for l in best if l.get('status') == 'pass' and l.get('edge') is not None], key=lambda l: -l['edge'])
    alts = sorted([l for l in legs if l.get('status') in ('alt', 'noprice') and l.get('prob', 0) >= 0.7], key=lambda l: -l['prob'])
    alts_one = {}
    for l in alts:
        alts_one.setdefault(l['p'], l)
    games = sorted(gl, key=lambda l: (l.get('kick') or '', -l['sc']))
    return {'picks': picks[:20] + [l for l in gl if l.get('status') == 'pick'], 'check': check[:10] + [l for l in gl if l.get('status') == 'check'],
            'pass': near[:10], 'alts': list(alts_one.values())[:12], 'games': games,
            'bt': q.get('bt') or q.get('fit'), 'pbt': q.get('pbt') or q.get('mbt'), 'n': len(best)}


def record_picks(tickets, board, nfl, state):
    """Save every pick once; grade finished ones against box scores; report the record."""
    pp = os.path.join(DATA, 'picks2.json')
    try:
        picks = json.load(open(pp))
    except Exception:
        picks = []
    have = {(x['sport'], x['p'], x['m'], x.get('gid')) for x in picks}
    for sp, b in board.items():
        for l in b.get('picks', []):
            k = (sp, l['p'], l['m'], l.get('gid'))
            if k in have or l.get('odds') is None:
                continue
            picks.append({'sport': sp, 'p': l['p'], 'm': l['m'], 'stat': l.get('stat'), 'line': l.get('line'), 'side': l.get('side'),
                          'gid': l.get('gid'), 'tm': l.get('tm'), 'kick': l.get('kick'), 'prob': l['prob'], 'odds': l['odds'],
                          'edge': l.get('edge'), 'est': l.get('est', False), 'res': None})
            have.add(k)
    # grade
    nba_box = espn_load(os.path.join(DATA, 'nba_box.json'), {'games': {}})['games']
    games_nfl = espn_load(os.path.join(DATA, 'nfl_games_%s.json' % state['season']), {})
    ufc_hist = espn_load(os.path.join(DATA, 'ufc_hist.json'), {})
    ufc_by = {f['cid']: f for y in ufc_hist.values() for f in y}
    nflv = None
    for x in picks:
        if x.get('res') is not None:
            continue
        try:
            x['res'] = grade_one(x, nba_box, games_nfl, ufc_by, lambda: nflv_rows(state))
        except Exception:
            pass
    json.dump(picks, open(pp, 'w'), separators=(',', ':'))
    done = [x for x in picks if x.get('res') in (0, 1)]
    out = {'n': len(done), 'hit': sum(x['res'] for x in done), 'exp': round(sum(x['prob'] for x in done), 1),
           'units': round(sum(payout_of(x['odds']) if x['res'] else -1 for x in done), 2),
           'pending': sum(1 for x in picks if x.get('res') is None)}
    out['by'] = {}
    for sp in ('nfl', 'nba', 'ufc'):
        d = [x for x in done if x['sport'] == sp]
        if d:
            out['by'][sp] = {'n': len(d), 'hit': sum(x['res'] for x in d), 'units': round(sum(payout_of(x['odds']) if x['res'] else -1 for x in d), 2)}
    return out


def singles_index():
    """sport|player|market|game -> 1 won, 0 lost, 2 void, for singles approved on the page."""
    picks = espn_load(os.path.join(DATA, 'picks2.json'), [])
    return {'%s|%s|%s|%s' % (x['sport'], x['p'], x['m'], x.get('gid') or ''): x['res'] for x in picks if x.get('res') in (0, 1, 2)}


def payout_of(a):
    a = float(a)
    return a / 100.0 if a > 0 else 100.0 / -a


def espn_load(p, default):
    try:
        return json.load(open(p))
    except Exception:
        return default


_NFLV_ROWS = {}


def nflv_rows(state):
    if 'd' not in _NFLV_ROWS:
        d = load_nflverse(state['season'])
        d = d[d.season_type == 'REG'].copy()
        d['tot'] = d.rushing_yards + d.receiving_yards
        d['td'] = d.rushing_tds + d.receiving_tds
        _NFLV_ROWS['d'] = d
    return _NFLV_ROWS['d']


NFL_COL = {'rec': 'receptions', 'rec yds': 'receiving_yards', 'rush yds': 'rushing_yards', 'pass yds': 'passing_yards',
           'pass TDs': 'passing_tds', 'rush + rec yds': 'tot', 'TD': 'td'}
NBA_COL = {'pts': 5, 'reb': 6, 'ast': 7, '3pm': 8}


def _hit(m, v):
    mm = re.match(r'(\d+)\+ ', m)
    if mm:
        return int(v >= int(mm.group(1)))
    mm = re.match(r'(Over|Under) ([\d.]+) ', m)
    if mm:
        L = float(mm.group(2))
        if v == L:
            return 2  # push
        return int(v > L) if mm.group(1) == 'Over' else int(v < L)
    if m == 'Anytime TD':
        return int(v >= 1)
    return None


NFL_BOX = {'rec': [('receiving', 'REC')], 'rec yds': [('receiving', 'YDS')], 'rush yds': [('rushing', 'YDS')],
           'pass yds': [('passing', 'YDS')], 'pass TDs': [('passing', 'TD')],
           'rush + rec yds': [('rushing', 'YDS'), ('receiving', 'YDS')], 'TD': [('rushing', 'TD'), ('receiving', 'TD')]}
_ESPN_BOX = {}


def espn_nfl_box(gid):
    """{player: {group: {label: value}}} from ESPN's box score, or None while the game is not final."""
    if gid not in _ESPN_BOX:
        s = gj('https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event=%s' % gid)
        comp = s['header']['competitions'][0]
        if not comp['status']['type'].get('completed'):
            _ESPN_BOX[gid] = None
        else:
            out = {}
            for t in (s.get('boxscore') or {}).get('players', []):
                for g in t.get('statistics', []):
                    for a in g.get('athletes', []):
                        out.setdefault(a['athlete']['displayName'], {})[g['name']] = dict(zip(g.get('labels', []), a.get('stats', [])))
            _ESPN_BOX[gid] = out
    return _ESPN_BOX[gid]


def nfl_leg_value(leg):
    """The player's actual number for this leg, from ESPN's box score. None = not final; 'dnp' = did not play."""
    box = espn_nfl_box(leg['gid'])
    if box is None:
        return None
    pl = box.get(leg['p'])
    if not pl:
        return 'dnp'
    v = 0.0
    for grp, lab in NFL_BOX.get(leg.get('stat'), []):
        try:
            v += float(str((pl.get(grp) or {}).get(lab, 0)).replace(',', ''))
        except Exception:
            pass
    return v


_ESPN_SCORES = {}


def final_score(sport, gid):
    """(home team, home score, away team, away score) once final, else None."""
    if sport == 'nba':
        g = espn_load(os.path.join(DATA, 'nba_box.json'), {'games': {}})['games'].get(gid)
        return (g['h'], g['hs'], g['a'], g['as']) if g else None
    if gid not in _ESPN_SCORES:
        s = gj('https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event=%s' % gid)
        comp = s['header']['competitions'][0]
        if not comp['status']['type'].get('completed'):
            return None
        h = next(c for c in comp['competitors'] if c['homeAway'] == 'home')
        a = next(c for c in comp['competitors'] if c['homeAway'] == 'away')
        fx = {'LAR': 'LA', 'WSH': 'WAS', 'JAC': 'JAX'}
        _ESPN_SCORES[gid] = (fx.get(h['team']['abbreviation'], h['team']['abbreviation']), int(float(h['score'])),
                             fx.get(a['team']['abbreviation'], a['team']['abbreviation']), int(float(a['score'])))
    return _ESPN_SCORES[gid]


NBA_IDX = {'pts': 5, 'reb': 6, 'ast': 7, '3pm': 8}
_NBA_STORE = {}


def leg_result(l, sport):
    """(actual value, 1 hit / 0 miss / 2 void) once the game is final, else None. Works for NFL and NBA
    player props, moneylines and spreads, and UFC moneylines."""
    stat = l.get('stat')
    if sport == 'ufc':
        hist = espn_load(os.path.join(DATA, 'ufc_hist.json'), {})
        f = next((f for y in hist.values() for f in y if f['cid'] == l.get('gid')), None)
        if not f or not f.get('done'):
            return None
        if f['win'] is None:
            return (None, 2)
        return (f['an'] if f['win'] == 0 else f['bn'], int((f['an'] if f['win'] == 0 else f['bn']) == l['p']))
    if stat in ('ml', 'spread'):
        sc = final_score(sport, l['gid'])
        if not sc:
            return None
        h, hs, a, as_ = sc
        mine, theirs = (hs, as_) if l.get('tm') == h else (as_, hs)
        if stat == 'ml':
            return (mine - theirs, 2 if mine == theirs else int(mine > theirs))
        d = mine - theirs + float(l['line'])
        return (mine - theirs, 2 if d == 0 else int(d > 0))
    if sport == 'nba':
        if 'g' not in _NBA_STORE:
            _NBA_STORE['g'] = espn_load(os.path.join(DATA, 'nba_box.json'), {'games': {}})['games']
        g = _NBA_STORE['g'].get(l['gid'])
        if not g:
            return None
        row = next((r for r in g['p'] if r[1] == l['p']), None)
        if not row:
            return (None, 2)
        v = row[5] + row[6] + row[7] if stat == 'pra' else row[NBA_IDX.get(stat, 5)]
        return (v, _hit(l['m'], v))
    v = nfl_leg_value(l)
    if v is None:
        return None
    if v == 'dnp':
        return (None, 2)
    return (v, _hit(l['m'], v) if l['m'] != 'Anytime TD' else int(v >= 1))


def staff_report(hist):
    """Marv's numbers: every graded ticket by the analyst who pitched it."""
    out = {}
    for k, t in hist.items():
        if k.startswith('_') or t.get('res') not in ('won', 'lost', 'void'):
            continue
        nm = staff_name(t)
        s = out.setdefault(nm, {'n': 0, 'won': 0, 'lost': 0, 'legs': 0, 'hit': 0, 'exp': 0.0, 'flat': 0.0, 'expt': 0.0, 'sport': t['sport'], 'last': ''})
        if t['res'] == 'void':
            continue
        s['n'] += 1
        if t.get('kind') == 'td' and not t.get('hit'):
            s['td'] = 1   # five singles a week: judged on touchdowns scored vs expected, not as a ticket
        elif t.get('kind') == 'value':
            s['sg'] = 1   # singles: judged on sides won vs expected and $10 flat per bet
            for l in t['legs']:
                if l.get('r') in (0, 1) and l.get('odds'):
                    o = l['odds']
                    s['flat'] += 10 * (o / 100.0 if o > 0 else 100.0 / -o) if l['r'] == 1 else -10
        else:
            s['won'] += t['res'] == 'won'
            s['lost'] += t['res'] == 'lost'
            s['expt'] += t.get('hit') or 0
        for l in t['legs']:
            if l.get('r') in (0, 1):
                s['legs'] += 1
                s['hit'] += l['r']
                s['exp'] += l.get('prob') or 0
        am = t.get('book_am')
        if am:
            s['flat'] += 10 * (am / 100.0 if am > 0 else 100.0 / -am) if t['res'] == 'won' else -10
        s['last'] = max(s['last'], t['kick'])
    for s in out.values():
        s['exp'] = round(s['exp'], 2)
        s['expt'] = round(s['expt'], 2)
        s['flat'] = round(s['flat'], 2)
    return out


TRACK_FROM = '2026-12-22T05:00'   # bot tracking restarted at midnight ET Dec 22; older tickets are in data/archive


def bot_history(hist, cap=400):
    """Every ticket each analyst has pitched since TRACK_FROM, newest first, with the legs it was graded on."""
    out = {}
    for k, t in hist.items():
        if k.startswith('_') or not t.get('legs') or (t.get('kick') or '') < TRACK_FROM:
            continue
        try:
            nm = staff_name(t)
        except Exception:
            continue
        legs = [{'p': l.get('p'), 'm': l.get('m'), 'r': l.get('r'), 'v': l.get('v'), 'o': l.get('odds'), 'pr': l.get('prob'), 'st': l.get('stat')} for l in t['legs']]
        out.setdefault(nm, []).append({'id': t['id'], 't': t.get('title', ''), 's': t.get('sport', 'nfl'), 'k': t.get('kind', ''), 'd': t.get('kick', ''),
                                       'r': t.get('res'), 'h': t.get('hit'), 'am': t.get('book_am'), 'legs': legs})
    for nm in out:
        out[nm] = sorted(out[nm], key=lambda x: x['d'], reverse=True)[:cap]
    return out


def results_index(hist):
    """Ticket id -> result and graded legs, for Farb's ledger and the page."""
    def lg(ls):
        return [{'p': l['p'], 'm': l['m'], 'v': l.get('v'), 'r': l.get('r')} for l in ls]
    return {k: {'res': t.get('res'), 'legs': lg(t['legs']), 'alt': lg([l for l in t.get('alt', []) if l.get('r') is not None])}
            for k, t in hist.items() if not k.startswith('_') and (t.get('res') or any(l.get('r') is not None for l in t['legs'] + t.get('alt', [])))}


WEEKLY = ('family', 'td')   # Pops and Teddy: long shots and singles, graded but never hung
NOSHAME = WEEKLY + ('value',)   # the value desks bet singles, so nobody hangs for one losing side


def live_tickets(tickets, hist):
    """Tickets whose games have started but are not settled stay on the floor as live, with the legs graded so far."""
    now = dt.datetime.now(dt.timezone.utc)
    cut = (now - dt.timedelta(hours=36)).isoformat()[:16]
    nowk = now.isoformat()[:16] + 'Z'
    have = {t['id']: t for t in tickets}
    for k, h in hist.items():
        if k.startswith('_') or h.get('res') or h.get('kind') == 'value' or not h.get('legs'):
            continue
        if not (cut <= h['kick'] <= nowk):
            continue
        if k in have:
            have[k]['live'] = True
            rs = {(l['p'], l['m']): l for l in h['legs']}
            for l in have[k]['legs']:
                g = rs.get((l['p'], l['m']))
                if g and g.get('r') is not None:
                    l['r'], l['v'] = g['r'], g.get('v')
            continue
        tickets.append({'id': k, 'title': h['title'], 'kind': h['kind'], 'sport': h['sport'], 'kick': h['kick'], 'live': True,
                        'hit': h.get('hit'), 'book_am': h.get('book_am'),
                        'legs': [{f: l.get(f) for f in ('p', 'm', 'stat', 'tm', 'odds', 'prob', 'r', 'v', 'kick', 'gid')} for l in h['legs']]})
    return tickets


def td_mine(nflq, wk):
    """Your own anytime TD swaps for the week (data/td_mine.json). Each of your players is snapshotted while
    he is still on the board, so he stays on Teddy's card after his game kicks off."""
    path = os.path.join(DATA, 'td_mine.json')
    store = espn_load(path, {})
    m = store.get(str(wk))
    if not m or not nflq:
        return m
    live = {l['p']: l for l in nflq.get('tds', [])}
    legs = m.setdefault('legs', {})
    for nm in m.get('in', []):
        if nm in live:
            legs[nm] = live[nm]
    with open(path, 'w') as f:
        json.dump(store, f, indent=1)
    return m


def lock_posted(tickets, pools):
    import parlays as PT
    """A bot's parlay never changes once it is posted: the first legs he pitches stay his until the game is
    over. Prices and chances on those legs refresh when the books move; the legs themselves don't. If a later
    build comes up empty for that game, the posted ticket stays up."""
    path = os.path.join(DATA, 'posted.json')
    store = espn_load(path, {})
    now = dt.datetime.now(dt.timezone.utc)
    nowk = now.strftime('%Y-%m-%dT%H:%M')
    cur = {}
    for ls in pools:
        for l in ls or []:
            cur.setdefault((l.get('p'), l.get('m')), l)
    out, seen = [], set()
    for t in tickets:
        tid = t.get('id')
        seen.add(tid)
        st = store.get(tid)
        if st and st.get('legs') and (t.get('kick') or '') > nowk:
            # a posted leg DraftKings no longer offers at that line (pulled, or the line moved) breaks the lock:
            # the bot re-picks from what is on the board now. Only when the game's board is loaded at all.
            gids = {o.get('gid') for o in st['legs']}
            board_up = any(l.get('gid') in gids for l in cur.values())
            gone = [o for o in st['legs'] if (o.get('p'), o.get('m')) not in cur]
            if board_up and gone:
                log('lock broken for', tid, '- no longer offered:', ', '.join('%s %s' % (o.get('p'), o.get('m')) for o in gone))
                st = None
                store.pop(tid, None)
        if st and st.get('legs'):
            legs = [dict(cur.get((o.get('p'), o.get('m')), o)) for o in st['legs']]
            try:
                n = dict(t)
                n.update(PT.ticket(tid, t.get('title') or st.get('title'), t.get('kind') or st.get('kind'), t.get('sport') or st.get('sport'), legs, sgp=t.get('sgp', False)))
                for k in ('napping', 'why'):
                    if not t.get('legs'):
                        n.pop(k, None)
            except Exception:
                n = dict(t, legs=legs)   # legs without a price (TD board): keep them as posted
            n['locked_at'] = st['at']
            out.append(n)
            continue
        if t.get('legs') and (t.get('kick') or '') > nowk:
            store[tid] = {'at': now.isoformat(), 'kick': t['kick'], 'title': t.get('title'), 'kind': t.get('kind'), 'sport': t.get('sport'),
                          'legs': [{k: v for k, v in l.items() if k not in ('r', 'v')} for l in t['legs']]}
            t['locked_at'] = store[tid]['at']
        out.append(t)
    cutoff = (now - dt.timedelta(days=4)).strftime('%Y-%m-%dT%H:%M')
    store = {k: v for k, v in store.items() if (v.get('kick') or '') >= cutoff}
    with open(path, 'w') as f:
        json.dump(store, f, separators=(',', ':'))
    return out


def frozen_weekly(tickets, hist):
    """Once a weekly ticket's first game kicks off, the page shows the ticket that was pitched, with results."""
    now = dt.datetime.now(dt.timezone.utc).isoformat()
    full = hist.get('_full', {})
    out = []
    for t in tickets:
        h = hist.get(t['id'])
        if t.get('kind') in WEEKLY and h and h['kick'] <= now[:16] + 'Z' and t['id'] in full:
            f = dict(full[t['id']])
            rs = {(l['p'], l['m']): l for l in h['legs']}
            f['legs'] = [dict(l, r=rs.get((l['p'], l['m']), {}).get('r'), v=rs.get((l['p'], l['m']), {}).get('v')) for l in f['legs']]
            f['frozen'] = True
            out.append(f)
        else:
            out.append(t)
    return out


JPATH = {'nfl': 'football/nfl', 'nba': 'basketball/nba', 'cfb': 'football/college-football'}


def jersey_book(sport, need_teams=()):
    """Team colors and roster jersey numbers from ESPN, cached for six days (college rosters only for teams we need)."""
    path = os.path.join(DATA, 'jerseys_%s.json' % sport)
    jb = espn_load(path, {})
    now = dt.datetime.now(dt.timezone.utc)
    fresh = jb.get('_at') and (now - dt.datetime.fromisoformat(jb['_at'])).days < 6
    base = 'https://site.api.espn.com/apis/site/v2/sports/' + JPATH[sport] + '/'
    if not fresh:
        jb = {'_at': now.isoformat(), 'teams': {}, 'num': {}, 'done': []}
        try:
            d = gj(base + 'teams?limit=1000')
            for t in d['sports'][0]['leagues'][0]['teams']:
                t = t['team']
                jb['teams'][t['abbreviation']] = {'id': t['id'], 'c1': t.get('color') or '444444', 'c2': t.get('alternateColor') or 'ffffff'}
        except Exception as ex:
            log('jersey teams failed', sport, ex)
    want = list(jb['teams']) if sport != 'cfb' else [t for t in need_teams if t in jb['teams']]
    import espn as _e
    for ab in want:
        if ab in jb['done']:
            continue
        try:
            d = gj(base + 'teams/%s/roster' % jb['teams'][ab]['id'])
            groups = d.get('athletes', [])
            items = [a for g in groups for a in (g.get('items', []) if isinstance(g, dict) and 'items' in g else [g])]
            for a in items:
                if a.get('displayName') and a.get('jersey'):
                    jb['num'][_e.norm(a['displayName'])] = [a['jersey'], ab, (a.get('position') or {}).get('abbreviation', '')]
            jb['done'].append(ab)
        except Exception as ex:
            log('roster failed', sport, ab, ex)
    try:
        json.dump(jb, open(path, 'w'), separators=(',', ':'))
    except Exception:
        pass
    return jb


def assign_jerseys(tickets, nflq, nba):
    """Every analyst has a permanent athlete persona: a real player from their sport whose name, number and team
    colors they wear, and whose name they go by. Picked once from the first pitch they bring (the team's
    quarterback in the NFL, its biggest minutes player in the NBA, the fighter in UFC), then kept; the number
    and colors refresh if the player changes teams."""
    import espn as _e
    path = os.path.join(DATA, 'personas.json')
    per = espn_load(path, {})
    books = {}
    pool = {'nfl': [l for ls in ((nflq or {}).get('legs') or {}).values() for l in ls],
            'nba': [l for ls in ((nba or {}).get('legs') or {}).values() for l in ls]}
    taken = {v.get('who') for v in per.values()}

    def book(sp, teams=()):
        if sp not in books:
            books[sp] = jersey_book(sp, teams)
        return books[sp]

    def last(nm):
        ws = [w for w in (nm or '').replace('.', '').split() if w.upper() not in ('II', 'III', 'IV', 'JR', 'SR', 'V')]
        return (ws[-1] if ws else (nm or 'PAL')).upper()

    def colors(sp, team):
        jb = book(sp)
        tc = jb.get('teams', {}).get(team or '', {}) or jb.get('teams', {}).get({'WAS': 'WSH', 'LA': 'LAR'}.get(team or '', ''), {})
        return '#' + tc.get('c1', '3a3f44'), '#' + tc.get('c2', 'ffffff')

    for t in tickets:
        sp = t.get('sport', 'nfl')
        sid = staff_name(t)
        legs = t.get('legs') or []
        if sid not in per and legs:
            if sp == 'ufc':
                nm = legs[0]['p']
                per[sid] = {'who': nm, 'sp': 'ufc', 'num': '', 'tm': '', 'c1': '#1b1b1f', 'c2': '#d4262c'}
            elif sp in ('nfl', 'nba'):
                teams = []
                for l in legs:
                    tm = l.get('tm') or (l.get('p') if l.get('stat') in ('ml', 'spread') else None)
                    if tm and tm not in teams:
                        teams.append(tm)
                cands = [l['p'] for l in legs if l.get('stat') not in ('ml', 'spread')] if t.get('kind') == 'td' else []
                for tm in teams:
                    c = [l for l in pool[sp] if l.get('tm') == tm]
                    if sp == 'nfl':
                        c.sort(key=lambda l: (l.get('pos') != 'QB', -(l.get('proj') or 0)))
                    else:
                        c.sort(key=lambda l: -(l.get('min') or 0))
                    cands += [l['p'] for l in c]
                cands += [l['p'] for l in legs if l.get('stat') not in ('ml', 'spread')]
                nm = next((c for c in cands if c not in taken), None)
                if nm:
                    info = book(sp, teams).get('num', {}).get(_e.norm(nm))
                    per[sid] = {'who': nm, 'sp': sp, 'num': info[0] if info else '', 'tm': (info[1] if info else (teams[0] if teams else ''))}
                    taken.add(nm)
        p = per.get(sid)
        if not p:
            continue
        if p['sp'] in ('nfl', 'nba'):
            info = book(p['sp']).get('num', {}).get(_e.norm(p['who']))
            if info:
                p['num'], p['tm'] = info[0], info[1]
            p['c1'], p['c2'] = colors(p['sp'], p['tm'])
        p['n'] = last(p['who'])
        sl = BOTSLATE.get(sid)
        p['name'] = (p.get('alias') or p['n']) + ('-%s-%s' % sl if sl else ('-' + p['num'] if p.get('num') else ''))
        t['jersey'] = {'n': p['n'], 'num': p.get('num', ''), 'c1': p['c1'], 'c2': p['c2'], 'who': p['who'], 'tm': p.get('tm', ''), 'face': p.get('face')}
    try:
        json.dump(per, open(path, 'w'), indent=1)
    except Exception:
        pass
    return per


def ticket_history(tickets):
    """Keep every priced ticket, freeze it at kickoff, grade it from box scores, and return the recent losers."""
    path = os.path.join(DATA, 'tickets_hist.json')
    hist = espn_load(path, {})
    now = dt.datetime.now(dt.timezone.utc)

    def started(k):
        try:
            return dt.datetime.fromisoformat(k.replace('Z', '+00:00')) <= now
        except Exception:
            return False
    for t in tickets:
        if not t.get('legs') or t.get('noprice') or not t.get('kick'):
            continue
        old = hist.get(t['id'])
        val = t.get('kind') == 'value'
        if old and started(old['kick']) and not val:
            continue  # frozen at kickoff: this is the ticket that was actually pitched
        if t.get('kind') in WEEKLY:
            hist.setdefault('_full', {})[t['id']] = t
        legs = [{k: l.get(k) for k in ('p', 'm', 'stat', 'line', 'side', 'gid', 'tm', 'odds', 'prob', 'kick')} for l in t['legs']]
        if val and old:
            # value singles lock one game at a time: legs whose game has started stay as pitched
            done = [l for l in old['legs'] if l.get('kick') and started(l['kick'])]
            dg = {l.get('gid') for l in done}
            legs = done + [l for l in legs if l.get('gid') not in dg]
        # a ticket can change before kickoff when lines move; keep every leg it ever pitched, since the boss may
        # have booked an earlier version, and those legs get graded too
        keys = {(l['p'], l['m']) for l in legs}
        alt, seen = [], set()
        for l in (old or {}).get('legs', []) + (old or {}).get('alt', []):
            k2 = (l['p'], l['m'])
            if k2 not in keys and k2 not in seen:
                seen.add(k2)
                alt.append({k: l.get(k) for k in ('p', 'm', 'stat', 'line', 'side', 'gid', 'tm', 'odds', 'prob', 'kick')})
        kick = min([l['kick'] for l in legs if l.get('kick')] or [t['kick']]) if val else t['kick']
        hist[t['id']] = {'id': t['id'], 'title': t['title'], 'sport': t['sport'], 'kind': t['kind'], 'kick': kick,
                         'hit': t.get('hit'), 'book_am': t.get('book_am'), 'res': None, 'legs': legs, 'alt': alt}
    for k, t in hist.items():
        if k.startswith('_') or not started(t['kick']):
            continue
        for l in t.get('alt', []):
            if l.get('r') is None:
                try:
                    vr = leg_result(l, t['sport'])
                except Exception:
                    vr = None
                if vr is not None:
                    l['v'], l['r'] = vr
        if t.get('res'):
            continue
        done = True
        for l in t['legs']:
            if l.get('r') is not None:
                continue
            try:
                vr = leg_result(l, t['sport'])
            except Exception:
                vr = None
            if vr is None:
                done = False
                continue
            l['v'], l['r'] = vr
        if done:
            rs = [l['r'] for l in t['legs'] if l.get('r') in (0, 1)]
            t['res'] = 'won' if rs and all(rs) else ('lost' if rs else 'void')
    old_cut = (now - dt.timedelta(days=21)).isoformat()[:16]
    full = hist.get('_full', {})
    for k in [k for k in full if k not in hist or hist[k]['kick'] < old_cut]:
        del full[k]
    json.dump(hist, open(path, 'w'), separators=(',', ':'))
    cut = (now - dt.timedelta(days=8)).isoformat()
    shame = [t for k, t in hist.items() if not k.startswith('_') and t.get('res') == 'lost' and t['sport'] == 'nfl'
             and t.get('kind') not in NOSHAME and t['kick'] >= cut[:16]]
    shame.sort(key=lambda t: t['kick'], reverse=True)
    return shame[:2], hist


def grade_one(x, nba_box, games_nfl, ufc_by, nflv):
    sp, stat = x['sport'], x.get('stat')
    if sp == 'ufc':
        f = ufc_by.get(x['gid'])
        if not f or not f.get('done'):
            return None
        if f['win'] is None:
            return 2
        return int((f['an'] if f['win'] == 0 else f['bn']) == x['p'])
    if stat in ('ml', 'spread'):
        if sp == 'nba':
            g = nba_box.get(x['gid'])
            if not g:
                return None
            hs, as_, home = g['hs'], g['as'], g['h']
        else:
            g = games_nfl.get(x['gid'])
            if not g or not g.get('final'):
                return None
            hs, as_, home = g['hs'], g['as'], g['home']
        mine, theirs = (hs, as_) if x['tm'] == home else (as_, hs)
        if stat == 'ml':
            return 2 if mine == theirs else int(mine > theirs)
        diff = mine - theirs + float(x['line'])
        return 2 if diff == 0 else int(diff > 0)
    if sp == 'nba':
        g = nba_box.get(x['gid'])
        if not g:
            return None
        row = next((r for r in g['p'] if r[1] == x['p']), None)
        if not row:
            return 2  # did not play: void
        v = row[5] + row[6] + row[7] if stat == 'pra' else row[NBA_COL[stat]]
        return _hit(x['m'], v)
    if sp == 'nfl':
        vr = leg_result(x, 'nfl')
        return None if vr is None else vr[1]
    return None


# every betting bot goes by Player-SPORT-SLATE (same table as the page)
BOTSLATE = {'THAD-9': ('NFL', 'THU'), 'FRED-2': ('NFL', 'FRI'), 'SADIE-4': ('NFL', 'SAT'), 'EARLY-ED': ('NFL', 'SUN1PM'), 'LOU-4': ('NFL', 'SUN4PM'),
            'NINA-3': ('NFL', 'SNF'), 'MONTY-8': ('NFL', 'MNF'), 'TEDDY-6': ('NFL', 'TD'), 'POPS': ('NFL', 'FAMILY'), 'VINNY-1': ('NFL', 'VALUE'),
            'HOOPS-7': ('NBA', 'NIGHTLY'), 'SWISH-3': ('NBA', 'GAME'), 'VERA-2': ('NBA', 'VALUE'), 'CAGE-1': ('UFC', 'CARD'), 'VIC-3': ('UFC', 'VALUE'),
            'HOLLY-1': ('NFL', 'DAYEARLY'), 'TINSEL-4': ('NFL', 'DAYLATE'), 'DEAN-4': ('CFB', 'AFTN'), 'NOONAN-2': ('CFB', 'NOON'), 'FRANKIE-5': ('CFB', 'FRI'), 'DUSTY-6': ('CFB', 'NIGHT')}


def staff_name(x):
    """The analyst who pitches a ticket (same names as the office page)."""
    t, s = x.get('title', ''), x.get('sport', 'nfl')
    if x.get('kind') == 'family':
        return 'POPS'
    if x.get('kind') == 'td':
        return 'TEDDY-6'
    if x.get('kind') == 'value':
        return {'nfl': 'VINNY-1', 'nba': 'VERA-2', 'ufc': 'VIC-3'}.get(s, 'VINNY-1')
    if s == 'nba':
        return 'SWISH-3' if x.get('kind') == 'game' else 'HOOPS-7'
    if s == 'ufc':
        return 'CAGE-1'
    if s == 'cfb':
        return 'DEAN-4' if 'afternoon' in t else 'NOONAN-2' if 'noon' in t else 'FRANKIE-5' if 'Friday' in t else 'DUSTY-6'
    if s == 'nfl' and re.match(r'^\w+day \d{1,2}(:\d\d)? [AP]M:', t):   # a day game off Sunday
        return 'HOLLY-1' if re.match(r'^\w+day (1[0-2]|[1-3])(:\d\d)? PM|^\w+day \d{1,2}(:\d\d)? AM', t) else 'TINSEL-4'
    for pat, nm in (('Thursday', 'THAD-9'), ('Friday', 'FRED-2'), ('Saturday', 'SADIE-4'), ('Monday', 'MONTY-8'),
                    ('Sunday Night', 'NINA-3'), ('1 PM', 'EARLY-ED'), ('4 PM', 'LOU-4')):
        if pat in t:
            return nm
    return 'PARLAY PAL'


def notify(parlays):
    """Push each ticket to the phone once, shortly before the first game (ntfy.sh topic from NTFY_TOPIC)."""
    topic = os.environ.get('NTFY_TOPIC')
    if not topic:
        log('NTFY_TOPIC not set; skipping notifications')
        return
    sp = os.path.join(DATA, 'sent.json')
    try:
        sent = json.load(open(sp))
    except Exception:
        sent = []
    now = dt.datetime.now(dt.timezone.utc)

    def od(a):
        return ('+%d' % a) if a > 0 else str(a)
    for x in parlays:
        if not x.get('kick'):
            continue
        k = dt.datetime.fromisoformat(x['kick'].replace('Z', '+00:00'))
        if x['id'] in sent or not x['legs'] or not (dt.timedelta(0) < k - now <= dt.timedelta(hours=14)):
            continue
        nm = staff_name(x)
        if x.get('kind') == 'value':
            lines = ['Boss, value singles. Each one is its own bet.', '', 'Pick | Price | Chance | Edge']
            for l in x['legs']:
                lines.append('%s | %s | %d%% | %+.1f' % (l['m'], od(l['odds']), round(l['prob'] * 100), l['edge'] * 100))
            lines += ['', 'Take each at its price or better. Quarter-Kelly sizes are in the office.', '', '- ' + nm.split('-')[0].title()]
            try:
                r = SESSION.post('https://ntfy.sh/' + topic, data='\n'.join(lines).encode('utf-8'),
                                 headers={'Title': nm + ' to the boss: value singles'}, timeout=20)
                r.raise_for_status()
                sent.append(x['id'])
            except Exception as ex:
                log('notification failed:', ex)
            continue
        if x.get('kind') == 'td':
            lines = ['Boss, my anytime TD parlay for the week.', '', 'Pick | Chance']
            for l in x['legs']:
                lines.append('%s anytime TD | %d%%' % (l['p'], round(l['prob'] * 100)))
            lines += ['', 'All %d score about %.0f%% of the time (1 in %.0f). Fair %s. Take it at %s or better.' % (
                len(x['legs']), x['hit'] * 100, 1 / x['hit'], od(x['fair_am']), od(x['take_am'])), 'Lottery size only.', '', '- Teddy']
            try:
                r = SESSION.post('https://ntfy.sh/' + topic, data='\n'.join(lines).encode('utf-8'),
                                 headers={'Title': 'TEDDY-6 to the boss: anytime TDs'}, timeout=20)
                r.raise_for_status()
                sent.append(x['id'])
            except Exception as ex:
                log('notification failed:', ex)
            continue
        lines = ['Boss, I have a %d-leg ticket for you.' % len(x['legs']), '', 'Pick | Price | Chance | Edge']
        for l in x['legs']:
            lines.append('%s %s | %s%s | %d%% | %+.1f' % (l['p'] if l.get('stat') not in ('ml', 'spread') else '', l['m'], od(l['odds']),
                                                       ' est' if l.get('est') else '', round(l['prob'] * 100), l['edge'] * 100))
        lines.append('Hits %.0f%% (1 in %.1f). Fair %s, book about %s. $10 returns about $%.0f.' % (
            x['hit'] * 100, x['one_in'], od(x['fair']), od(x['book_am']) if x.get('book_am') else '?', x['ret10']))
        if x.get('sgp'):
            lines.append('Same-game parlay: books trim these payouts.')
        if x.get('est'):
            lines.append('est = DraftKings shows the line but not the price; -110 assumed. Check it.')
        lines.append('Re-check inactives and line moves before it starts. Stake it like a lottery ticket.')
        lines.append('')
        lines.append('- ' + nm.split('-')[0].title())
        try:
            r = SESSION.post('https://ntfy.sh/' + topic, data='\n'.join(lines).encode('utf-8'),
                             headers={'Title': '%s to the boss: %s' % (nm, x['title'])}, timeout=20)
            r.raise_for_status()
            sent.append(x['id'])
            log('sent', x['title'])
        except Exception as ex:
            log('notification failed:', ex)
    json.dump(sent[-80:], open(sp, 'w'))


def read(name):
    with open(os.path.join(ROOT, name), encoding='utf-8') as f:
        return f.read()


def all_hist():
    """Every ticket we have ever graded: the live history plus the archive from before the Dec 22 reset."""
    out = []
    for p in [os.path.join(DATA, 'tickets_hist.json')] + sorted(glob.glob(os.path.join(DATA, 'archive', 'tickets_hist*.json'))):
        try:
            out.append(json.load(open(p)))
        except Exception:
            pass
    return out


def build_matrix(nflq, nba, tickets, news_by, season):
    """Everything for the Matrix screen: team records, what hits, injuries, news, the prop board by form, books."""
    import matrix as MX
    hs = all_hist()
    legs = MX.history_legs(*hs)
    allt = {}
    for h in hs:
        for k, t in h.items():
            if not k.startswith('_'):
                allt[k] = t
    mx = {'built': dt.datetime.now(dt.timezone.utc).isoformat(), 'hits': MX.what_hits(legs, list(allt.values()), staff_name),
          'cal': sorted([{'k': '%s %s' % k, 'f': round(v, 3)} for k, v in MX.calibration(legs).items()], key=lambda r: r['f']),
          'teams': {}, 'inj': {}, 'news': {}, 'props': {}, 'books': {}}
    try:
        mx['teams']['nfl'] = MX.team_records(espn_load(os.path.join(DATA, 'nfl_games_%s.json' % season), {}), 'nfl')
    except Exception as ex:
        log('nfl team records failed:', ex)
    try:
        mx['teams']['nba'] = MX.team_records(espn_load(os.path.join(DATA, 'nba_box.json'), {}).get('games', {}), 'nba')
    except Exception as ex:
        log('nba team records failed:', ex)
    if nflq:
        mx['inj']['nfl'] = nflq.get('tout') or {}
    nbo = {}
    for ls in ((nba or {}).get('legs') or {}).values():
        for l in ls:
            if l.get('tmo') and l.get('tm'):
                nbo.setdefault(l['tm'], set()).update(l['tmo'])
    mx['inj']['nba'] = {k: sorted(v)[:6] for k, v in nbo.items()}
    for sp, q in (('nfl', nflq), ('nba', nba)):
        rows = []
        for nm, ls in ((q or {}).get('legs') or {}).items():
            for l in ls:
                f = (l.get('mx') or {}).get('l10')
                if not f or f[1] < 5 or l.get('line') is None:
                    continue
                rows.append({'p': nm, 'm': l['m'], 'tm': l.get('tm'), 'opp': l.get('opp'), 'l10': f, 'l5': l['mx'].get('l5'), 'vs': l['mx'].get('vs'),
                             'avg': l['mx'].get('avg10'), 'drk': l.get('drk'), 'dn': l.get('dn'), 'prob': l.get('prob'), 'edge': l.get('edge'),
                             'odds': l.get('odds'), 'inj': l.get('inj'), 'news': (l.get('news') or {}).get('h'), 'kick': l.get('kick')})
        rows.sort(key=lambda r: (-r['l10'][0] / r['l10'][1], -(r['edge'] or -1)))
        mx['props'][sp] = rows[:60]
        mx['news'][sp] = [{k: a[k] for k in ('h', 't', 'risk', 'url', 'names')} for a in [a for a in (news_by.get(sp) or []) if not a.get('noise')][:25]]
    key = os.environ.get('ODDS_API_KEY')
    mx['books']['key'] = bool(key)
    if key:
        for sp, sk in (('nfl', 'americanfootball_nfl'), ('nba', 'basketball_nba')):
            b = MX.book_board(gj, key, sk, log)
            if b is not None:
                mx['books'][sp] = b
    return mx


def main():
    os.makedirs(DATA, exist_ok=True)
    try:   # the Matrix calibrates the models by bet type from everything we've graded
        import matrix as MX
        import quant as QQ
        QQ.MATRIX_CAL = MX.calibration(MX.history_legs(*all_hist()))
        log('Matrix calibration:', {('%s %s' % k): round(v, 3) for k, v in QQ.MATRIX_CAL.items()})
    except Exception as ex:
        log('Matrix calibration failed:', ex)
    state = nfl_state()
    log('NFL state: season %s week %s' % (state['season'], state['week']))

    own = {}  # betting only: no fantasy rosters to tag

    nfl = with_cache('nfl', lambda: nfl_legs(state, own))
    cfb = with_cache('college', lambda: college(state))

    def nba_run():
        import nba_quant
        r = nba_quant.run(gj, log, DATA)
        r['legs'] = {k: [slim(l) for l in v[:3]] for k, v in r['legs'].items()}
        r['glegs'] = [slim(l) for l in r.get('glegs', [])]
        return r

    def ufc_run():
        import ufc_quant
        r = ufc_quant.run(gj, log, DATA)
        r['legs'] = [slim(l) for l in r['legs']]
        return r
    nba = with_cache('nba', nba_run)
    ufc = with_cache('ufc', ufc_run)

    import parlays as PT
    nflq = (nfl or {}).get('q')
    news_by = {}
    try:   # relevant headlines go on the legs; injury news holds a leg out of parlays
        import matrix as MX
        news_by = {'nfl': MX.news(gj, 'football/nfl', log), 'nba': MX.news(gj, 'basketball/nba', log)}
        if nflq:
            MX.apply_news(nflq.get('legs') or {}, news_by['nfl'])
            byn = defaultdict(list)
            for l in nflq.get('tds') or []:
                byn[l['p']].append(l)
            MX.apply_news(byn, news_by['nfl'])
        if nba:
            MX.apply_news(nba.get('legs') or {}, news_by['nba'])
    except Exception as ex:
        log('news failed:', ex)
    tickets = PT.nfl_tickets(nflq, int((nfl or {}).get('next', 0))) + PT.nba_tickets(nba) + PT.ufc_tickets(ufc)
    cparl = make_college_parlays(cfb) if cfb else []
    for x in cparl:
        x['noprice'] = True
        for l in x['legs']:
            l['prob'] = model_prob(l)
    wk = int((nfl or {}).get('next', 0))
    vals = []
    try:
        if nflq:
            vals += PT.value_ticket('nfl', nflq.get('glegs', []), 'nfl-%s-value' % wk, min((g['kick'] for g in nflq.get('lines', [])), default=None))
        if nba and nba.get('slate'):
            vals += PT.value_ticket('nba', nba.get('glegs', []), 'nba-%s-value' % nba['day'].replace('-', ''), min(g['kick'] for g in nba['slate']))
        if ufc and ufc.get('event'):
            vals += PT.value_ticket('ufc', ufc.get('legs', []), 'ufc-%s-value' % str(ufc.get('date', ''))[:10], ufc.get('date'))
    except Exception as ex:
        log('value desks failed:', ex)
    tickets = PT.shared(tickets) + PT.family_ticket(nflq, wk) + PT.td_ticket(nflq, wk, mine=td_mine(nflq, wk)) + vals + cparl
    tickets = [t for t in tickets if t.get('sport') != 'nba']   # NBA is off (Peter, Dec 26)
    try:
        pools = [l for t in tickets for l in [t.get('legs') or []]]
        for q_ in (nflq, nba, ufc):
            if q_:
                pools += list((q_.get('legs') or {}).values()) if isinstance(q_.get('legs'), dict) else [q_.get('legs') or []]
                pools += [q_.get('glegs') or [], q_.get('tds') or []]
        tickets = lock_posted(tickets, pools)
    except Exception as ex:
        log('lock posted failed:', ex)
    personas = {}
    try:
        personas = assign_jerseys(tickets, nflq, nba)
    except Exception as ex:
        log('jerseys failed:', ex)
    try:
        shame, thist = ticket_history(tickets)
        tickets = frozen_weekly(tickets, thist)
        tickets = live_tickets(tickets, thist)
        tickets = [t for t in tickets if t.get('sport') != 'nba']
        for t in tickets:   # earlier versions of each ticket, so a bet placed on one still shows its prices
            h = thist.get(t['id'])
            if h and h.get('alt'):
                t['past'] = [{k: l.get(k) for k in ('p', 'm', 'stat', 'tm', 'odds', 'prob')} for l in h['alt']]
    except Exception as ex:
        log('ticket history failed:', ex)
        shame, thist = [], {}
    with open(cache_path('parlays'), 'w') as f:
        json.dump(tickets, f, separators=(',', ':'))
    parlays = tickets
    board = {'nfl': board_for(nflq, 'nfl'), 'nba': board_for(nba, 'nba'), 'ufc': board_for(ufc, 'ufc')}
    if nba:
        board['nba'].update({'day': nba.get('day'), 'slate': nba.get('slate'), 'games': nba.get('games'), 'prior': nba.get('prior')})
    if ufc:
        board['ufc'].update({'event': ufc.get('event'), 'date': ufc.get('date'), 'card': ufc.get('card'), 'fit': ufc.get('fit'),
                             'mbt': ufc.get('mbt'), 'nfights': ufc.get('nfights')})
    if nflq:
        board['nfl'].update({'lines': nflq.get('lines'), 'week': (nfl or {}).get('next'), 'prior': nflq.get('prior')})
    try:
        record = record_picks(tickets, board, nfl, state)
    except Exception as ex:
        log('record failed:', ex)
        record = {'n': 0}
    try:
        record['old'] = grade_legs(int(state['week']), int(state['season']))
    except Exception as ex:
        log('old record failed:', ex)
    if os.environ.get('NTFY_TOPIC'):
        notify([t for t in tickets if not t.get('noprice')])

    tlegs = {}   # every leg each recent ticket ever pitched, so a placed bet always shows its legs and prices
    try:
        cutk = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=3)).isoformat()[:16]
        for k, t in thist.items():
            if not k.startswith('_') and t.get('kick', '') >= cutk:
                tlegs[k] = [{f: l.get(f) for f in ('p', 'm', 'stat', 'tm', 'odds', 'prob')} for l in t['legs'] + t.get('alt', [])]
    except Exception as ex:
        log('ticket legs failed:', ex)
    import espn as _espn
    ufcres = {}   # recent UFC results by fighter, so the page can grade the boss's own fight picks
    try:
        uh = espn_load(os.path.join(DATA, 'ufc_hist.json'), {})
        cutu = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=120)).isoformat()[:16]
        for yr in sorted(uh)[-2:]:
            for f in uh[yr]:
                if not f.get('done') or f.get('date', '') < cutu:
                    continue
                for side, nmk in ((0, 'an'), (1, 'bn')):
                    nm = f.get(nmk)
                    if not nm:
                        continue
                    r = 'draw' if f.get('win') is None else ('won' if f['win'] == side else 'lost')
                    ufcres[_espn.norm(nm)] = {'r': r, 'd': f['date'][:10], 'e': f.get('event', '')}
    except Exception as ex:
        log('UFC results export failed:', ex)
    ins = 'const PERSONAS = ' + json.dumps({k: {f: v.get(f) for f in ('name', 'n', 'num', 'c1', 'c2', 'who', 'tm', 'face')} for k, v in personas.items() if v.get('name')}, separators=(',', ':')) + ';\n'
    try:
        bh = bot_history(json.load(open(os.path.join(DATA, 'tickets_hist.json'))))
    except Exception as ex:
        log('Bot history export failed:', ex)
        bh = {}
    ins += 'const BOTHIST = ' + json.dumps(bh, separators=(',', ':')).replace('<', '\\u003c') + ';\n'
    try:
        mxd = build_matrix(nflq, nba, tickets, news_by, state['season'])
    except Exception as ex:
        log('matrix failed:', ex)
        mxd = {}
    ins += 'const MATRIX = ' + json.dumps(mxd, separators=(',', ':')).replace('<', '\\u003c') + ';\n'
    ins += 'const UFCRES = ' + json.dumps(ufcres, separators=(',', ':')) + ';\n' + 'const TLEGS = ' + json.dumps(tlegs, separators=(',', ':')) + ';\n' + 'const BUILT = ' + json.dumps(dt.datetime.now(dt.timezone.utc).isoformat()) + ';\nconst PARLAYS = ' + json.dumps(parlays) + ';\nconst RECORD = ' + json.dumps(record) + ';\nconst SHAME = ' + json.dumps(shame) + ';\nconst STAFF = ' + json.dumps(staff_report(thist)) + ';\nconst RESULTS = ' + json.dumps(results_index(thist)) + ';\nconst SINGLES_RES = ' + json.dumps(singles_index()) + ';\nconst BOARD = ' + json.dumps(board, separators=(',', ':')) + ';\n'
    meta = {'nflWeek': (nfl or {}).get('week', ''), 'cfbThrough': (cfb or {}).get('through', '')}
    parlay = read('parlay.js').replace('__N__', json.dumps((nfl or {}).get('rows', []), separators=(',', ':'))) \
        .replace('__C__', json.dumps((cfb or {}).get('rows', []), separators=(',', ':'))) \
        .replace('__META__', json.dumps(meta))
    updated = dt.datetime.now(ET).strftime('%b ') + str(dt.datetime.now(ET).day) + dt.datetime.now(ET).strftime(', %Y at %I:%M %p ET')
    html = read('template.html').replace('/*PPROOM*/', read('pproom.js')).replace('/*DATA*/', ins).replace('<!--PARLAY-->', parlay) \
        .replace('__UPDATED__', updated)
    with open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(html)
    log('Wrote index.html (%d bytes)' % len(html))


if __name__ == '__main__':
    main()
