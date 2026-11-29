"""S5FI on the site (#stock/S5FI): for every session, the share of today's S&P 500 members that closed above their own
50-day simple average. Built from the daily candles ohlc.py has just downloaded, so it costs no extra request.

It is the site's own calculation, not the vendor's index: the members are today's list (data.json sectors.mem), also for past years.
The series has closes only, so a day's candle runs from the previous day's value to the day's value (no intraday range).
`python scripts/s5fi.py <dir with the ohlc files>` prints the last rows from saved files."""
import json, pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent

def build(C):
    mem = sorted({t for l in ((json.loads((root / "data.json").read_text(encoding="utf-8")).get("sectors") or {}).get("mem") or {}).values() for t in l})
    ref = C.get("SPX") or C.get("SPY")
    if not ref or not mem: return None
    days = ref["d"]; pos = {d: i for i, d in enumerate(days)}; up = [0] * len(days); tot = [0] * len(days)
    for t in mem:
        j = C.get(t)
        if not j or len(j["c"]) < 60: continue
        c = j["c"]; s = 0.0
        for i, d in enumerate(j["d"]):
            s += c[i]
            if i >= 50: s -= c[i - 50]
            if i >= 49 and d in pos:
                k = pos[d]; tot[k] += 1
                if c[i] > s / 50: up[k] += 1
    rows = [(d, round(100 * up[k] / tot[k], 2), tot[k]) for k, d in enumerate(days) if tot[k] >= 300]   # a day needs most of the index
    if len(rows) < 60: return None
    d_ = [r[0] for r in rows]; c_ = [r[1] for r in rows]; o_ = [c_[0]] + c_[:-1]
    return {"d": d_, "o": o_, "h": [max(a, b) for a, b in zip(o_, c_)], "l": [min(a, b) for a, b in zip(o_, c_)], "c": c_, "v": [0] * len(c_), "n": rows[-1][2]}

if __name__ == "__main__":
    d = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if not d or not d.is_dir(): raise SystemExit("usage: s5fi.py <dir with the ohlc files>")
    C = {f.stem: json.loads(f.read_text()) for f in d.glob("*.json") if not f.stem.startswith("_")}
    j = build(C); print(len(j["d"]), "sessions", j["d"][0], "to", j["d"][-1], "members counted", j["n"])
    for i in range(-6, 0): print(j["d"][i], j["c"][i])
    if len(sys.argv) > 2: pathlib.Path(sys.argv[2]).write_text(json.dumps(j, separators=(",", ":")))
