"""NFL leg pricing: fitted distributions, defense-vs-position, game script from DraftKings lines,
DraftKings player prop lines from ESPN, and a walk-forward backtest that picks the model settings."""
import datetime as dt
import math
import os
from collections import defaultdict

import re

import espn
import matrix as MX
import quant as Q
from quant import COUNT, CONT

FX = {'LAR': 'LA', 'WSH': 'WAS', 'JAC': 'JAX'}
STATS = {
    # label: (nflverse column, kind, milestone list, game-environment exponent)
    'rec': ('receptions', COUNT, [3, 4, 5, 6, 7, 8], 0.5),
    'rec yds': ('receiving_yards', CONT, [30, 40, 50, 60, 70, 80, 100], 0.6),
    'rush yds': ('rushing_yards', CONT, [30, 40, 50, 60, 70, 80, 100], 0.6),
    'pass yds': ('passing_yards', CONT, [200, 225, 250, 275, 300], 0.6),
    'pass TDs': ('passing_tds', COUNT, [1, 2, 3], 1.0),
    'rush + rec yds': ('tot', CONT, [50, 60, 70, 80, 100, 120], 0.6),
    'TD': ('td', COUNT, [1], 1.0),
}
POS_STATS = {'QB': ['pass yds', 'pass TDs', 'rush yds'], 'RB': ['rush yds', 'rec', 'rush + rec yds', 'TD'],
             'WR': ['rec', 'rec yds', 'TD'], 'TE': ['rec', 'rec yds', 'TD']}
MAIN = {'Total Receptions (incl. overtime)': 'rec', 'Total Receiving Yards (incl. overtime)': 'rec yds',
        'Total Rushing Yards (incl. overtime)': 'rush yds', 'Total Passing Yards (incl. overtime)': 'pass yds',
        'Total Passing Touchdowns (incl. overtime)': 'pass TDs',
        'Total Rushing Plus Receiving Yards (incl. overtime)': 'rush + rec yds'}
LADDER = {'Receptions Milestones': 'rec', 'Receiving Yards Milestones': 'rec yds', 'Rushing Yards Milestones': 'rush yds',
          'Passing Yards Milestones': 'pass yds', 'Passing Touchdown Milestones': 'pass TDs',
          'Rushing + Receiving Yards Milestones': 'rush + rec yds'}
LEAGUE_PTS = 22.5


def fx(a):
    return FX.get(a, a)


# ------------------------------------------------------------------ games and lines
def season_games(gj, season, upto_week, data_dir, log):
    """Every regular-season game through upto_week with score and DraftKings closing (or current) line."""
    path = os.path.join(data_dir, 'nfl_games_%s.json' % season)
    store = espn.load_json(path, {})
    for wk in range(1, upto_week + 1):
        try:
            sb = gj(espn.SITE + 'football/nfl/scoreboard?seasontype=2&week=%d&dates=%s' % (wk, season))
        except Exception as ex:
            log('NFL scoreboard week %d failed: %s' % (wk, ex))
            continue
        for e in sb.get('events', []):
            comp = e['competitions'][0]
            done = comp['status']['type'].get('completed')
            old = store.get(e['id'])
            if old and old.get('final') and old.get('total') is not None:
                continue
            home = next(c for c in comp['competitors'] if c['homeAway'] == 'home')
            away = next(c for c in comp['competitors'] if c['homeAway'] == 'away')
            g = {'wk': wk, 'kick': e.get('date'), 'home': fx(home['team']['abbreviation']), 'away': fx(away['team']['abbreviation']),
                 'final': bool(done)}
            if done:
                g['hs'], g['as'] = int(float(home.get('score') or 0)), int(float(away.get('score') or 0))
            ln = espn.game_lines(comp)
            if (not ln or ln.get('total') is None) and done:
                try:
                    s = gj(espn.SITE + 'football/nfl/summary?event=%s' % e['id'])
                    pc = (s.get('pickcenter') or [None])[0]
                    if pc:
                        ln = espn.game_lines({'odds': [pc], 'competitors': comp['competitors']})
                except Exception:
                    pass
            if ln:
                g['total'], g['hsp'] = ln.get('total'), ln.get('home_spread')
                g['hpts'], g['apts'] = ln.get('home_pts'), ln.get('away_pts')
            store[e['id']] = g
    espn.save_json(path, store)
    return store


def roster_ids(gj, data_dir, log):
    """ESPN athlete id -> (name, team) for the NFL, refreshed weekly."""
    path = os.path.join(data_dir, 'espn_nfl_ids.json')
    cur = espn.load_json(path, {})
    stamp = dt.date.today().isocalendar()[1]
    if cur.get('_wk') == stamp and len(cur) > 500:
        return cur
    try:
        teams = gj(espn.SITE + 'football/nfl/teams')['sports'][0]['leagues'][0]['teams']
        out = {'_wk': stamp}
        for t in teams:
            tid, ab = t['team']['id'], fx(t['team']['abbreviation'])
            r = gj(espn.SITE + 'football/nfl/teams/%s/roster' % tid)
            for grp in r.get('athletes', []):
                for a in grp.get('items', []):
                    out[a['id']] = [a['displayName'], ab]
        espn.save_json(path, out)
        return out
    except Exception as ex:
        log('NFL roster map failed:', ex)
        return cur


def props_for(gj, event_id):
    return espn.parse_props(espn.prop_bets(gj, 'football/leagues/nfl', event_id), MAIN, LADDER)


# ------------------------------------------------------------------ the model
class NFLModel:
    def __init__(self, d, games):
        """d: nflverse weekly rows (REG, skill positions) with tot/td columns. games: season_games store."""
        self.d = d
        self.games = games
        self.rows = defaultdict(list)  # player_id -> list of (week, team, opp, {stat: value})
        cols = {s: v[0] for s, v in STATS.items()}
        for r in d.sort_values('week').itertuples(index=False):
            vals = {s: float(getattr(r, c)) for s, c in cols.items()}
            self.rows[r.player_id].append((int(r.week), r.team, r.opponent_team, vals))
        self.pos = d.groupby('player_id').position.last().to_dict()
        self.name = d.groupby('player_id').player_display_name.last().to_dict()
        # allowed[(opp, pos, stat)][week] = total that defense allowed to that position that week
        self.allowed = defaultdict(lambda: defaultdict(float))
        self.opp_weeks = defaultdict(set)
        for r in d.itertuples(index=False):
            for s, c in cols.items():
                self.allowed[(r.opponent_team, r.position, s)][int(r.week)] += float(getattr(r, c))
            self.opp_weeks[r.opponent_team].add(int(r.week))
        # team points scored, implied points
        self.pts = defaultdict(dict)
        self.implied = defaultdict(dict)
        self.spread = defaultdict(dict)
        for g in games.values():
            wk = g['wk']
            if g.get('final'):
                self.pts[g['home']][wk] = g['hs']
                self.pts[g['away']][wk] = g['as']
            if g.get('hpts') is not None:
                self.implied[g['home']][wk] = g['hpts']
                self.implied[g['away']][wk] = g['apts']
            if g.get('hsp') is not None:
                self.spread[g['home']][wk] = g['hsp']
                self.spread[g['away']][wk] = -g['hsp']
        self._dmemo, self._lmemo = {}, {}
        self.team_td = defaultdict(float)
        for r in d.itertuples(index=False):
            self.team_td[(int(r.week), r.team)] += float(r.td)
        self.prior = self._priors()
        self.cfg = {'H': 5, 'k': 8, 'env': True}
        self.cal = None
        self.w = 0.5

    def _priors(self):
        """Typical spread of each stat across the league (variance/mean for counts, CV for yardage)."""
        out = {}
        for s, (_, kind, ths, _) in STATS.items():
            xs = []
            for pid, games in self.rows.items():
                if s not in POS_STATS.get(self.pos.get(pid), []):
                    continue
                v = [g[3][s] for g in games]
                if len(v) < 6:
                    continue
                m = sum(v) / len(v)
                if m < (0.5 if kind == COUNT else 15):
                    continue
                var = sum((x - m) ** 2 for x in v) / (len(v) - 1)
                xs.append(var / m if kind == COUNT else math.sqrt(var) / m)
            xs.sort()
            out[s] = xs[len(xs) // 2] if xs else (1.2 if kind == COUNT else 0.5)
        return out

    def def_factor(self, opp, pos, stat, week, k):
        if not k:
            return 1.0, None
        key = (opp, pos, stat, week)
        if key not in self._dmemo:
            wks = [w for w in self.opp_weeks.get(opp, ()) if w < week]
            if not wks:
                self._dmemo[key] = None
            else:
                a = sum(self.allowed[(opp, pos, stat)].get(w, 0.0) for w in wks) / len(wks)
                lk = (pos, stat, week)
                if lk not in self._lmemo:
                    tot, n = 0.0, 0
                    for o, ws in self.opp_weeks.items():
                        for w in ws:
                            if w < week:
                                tot += self.allowed[(o, pos, stat)].get(w, 0.0)
                                n += 1
                    self._lmemo[lk] = tot / n if n else 0
                self._dmemo[key] = (a, self._lmemo[lk], len(wks))
        m = self._dmemo[key]
        if not m or m[1] <= 0:
            return 1.0, None
        a, lg, nw = m
        wks = range(nw)
        f = Q.clamp(Q.shrink_ratio(a / lg, len(wks), k), 0.75, 1.3)
        return f, (round(a, 1), round(lg, 1))

    def env_factor(self, team, stat, pos, week):
        imp = self.implied.get(team, {}).get(week)
        if imp is None:
            return 1.0
        past = [p for w, p in self.pts.get(team, {}).items() if w < week]
        base = (sum(past) + 3 * LEAGUE_PTS) / (len(past) + 3)
        f = (imp / base) ** STATS[stat][3]
        sp = self.spread.get(team, {}).get(week)
        if sp is not None:
            if stat == 'rush yds' and pos == 'RB':
                f *= Q.clamp(1 - 0.008 * sp, 0.9, 1.1)
            if stat == 'pass yds':
                f *= Q.clamp(1 + 0.004 * sp, 0.94, 1.06)
        return Q.clamp(f, 0.85, 1.18)

    def fit(self, pid, stat, week, opp, team, cfg=None):
        cfg = cfg or self.cfg
        games = [g for g in self.rows[pid] if g[0] < week]
        vals = [g[3][stat] for g in games]
        kind = STATS[stat][1]
        pos = self.pos[pid]
        dfac, da = self.def_factor(opp, pos, stat, week, cfg['k'])
        efac = self.env_factor(team, stat, pos, week) if cfg['env'] else 1.0
        dist = Q.fit(kind, vals, cfg['H'], self.prior[stat], factor=dfac * efac)
        return dist, dfac, efac, da, vals

    # -------------------------------------------------------------- backtest
    def samples(self, first_week=5):
        out = []
        for pid, games in self.rows.items():
            pos = self.pos.get(pid)
            for i, (wk, team, opp, vals) in enumerate(games):
                if wk < first_week or i < 4:
                    continue
                for s in POS_STATS.get(pos, []):
                    out.append((pid, s, wk, opp, team, vals[s]))
        return out

    def backtest(self, configs, first_week=5):
        smp = self.samples(first_week)
        res = {}
        for name, cfg in configs:
            pairs = []
            for pid, s, wk, opp, team, y in smp:
                dist, *_ = self.fit(pid, s, wk, opp, team, cfg)
                for t in STATS[s][2]:
                    pairs.append((dist.at_least(t), 1 if y >= t else 0))
            res[name] = pairs
        base = []
        for pid, s, wk, opp, team, y in smp:
            prior = [g[3][s] for g in self.rows[pid] if g[0] < wk]
            for t in STATS[s][2]:
                h = sum(x >= t for x in prior)
                base.append(((h + 1.0) / (len(prior) + 2.0), 1 if y >= t else 0))
        return res, base

    def tune(self, log):
        """Walk-forward test of the settings; keep the one with the lowest Brier score."""
        grid = []
        for H in (3, 5, 8, 0):
            grid.append(('H%s' % H, {'H': H, 'k': 0, 'env': False}))
        r1, base = self.backtest(grid)
        bestH = min(grid, key=lambda g: Q.brier(r1[g[0]]))[1]['H']
        grid2 = [('k%s' % k, {'H': bestH, 'k': k, 'env': False}) for k in (4, 8, 16, 32)]
        grid2.append(('none', {'H': bestH, 'k': 0, 'env': False}))
        r2, _ = self.backtest(grid2)
        bestk = min(grid2, key=lambda g: Q.brier(r2[g[0]]))[1]['k']
        grid3 = [('env', {'H': bestH, 'k': bestk, 'env': True}), ('noenv', {'H': bestH, 'k': bestk, 'env': False})]
        r3, _ = self.backtest(grid3)
        use_env = Q.brier(r3['env']) <= Q.brier(r3['noenv'])
        self.cfg = {'H': bestH, 'k': bestk, 'env': use_env}
        final = r3['env' if use_env else 'noenv']
        self.cal = Q.isotonic(final)
        cal = [(Q.calibrate(p, self.cal), y) for p, y in final]
        bt = {'n': len(final), 'brier_raw': round(Q.brier(final), 4), 'brier': round(Q.brier(cal), 4), 'base': round(Q.brier(base), 4),
              'calib': Q.calib_table(cal), 'calib_raw': Q.calib_table(final), 'cal': self.cal, 'H': bestH, 'k': bestk, 'env': use_env,
              'grid': {k: round(Q.brier(v), 4) for k, v in list(r1.items()) + list(r2.items()) + list(r3.items())}}
        log('NFL model tuned:', self.cfg, 'brier', bt['brier'], 'vs hit-rate', bt['base'])
        return bt


# ------------------------------------------------------------------ legs
def leg_label(stat, threshold=None, line=None, side='over'):
    if threshold is not None:
        return '%d+ %s' % (threshold, stat)
    return '%s %s %s' % ('Over' if side == 'over' else 'Under', ('%g' % line), stat)


def player_legs(model, pid, week, opp, team, ha, props):
    """All priced candidate legs for one player this week, best first."""
    pos = model.pos[pid]
    out = []
    for s in POS_STATS.get(pos, []):
        if s == 'TD':
            atd = anytime_td(model, pid, week, team, opp, ha) if props else None
            if atd:
                out.append(atd)
            continue
        dist, dfac, efac, da, vals = model.fit(pid, s, week, opp, team)
        if len(vals) < 4 or dist.mean < (0.25 if STATS[s][1] == COUNT else 8):
            continue
        base = {'p': model.name[pid], 'pos': pos, 'tm': team, 'opp': opp, 'ha': ha,
                'mf': round(dfac * efac, 3), 'dfac': round(dfac, 3), 'efac': round(efac, 3), 'da': da}
        try:
            base.update(MX.extras(model.rows[pid], opp, week, s, model, pos, 'opp_weeks'))
        except Exception:
            pass
        out += Q.build_legs(s, dist, base, props.get(s), STATS[s][2], vals, model.cal, model.w, leg_label)
    out.sort(key=lambda l: -l['sc'])
    return out


TD_SHARE = {'RB': 0.25, 'WR': 0.15, 'TE': 0.12, 'QB': 0.08}


TD_K = 6   # games of league-average defense blended into each defense's TDs allowed


def td_matchup(model, opp, pos, week):
    """How many TDs this defense gives up to the position per game, against the league, shrunk by TD_K games
    of average and held to 0.8 to 1.25."""
    memo = model.__dict__.setdefault('_tdm', {})
    key = (pos, week)
    if key not in memo:
        tot = n = 0
        for (t, p, s), wks in model.allowed.items():
            if p == pos and s == 'TD':
                for w, v in wks.items():
                    if w < week:
                        tot += v
        for t, wks in model.opp_weeks.items():
            n += sum(1 for w in wks if w < week)
        memo[key] = tot / n if n else 0
    avg = memo[key]
    wks = [w for w in model.opp_weeks.get(opp, ()) if w < week]
    if not avg or not wks:
        return 1.0, ''
    got = sum(model.allowed[(opp, pos, 'TD')].get(w, 0) for w in wks)
    f = max(0.8, min(1.25, (got + TD_K * avg) / (len(wks) + TD_K) / avg))
    return f, '%s allows %.2f TDs a game to %ss (league %.2f).' % (opp, got / len(wks), pos, avg)


def _ord(n):
    return '%d%s' % (n, 'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th'))


def anytime_td(model, pid, week, team, opp, ha, price=None):
    """Anytime TD by the house formula: team TDs = implied points / 8.5, player lambda = team TDs x his
    share of the team's offensive TDs (season, shrunk toward a position default), P = 1 - e^-lambda."""
    imp = model.implied.get(team, {}).get(week)
    if imp is None:
        return None
    games = [g for g in model.rows[pid] if g[0] < week]
    if len(games) < 4:
        return None
    pos = model.pos[pid]
    mine = sum(g[3]['TD'] for g in games)
    wks = {g[0] for g in games}
    team_td = sum(v for (w, t), v in model.team_td.items() if t == team and w in wks)
    share = (mine + 6 * TD_SHARE.get(pos, 0.1)) / (team_td + 6)
    dfac, dnote = td_matchup(model, opp, pos, week)
    rzd, rzs, rznote = None, None, ''
    R = getattr(model, 'rz', None)
    if R:
        rzd = R['def'].get(opp)
        rp = R['ply'].get(pid)
        if rp and rp.get('tm') == team and rp['car'] + rp['tgt'] >= 4:
            rzs = rp['share']
            w = 0.5 if rp['car'] + rp['tgt'] >= 10 else 0.25
            share = (1 - w) * share + w * rzs
            rznote = ' He gets %.0f%% of %s\'s red-zone touches (%d carries, %d targets inside the 20).' % (rzs * 100, team, rp['car'], rp['tgt'])
        if rzd:
            f = rzd['rf'] if pos in ('RB', 'QB') else rzd['pf']
            wt = 0.6 if pos == 'RB' else 0.5
            dfac = dfac ** (1 - wt) * f ** wt
            kind, rk, pg, lg = ('rush', rzd['rrk'], rzd['rtd_pg'], R['lg']['rtd']) if pos in ('RB', 'QB') else ('passing', rzd['prk'], rzd['ptd_pg'], R['lg']['ptd'])
            rznote = (' %s gives up %.2f red-zone %s TDs a game (league %.2f), %s of %d.' % (opp, pg, kind, lg, _ord(rk), R['n'])) + rznote
    lam = imp / 8.5 * share * dfac
    p = 1 - math.exp(-lam)
    if p < 0.2:
        return None
    leg = {'p': model.name[pid], 'pos': pos, 'tm': team, 'opp': opp, 'ha': ha, 'stat': 'TD', 'm': 'Anytime TD',
           'model': round(p, 3), 'prob': round(p, 3), 'mf': 1.0, 'dfac': round(dfac, 3), 'imp': imp, 'efac': 1.0, 'n': len(games),
           'h': sum(1 for g in games if g[3]['TD'] >= 1), 'proj': round(lam, 2), 'share': round(share, 3),
           'note': 'Team implied %.1f pts / 8.5 = %.2f TDs x %.0f%% share x %.2f matchup = %.2f expected. %s%s' % (imp, imp / 8.5, share * 100, dfac, lam, dnote, rznote),
           'love': round(lam * dfac, 3), 'rzd': ({'pg': rzd['rtd_pg'] if pos in ('RB', 'QB') else rzd['ptd_pg'], 'rk': rzd['rrk'] if pos in ('RB', 'QB') else rzd['prk']} if rzd else None), 'rzs': rzs,
           'take': Q.prob_to_american(max(p - Q.PICK_EDGE, 0.01)), 'fair': Q.prob_to_american(p)}
    if price is None:
        leg['status'] = 'noprice'
        leg['why'] = 'DraftKings lists this TD bet but ESPN does not show its price. Worth it at %s or better.' % Q.fmt_odds(leg['take'])
    leg['sc'] = Q.grade(leg)
    leg['gr'] = Q.letter(leg)
    leg['g'] = 'mid'
    return leg


def td_board(model, team_game, upcoming, week, max_week, inj, props, byname):
    """Anytime TD for every active skill player with a game left this week. Books post anytime TD for nearly
    every player, so this does not wait for DraftKings' prop board; players listed Out, Doubtful, on IR or
    suspended are dropped, Questionable is flagged."""
    out = []
    for pid, nm in model.name.items():
        rows = model.rows[pid]
        team = rows[-1][1]
        if team not in team_game or len(rows) < 4 or model.pos.get(pid) not in ('RB', 'WR', 'TE', 'QB'):
            continue
        if rows[-1][0] < max_week - 1:
            continue  # has not played in two weeks
        st = inj.get(espn.norm(nm), '')
        if st and st.lower().split()[0] in ('out', 'doubtful', 'injured', 'suspension', 'suspended', 'physically'):
            continue
        eid, opp, ha = team_game[team]
        leg = anytime_td(model, pid, week, team, opp, ha)
        if not leg:
            continue
        leg['kick'] = upcoming[eid]['kick']
        leg['gid'] = eid
        aid = byname.get(espn.norm(nm))
        leg['props'] = bool(aid and props.get(eid, {}).get(aid))
        leg['why'] = ('Books post an anytime TD price for him, but ESPN does not show it, so there is no market number here. '
                      'Worth it at %s or better.' % Q.fmt_odds(leg['take']))
        if st:
            leg['inj'] = st
            leg['flag'] = '%s on the injury report. Check that he plays.' % st
        out.append(leg)
    out.sort(key=lambda l: -l['prob'])
    return out[:60]


def props_backtest(model, gj, games, upto_week, ids, data_dir, log, weeks_back=3):
    """Score the model against DraftKings' actual main lines for recent finished weeks."""
    path = os.path.join(data_dir, 'nfl_props_hist.json')
    store = espn.load_json(path, {})
    weeks = [w for w in range(max(5, upto_week - weeks_back + 1), upto_week + 1)]
    for eid, g in games.items():
        if g['wk'] in weeks and g.get('final') and eid not in store:
            try:
                p = props_for(gj, eid)
                store[eid] = {aid: {s: v.get('line') for s, v in d.items() if v.get('line') is not None} for aid, d in p.items()}
            except Exception as ex:
                log('props history failed', eid, ex)
    espn.save_json(path, store)
    byname = {}
    for pid, nm in model.name.items():
        byname[espn.norm(nm)] = pid
    trip = []
    for eid, d in store.items():
        g = games.get(eid)
        if not g or g['wk'] not in weeks:
            continue
        wk = g['wk']
        for aid, lines in d.items():
            nm = ids.get(aid)
            pid = byname.get(espn.norm(nm[0])) if nm else None
            if not pid:
                continue
            gm = [x for x in model.rows[pid] if x[0] == wk]
            if not gm or len([x for x in model.rows[pid] if x[0] < wk]) < 4:
                continue
            _, team, opp, vals = gm[0]
            for s, L in lines.items():
                if s not in POS_STATS.get(model.pos[pid], []):
                    continue
                y = vals[s]
                if y == L:
                    continue
                dist, *_ = model.fit(pid, s, wk, opp, team)
                trip.append((Q.calibrate(dist.over(L), model.cal), 0.5, int(y > L)))
    model.w = Q.blend_weight(trip) if len(trip) >= 150 else 0.5
    return summarize_bets(trip, model.w, weeks)


summarize_bets = Q.summarize_bets


def run(d, nxt, gj, log, data_dir, rzp=None):
    """Fit, tune (once per new week of data), price every player with a game in week nxt."""
    season = int(d.season.max())
    max_week = int(d.week.max())
    games = season_games(gj, season, nxt, data_dir, log)
    model = NFLModel(d, games)
    model.rz = None
    if rzp is not None:
        try:
            import rz as RZ
            model.rz = RZ.build(rzp, nxt)
        except Exception as ex:
            log('red zone build failed:', ex)
    mpath = os.path.join(data_dir, 'nfl_model.json')
    saved = espn.load_json(mpath, {})
    ids = roster_ids(gj, data_dir, log)
    if saved.get('week') == max_week and saved.get('v') == 4:
        model.cfg, model.cal, model.w = saved['cfg'], saved['cal'], saved['w']
        bt, pbt = saved['bt'], saved['pbt']
    else:
        bt = model.tune(log)
        try:
            pbt = props_backtest(model, gj, games, max_week, ids, data_dir, log)
        except Exception as ex:
            log('props backtest failed:', ex)
            pbt = {}
        espn.save_json(mpath, {'v': 4, 'week': max_week, 'cfg': model.cfg, 'cal': model.cal, 'w': model.w, 'bt': bt, 'pbt': pbt})
    byname = {espn.norm(v[0]): k for k, v in ids.items() if k != '_wk'}
    now = dt.datetime.now(dt.timezone.utc)

    def not_started(g):
        try:
            return dt.datetime.fromisoformat(g['kick'].replace('Z', '+00:00')) > now
        except Exception:
            return True
    upcoming = {eid: g for eid, g in games.items() if g['wk'] == nxt and not g.get('final') and not_started(g)}
    team_game = {}
    for eid, g in upcoming.items():
        team_game[g['home']] = (eid, g['away'], 'vs')
        team_game[g['away']] = (eid, g['home'], '@')
    props = {}
    for eid in upcoming:
        try:
            props[eid] = props_for(gj, eid)
        except Exception as ex:
            log('props failed', eid, ex)
            props[eid] = {}
    out = {}
    for pid, nm in model.name.items():
        team = model.rows[pid][-1][1]
        if team not in team_game or len(model.rows[pid]) < 4:
            continue
        eid, opp, ha = team_game[team]
        aid = byname.get(espn.norm(nm))
        pr = props[eid].get(aid, {}) if aid else {}
        legs = player_legs(model, pid, nxt, opp, team, ha, pr)
        if legs:
            for l in legs:
                l['kick'] = upcoming[eid]['kick']
                l['gid'] = eid
                l['props'] = bool(props[eid])
            out[nm] = legs[:4]
    lines = [dict(g, id=eid, nprops=len(props.get(eid, {}))) for eid, g in sorted(upcoming.items(), key=lambda x: x[1]['kick'])]
    import games_quant as G
    glegs = []
    inj = {}
    tout = defaultdict(list)
    for eid, g in upcoming.items():
        try:
            s = gj(espn.SITE + 'football/nfl/summary?event=' + eid)
            glegs += G.game_legs(s, 'nfl', g['home'], g['away'], g['kick'], eid)
            for t in s.get('injuries', []) or []:
                tab = fx(((t.get('team') or {}).get('abbreviation')) or '')
                for i in t.get('injuries', []):
                    a = i.get('athlete') or {}
                    nm = a.get('displayName')
                    if nm:
                        st = i.get('status') or ''
                        inj[espn.norm(nm)] = st
                        if st in ('Out', 'Doubtful', 'Injured Reserve') and tab:
                            tout[tab].append('%s (%s, %s)' % (nm, (a.get('position') or {}).get('abbreviation', ''), st))
        except Exception as ex:
            log('NFL game lines failed', eid, ex)
    tds = td_board(model, team_game, upcoming, nxt, max_week, inj, props, byname)
    for nm, legs in out.items():
        st = inj.get(espn.norm(nm), '')
        for l in legs:
            if st:
                l['inj'] = st
                if st in ('Questionable', 'Doubtful') and 'injury report' not in (l.get('flag') or ''):
                    l['flag'] = (l.get('flag', '') + ' Listed %s on the injury report.' % st).strip()
            sk = [x for x in tout.get(l['tm'], []) if re.search(r'\((QB|RB|WR|TE), (Out|Doubtful)\)', x) and espn.norm(x.split(' (')[0]) != espn.norm(nm)]
            if sk:
                l['tmo'] = sk[:4]
    return {'tout': {k: v[:6] for k, v in tout.items()}, 'legs': out, 'glegs': glegs, 'tds': tds, 'bt': bt, 'pbt': pbt, 'cfg': model.cfg, 'lines': lines, 'prior': {k: round(v, 3) for k, v in model.prior.items()}}
