"""Ticket builder by the house rules: only legs that are picks (edge +2 or more), one leg per player and per
game outcome, joint chance with a named same-game correlation adjustment, fair price vs the book's payout,
and warnings when tickets share a leg."""
import datetime as dt
from zoneinfo import ZoneInfo

import quant as Q

ET = ZoneInfo('America/New_York')
SGP_TRIM = 0.80   # books usually pay same-game parlays well under the multiplied price


def _side(l):
    if l.get('stat') in ('ml', 'spread'):
        return 'team:' + l.get('tm', '')
    m = l.get('m', '')
    return 'under' if m.startswith('Under') else 'over'


def ticket(tid, title, kind, sport, legs, sgp=False):
    legs = [dict(l) for l in legs]
    joint = 1.0
    dec = 1.0
    for l in legs:
        joint *= l['prob']
        dec *= 1 + Q.payout(l['odds'])
    corr = []
    adj = 1.0
    for i in range(len(legs)):
        for j in range(i + 1, len(legs)):
            a, b = legs[i], legs[j]
            if a.get('gid') != b.get('gid'):
                continue
            sa, sb = _side(a), _side(b)
            if sa.startswith('team') or sb.startswith('team'):
                continue
            same_team = a.get('tm') == b.get('tm')
            rush = {'rush yds', 'rush + rec yds'}
            if same_team and sa == sb:
                adj *= 1.04
                corr.append('%s and %s are on the same team and both need %ss: they tend to hit or miss together.' % (a['p'], b['p'], sa))
            elif same_team:
                adj *= 0.96
                corr.append('%s and %s are teammates on opposite sides (an over and an under): they pull against each other.' % (a['p'], b['p']))
            elif sa != sb and a.get('stat') in rush and b.get('stat') in rush:
                adj *= 1.03
                corr.append('%s and %s fit one script: the team that leads runs more, the team that trails runs less.' % (a['p'], b['p']))
            elif sa == sb == 'over' and a.get('stat') not in rush and b.get('stat') not in rush:
                adj *= 1.03
                corr.append('%s and %s both want a shootout.' % (a['p'], b['p']))
    joint = min(joint * adj, 0.99)
    book = dec * (SGP_TRIM if sgp and len(legs) > 1 else 1.0)
    out = {'id': tid, 'title': title, 'kind': kind, 'sport': sport, 'kick': min(l['kick'] for l in legs) if legs else None,
           'legs': legs, 'hit': round(joint, 4), 'one_in': round(1 / joint, 1) if joint > 0 else None,
           'fair': Q.prob_to_american(joint), 'dec': round(dec, 3), 'book': round(book, 3),
           'book_am': Q.prob_to_american(1 / book) if book > 1 else None,
           'ev': round(joint * book - 1, 3), 'ret10': round(10 * book, 2), 'corr': corr, 'sgp': sgp,
           'est': any(l.get('est') for l in legs)}
    return out


def napping(tid, title, kind, sport, kick, why):
    return {'id': tid, 'title': title, 'kind': kind, 'sport': sport, 'kick': kick, 'legs': [], 'why': why}


def eligible(l, min_prob=0.5):
    return l.get('status') == 'pick' and not l.get('flag') and l.get('prob', 0) >= min_prob and l.get('odds') is not None


def pick_legs(pool, n, per_team=None, one_per_game=False):
    used_p, used_g, team_n, out = set(), set(), {}, []
    for l in sorted(pool, key=lambda l: -l['sc']):
        if l['p'] in used_p:
            continue
        g = l.get('gid')
        if one_per_game and g in used_g:
            continue
        if per_team and team_n.get(l.get('tm'), 0) >= per_team:
            continue
        if any(o.get('gid') == g and o.get('tm') == l.get('tm') and _side(o) != _side(l) for o in out):
            continue  # teammates on opposite sides of the script pull against each other
        if l.get('stat') in ('ml', 'spread') and any(o.get('gid') == g and o.get('stat') in ('ml', 'spread') for o in out):
            continue  # moneyline and spread on one game are basically the same bet
        out.append(l)
        used_p.add(l['p'])
        used_g.add(g)
        team_n[l.get('tm')] = team_n.get(l.get('tm'), 0) + 1
        if len(out) >= n:
            break
    return out


def slot_nfl(kick):
    t = dt.datetime.fromisoformat(kick.replace('Z', '+00:00')).astimezone(ET)
    day, hr = t.strftime('%A'), t.hour + t.minute / 60
    if hr >= 19.5:
        return day + ' Night', True
    if day == 'Sunday':
        return ('Sunday 1 PM slate' if hr < 15.5 else 'Sunday 4 PM slate'), False
    # holiday and Saturday day games (Christmas, Thanksgiving, late-season Saturdays): each game gets its own ticket
    return ('%s %s' % (day, t.strftime('%-I:%M %p').replace(':00', ''))), True


def nfl_tickets(nflq, week):
    if not nflq:
        return []
    legs = [l for ls in nflq['legs'].values() for l in ls] + nflq.get('glegs', [])
    out = []
    by_slot = {}
    for g in nflq['lines']:
        name, prime = slot_nfl(g['kick'])
        if not name:
            continue
        pool = [l for l in legs if l.get('gid') == g['id'] and eligible(l)]
        title = '%s: %s at %s' % (name, g['away'], g['home'])
        tid = 'nfl-%s-%s@%s' % (week, g['away'], g['home'])
        if prime:
            pk = pick_legs(pool, 3, per_team=2)
            if len(pk) >= 2:
                out.append(ticket(tid, title, 'game', 'nfl', pk, sgp=True))
            else:
                why = 'Player props are not posted yet for this game.' if not g.get('nprops') else 'Fewer than two legs clear the +2 edge bar. Pass.'
                out.append(napping(tid, title, 'game', 'nfl', g['kick'], why))
        else:
            by_slot.setdefault(name, []).append((g, pool))
    for name, items in by_slot.items():
        pool = [l for _, p in items for l in p]
        pk = pick_legs(pool, 4, one_per_game=True)
        kick = min(g['kick'] for g, _ in items)
        tid = 'nfl-%s-%s' % (week, name)
        if len(pk) >= 2:
            out.append(ticket(tid, name + ' (one leg per game)', 'slate', 'nfl', pk))
        else:
            posted = sum(1 for g, _ in items if g.get('nprops'))
            why = ('Props are posted for %d of %d games so far. DraftKings usually fills the Sunday board by Thursday or Friday.' % (posted, len(items))) if posted < len(items) else 'Fewer than two games have a +2 edge. Pass.'
            out.append(napping(tid, name, 'slate', 'nfl', kick, why))
    out.sort(key=lambda x: x['kick'] or '')
    return out


FAMILY_TARGET = 10000   # +10000: a dollar comes back as $101


def _sunday_on(kick):
    t = dt.datetime.fromisoformat(kick.replace('Z', '+00:00')).astimezone(ET)
    return t.strftime('%A') in ('Sunday', 'Monday')


def love(l):
    """How much we like a leg this week, price aside: the model's chance, pushed up by a matchup that helps
    the side we are on and by a player who keeps clearing this line."""
    mf = l.get('mf') or 1.0
    mu = mf if (l.get('side') or 'over') == 'over' else 1 / mf
    f = (l.get('mx') or {}).get('l10')
    form = (f[0] / f[1] - 0.5) if f and f[1] >= 5 else 0
    return l.get('prob', 0) * mu ** 2 * (1 + 0.3 * form)


def family_ticket(nflq, week):
    """Pops' Feed the Family: a lottery ticket of things we love this week, one leg per Sunday and Monday game.
    Not an edge play: each leg is the one in its game we like most on matchup and form, priced or not, stacked
    to six to eight legs. A dollar, for fun."""
    tid = 'nfl-%s-family' % week
    title = 'Feed the Family (week %s)' % week
    if not nflq:
        return []
    games = [g for g in nflq['lines'] if _sunday_on(g['kick'])]
    if not games:
        return []
    gids = {g['id'] for g in games}
    legs = [l for ls in nflq['legs'].values() for l in ls] + nflq.get('glegs', [])
    pool = [l for l in legs if l.get('gid') in gids and not l.get('flag') and l.get('prob', 0) >= 0.55 and l.get('odds') is not None]
    best = {}
    for l in sorted(pool, key=lambda l: -love(l)):
        best.setdefault(l['gid'], l)   # the leg we love most in each game
    pk = sorted(best.values(), key=lambda l: -love(l))[:8]
    kick = min(g['kick'] for g in games)
    if len(pk) < 5:
        posted = sum(1 for g in games if g.get('nprops'))
        why = ('Only %d of %d Sunday and Monday games have DraftKings props up so far. The board usually fills in by Friday.' % (posted, len(games))) \
            if posted < len(games) else 'Fewer than five games have a leg we like this week.'
        return [napping(tid, title, 'family', 'nfl', kick, why)]
    t = ticket(tid, title, 'family', 'nfl', pk)
    t['lottery'] = True
    return [t]


PLUS_MIN = 0.30   # a plus-money TD leg has to be at least this likely (about +233 fair)


def td_ticket(nflq, week, n=5, mine=None):
    """Teddy's five anytime TD picks for the week, a lottery ticket built on matchups: each pick is a big
    share of his team's red-zone work against a defense that gives up red-zone TDs. Your own picks go in first and stay (mine['in'], with
    snapshots in mine['legs'] so they survive their kickoff); anyone you swapped out (mine['out']) is skipped.
    Then one plus-money scorer with the best matchup, then the likeliest scorers, one per team, Sunday on."""
    tid = 'nfl-%s-td' % week
    title = 'Anytime TDs (week %s)' % week
    if not nflq:
        return []
    mine = mine or {}
    tds = nflq.get('tds', [])
    live = {l['p']: l for l in tds}
    out, teams = [], set()
    for nm in mine.get('in', []):
        l = live.get(nm) or (mine.get('legs') or {}).get(nm)
        if l:
            l = dict(l, mine=True)
            out.append(l)
            teams.add(l['tm'])
    skip = set(mine.get('out', [])) | {l['p'] for l in out}
    pool = [l for l in tds if _sunday_on(l['kick']) and l['p'] not in skip and not l.get('flag')]
    # matchup first: only scorers facing a defense that is average or worse at stopping them, ranked by
    # expected TDs times that matchup twice over; fall back to everyone if the slate is thin
    good = [l for l in pool if (l.get('dfac') or 1) >= 1.0]
    if len(good) >= n + 2:
        pool = good

    def love(l):
        return (l.get('proj') or l['prob']) * (l.get('dfac') or 1) ** 2
    if not any(l['prob'] < 0.5 for l in out):
        plus = [l for l in pool if PLUS_MIN <= l['prob'] < 0.5 and l['tm'] not in teams]
        plus.sort(key=lambda l: (-love(l), -l['prob']))
        if plus:
            l = dict(plus[0], plus=True)
            out.append(l)
            teams.add(l['tm'])
    # touchdowns we love: big expected TDs against a defense that leaks them in the red zone
    for l in sorted(pool, key=lambda l: -love(l)):
        if len(out) >= n:
            break
        if l['tm'] in teams or l['p'] in {x['p'] for x in out}:
            continue
        out.append(l)
        teams.add(l['tm'])
    if len(out) < n:
        games = [g for g in nflq['lines'] if _sunday_on(g['kick'])]
        kick = min((g['kick'] for g in games), default=None)
        return [napping(tid, title, 'td', 'nfl', kick, 'Sunday lines are not up yet, so I cannot size the team totals.')] if kick else []
    out.sort(key=lambda l: (not l.get('mine'), bool(l.get('plus')), -l['prob']))
    exp = sum(l['prob'] for l in out)
    # one parlay: every leg is a different team, so the chances multiply
    hit, dec = 1.0, 1.0
    for l in out:
        hit *= l['prob']
        dec *= 1 + Q.payout(l['take'])
    return [{'id': tid, 'title': title, 'kind': 'td', 'sport': 'nfl', 'legs': out, 'exp': round(exp, 2), 'nprice': True,
             'hit': round(hit, 4), 'fair_am': Q.prob_to_american(hit), 'take_am': round((dec - 1) * 100),
             # your own picks are held by snapshot, so the card keeps updating until Teddy's first Sunday game
             'kick': min((l['kick'] for l in out if not l.get('mine')), default=min(l['kick'] for l in out))}]


VALUE_NAMES = {'nfl': 'Value singles: NFL sides', 'nba': 'Value singles: NBA sides', 'ufc': 'Value singles: fights'}


def value_ticket(sport, legs, tid, kick_default=None, n=5):
    """A value desk per sport: single moneyline or spread bets where our price beats the book's by +2 or more.
    One per game, real DraftKings prices only, games that have not started, best edge first."""
    now = dt.datetime.now(dt.timezone.utc).isoformat()[:16]
    pool = [l for l in legs if l.get('stat') in ('ml', 'spread') and eligible(l) and not l.get('est') and l.get('kick', '') > now]
    best = {}
    for l in sorted(pool, key=lambda l: -l['edge']):
        best.setdefault(l.get('gid') or l['p'], l)
    pk = sorted(best.values(), key=lambda l: -l['edge'])[:n]
    title = VALUE_NAMES[sport]
    if not pk:
        if not kick_default:
            return []
        why = 'No moneyline or spread clears +2 at a real price right now. No bet is a fine bet.'
        return [napping(tid, title, 'value', sport, kick_default, why)]
    pk.sort(key=lambda l: l['kick'])
    return [{'id': tid, 'title': title, 'kind': 'value', 'sport': sport, 'kick': pk[0]['kick'], 'legs': pk,
             'exp': round(sum(l['prob'] for l in pk), 2)}]


def nba_tickets(nbaq):
    if not nbaq or not nbaq.get('slate'):
        return []
    legs = [l for ls in nbaq['legs'].values() for l in ls] + nbaq.get('glegs', [])
    pool = [l for l in legs if eligible(l)]
    day = nbaq['day'].replace('-', '')
    kick = min(g['kick'] for g in nbaq['slate'])
    out = []
    pk = pick_legs(pool, 4, one_per_game=True)
    title = 'NBA tonight (one leg per game)'
    if len(pk) >= 2:
        out.append(ticket('nba-%s-slate' % day, title, 'slate', 'nba', pk))
    else:
        why = 'Player props usually post the morning of the game.' if not any(g['nprops'] for g in nbaq['slate']) else 'Fewer than two games have a +2 edge. Pass.'
        out.append(napping('nba-%s-slate' % day, title, 'slate', 'nba', kick, why))
    # best single game
    best = None
    for g in nbaq['slate']:
        gp = pick_legs([l for l in pool if l.get('gid') == g['id']], 3, per_team=2)
        if len(gp) >= 2:
            t = ticket('nba-%s-%s' % (day, g['id']), 'NBA %s at %s' % (g['away'], g['home']), 'game', 'nba', gp, sgp=True)
            if best is None or t['ev'] > best['ev']:
                best = t
    if best:
        out.append(best)
    return out


def ufc_tickets(ufcq):
    if not ufcq or not ufcq.get('event'):
        return []
    pool = [l for l in ufcq['legs'] if eligible(l, 0.35)]
    pk = pick_legs(pool, 3, one_per_game=True)
    tid = 'ufc-%s' % (ufcq['date'] or '')[:10]
    if len(pk) >= 2:
        return [ticket(tid, ufcq['event'], 'card', 'ufc', pk)]
    return [napping(tid, ufcq['event'], 'card', 'ufc', ufcq['date'], 'Fewer than two fights have a +2 edge with a clean read. Pass.')]


def shared(tickets):
    """Warn when one leg sits on more than one ticket."""
    seen = {}
    for t in tickets:
        for l in t['legs']:
            seen.setdefault((l['p'], l['m']), []).append(t['title'])
    for t in tickets:
        w = []
        for l in t['legs']:
            others = [x for x in seen[(l['p'], l['m'])] if x != t['title']]
            if others:
                w.append('%s %s is also on: %s. If it misses, those die too.' % (l['p'], l['m'], '; '.join(others)))
        if w:
            t['shared'] = w
    return tickets
