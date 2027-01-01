"""Market monitor (the breadth page): for each of the last sessions, how many of the site's stocks made each kind of move.
Counts, and for the last 10 sessions the names behind the 4% counts ("mv": {date: {"u": [[ticker, %], ...], "d": [...]}}, for the
page's window of movers by industry); the last 5 sessions also hold the names behind the quarter / month columns (uq, dq, um, dm,
um50, dm50; the % is the distance from the window's lowest / highest close). Built from the daily candles ohlc.py has just downloaded, so it costs no extra request; saved as
MMON.json on the ohlc branch next to the candles.

Rules (the universe = the site's stocks: market cap above $1B, average volume 500k+):
  u4 / d4   up / down 4% or more on the day, on volume above the previous session's and above 100,000 shares
            (Stockbee's scan: c/c1>=1.04 and v>v1 and v>100000)
  r5 / r10  the sum of u4 over the last 5 / 10 sessions divided by the sum of d4 over the same sessions
  uq / dq   the close 25%+ above the lowest close / 25%+ below the highest close of the last 65 sessions (a quarter)
  um / dm   the same over the last 20 sessions (a month)
  um50 / dm50  50%+ above the lowest / 50%+ below the highest close of the last 20 sessions
Each row also carries "s": the S&P 500 breadth of that day for today's members (data.json sectors.mem), with the definitions
of update.py / breadth_backfill.py (up / dn on the day, % above the 50 / 200-day average, new 52-week high / low by the day's
high / low against the previous 251 sessions, 10%+ over 21 sessions, and the index close). The page uses it for the days
that data.json's 20-day breadth table no longer holds.
`python scripts/mmon.py <dir with the ohlc files>` prints the rows from saved files."""
import json, pathlib, sys

KEEP = 45   # sessions in the table (back to early October)
NAMES = 10  # sessions that keep the names of the 4% movers
NAMES2 = 5  # sessions that keep the names behind the quarter / month columns (hundreds of names a day)

def build(C, uni):
    ref = C.get("SPX") or C.get("SPY")
    if not ref: return None
    days = ref["d"][-(KEEP + 10):]; pos = {d: i for i, d in enumerate(days)}; n = len(days)
    K = ("u4", "d4", "uq", "dq", "um", "dm", "um50", "dm50"); cnt = {k: [0] * n for k in K}; tot = [0] * n
    mv = {d: {"u": [], "d": []} for d in days[-NAMES:]}
    for d in days[-NAMES2:]: mv[d].update({x: [] for x in K[2:]})
    def name(day, key, t, val):
        if day in mv and key in mv[day]: mv[day][key].append([t, round(val * 100, 1)])
    for t in uni:
        j = C.get(t)
        if not j or len(j["c"]) < 70: continue
        c, v, d = j["c"], j["v"], j["d"]
        for i in range(max(65, len(d) - n - 5), len(d)):
            k = pos.get(d[i])
            if k is None or not c[i - 1]: continue
            tot[k] += 1; ch = c[i] / c[i - 1] - 1; vu = (v[i] or 0) > max(v[i - 1] or 0, 100000)
            if ch >= .04 and vu:
                cnt["u4"][k] += 1
                if d[i] in mv: mv[d[i]]["u"].append([t, round(ch * 100, 1)])
            if ch <= -.04 and vu:
                cnt["d4"][k] += 1
                if d[i] in mv: mv[d[i]]["d"].append([t, round(ch * 100, 1)])
            q, m = c[i - 64:i + 1], c[i - 19:i + 1]
            lq, hq, lm, hm = min(q), max(q), min(m), max(m)
            if lq and c[i] / lq >= 1.25: cnt["uq"][k] += 1; name(d[i], "uq", t, c[i] / lq - 1)
            if hq and c[i] / hq <= .75: cnt["dq"][k] += 1; name(d[i], "dq", t, c[i] / hq - 1)
            if lm and c[i] / lm >= 1.25: cnt["um"][k] += 1; name(d[i], "um", t, c[i] / lm - 1)
            if hm and c[i] / hm <= .75: cnt["dm"][k] += 1; name(d[i], "dm", t, c[i] / hm - 1)
            if lm and c[i] / lm >= 1.5: cnt["um50"][k] += 1; name(d[i], "um50", t, c[i] / lm - 1)
            if hm and c[i] / hm <= .5: cnt["dm50"][k] += 1; name(d[i], "dm50", t, c[i] / hm - 1)
    # the S&P 500 part, per day
    root = pathlib.Path(__file__).resolve().parent.parent
    mem = sorted({t for l in ((json.loads((root / "data.json").read_text(encoding="utf-8")).get("sectors") or {}).get("mem") or {}).values() for t in l})
    SK = ("up", "dn", "a50", "n50", "a200", "n200", "hi", "lo", "up10", "dn10"); sc = {x: [0] * n for x in SK}
    for t in mem:
        j = C.get(t)
        if not j or len(j["c"]) < 210: continue
        c, h, l, d = j["c"], j["h"], j["l"], j["d"]
        for i in range(max(201, len(d) - n - 5), len(d)):
            k = pos.get(d[i])
            if k is None or not c[i - 1]: continue
            if c[i] > c[i - 1]: sc["up"][k] += 1
            elif c[i] < c[i - 1]: sc["dn"][k] += 1
            m50 = sum(c[i - 49:i + 1]) / 50; m200 = sum(c[i - 199:i + 1]) / 200
            sc["n50"][k] += 1; sc["n200"][k] += 1; sc["a50"][k] += c[i] > m50; sc["a200"][k] += c[i] > m200
            ph, pl = h[max(0, i - 251):i], l[max(0, i - 251):i]
            if len(ph) >= 200:
                if h[i] >= max(ph): sc["hi"][k] += 1
                if l[i] <= min(pl): sc["lo"][k] += 1
            if i >= 21 and c[i - 21]:
                r = c[i] / c[i - 21] - 1
                if r >= .1: sc["up10"][k] += 1
                if r <= -.1: sc["dn10"][k] += 1
    rc = ref["c"][-(KEEP + 10):]; rc0 = ref["c"][-(KEEP + 11)] if len(ref["c"]) > KEEP + 10 else None
    rows = []
    for k, dd in enumerate(days):
        if tot[k] < 500: continue   # a day needs most of the universe
        r = {"d": dd, "n": tot[k], **{x: cnt[x][k] for x in K}}
        if sc["n50"][k] >= 400:
            pv = rc[k - 1] if k else rc0
            r["s"] = {"up": sc["up"][k], "dn": sc["dn"][k], "ma50": round(100 * sc["a50"][k] / sc["n50"][k], 1), "ma200": round(100 * sc["a200"][k] / sc["n200"][k], 1),
                      "hi": sc["hi"][k], "lo": sc["lo"][k], "up10": sc["up10"][k], "dn10": sc["dn10"][k], "sp": round(rc[k], 2), "spd": round((rc[k] / pv - 1) * 100, 2) if pv else None}
        for w in (5, 10):
            if k >= w - 1:
                u = sum(cnt["u4"][k - w + 1:k + 1]); dn = sum(cnt["d4"][k - w + 1:k + 1])
                r["r%d" % w] = round(u / dn, 2) if dn else None
        rows.append(r)
    rows = [r for r in rows if "r10" in r][-KEEP:]
    # for the page's live count during the next session: each stock's lowest / highest close of the last 64 and 19 sessions
    # (the quarter / month windows less today), and its last volume (the screener's live 4% preset compares the volume so far with it)
    ref = {}
    for t in uni:
        j = C.get(t)
        if not j or len(j["c"]) < 70 or j["d"][-1] != days[-1]: continue
        c = j["c"]; q, m = c[-64:], c[-19:]
        ref[t] = [min(q), max(q), min(m), max(m), int(j["v"][-1] or 0)]
    for x in mv.values():
        for key, l in x.items(): l.sort(key=lambda a: a[1] if key.startswith("d") else -a[1])   # the biggest move first
    return {"rows": rows[::-1], "ref": ref, "refD": days[-1], "mv": mv} if rows else None   # newest first

if __name__ == "__main__":
    d = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if not d or not d.is_dir(): raise SystemExit("usage: mmon.py <dir with the ohlc files>")
    C = {f.stem: json.loads(f.read_text()) for f in d.glob("*.json") if not f.stem.startswith("_")}
    root = pathlib.Path(__file__).resolve().parent.parent
    uni = sorted({s[0] for lst in json.loads((root / "stocks.json").read_text(encoding="utf-8"))["stocks"].values() for s in lst})
    j = build(C, uni)
    for r in j["rows"][:12]: print(r)
    print("ref", len(j["ref"]), j["refD"])
    for r in j["rows"][:NAMES]:   # self-check: the names are exactly the counts
        x = j["mv"][r["d"]]; assert len(x["u"]) == r["u4"] and len(x["d"]) == r["d4"], (r["d"], len(x["u"]), r["u4"], len(x["d"]), r["d4"])
        for key in ("uq", "dq", "um", "dm", "um50", "dm50"): assert key not in x or len(x[key]) == r[key], (r["d"], key, len(x[key]), r[key])
    assert sum("uq" in x for x in j["mv"].values()) == NAMES2
    print("names match the counts for", NAMES, "sessions; latest up:", j["mv"][j["rows"][0]["d"]]["u"][:5])
