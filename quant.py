"""Parlay Pal's pricing engine.

Every leg gets three numbers:
  prob   chance the leg hits, from a fitted distribution of the player's recent games,
         with the mean moved by this week's matchup
  edge   prob minus the sportsbook's no-vig chance for the same outcome
  mf     the matchup multiplier applied to the player's average (defense x game script x rest)

Counts (catches, TDs, rebounds, assists, threes) use a negative binomial. Yardage and points
use a gamma. Both are fitted to a recency-weighted mean and variance, with the variance
shrunk toward a typical value for that stat so a five-game sample cannot claim too much.
"""
import math

from scipy import stats as st

COUNT = 'count'
CONT = 'cont'


# --------------------------------------------------------------- odds math
def american_to_prob(a):
    a = float(a)
    return 100.0 / (a + 100.0) if a > 0 else -a / (-a + 100.0)


def prob_to_american(p):
    p = min(max(p, 0.001), 0.999)
    return int(round(-100 * p / (1 - p))) if p >= 0.5 else int(round(100 * (1 - p) / p))


def devig(p1, p2):
    """Two implied probabilities that sum past 1 (the book's cut). Returns the fair pair."""
    s = p1 + p2
    return p1 / s, p2 / s


def payout(a):
    """Profit per $1 staked at American odds a."""
    a = float(a)
    return a / 100.0 if a > 0 else 100.0 / -a


def ev(prob, a):
    """Expected profit per $1 at American odds a."""
    return prob * payout(a) - (1 - prob)


# ------------------------------------------------------------ distributions
def ew_stats(values, half_life):
    """Recency-weighted mean and variance (newest game counts most)."""
    n = len(values)
    if not n:
        return 0.0, 0.0
    w = [0.5 ** ((n - 1 - i) / half_life) if half_life else 1.0 for i in range(n)]
    sw = sum(w)
    m = sum(wi * x for wi, x in zip(w, values)) / sw
    v = sum(wi * (x - m) ** 2 for wi, x in zip(w, values)) / sw
    # small-sample correction (effective sample size)
    neff = sw * sw / sum(wi * wi for wi in w)
    if neff > 1.5:
        v *= neff / (neff - 1)
    return m, v


class Dist:
    """A fitted outcome distribution for one stat."""

    def __init__(self, kind, mean, var):
        self.kind = kind
        self.mean = max(mean, 0.01)
        self.var = max(var, 1e-6)
        if kind == COUNT:
            if self.var <= self.mean * 1.02:
                self.d = st.poisson(self.mean)
            else:
                r = self.mean ** 2 / (self.var - self.mean)
                self.d = st.nbinom(r, r / (r + self.mean))
        else:
            k = self.mean ** 2 / self.var
            self.d = st.gamma(k, scale=self.var / self.mean)

    def at_least(self, t):
        """P(X >= t) for a whole-number milestone like 5+ catches or 70+ yards."""
        if self.kind == COUNT:
            return float(self.d.sf(math.ceil(t) - 1))
        return float(self.d.sf(t - 0.5))

    def over(self, line):
        """P(X > line) for a half-point line like 4.5."""
        if self.kind == COUNT:
            return float(self.d.sf(math.floor(line)))
        return float(self.d.sf(line))

    def q(self, p):
        return float(self.d.ppf(p))


def fit(kind, values, half_life, prior_disp, k=4.0, factor=1.0):
    """Fit a distribution to past games and scale its mean by the matchup factor.

    prior_disp is the typical variance-to-mean ratio (counts) or coefficient of variation
    (yardage/points) for this stat; the sample variance is pulled toward it with weight k games.
    """
    m, v = ew_stats(values, half_life)
    n = len(values)
    m = max(m, 0.05)
    vprior = m * prior_disp if kind == COUNT else (prior_disp * m) ** 2
    v = (n * v + k * vprior) / (n + k)
    # keep the same shape when the mean moves: scale variance with the mean
    m2 = m * factor
    v2 = v * factor if kind == COUNT else v * factor * factor
    return Dist(kind, m2, v2)


def market_dist(model, line):
    """The distribution the book's main line implies: same shape as the model, centered so the line is the median."""
    if model.kind == COUNT:
        ratio = model.var / model.mean
    else:
        cv = math.sqrt(model.var) / model.mean
    lo, hi = 0.01, max(line * 4, 1.0)
    for _ in range(60):
        mid = (lo + hi) / 2
        d = Dist(model.kind, mid, mid * ratio if model.kind == COUNT else (cv * mid) ** 2)
        if d.over(line) < 0.5:
            lo = mid
        else:
            hi = mid
    mid = (lo + hi) / 2
    return Dist(model.kind, mid, mid * ratio if model.kind == COUNT else (cv * mid) ** 2)


def shrink_ratio(ratio, games, k):
    """Pull a defense's allowed/average ratio toward 1 by its sample size."""
    w = games / (games + k)
    return 1 + w * (ratio - 1)


def clamp(x, lo, hi):
    return max(lo, min(hi, x))


W_MODEL = 0.6       # house rule: p = 0.6 x model + 0.4 x no-vig market
PICK_EDGE = 0.02    # only edges of +2 points or more are picks
CHECK_EDGE = 0.08   # above +8, something may be missing: shrink and flag


def price_for_be(be):
    """American price whose breakeven is be."""
    return prob_to_american(be)


def kelly(p, a, frac=0.25):
    b = payout(a)
    f = (b * p - (1 - p)) / b
    return round(max(0.0, f) * frac, 4)


# The Matrix feeds these in from our own graded history (matrix.calibration) before the models run
MATRIX_CAL = {}     # (stat, side) -> factor on the model chance, already shrunk toward 1
FORM_W = 0.10       # how far recent form against this exact line can pull the model chance


def price_leg(model, kind_label, threshold=None, line=None, side='over', odds=None, other_odds=None, main_line=None,
              cal=None, w=None, est_price=None, form=None):
    """Price one leg by the house rules.

    model chance  calibrated fitted distribution (threshold: P(X >= t); line: P(over/under))
    market chance two-sided price -> proportional devig; one-sided price -> strip a 4.5% margin;
                  no price but a main line -> read off a distribution centered on that line
    blended       0.6 x model + 0.4 x market
    edge          blended - breakeven of the price you can actually bet
    est_price     a price to assume when the book shows a line but no price (NFL O/U props), labeled as an estimate
    """
    if threshold is not None:
        raw = model.at_least(threshold)
    else:
        raw = model.over(line)
        if side == 'under':
            raw = 1 - raw
    pm = calibrate(raw, cal)
    pm0 = pm
    f = MATRIX_CAL.get((kind_label, side if threshold is None else 'over'))
    if f:
        pm = pm * f
    if form and form[1] >= 6:
        rate = (form[0] + 3 * pm) / (form[1] + 3)
        pm = pm + FORM_W * (rate - pm)
    pm = min(max(pm, 0.01), 0.99)
    out = {'raw': round(raw, 3), 'model': round(pm, 3), 'prob': round(pm, 3)}
    if abs(pm - pm0) >= 0.002:
        out['mxadj'] = round(pm - pm0, 3)
    mkt, src = None, None
    if odds is not None and other_odds is not None:
        mkt = devig(american_to_prob(odds), american_to_prob(other_odds))[0]
        src = 'DraftKings two-way price, devigged'
    elif odds is not None:
        mkt = american_to_prob(odds) / 1.045
        src = 'DraftKings one-way price less a typical 4.5% margin'
    elif main_line is not None:
        md = market_dist(model, main_line)
        mkt = md.at_least(threshold) if threshold is not None else (md.over(line) if side == 'over' else 1 - md.over(line))
        src = 'read off the DraftKings main line (no price shown)'
    p = pm
    if mkt is not None:
        mkt = min(max(mkt, 0.01), 0.99)
        p = W_MODEL * pm + (1 - W_MODEL) * mkt
        out['mkt'] = round(mkt, 3)
        out['msrc'] = src
    price = odds if odds is not None else est_price
    out['take'] = prob_to_american(max(p - PICK_EDGE, 0.01))   # still a +2 edge at this price
    out['fair'] = prob_to_american(p)                         # edge is gone at this price
    if price is None:
        out['prob'] = round(p, 3)
        out['status'] = 'alt' if threshold is not None else 'noprice'
        out['why'] = 'No price posted. Worth it at %s or better.' % fmt_odds(out['take'])
        return out
    be = american_to_prob(price)
    edge = p - be
    check = False
    if edge > CHECK_EDGE:
        check = True
        p = be + CHECK_EDGE + 0.5 * (edge - CHECK_EDGE)
        edge = p - be
    out.update({'prob': round(p, 3), 'odds': int(price), 'est': odds is None, 'be': round(be, 3), 'edge': round(edge, 3),
                'ev': round(p * (1 + payout(price)) - 1, 3), 'kelly': kelly(p, price)})
    if check:
        out['kelly'] = round(out['kelly'] / 2, 4)
        out['status'], out['why'] = 'check', 'Edge over +8 before shrinking. Something may be missing (injury, role, stale line). Size smaller.'
    elif edge >= PICK_EDGE:
        out['status'] = 'pick'
        out['why'] = 'Sweet spot (+2 to +5).' if edge <= 0.05 else 'Edge +5 to +8.'
    elif p >= 0.7:
        out['status'], out['why'] = 'pass', 'High probability but overpriced: fair is %s, book is %s.' % (fmt_odds(out['fair']), fmt_odds(price))
    else:
        out['status'], out['why'] = 'pass', 'Edge %+.1f, under the +2 bar.' % (edge * 100)
    return out


def fmt_odds(a):
    return ('+%d' % a) if a > 0 else str(a)


def grade(leg):
    """Sort key: picks first (sweet-spot edges ahead of bigger ones that need checking), then EV."""
    st_ = leg.get('status')
    e = leg.get('edge')
    if e is None:
        return round(-2 + leg.get('prob', 0) * 0.5, 4)
    rank = {'pick': 1.0, 'check': 0.5, 'pass': 0.0}.get(st_, -1)
    pen = 0.1 if leg.get('flag') else 0.0
    return round(rank + leg.get('ev', 0) - pen, 4)


def letter(leg):
    return {'pick': 'Pick', 'check': 'Check', 'pass': 'Pass', 'alt': 'Alt', 'noprice': 'No price'}.get(leg.get('status'), 'Pass')


def brier(pairs):
    return sum((p - y) ** 2 for p, y in pairs) / max(1, len(pairs))


def calib_table(pairs, bins=(0, .5, .6, .7, .8, .9, 1.01)):
    out = []
    for lo, hi in zip(bins, bins[1:]):
        xs = [(p, y) for p, y in pairs if lo <= p < hi]
        if len(xs) >= 10:
            out.append({'lo': lo, 'hi': min(hi, 1.0), 'n': len(xs), 'pred': round(sum(p for p, _ in xs) / len(xs), 3),
                        'hit': round(sum(y for _, y in xs) / len(xs), 3)})
    return out


def logit(p):
    p = min(max(p, 1e-4), 1 - 1e-4)
    return math.log(p / (1 - p))


def platt(pairs, iters=50):
    """Fit p' = sigmoid(a + b * logit(p)) to (prediction, outcome) pairs by Newton's method."""
    a, b = 0.0, 1.0
    xs = [(logit(p), y) for p, y in pairs]
    for _ in range(iters):
        ga = gb = haa = hab = hbb = 0.0
        for x, y in xs:
            q = 1 / (1 + math.exp(-(a + b * x)))
            r = q - y
            w = q * (1 - q)
            ga += r
            gb += r * x
            haa += w
            hab += w * x
            hbb += w * x * x
        det = haa * hbb - hab * hab
        if abs(det) < 1e-12:
            break
        da = (hbb * ga - hab * gb) / det
        db = (haa * gb - hab * ga) / det
        a -= da
        b -= db
        if abs(da) < 1e-7 and abs(db) < 1e-7:
            break
    return round(a, 4), round(b, 4)


def calibrate(p, cal):
    """cal is either Platt (a, b) or a list of isotonic knots."""
    if not cal:
        return p
    if isinstance(cal, list):
        return apply_knots(p, cal)
    a, b = cal
    return 1 / (1 + math.exp(-(a + b * logit(p))))


def isotonic(pairs, bins=40):
    """Pool-adjacent-violators on binned predictions. Returns knots [(x, y)] for a monotone map."""
    ps = sorted(pairs)
    if len(ps) < 200:
        return None
    size = max(1, len(ps) // bins)
    blocks = []
    for i in range(0, len(ps), size):
        ch = ps[i:i + size]
        blocks.append([sum(p for p, _ in ch) / len(ch), sum(y for _, y in ch) / len(ch), len(ch)])
    # PAV on y
    st_ = []
    for b in blocks:
        st_.append(b)
        while len(st_) > 1 and st_[-2][1] > st_[-1][1]:
            b2 = st_.pop()
            b1 = st_.pop()
            n = b1[2] + b2[2]
            st_.append([(b1[0] * b1[2] + b2[0] * b2[2]) / n, (b1[1] * b1[2] + b2[1] * b2[2]) / n, n])
    return [(round(x, 4), round(min(max(y, 0.01), 0.99), 4)) for x, y, _ in st_]


def apply_knots(p, knots):
    if not knots:
        return p
    if p <= knots[0][0]:
        return knots[0][1] * p / knots[0][0] if knots[0][0] > 0 else knots[0][1]
    if p >= knots[-1][0]:
        x0, y0 = knots[-1]
        return y0 + (1 - y0) * (p - x0) / (1 - x0) if x0 < 1 else y0
    for (x0, y0), (x1, y1) in zip(knots, knots[1:]):
        if x0 <= p <= x1:
            return y0 + (y1 - y0) * (p - x0) / (x1 - x0) if x1 > x0 else y0
    return p


def blend_weight(pairs):
    """pairs: (model prob, market prob, outcome). Weight on the model that maximizes log-likelihood."""
    best = (None, 0.0)
    for i in range(0, 21):
        w = i / 20
        ll = 0.0
        for pm, pk, y in pairs:
            p = min(max(pk + w * (pm - pk), 1e-4), 1 - 1e-4)
            ll += math.log(p if y else 1 - p)
        if best[0] is None or ll > best[0]:
            best = (ll, w)
    return best[1]


def play_to(model, L, side, cal, price=-110):
    """The worst line another book could hang that still leaves a +2 edge at about -110.
    Used to check FanDuel, whose lines we cannot pull: an Over stays a pick at this number or lower,
    an Under at this number or higher."""
    be = american_to_prob(price or -110)
    md = market_dist(model, L)
    step = 0.5 if model.kind == COUNT or L < 15 else 1.0
    best = L
    for k in range(1, 41):
        L2 = L + (k * step if side == 'over' else -k * step)
        if L2 <= 0:
            break
        pm = calibrate(model.over(L2) if side == 'over' else 1 - model.over(L2), cal)
        pk = md.over(L2) if side == 'over' else 1 - md.over(L2)
        p = W_MODEL * pm + (1 - W_MODEL) * pk
        if p - be < PICK_EDGE:
            break
        best = L2
    # keep it on a half point so there is no push
    if best == int(best):
        best = best - 0.5 if side == 'over' else best + 0.5
        if (side == 'over' and best < L) or (side == 'under' and best > L):
            best = L
    return best


def build_legs(stat, dist, base, props, thresholds, vals, cal, w, label, est_price=-110):
    """Every priced candidate leg for one player and stat.

    base: shared fields (player, team, matchup factors...). props: the book's {'line','over','under','open','ladder'}.
    label(stat, threshold=None, line=None, side='over') -> display text.
    """
    out = []
    pr = props or {}
    L = pr.get('line')
    vso = base.pop('_vso', None) or []
    base = dict(base, stat=stat, proj=round(dist.mean, 1), lo=round(dist.q(0.1), 1), hi=round(dist.q(0.9), 1),
                line=L, lopen=pr.get('open'), lupd=pr.get('upd'), n=len(vals))
    l10, l5 = vals[-10:], vals[-5:]

    def form_of(test):
        return {'l5': [sum(1 for v in l5 if test(v)), len(l5)], 'l10': [sum(1 for v in l10 if test(v)), len(l10)],
                'vs': [sum(1 for v in vso if test(v)), len(vso)], 'avg10': round(sum(l10) / len(l10), 1) if l10 else None}
    if L is not None:
        sd = math.sqrt(dist.var)
        if abs(dist.mean - L) > 0.8 * sd:
            base['gap'] = round(dist.mean - L, 1)
            base['flag'] = 'The book is %s than this model by %.1f. Usually a role, injury or lineup change the game logs have not caught up to.' % (
                'higher' if L > dist.mean else 'lower', abs(dist.mean - L))
    if not pr:
        return []  # nothing posted at the book for this stat: no leg, no made-up line
    # only milestones the book actually posts (DraftKings' ladder), never our own round numbers
    ths = sorted({int(float(t)) for t in pr.get('ladder', {})})
    dup = math.floor(L) + 1 if L is not None else None
    for t in ths:
        if t == dup:
            continue  # same bet as the Over on the main line
        o = (pr.get('ladder') or {}).get(str(t))
        fo = form_of(lambda v, t=t: v >= t)
        x = price_leg(dist, stat, threshold=t, odds=o, main_line=L, cal=cal, w=w, form=fo['l10'])
        if not 0.55 <= x['prob'] <= 0.95:
            continue
        out.append(dict(base, m=label(stat, threshold=t), h=sum(v >= t for v in vals), mx=fo, **x))
    if L is not None:
        for side in ('over', 'under'):
            o, oo = (pr.get('over'), pr.get('under')) if side == 'over' else (pr.get('under'), pr.get('over'))
            fo = form_of((lambda v: v > L) if side == 'over' else (lambda v: v < L))
            x = price_leg(dist, stat, line=L, side=side, odds=o, other_odds=oo,
                          main_line=None if o is not None else L, cal=cal, w=w,
                          est_price=None if o is not None else est_price, form=fo['l10'])
            h = sum((v > L) if side == 'over' else (v < L) for v in vals)
            leg = dict(base, m=label(stat, line=L, side=side), h=h, side=side, mx=fo, **x)
            if x.get('status') == 'pick':
                leg['playto'] = play_to(dist, L, side, cal, est_price)
            out.append(leg)
    for l in out:
        l['sc'] = grade(l)
        l['gr'] = letter(l)
        df = l.get('dfac', 1.0)
        l['g'] = 'soft' if df >= 1.06 else ('tough' if df <= 0.94 else 'mid')
    return out


def summarize_bets(trip, w, weeks, price=None):
    """Replay the house rules on past lines.

    trip: (model chance of over, no-vig market chance of over, 1 if over hit[, over odds, under odds]).
    For each line, blend 0.6/0.4, take the side whose edge vs the real (or -110) price is at least +2,
    and tally wins and profit by edge bucket.
    """
    out = {'weeks': weeks, 'n': len(trip), 'w_fit': w}
    buckets = {'2-5': [], '5-8': [], '8+': []}
    allb = []
    for t in trip:
        pm, pk, y = t[:3]
        oo, uo = (t[3], t[4]) if len(t) >= 5 and t[3] is not None and t[4] is not None else (-110, -110)
        p = W_MODEL * pm + (1 - W_MODEL) * pk
        eo, eu = p - american_to_prob(oo), (1 - p) - american_to_prob(uo)
        if eo >= eu and eo >= PICK_EDGE:
            bet = (y, oo, eo)
        elif eu > eo and eu >= PICK_EDGE:
            bet = (1 - y, uo, eu)
        else:
            continue
        allb.append(bet)
        e = bet[2]
        buckets['2-5' if e < 0.05 else ('5-8' if e < 0.08 else '8+')].append(bet)

    def tally(b):
        if not b:
            return None
        wins = sum(x[0] for x in b)
        prof = sum(payout(x[1]) if x[0] else -1 for x in b)
        return {'n': len(b), 'w': wins, 'rate': round(wins / len(b), 3), 'roi': round(prof / len(b), 3)}
    out['all'] = tally(allb)
    out['buckets'] = {k: tally(v) for k, v in buckets.items() if v}
    return out
