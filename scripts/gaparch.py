"""The jumps-on-volume archive (the #gaps page): every day a stock of the site rose 8%+ on 1.5x its 50-day average volume,
kept for good, with what happened next. Same rule as the "jump on volume" list of leaders.py (the session before a report is
not counted), but without its 35-day window and without the "has held since" condition.

gaps/<year>.json = {"k": K, "r": [rows, newest first]} · gaps/index.json = {"asOf", "k", "years": {year: rows}, "cal": [every session since the first row]}
A row (K): t, d, ch = the day's rise %, vx = volume / the 50-day average, rep = 1 on a report's reaction day (None = before the oldest report date we know for the stock), c / l = that day's
close / low, rs = the site's RS rating that day (S&P 500 base), r5 r10 r20 r60 = % from that close after N sessions,
mx / dd = the highest high / lowest low of the next 60 sessions vs that close (%), brk = sessions until a low under that day's low,
x10 x20 x50 = the close of the first session that closed under the 10 / 20 / 50-day average (h10 h20 h50 = sessions held),
op = bit 1 / 2 / 4: the 10 / 20 / 50 stop has not been hit yet (x is then the last close).
A stop is armed by the first close at or above its average (from the jump day on); None = never armed.
o1 = the next session's open (the page's other entry price), bx = the price at which a stop at the jump day's low was filled
(that low, or the open of the day that broke it when it opened lower), lc = the stock's last close, ag = sessions since the jump,
mk = 1 when the S&P 500 closed at or above its 50-day average that day. The page works out the returns from these prices.
cr = where the day closed in its own range, 0 (the low) to 100 (the high). bs = the day closed above the highest high of the 30
sessions before it: the depth of those 30 sessions, % from their highest high to their lowest low (a tight base is a small number);
None = it did not close above them.
m3 = the stock's change % over the 63 sessions before the day (previous close against the close 63 sessions earlier).
gs = the share of the day's rise that was the opening gap, % (100 = it opened where it closed, 0 = it opened flat; can pass 100 or be negative).
a5 = the previous close against the 50-day average of that day, % (above 0 = the stock was over its average before the day).
bf = 1 when the 10-day average of S5FI (the share of S&P 500 stocks above their 50-day average, the site's own series) was above
its 20-day average at that day's close, 0 when not, None before the series has 20 sessions.
dv = the average dollar volume of the 20 sessions ending that day, $M.

Rebuilt from the candles after every session. Rows the candles can no longer rebuild (a stock that left the site, a day
older than the candle history) are kept as they were saved."""
import bisect, json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import leaders

root = leaders.root
K = ["t", "d", "ch", "vx", "rep", "c", "l", "rs", "r5", "r10", "r20", "r60", "mx", "dd", "brk", "x10", "h10", "x20", "h20", "x50", "h50", "op", "o1", "bx", "lc", "ag", "mk", "cr", "bs", "m3", "gs", "a5", "bf", "dv"]
r1 = lambda x: None if x is None else round(x, 1)


def _stop(c, i, n):
    """Entry at the close of bar i, exit at the first close under the n-bar average once armed -> (exit price, bars held, still open) or None."""
    s = sum(c[max(0, i - n + 1):i + 1]); armed = False
    for j in range(i, len(c)):
        if j > i: s += c[j] - (c[j - n] if j - n >= 0 else 0)
        if j < n - 1: continue                      # the average needs n bars
        ma = s / n
        if not armed: armed = c[j] >= ma
        elif c[j] < ma: return c[j], j - i, False
    return (c[-1], len(c) - 1 - i, True) if armed else None


def _selftest():
    c = [10] * 10 + [12, 13, 14, 12, 9]             # the jump is bar 10; 12 is the first close under the 3-bar average (13)
    assert _stop(c, 10, 3) == (12, 3, False), _stop(c, 10, 3)
    assert _stop(c[:13], 10, 3)[2] is True          # not hit yet: open, return so far
    assert _stop([10, 9, 8, 7], 1, 3) is None       # never closed at or above its average: not armed


def _jumps(D, o, h, l, c, v):
    """The jump days: a close 8%+ above the previous close on 1.5x the average volume of the 50 sessions before -> [(bar, [])]."""
    out = []; vs = sum(v[1:51])
    for i in range(51, len(c)):
        av = vs / 50; vs += v[i] - v[i - 50]
        if c[i - 1] > 0 and av > 0 and c[i] / c[i - 1] >= 1.08 and v[i] >= 1.5 * av: out.append((i, []))
    return out


def build(C, find=_jumps, K=K, sub="gaps"):
    """find(D, o, h, l, c, v) -> [(bar of the event, extra fields)]: the jump days here, the breakout days of a chart pattern in patarch.py. K = the row's fields, sub = the folder."""
    stocks = leaders._load("stocks.json", {}).get("stocks", {})
    uni = [s[0] for lst in stocks.values() for s in lst if s[0] in C and len(C[s[0]].get("c") or []) >= 60]
    ref = C.get("SPX") or C.get("SPY")
    if not ref or not uni: return None
    spx = {t for l in ((leaders._load("data.json", {}).get("sectors") or {}).get("mem") or {}).values() for t in l}
    rep_of = leaders.report_days(C)
    # the RS rating of every stock on every session: its score against the sorted scores of the S&P 500 stocks that day
    base = {}
    for t in uni:
        if t not in spx: continue
        D, c = C[t]["d"], C[t]["c"]
        for i in range(252, len(c)):
            s = leaders._rs_score(c, i)
            if s is not None: base.setdefault(D[i], []).append(s)
    for d in base: base[d].sort()

    rc = ref["c"]; mk = {d: 1 if rc[i] >= sum(rc[i - 49:i + 1]) / 50 else 0 for i, d in enumerate(ref["d"]) if i >= 49}   # the S&P 500 against its 50-day average
    sf = C.get("S5FI") or {}; sc = sf.get("c") or []                   # breadth: S5FI's 10-day average against its 20-day average
    bf = {d: 1 if sum(sc[i - 9:i + 1]) / 10 > sum(sc[i - 19:i + 1]) / 20 else 0 for i, d in enumerate(sf.get("d") or []) if i >= 19}
    rows = []; first = {}
    for t in uni:
        D, o, c, h, l, v = C[t]["d"], C[t]["o"], C[t]["c"], C[t]["h"], C[t]["l"], C[t]["v"]; n = len(c)
        if n < 52: continue
        first[t] = D[51]; rd, pre = rep_of(t, D); r0 = min(rd) if rd else None   # before the oldest known report date: unknown
        for i, ex in find(D, o, h, l, c, v):
            if i < 51 or c[i - 1] <= 0 or pre(i): continue
            av = sum(v[i - 50:i]) / 50               # the 50 sessions before bar i
            if av <= 0: continue
            b = base.get(D[i]); s = leaders._rs_score(c, i)
            rs = max(1, min(99, round(bisect.bisect_left(b, s) / len(b) * 99))) if s is not None and b and len(b) >= 100 else None
            ret = lambda k: r1((c[i + k] / c[i] - 1) * 100) if i + k < n else None
            w = slice(i + 1, i + 61)
            brk = next((k for k in range(1, n - i) if l[i + k] < l[i]), None)
            st = [_stop(c, i, m) for m in (10, 20, 50)]; op = sum(b_ for b_, x in zip((1, 2, 4), st) if x and x[2])
            rows.append([t, D[i], r1((c[i] / c[i - 1] - 1) * 100), r1(v[i] / av), 1 if D[i] in rd else 0 if r0 and D[i] > r0 else None, round(c[i], 4), round(l[i], 4), rs,
                         ret(5), ret(10), ret(20), ret(60), r1((max(h[w]) / c[i] - 1) * 100) if i + 1 < n else None, r1((min(l[w]) / c[i] - 1) * 100) if i + 1 < n else None, brk]
                        + [y for x in st for y in ((round(x[0], 4), x[1]) if x else (None, None))]
                        + [op, round(o[i + 1], 4) if i + 1 < n and o[i + 1] else None, round(min(o[i + brk] or l[i], l[i]), 4) if brk else None, round(c[-1], 4), n - 1 - i, mk.get(D[i]),
                           round((c[i] - l[i]) / (h[i] - l[i]) * 100) if h[i] > l[i] else None, r1((1 - min(l[i - 30:i]) / max(h[i - 30:i])) * 100) if c[i] > max(h[i - 30:i]) else None,
                           r1((c[i - 1] / c[i - 64] - 1) * 100) if i >= 64 and c[i - 64] > 0 else None, round((o[i] - c[i - 1]) / (c[i] - c[i - 1]) * 100) if o[i] and c[i] > c[i - 1] else None,
                           r1((c[i - 1] / (sum(c[i - 50:i]) / 50) - 1) * 100), bf.get(D[i]),
                           r1(sum(c[j] * v[j] for j in range(i - 19, i + 1)) / 20 / 1e6)] + ex)
    # rows saved before that the candles can no longer rebuild: kept as they are
    have = {(r[0], r[1]) for r in rows}
    for f in (root / sub).glob("2*.json"):
        try: old = json.loads(f.read_text(encoding="utf-8"))
        except Exception: continue
        ok = old.get("k") or []
        if not ok or set(ok) - set(K): continue                  # a file of some other shape
        at = [ok.index(k) if k in ok else None for k in K]       # rows saved before a field was added: kept, that field unknown
        rows += [[r[j] if j is not None else None for j in at] for r in old.get("r") or [] if (r[0], r[1]) not in have and (r[0] not in first or r[1] < first[r[0]])]
    rows.sort(key=lambda r: (r[1], r[2]), reverse=True)
    return {"asOf": ref["d"][-1], "rows": rows, "cal": [d for d in ref["d"] if d >= rows[-1][1]] if rows else []}   # cal: every session since the first row, for the page's portfolio simulation


def write(C, find=_jumps, K=K, sub="gaps"):
    try:
        _selftest(); out = build(C, find, K, sub)
        if not out or not out["rows"]: print(sub + ": no data", flush=True); return
        g = root / sub; g.mkdir(exist_ok=True); by = {}
        for r in out["rows"]: by.setdefault(r[1][:4], []).append(r)
        dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
        for y, R in by.items(): (g / f"{y}.json").write_text(dump({"k": K, "r": R}), encoding="utf-8")
        (g / "index.json").write_text(dump({"asOf": out["asOf"], "k": K, "years": {y: len(R) for y, R in sorted(by.items())}, "cal": out["cal"]}), encoding="utf-8")
        print(sub + ":", out["asOf"], {y: len(R) for y, R in sorted(by.items())}, flush=True)
    except Exception as e:
        print(sub + " failed", type(e).__name__, str(e)[:200], flush=True)


if __name__ == "__main__":
    d = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if not d or not d.is_dir(): raise SystemExit("usage: gaparch.py <dir with the ohlc files>")
    C = {}
    for f in d.glob("*.json"):
        if f.stem.startswith("_"): continue
        try: C[f.stem] = json.loads(f.read_text(encoding="utf-8"))
        except Exception: pass
    write(C)
