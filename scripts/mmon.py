"""Market monitor (the breadth page): for each of the last sessions, how many of the site's stocks made each kind of move.
Counts only, no names. Built from the daily candles ohlc.py has just downloaded, so it costs no extra request; saved as
MMON.json on the ohlc branch next to the candles.

Rules (the universe = today's S&P 500 members, data.json sectors.mem, as for the rest of the breadth table):
  u4 / d4   up / down 4% or more on the day, on volume above the previous session's
  r5 / r10  the sum of u4 over the last 5 / 10 sessions divided by the sum of d4 over the same sessions
  uq / dq   the close 25%+ above the lowest close / 25%+ below the highest close of the last 65 sessions (a quarter)
  um / dm   the same over the last 20 sessions (a month)
  um50 / dm50  50%+ above the lowest / 50%+ below the highest close of the last 20 sessions
`python scripts/mmon.py <dir with the ohlc files>` prints the rows from saved files."""
import json, pathlib, sys

KEEP = 40   # sessions in the table

def mem():
    root = pathlib.Path(__file__).resolve().parent.parent
    return sorted({t for l in ((json.loads((root / "data.json").read_text(encoding="utf-8")).get("sectors") or {}).get("mem") or {}).values() for t in l})

def build(C, uni=None):
    uni = mem()
    ref = C.get("SPX") or C.get("SPY")
    if not ref: return None
    days = ref["d"][-(KEEP + 10):]; pos = {d: i for i, d in enumerate(days)}; n = len(days)
    K = ("u4", "d4", "uq", "dq", "um", "dm", "um50", "dm50"); cnt = {k: [0] * n for k in K}; tot = [0] * n
    for t in uni:
        j = C.get(t)
        if not j or len(j["c"]) < 70: continue
        c, v, d = j["c"], j["v"], j["d"]
        for i in range(max(65, len(d) - n - 5), len(d)):
            k = pos.get(d[i])
            if k is None or not c[i - 1]: continue
            tot[k] += 1; ch = c[i] / c[i - 1] - 1; vu = (v[i] or 0) > (v[i - 1] or 0)
            if ch >= .04 and vu: cnt["u4"][k] += 1
            if ch <= -.04 and vu: cnt["d4"][k] += 1
            q, m = c[i - 64:i + 1], c[i - 19:i + 1]
            lq, hq, lm, hm = min(q), max(q), min(m), max(m)
            if lq and c[i] / lq >= 1.25: cnt["uq"][k] += 1
            if hq and c[i] / hq <= .75: cnt["dq"][k] += 1
            if lm and c[i] / lm >= 1.25: cnt["um"][k] += 1
            if hm and c[i] / hm <= .75: cnt["dm"][k] += 1
            if lm and c[i] / lm >= 1.5: cnt["um50"][k] += 1
            if hm and c[i] / hm <= .5: cnt["dm50"][k] += 1
    rows = []
    for k, dd in enumerate(days):
        if tot[k] < 400: continue   # a day needs most of the index
        r = {"d": dd, "n": tot[k], **{x: cnt[x][k] for x in K}}
        for w in (5, 10):
            if k >= w - 1:
                u = sum(cnt["u4"][k - w + 1:k + 1]); dn = sum(cnt["d4"][k - w + 1:k + 1])
                r["r%d" % w] = round(u / dn, 2) if dn else None
        rows.append(r)
    rows = [r for r in rows if "r10" in r][-KEEP:]
    return {"rows": rows[::-1]} if rows else None   # newest first

if __name__ == "__main__":
    d = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if not d or not d.is_dir(): raise SystemExit("usage: mmon.py <dir with the ohlc files>")
    C = {f.stem: json.loads(f.read_text()) for f in d.glob("*.json") if not f.stem.startswith("_")}
    j = build(C)
    for r in j["rows"][:12]: print(r)
