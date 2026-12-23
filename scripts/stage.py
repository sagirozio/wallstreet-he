"""Two calculations from our own close history (hist.load()), called by mktx.py every night.

stages(df) -> {ticker: 1..4}: Stage Analysis on weekly closes (the last close of each week; the running week counts with its latest close).
  avg   = the average of the last 30 weekly closes
  slope = avg now / avg 4 weeks ago - 1; rising when >= +SLOPE, falling when <= -SLOPE, otherwise flat
  2 = close above a rising average          4 = close below a falling average
  anything else is a transition: 1 when the last clear stage was 4 (a base after a decline), 3 when it was 2 (a top after an advance);
  a stock with no clear stage in the whole history gets 3 when its average is higher than at the start of the history, else 1.
  The thresholds are the site's own choice (the method is judged by eye in the book); a stock with fewer than 34 weeks gets no stage.

rotation(df, groups) -> {name: [x0, y0, x1, y1, ...]} oldest first, one point every 5 sessions, the last one = the latest close:
  x = the group's 63-session return minus the benchmark's (percentage points), y = the same over 21 sessions.
  Every price in these returns is the average of 5 closes (the session and the 4 before it), so the latest point is close to
  the tables' figures but not equal to them.
  A group's return is the median of its stocks (like the industries table); a one-symbol group (a sector ETF) is that symbol's return.
  Only stocks with a close at every session the tail needs are counted, so a stock new to the history joins later
  (until then the group's figure can differ from the industries table, which takes the newcomer from Yahoo).

python scripts/stage.py        self-check on made-up prices
python scripts/stage.py fill   one-time fill of data.json from the history branch (the nightly job does the same through mktx.py)
"""
import json, pathlib, sys
import pandas as pd

SLOPE = 0.01          # 1% in 4 weeks: below this the 30-week average counts as flat
WEEKS, BACK = 30, 4
POINTS, STEP, SMOOTH = 13, 5, 5   # rotation tail: 13 points, 5 sessions apart (the latest + 12 weeks back); every price is the average of 5 closes

def stages(df):
    w = df.resample("W-FRI").last().dropna(how="all")
    if len(w) < WEEKS + BACK: return {}
    avg = w.rolling(WEEKS, min_periods=WEEKS).mean()
    slope = avg / avg.shift(BACK) - 1
    clear = pd.DataFrame(float("nan"), index=w.index, columns=w.columns)
    clear = clear.mask((w > avg) & (slope >= SLOPE), 2).mask((w < avg) & (slope <= -SLOPE), 4)
    last_clear = clear.ffill().iloc[-1]
    first_avg = avg.bfill().iloc[0]
    out = {}
    for t in w.columns:
        if pd.isna(slope[t].iloc[-1]) or pd.isna(w[t].iloc[-1]): continue
        c = clear[t].iloc[-1]
        if pd.notna(c): out[t] = int(c)
        elif pd.notna(last_clear[t]): out[t] = 1 if last_clear[t] == 4 else 3
        else: out[t] = 3 if avg[t].iloc[-1] > first_avg[t] else 1
    return out

def rotation(df, groups, bench="SPY", min_share=0.6):
    at = [len(df) - 1 - k * STEP for k in range(POINTS - 1, -1, -1)]          # oldest first
    if bench not in df.columns or at[0] - 63 < SMOOTH - 1: return {}
    sm = df.rolling(SMOOTH, min_periods=SMOOTH).mean()                        # point-to-point returns made the tail jump with single days
    full = sm.iloc[sorted({i - n for i in at for n in (0, 21, 63)})].notna().all()   # the same stocks at every point of the tail
    if not full[bench]: return {}
    out = {}
    for name, cols in groups.items():
        use = [c for c in cols if c in df.columns and full[c]]
        if not use or len(use) < min_share * len(cols): continue
        pts = []
        for i in at:
            for n in (63, 21):
                r = (sm[use].iloc[i] / sm[use].iloc[i - n] - 1).median() - (sm[bench].iloc[i] / sm[bench].iloc[i - n] - 1)
                pts.append(round(float(r * 100), 1))
        out[name] = pts
    return out

def apply(T, X, df, etfs):
    """Writes both results into the themes section: every stock's figures get "stg", X["rmap"] gets the rotation points. Returns how many stocks got a stage."""
    st = stages(df); n = 0
    for lst in (T.get("stocks") or {}).values():
        for s in lst:
            if len(s) > 3 and isinstance(s[3], dict):
                s[3].pop("stg", None)
                if s[0] in st: s[3]["stg"] = st[s[0]]; n += 1
    groups = {ind: [s[0] for s in lst] for ind, lst in (T.get("stocks") or {}).items() if len(lst) >= 3}   # 3+ stocks, like the industries table
    X["rmap"] = {"asOf": str(df.index[-1].date()), "sec": rotation(df, {e: [e] for e in etfs}), "ind": rotation(df, groups)}
    return n

def _selfcheck():
    days = pd.bdate_range("2024-01-01", periods=400)
    n = len(days); up = [100 * 1.002 ** i for i in range(n)]; dn = [100 * 0.998 ** i for i in range(n)]
    top = up[:240] + [up[239]] * 160            # a long advance, then 32 flat weeks: the average goes flat
    base = dn[:240] + [dn[239]] * 160           # a long decline, then 32 flat weeks
    df = pd.DataFrame({"UP": up, "DN": dn, "TOP": top, "BASE": base, "SPY": [100.0] * n, "NEW": [None] * 300 + up[:100]}, index=days)
    s = stages(df)
    assert s == {"UP": 2, "DN": 4, "TOP": 3, "BASE": 1, "SPY": 1}, s      # NEW has too few weeks; the flat line never had a clear stage
    r = rotation(df, {"g": ["UP", "DN"], "e": ["UP"], "none": ["ZZZ"]})
    assert set(r) == {"g", "e"} and len(r["e"]) == POINTS * 2, r
    assert abs(r["e"][-2] - (1.002 ** 63 - 1) * 100) < 0.06 and abs(r["e"][-1] - (1.002 ** 21 - 1) * 100) < 0.06, r["e"]
    med = ((1.002 ** 21 - 1) + (0.998 ** 21 - 1)) / 2 * 100
    assert abs(r["g"][-1] - med) < 0.06, (r["g"], med)
    print("stage.py self-check ok")

if __name__ == "__main__":
    _selfcheck()
    if sys.argv[1:] == ["fill"]:
        sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
        import hist as H
        p = pathlib.Path(__file__).resolve().parent.parent / "data.json"
        data = json.loads(p.read_text(encoding="utf-8")); T = data["themes"]
        df = H.load().sort_index().ffill(limit=3)
        n = apply(T, T.setdefault("x", {}), df, [r["t"] for r in data["sectors"]["rows"]])
        p.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        print("filled:", n, "stocks with a stage,", len(T["x"]["rmap"]["sec"]), "sectors,", len(T["x"]["rmap"]["ind"]), "industries, as of", T["x"]["rmap"]["asOf"])
