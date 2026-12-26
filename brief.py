"""Peter's morning betting briefing.

python3 brief.py wagers.json [bank]
wagers.json is the page's `wagers` collection as a list of documents (db_list output, or {id: data}).
Reads index.html for results, today's tickets and the Matrix, grades every placed bet the same way the page
does, and prints the briefing as JSON: {date, md, bank, ...}. md is phone-friendly text for the push message
and the card on the Picks tab."""
import datetime as dt
import json
import re
import sys
from zoneinfo import ZoneInfo

ET = ZoneInfo('America/New_York')


def const(src, name, default):
    m = re.search(r'const %s = (.*?);\n' % name, src)
    if not m:
        return default
    try:
        return json.loads(m.group(1))
    except Exception:
        return default


def payout(a):
    a = float(a)
    return a / 100 if a > 0 else 100 / -a


def day_of(iso):
    if not iso:
        return None
    try:
        return dt.datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(ET).date()
    except Exception:
        return None


def when(iso):
    t = dt.datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(ET)
    return t.strftime('%-I:%M %p').replace(':00 ', ' ')


def money(v, sign=False):
    s = ('%.2f' % abs(v)).rstrip('0').rstrip('.')
    return ('-$' if v < 0 else ('+$' if sign and v > 0 else '$')) + s


def am(o):
    return ('+%d' % o) if o and o > 0 else str(o)


def leg_res(r, s):
    if not r:
        return None
    for l in (r.get('legs') or []) + (r.get('alt') or []):
        if l.get('p', '') + ' ' + l.get('m', '') == s or l.get('m') == s:
            return l
    return None


def status(w, R, S):
    if w.get('manual'):
        return w['manual']
    if w.get('shadow'):
        return 'pending'
    if w.get('kind') == 'ticket':
        r = R.get(w.get('ref'))
        if not r:
            return 'pending'
        legs = [s for s in w.get('legs') or [] if not s.endswith(' (yours)')]
        rs = [(leg_res(r, s) or {}).get('r') for s in legs]
        if not rs:
            return r.get('res') or 'pending'
        if 0 in rs:
            return 'lost'
        if None in rs or w.get('custom'):
            return 'pending'
        return 'void' if all(x == 2 for x in rs) else 'won'
    if w.get('vt'):
        g = leg_res(R.get(w['vt']), (w.get('legs') or [''])[0]) or {}
        return {1: 'won', 0: 'lost', 2: 'void'}.get(g.get('r'), 'pending')
    if w.get('td'):
        r = R.get(w['td']) or {}
        g = next((l for l in r.get('legs', []) if l.get('p') == w.get('player')), {})
        return {1: 'won', 0: 'lost', 2: 'void'}.get(g.get('r'), 'pending')
    return {1: 'won', 0: 'lost', 2: 'void'}.get(S.get(w.get('ref')), 'pending')


def pl(w, st):
    return w['stake'] * payout(w['odds']) if st == 'won' else -w['stake'] if st == 'lost' else 0


def rec_stake(x, bank):
    L = x.get('legs') or []
    if not L:
        return 0
    if x.get('kind') in ('family', 'td'):
        return 1
    if x.get('kind') == 'value':
        return sum(max(1, round(l['kelly'] * bank)) for l in L if l.get('kelly') is not None and (l.get('edge') or 0) >= .02)
    p, dec = x.get('hit'), x.get('book')
    if not dec and x.get('book_am') is not None:
        dec = 1 + payout(x['book_am'])
    if not p or not dec:
        return 0
    b = dec - 1
    f = (b * p - (1 - p)) / b
    return max(1, round(min(.25 * f, .025) * bank)) if f > 0 else 0


def main():
    raw = json.load(open(sys.argv[1]))
    if isinstance(raw, dict):
        raw = [dict(v, id=k) if isinstance(v, dict) else v for k, v in raw.items()]
    W = [d.get('data', d) for d in raw]
    W = [w for w in W if isinstance(w, dict) and w.get('stake')]
    bank0 = float(sys.argv[2]) if len(sys.argv) > 2 else 100.0
    src = open('index.html').read()
    R, S = const(src, 'RESULTS', {}), const(src, 'SINGLES_RES', {})
    P, PER = const(src, 'PARLAYS', []), const(src, 'PERSONAS', {})
    built = const(src, 'BUILT', '')
    today = dt.datetime.now(ET).date()
    yday = today - dt.timedelta(days=1)

    for w in W:
        w['_st'] = status(w, R, S)
        w['_pl'] = pl(w, w['_st'])
    settled = [w for w in W if w['_st'] in ('won', 'lost')]
    bank = bank0 + sum(w['_pl'] for w in settled)
    won = sum(1 for w in settled if w['_st'] == 'won')

    # live leg info (injury, news, scouting) from today's board
    info = {}
    for x in P:
        for l in x.get('legs') or []:
            info[l.get('p', '') + ' ' + l.get('m', '')] = l

    def bot(x):
        a = x.get('analyst') or ''
        p = PER.get(a) or {}
        return p.get('name') or a or 'Parlay Pal'

    out = ['Morning briefing, %s' % today.strftime('%A %b %-d'), '']
    out.append('Bankroll %s (started %s, %s overall, %d-%d on settled bets).' % (money(bank), money(bank0), money(bank - bank0, True), won, len(settled) - won))

    yw = [w for w in settled if day_of(w.get('kick') or w.get('placed')) == yday]
    if yw:
        out += ['', 'Yesterday']
        for w in yw:
            out.append('%s %s at %s: %s, %s' % (w.get('title') or 'Bet', money(w['stake']), am(w['odds']), w['_st'], money(w['_pl'], True)))
        out.append('Day: %s' % money(sum(w['_pl'] for w in yw), True))

    open_today = sorted([w for w in W if w['_st'] == 'pending' and day_of(w.get('kick')) == today], key=lambda w: w.get('kick') or '')
    later = [w for w in W if w['_st'] == 'pending' and (day_of(w.get('kick')) or today) > today]
    if open_today:
        out += ['', 'Your bets today (locked)']
        for w in open_today:
            out.append('%s  %s, %s at %s, pays %s' % (when(w['kick']), w.get('title') or 'Bet', money(w['stake']), am(w['odds']), money(w['stake'] * (1 + payout(w['odds'])))))
            for s in w.get('legs') or []:
                l = info.get(s) or {}
                note = []
                if l.get('inj'):
                    note.append('injury report: %s' % l['inj'])
                if (l.get('news') or {}).get('risk'):
                    note.append('injury news: %s' % l['news'].get('h'))
                out.append('   %s%s' % (s, ('  (check: ' + '; '.join(note) + ')') if note else ''))
    elif not later:
        out += ['', 'No bets placed for today yet.']

    placed_refs = {w.get('ref') for w in W}
    todays = sorted([x for x in P if x.get('legs') and day_of(x.get('kick')) == today and x.get('id') not in placed_refs
                     and (x.get('kick') or '') > dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M')], key=lambda x: x.get('kick') or '')
    if todays:
        out += ['', 'On the board today (quarter Kelly off %s)' % money(round(bank))]
        tot = 0
        for x in todays:
            st = rec_stake(x, bank)
            tot += st
            price = am(x['book_am']) if x.get('book_am') is not None else 'singles'
            tag = ' (lottery)' if x.get('kind') in ('family', 'td') else ''
            out.append('%s  %s: %s, %s, bet %s%s' % (when(x['kick']), bot(x), x.get('title'), price, money(st), tag))
        cap = round(bank * .16)
        out.append('All of it: %s. Keep the day under about %s, biggest edges first.' % (money(tot), money(cap)))
    if later:
        out += ['', 'Also open: %d bet%s for later days, %s at risk.' % (len(later), '' if len(later) == 1 else 's', money(sum(w['stake'] for w in later)))]
    out += ['', 'Data built %s. Nothing is a lock.' % (when(built) + ' ET' if built else 'unknown')]
    print(json.dumps({'date': today.isoformat(), 'bank': round(bank, 2), 'open': len(open_today), 'md': '\n'.join(out), 'built': built}))


if __name__ == '__main__':
    main()
