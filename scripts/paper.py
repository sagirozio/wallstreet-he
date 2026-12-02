"""Forward paper portfolio of the "leaders in a trend" rules (leadership page). Started on 2026-12-02, it trades only on sessions
after its own last run, so it has no hindsight and no survivor bias: whatever the list held that night is what it bought.

Rules (the ones the research settled on):
  list     of the 50 highest RS scores ($10+, $20M a day on average, worth $1B+), those that closed above their 50-day average
  market   new entries only when the S&P 500 is over its 200-day average and that average is higher than 20 sessions before
  entry    at the next session's open, best rank first, up to 5 stocks; skipped if it opens at or under the stop
  stop     the low of the list day; a session trading under it sells at the stop (at the open if it opens under it)
  size     1% of the account / the distance to the stop, at most 20% of the account
  exit     a close under the 50-day average sells at the next open
  costs    $2.5 a buy or a sell; $10,000 to start
State: paper.json (committed by the nightly run). Each run handles every new session since the last one, in order."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import leaders

root = pathlib.Path(__file__).resolve().parent.parent
START = 10000.0; FEE = 2.5; N = 5; RISK = 0.01; CAP = 0.20


def _capn(x):
    try: return float(x[:-1]) * {"T": 1e12, "B": 1e9, "M": 1e6}[x[-1]]
    except Exception: return 0


def signals(C, caps, day):
    """the list at the close of `day`: [(ticker, the day's low)] best rank first, and whether the market condition holds"""
    sc = []
    for t, cap in caps.items():
        d = C.get(t)
        if not d or cap < 1e9: continue
        try: k = d["d"].index(day)
        except ValueError: continue
        c, v = d["c"], d["v"]
        if k < 274 or c[k] < 10 or sum(c[j] * v[j] for j in range(k - 19, k + 1)) / 20 < 20e6: continue
        s = leaders._rs_score(c, k)
        if s is not None: sc.append((s, t, k))
    sc.sort(reverse=True)
    out = [(t, C[t]["l"][k]) for s, t, k in sc[:50] if C[t]["c"][k] > sum(C[t]["c"][k - 49:k + 1]) / 50]
    r = C.get("SPX") or C.get("SPY"); k = r["d"].index(day); rc = r["c"]
    m = sum(rc[k - 199:k + 1]) / 200; m20 = sum(rc[k - 219:k - 19]) / 200
    return out, rc[k] > m and m > m20


def step(S, C, caps, day):
    """one session: the open (pending sells, then buys), the stops during the day, then the close (exits for tomorrow, the new list)."""
    bar = lambda t: (C[t]["d"].index(day) if t in C and day in C[t]["d"] else None)
    val = lambda: S["cash"] + sum(p["q"] * C[t]["c"][bar(t) if bar(t) is not None else -1] for t, p in S["pos"].items())
    def sell(t, px, why):
        p = S["pos"].pop(t); S["cash"] += p["q"] * px - FEE
        S["trades"].append([t, p["d"], round(p["en"], 4), day, round(px, 4), round(p["q"], 4), round(p["q"] * (px - p["en"]) - 2 * FEE, 2), why])
    for t in S["sell"]:
        k = bar(t)
        if t in S["pos"] and k is not None: sell(t, C[t]["o"][k] or C[t]["c"][k - 1], "ma50")
    S["sell"] = []
    eq = val()                                                     # sizing on the account before the day's buys
    for t, L in S["buy"]:
        k = bar(t)
        if k is None or t in S["pos"] or len(S["pos"]) >= N: continue
        o = C[t]["o"][k]
        if not o or o <= L: continue
        amt = min(eq * RISK / ((o - L) / o), eq * CAP, S["cash"] - FEE)
        if amt < 50: continue
        S["cash"] -= amt + FEE; S["pos"][t] = {"q": amt / o, "en": o, "d": day, "stop": L}
    S["buy"] = []
    for t in list(S["pos"]):
        k = bar(t)
        if k is None: continue
        d = C[t]; p = S["pos"][t]
        if d["l"][k] < p["stop"]: sell(t, p["stop"] if p["d"] == day else min(d["o"][k] or p["stop"], p["stop"]), "stop"); continue
        if k >= 49 and d["c"][k] < sum(d["c"][k - 49:k + 1]) / 50: S["sell"].append(t)
    lst, on = signals(C, caps, day)
    if on:
        room = N - len(S["pos"]) + len(S["sell"])
        S["buy"] = [(t, round(L, 4)) for t, L in lst if t not in S["pos"]][:max(0, room)]
    r = C.get("SPX") or C.get("SPY")
    S["eq"].append([day, round(val(), 2), r["c"][r["d"].index(day)]]); S["on"] = 1 if on else 0; S["asOf"] = day


def _selftest():
    D = [f"d{i:03d}" for i in range(300)]
    up = [10 + i * 0.1 for i in range(300)]
    def mk(c, l=None): return {"d": D, "o": c[:], "h": c[:], "l": l or c[:], "c": c[:], "v": [5e6] * 300}
    C = {"AAA": mk(up), "SPX": mk(up)}
    S = {"cash": START, "pos": {}, "buy": [("AAA", 30.0)], "sell": [], "trades": [], "eq": []}
    step(S, C, {"AAA": 5e9}, D[290])
    p = S["pos"]["AAA"]; o = up[290]
    assert abs(p["q"] * o - min(START * RISK / ((o - 30) / o), START * CAP)) < 1e-6, p           # 1% risk, capped at 20%
    C["AAA"]["l"][291] = 29.0; C["AAA"]["o"][291] = 29.5
    step(S, C, {"AAA": 5e9}, D[291])
    assert not S["pos"] and S["trades"][-1][4] == 29.5 and S["trades"][-1][7] == "stop", S["trades"]   # gapped under the stop: out at the open


def write(C):
    try:
        _selftest()
        f = root / "paper.json"
        S = json.loads(f.read_text(encoding="utf-8")) if f.exists() else None
        r = C.get("SPX") or C.get("SPY")
        if not r: return
        caps = {s[0]: _capn(s[2]) for lst in json.loads((root / "stocks.json").read_text(encoding="utf-8"))["stocks"].values() for s in lst}
        if S is None:                                                  # the first run: the start; only the list of this close
            day = r["d"][-1]; lst, on = signals(C, caps, day)
            S = {"start": day, "asOf": day, "cash": START, "pos": {}, "sell": [], "buy": [(t, round(L, 4)) for t, L in lst][:N] if on else [],
                 "trades": [], "eq": [[day, START, r["c"][-1]]], "on": 1 if on else 0}
        else:
            for day in [x for x in r["d"] if x > S["asOf"]]: step(S, C, caps, day)
        S["last"] = {t: C[t]["c"][-1] for t in S["pos"] if t in C}       # the last close of each open position, for the page
        f.write_text(json.dumps(S, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print("paper:", S["asOf"], "value", S["eq"][-1][1], "open", len(S["pos"]), "trades", len(S["trades"]), flush=True)
    except Exception as e:
        print("paper failed", type(e).__name__, str(e)[:200], flush=True)


if __name__ == "__main__":
    import glob, os
    d = sys.argv[1] if len(sys.argv) > 1 else None
    if not d: raise SystemExit("usage: paper.py <dir with the ohlc files>")
    C = {}
    for p in glob.glob(os.path.join(d, "*.json")):
        try: C[os.path.basename(p)[:-5]] = json.loads(open(p, encoding="utf-8").read())
        except Exception: pass
    write(C)
