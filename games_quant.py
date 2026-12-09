"""Game-line picks (moneyline and spread) for NFL and NBA.

Model number: ESPN's matchup predictor (FPI for the NFL, BPI for the NBA), an independent win
probability. Market: DraftKings via ESPN, devigged. Blend 0.6 model / 0.4 market, edge against the
price you can bet. Spreads turn the predictor's win chance into a projected margin with a normal
curve (SD 13.5 NFL, 12 NBA). Totals are skipped: there is no independent projection to check them against.
"""
from statistics import NormalDist

import espn
import quant as Q

SD = {'nfl': 13.5, 'nba': 12.0}
N01 = NormalDist()


def _num(x):
    try:
        return float(str(x).replace('+', ''))
    except Exception:
        return None


def pickcenter(s):
    pc = (s.get('pickcenter') or [None])[0]
    if not pc:
        return None
    h, a = pc.get('homeTeamOdds') or {}, pc.get('awayTeamOdds') or {}
    out = {'hml': _num(h.get('moneyLine')), 'aml': _num(a.get('moneyLine')),
           'hso': _num(h.get('spreadOdds')), 'aso': _num(a.get('spreadOdds')),
           'total': _num(pc.get('overUnder')), 'details': pc.get('details')}
    sp = _num(pc.get('spread'))
    # ESPN's pickcenter spread is from the home side (negative = home favored)
    out['hsp'] = sp
    # moneylines sometimes live under 'moneyline' blocks instead
    ml = pc.get('moneyline') or {}
    for side, k in (('home', 'hml'), ('away', 'aml')):
        if out[k] is None:
            out[k] = _num(((ml.get(side) or {}).get('close') or {}).get('odds'))
    return out


def predictor(s):
    p = s.get('predictor') or {}
    h = _num((p.get('homeTeam') or {}).get('gameProjection'))
    a = _num((p.get('awayTeam') or {}).get('gameProjection'))
    if h is None or a is None or h + a <= 0:
        return None
    return h / (h + a)


def game_legs(s, sport, home, away, kick, gid):
    """ML and spread legs for one game from its ESPN summary."""
    pc = pickcenter(s)
    ph = predictor(s)
    if not pc or ph is None:
        return []
    sd = SD[sport]
    out = []
    base = {'sport': sport, 'kick': kick, 'gid': gid, 'kind': 'game', 'mf': 1.0}
    # moneyline
    if pc['hml'] is not None and pc['aml'] is not None:
        fh, fa = Q.devig(Q.american_to_prob(pc['hml']), Q.american_to_prob(pc['aml']))
        for tm, opp, ha, pm, mk, odds in ((home, away, 'vs', ph, fh, pc['hml']), (away, home, '@', 1 - ph, fa, pc['aml'])):
            out.append(_leg(dict(base, p=tm, tm=tm, opp=opp, ha=ha, m='%s moneyline' % tm, stat='ml'), pm, mk, odds,
                            'Win chance from ESPN %s.' % ('FPI' if sport == 'nfl' else 'BPI')))
    # spread
    if pc['hsp'] is not None and pc['hso'] is not None and pc['aso'] is not None:
        margin = sd * N01.inv_cdf(min(max(ph, 0.01), 0.99))   # projected home margin
        hsp = pc['hsp']
        ph_cover = 1 - N01.cdf((-hsp - margin) / sd)          # home wins by more than -hsp
        fh, fa = Q.devig(Q.american_to_prob(pc['hso']), Q.american_to_prob(pc['aso']))
        key = sport == 'nfl' and abs(hsp) in (3.0, 7.0)
        for tm, opp, ha, pm, mk, odds, line in ((home, away, 'vs', ph_cover, fh, pc['hso'], hsp),
                                                (away, home, '@', 1 - ph_cover, fa, pc['aso'], -hsp)):
            note = 'Projected margin %s %+.1f from ESPN\'s win chance.' % (home, margin)
            leg = _leg(dict(base, p=tm, tm=tm, opp=opp, ha=ha, m=('%s %+g' % (tm, line)) if line != 0 else '%s pk' % tm,
                            stat='spread', line=line), pm, mk, odds, note)
            if key:
                leg['flag'] = 'Key number: a push at %d is common in the NFL. Chance shown excludes pushes.' % abs(hsp)
            out.append(leg)
    return out


def _leg(base, pm, mk, odds, note):
    pm = min(max(pm, 0.01), 0.99)
    p = Q.W_MODEL * pm + (1 - Q.W_MODEL) * mk
    be = Q.american_to_prob(odds)
    edge = p - be
    leg = dict(base, model=round(pm, 3), mkt=round(mk, 3), msrc='DraftKings two-way price, devigged', odds=int(odds),
               est=False, be=round(be, 3), note=note)
    check = edge > Q.CHECK_EDGE
    if check:
        p = be + Q.CHECK_EDGE + 0.5 * (edge - Q.CHECK_EDGE)
        edge = p - be
    leg.update({'prob': round(p, 3), 'edge': round(edge, 3), 'ev': round(p * (1 + Q.payout(odds)) - 1, 3),
                'kelly': Q.kelly(p, odds), 'fair': Q.prob_to_american(p), 'take': Q.prob_to_american(max(p - Q.PICK_EDGE, 0.01))})
    if check:
        leg['kelly'] = round(leg['kelly'] / 2, 4)
        leg['status'], leg['why'] = 'check', 'Edge over +8 before shrinking: the model and the market disagree a lot. Size smaller.'
    elif edge >= Q.PICK_EDGE:
        leg['status'], leg['why'] = 'pick', 'Sweet spot (+2 to +5).' if edge <= 0.05 else 'Edge +5 to +8.'
    elif p >= 0.7:
        leg['status'], leg['why'] = 'pass', 'High probability but overpriced.'
    else:
        leg['status'], leg['why'] = 'pass', 'Edge %+.1f, under the +2 bar.' % (edge * 100)
    leg['sc'] = Q.grade(leg)
    leg['gr'] = Q.letter(leg)
    return leg


def summaries(gj, sport_path, ids):
    out = {}
    for eid in ids:
        try:
            out[eid] = gj(espn.SITE + sport_path + '/summary?event=' + eid)
        except Exception:
            out[eid] = {}
    return out
