"""Sector returns the way Google Finance / TradingView show them: the price change of each SPDR sector ETF
(XLK, XLF, ...), unadjusted closes, calendar periods:
  d   = last price vs the previous close        w  = vs the close 7 calendar days earlier
  m   = vs one calendar month earlier           q  = 3 months     h = 6 months
  ytd = vs the last close of the previous year  y  = 1 year
The base is the last close on or before that date. Used by update.py (nightly) and update_live.py (every round in the session)."""
import datetime as dt

ETFS = ["XLK", "XLC", "XLY", "XLP", "XLE", "XLF", "XLV", "XLI", "XLRE", "XLB", "XLU"]

def returns():
    import yfinance as yf
    import pandas as pd
    px = yf.download(ETFS + ["SPY", "^GSPC"], period="2y", interval="1d", progress=False, auto_adjust=False, threads=True)["Close"]
    import hist as H
    px, _ = H.fill_sessions(px)   # a session Yahoo dropped would turn every "day" figure into a two-day change
    out = {}
    for e in ETFS + ["SPY"]:   # SPY = the S&P 500 line for the compare tool
        if e not in px.columns: continue
        c = px[e].dropna()
        if len(c) < 260: continue
        if c.index[-1] != px[["SPY"]].dropna().index[-1]:   # this symbol has no close for the last session: its older figures stay, they must not be relabelled with the new date
            print("sector ETF", e, "ends", c.index[-1].date(), "- left as it was"); continue
        last_day, last = c.index[-1], float(c.iloc[-1])
        def base(d):
            h = c[c.index <= pd.Timestamp(d)]
            return float(h.iloc[-1]) if len(h) else None
        ld = last_day.date()
        def months(n):
            y, m = ld.year, ld.month - n
            while m <= 0: m += 12; y -= 1
            import calendar
            return dt.date(y, m, min(ld.day, calendar.monthrange(y, m)[1]))
        b = {"d": float(c.iloc[-2]), "w": base(ld - dt.timedelta(days=7)), "m": base(months(1)), "q": base(months(3)),
             "h": base(months(6)), "ytd": base(dt.date(ld.year - 1, 12, 31)), "y": base(months(12))}
        out[e] = {k: round((last / v - 1) * 100, 2) for k, v in b.items() if v}
        out[e]["px"] = round(last, 2)
        y0 = c[c.index <= pd.Timestamp(dt.date(ld.year - 1, 12, 31))]
        ytd = c[c.index >= y0.index[-1]] if len(y0) else c[c.index.year == ld.year]
        pts = list(range(0, len(ytd), 5)); pts = pts if pts[-1] == len(ytd) - 1 else pts + [len(ytd) - 1]
        out[e]["sp"] = [round(float(ytd.iloc[i]), 2) for i in pts]   # year-to-date line for the tables
        out[e]["py"] = [round(float(v), 2) for v in ytd.values]   # daily year-to-date closes for the big chart on the sector page
        out.setdefault("_dates", [d.strftime("%Y-%m-%d") for d in ytd.index])
    if "^GSPC" in px.columns:   # the S&P 500 index itself (points), last 60 sessions, for the breadth table
        g = px["^GSPC"].dropna().iloc[-60:]
        out["_spx"] = {d.strftime("%Y-%m-%d"): round(float(v), 2) for d, v in g.items()}
    return out

def breadth_close(data, spx):
    """Put the S&P 500 close and its day change (%) on every breadth row whose date we have (idempotent)."""
    ds = sorted(spx)
    m = {}
    for i, d in enumerate(ds):
        y, mo, da = d.split("-")
        m[f"{int(da)}.{int(mo)}"] = (spx[d], round((spx[d] / spx[ds[i - 1]] - 1) * 100, 2) if i else None)
    n = 0
    for r in (data.get("breadth") or {}).get("rows", []):
        v = m.get(r.get("d"))
        if v:
            r["sp"] = v[0]
            if v[1] is not None: r["spd"] = v[1]
            n += 1
    return n

def apply(data):
    """Overwrite the return fields of data["sectors"]["rows"] with the ETF returns; True when done."""
    try:
        R = returns()
    except Exception as e:
        print("sector ETF returns failed", type(e).__name__, e); return False
    n = 0
    if R.get("_dates"): data.setdefault("sectors", {})["pyDates"] = R.pop("_dates")
    if R.get("_spx"): print("breadth S&P 500 close on", breadth_close(data, R.pop("_spx")), "rows")
    if R.get("SPY"): data["sectors"]["spy"] = {k: R["SPY"][k] for k in ("py", "px", "d", "m", "q", "h", "ytd") if k in R["SPY"]}
    for row in (data.get("sectors") or {}).get("rows", []):
        r = R.get(row.get("t"))
        if not r: continue
        for k in ("d", "w", "m", "q", "h", "ytd", "y", "sp", "px", "py"):
            if k in r: row[k] = r[k]
        n += 1
    print("sector ETF returns", n, {k: R[k].get("m") for k in list(R)[:3]})
    return n >= 8

if __name__ == "__main__":
    import sys, json, pathlib
    if "--write" in sys.argv:   # update data.json now (used to refresh without waiting for the nightly run)
        p = pathlib.Path(__file__).resolve().parent.parent / "data.json"
        data = json.loads(p.read_text(encoding="utf-8"))
        if apply(data):
            data["sectors"]["asOf"] = data["sectors"].get("asOf", "").replace("ממוצע מניות ה-S&P 500 בכל סקטור", "שינוי המחיר של קרן הסל של כל סקטור")
            p.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    else:
        for k, v in returns().items(): print(k, v)
