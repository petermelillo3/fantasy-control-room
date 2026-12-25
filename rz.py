"""Red-zone matchups from nflverse play-by-play: how often each defense gives up touchdowns inside its 20,
and how much of his team's red-zone work each player gets. Used by the anytime TD model."""
import io

import pandas as pd

COLS = ['season_type', 'week', 'posteam', 'defteam', 'yardline_100', 'rush_attempt', 'pass_attempt', 'rush_touchdown',
        'pass_touchdown', 'rusher_player_id', 'receiver_player_id', 'two_point_attempt', 'qb_kneel']
K = 6   # games of league average blended into each defense


def load(season, get):
    url = 'https://github.com/nflverse/nflverse-data/releases/download/pbp/play_by_play_%s.csv.gz' % season
    d = pd.read_csv(io.BytesIO(get(url).content), compression='gzip', usecols=lambda c: c in COLS, low_memory=False)
    d = d[(d.season_type == 'REG') & (d.two_point_attempt != 1) & (d.qb_kneel != 1)]
    return d[d.yardline_100 <= 20].copy()


def build(rzp, week):
    """Everything before `week`. defense[team]: red-zone rush and pass TDs allowed per game, shrunk to the
    league, as factors against average, with ranks (1 = gives up the most). player[gsis]: red-zone carries,
    targets and his share of his team's red-zone opportunities."""
    d = rzp[rzp.week < week]
    if d.empty:
        return None
    games = d.groupby('defteam').week.nunique()
    dg = d.groupby('defteam').agg(rtd=('rush_touchdown', 'sum'), ptd=('pass_touchdown', 'sum'), ratt=('rush_attempt', 'sum'))
    n = games.sum()
    lr, lp = dg.rtd.sum() / n, dg.ptd.sum() / n
    out = {'lg': {'rtd': round(lr, 3), 'ptd': round(lp, 3)}, 'def': {}, 'ply': {}}
    for t, r in dg.iterrows():
        g = int(games[t])
        out['def'][t] = {'g': g, 'rtd_pg': round(r.rtd / g, 2), 'ptd_pg': round(r.ptd / g, 2),
                         'rf': round(max(.75, min(1.35, (r.rtd + K * lr) / (g + K) / lr)), 3) if lr else 1.0,
                         'pf': round(max(.75, min(1.35, (r.ptd + K * lp) / (g + K) / lp)), 3) if lp else 1.0}
    for key, col in (('rrk', 'rtd_pg'), ('prk', 'ptd_pg')):
        for i, t in enumerate(sorted(out['def'], key=lambda t: -out['def'][t][col])):
            out['def'][t][key] = i + 1
    out['n'] = len(out['def'])
    # player red-zone opportunity share: carries plus targets, against his team's
    car = d[d.rush_attempt == 1].groupby(['posteam', 'rusher_player_id']).size()
    tgt = d[d.pass_attempt == 1].dropna(subset=['receiver_player_id']).groupby(['posteam', 'receiver_player_id']).size()
    team_opp = d[(d.rush_attempt == 1) | (d.pass_attempt == 1)].groupby('posteam').size()
    pl = {}
    for (t, pid), v in car.items():
        pl.setdefault(pid, {'tm': t, 'car': 0, 'tgt': 0})['car'] += int(v)
    for (t, pid), v in tgt.items():
        pl.setdefault(pid, {'tm': t, 'car': 0, 'tgt': 0})['tgt'] += int(v)
    for pid, r in pl.items():
        tot = team_opp.get(r['tm'], 0)
        r['share'] = round((r['car'] + r['tgt']) / tot, 3) if tot else 0
    out['ply'] = pl
    return out
