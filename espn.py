"""Small helpers for ESPN's public JSON (scoreboards, DraftKings lines and player props)."""
import json
import os
import re
import unicodedata

CORE = 'https://sports.core.api.espn.com/v2/sports/'
SITE = 'https://site.api.espn.com/apis/site/v2/sports/'
SUFFIX = {'jr', 'sr', 'ii', 'iii', 'iv', 'v'}


def norm(name):
    s = unicodedata.normalize('NFKD', name or '').encode('ascii', 'ignore').decode().lower()
    s = re.sub(r"[.'’\-]", ' ', s)
    parts = [p for p in s.split() if p not in SUFFIX]
    return ' '.join(parts)


def athlete_id(item):
    ref = (item.get('athlete') or {}).get('$ref', '')
    m = re.search(r'/athletes/(\d+)', ref)
    return m.group(1) if m else None


_S = None


def once(url):
    """One GET with no retries (a 404 here just means nothing is posted yet)."""
    global _S
    import requests
    if _S is None:
        _S = requests.Session()
        _S.headers['User-Agent'] = 'fantasy-control-room'
    r = _S.get(url, timeout=30)
    if r.status_code != 200:
        raise RuntimeError(r.status_code)
    return r.json()


def prop_bets(gj, path, event_id, max_pages=4):
    """All DraftKings prop rows for one event (path like 'football/leagues/nfl')."""
    items = []
    for page in range(1, max_pages + 1):
        url = CORE + '%s/events/%s/competitions/%s/odds/100/propBets?limit=1000&page=%d' % (path, event_id, event_id, page)
        try:
            d = once(url)
        except Exception:
            break
        items += d.get('items', [])
        if page >= d.get('pageCount', 1):
            break
    return items


def parse_props(items, main_map, ladder_map):
    """Turn prop rows into {athlete_id: {stat: {'line', 'over', 'under', 'open', 'ladder': {t: odds}}}}.

    DraftKings O/U rows come in pairs for the same line; the first of each pair is the Over
    (checked against the milestone ladder, where N+ always matches the first price).
    """
    out = {}
    seen = {}
    for it in items:
        aid = athlete_id(it)
        if not aid:
            continue
        name = (it.get('type') or {}).get('name', '')
        tgt = ((it.get('current') or {}).get('target') or {}).get('value')
        odds = (((it.get('odds') or {}).get('american') or {}).get('value'))
        if name in main_map and tgt is not None:
            stat = main_map[name]
            k = (aid, stat, tgt)
            seen[k] = seen.get(k, 0) + 1
            rec = out.setdefault(aid, {}).setdefault(stat, {'ladder': {}})
            # several lines can be listed while a line moves; keep the one listed most recently (last)
            if rec.get('line') != tgt:
                rec.update({'line': tgt, 'over': None, 'under': None, 'upd': it.get('lastUpdated'),
                            'open': ((it.get('open') or {}).get('target') or {}).get('value')})
                seen[k] = 1
            if odds is not None:
                if seen[k] == 1:
                    rec['over'] = int(float(odds))
                elif seen[k] == 2:
                    rec['under'] = int(float(odds))
        elif name in ladder_map and tgt is not None:
            stat = ladder_map[name]
            rec = out.setdefault(aid, {}).setdefault(stat, {'ladder': {}})
            rec['ladder'][str(int(tgt))] = int(float(odds)) if odds is not None else None
    return out


def game_lines(comp):
    """Spread/total/moneyline from a scoreboard competition (DraftKings via ESPN)."""
    o = (comp.get('odds') or [None])[0]
    if not o:
        return None
    try:
        total = float(o.get('overUnder')) if o.get('overUnder') is not None else None
    except Exception:
        total = None
    home = next((c for c in comp['competitors'] if c['homeAway'] == 'home'), None)
    away = next((c for c in comp['competitors'] if c['homeAway'] == 'away'), None)
    sp = o.get('spread')
    try:
        sp = float(sp)
    except Exception:
        sp = None
    # ESPN's spread is from the home team's side when home is favored and the away side otherwise;
    # use the details string ("NY -5.5") to be safe.
    det = o.get('details') or ''
    m = re.match(r'([A-Z]+)\s+([-+]?\d+(\.\d+)?)', det)
    home_spread = None
    if m and home and away:
        ab, val = m.group(1), float(m.group(2))
        if ab == home['team']['abbreviation']:
            home_spread = val
        elif ab == away['team']['abbreviation']:
            home_spread = -val
    elif det.upper().startswith('EVEN'):
        home_spread = 0.0
    out = {'total': total, 'home_spread': home_spread}
    if total is not None and home_spread is not None:
        out['home_pts'] = round((total - home_spread) / 2, 1)
        out['away_pts'] = round((total + home_spread) / 2, 1)
    ml = o.get('moneyline') or {}
    for side in ('home', 'away'):
        try:
            out[side + '_ml'] = int(str(((ml.get(side) or {}).get('close') or {}).get('odds')).replace('+', ''))
        except Exception:
            pass
    return out


def load_json(path, default):
    try:
        with open(path) as f:
            return json.load(f)
    except Exception:
        return default


def save_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        json.dump(obj, f, separators=(',', ':'))
