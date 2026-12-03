"""The episodic-pivot archive of the #gaps page: every episodic pivot, with what happened next.
Rows and files as in gaparch.py (eps/<year>.json and eps/index.json), plus the day's own two fields at the end of a row.

Episodic pivot (fields gp, hd), after Stockbee and Qullamaggie: the day opens 10%+ above the previous close, on 3x+ the
average volume of the 50 sessions before. gp = the opening gap %, hd = 1 when the day closed at or above its open (it held the gap).
The row is the day itself (entry at its close, stop at its low).

Read off daily prices by a fixed rule: a description of the past, not a signal. (The bull-flag archive was removed in 12.2026: it gave no finding.)"""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import gaparch

KE = gaparch.K + ["gp", "hd"]
r1 = gaparch.r1


def eps(D, o, h, l, c, v):
    out = []
    for i in range(51, len(c)):
        if c[i - 1] > 0 and o[i] and o[i] >= 1.10 * c[i - 1]:
            av = sum(v[i - 50:i]) / 50
            if av > 0 and v[i] >= 3 * av: out.append((i, [r1((o[i] / c[i - 1] - 1) * 100), 1 if c[i] >= o[i] else 0]))
    return out


def _selftest():
    # episodic pivot: a 12% gap on 4x volume that closes above its open; a 12% gap on 2x volume is not one
    n = 60; o = [10.0] * n + [11.2]; c = [10.0] * n + [11.5]; v = [100] * n + [400]
    assert eps(None, o, None, None, c, v) == [(60, [12.0, 1])], eps(None, o, None, None, c, v)
    assert not eps(None, o, None, None, c, [100] * n + [200])


def write(C):
    try: _selftest()
    except AssertionError as e: print("patarch selftest failed", str(e)[:200], flush=True); return
    gaparch.write(C, eps, KE, "eps")


if __name__ == "__main__":
    d = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if not d or not d.is_dir(): raise SystemExit("usage: patarch.py <dir with the ohlc files>")
    C = {}
    for f in d.glob("*.json"):
        if f.stem.startswith("_"): continue
        try: C[f.stem] = json.loads(f.read_text(encoding="utf-8"))
        except Exception: pass
    write(C)
