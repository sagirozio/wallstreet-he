"""The chart-pattern archives of the #gaps page: every bullish flag / pennant and every cup with handle that broke out,
with what happened next. One row per pattern, dated on its breakout day (the entry). Rows and files as in gaparch.py
(flags/<year>.json, cups/<year>.json, each with its index.json), plus the pattern's own fields at the end of a row.

Bull flag / pennant (fields pg, pd, fd, rt, ty, bk):
  pole    a rise of 30%+ from the lowest low of the 5-25 sessions before the top to the top (the highest high)
  flag    the 5-20 sessions after the top: no high above the top, gives back at most half the pole,
          its highs fall (least-squares line), and its average volume is below the pole's
          ty 0 = flag (the lows fall too), ty 1 = pennant (the lows rise: the lines converge)
  break   the first close above the flag's upper line (the line of its highs, lifted to touch the highest of them),
          on an up day, on more volume than the flag's average
  pg = pole rise %, pd = pole sessions, fd = flag sessions, rt = share of the pole given back %, bk = sessions from the pole's start to the breakout

Cup with handle (fields dp, cd, hd, hp, bk):
  old high   the highest high of the 85 sessions before it, 30%+ above their lowest low (the advance before the cup)
  cup        35-65 sessions from the old high to the right rim; 20%-35% deep (old high to lowest low); the low sits in the
             middle half of the cup; the right rim is between 8% under the old high and 3% over it
  handle     the 4-15 sessions after the right rim: no high above the rim, never more than 12% under the old high,
             and in the upper half of the cup
  break      the first close above the handle's highest high
  dp = cup depth %, cd = cup sessions, hd = handle sessions, hp = the handle's low under the old high %, bk = sessions from the old high to the breakout

Episodic pivot (fields gp, hd), after Stockbee and Qullamaggie: the day opens 10%+ above the previous close, on 3x+ the
average volume of the 50 sessions before. gp = the opening gap %, hd = 1 when the day closed at or above its open (it held the gap).
The row is the day itself (entry at its close, stop at its low).

The shapes are read off daily highs, lows and closes by fixed rules: a description of the past, not a signal."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import gaparch

KF = gaparch.K + ["pg", "pd", "fd", "rt", "ty", "bk"]
KC = gaparch.K + ["dp", "cd", "hd", "hp", "bk"]
KE = gaparch.K + ["gp", "hd"]
r1 = gaparch.r1


def _fit(ys):
    """Least-squares line through ys at x = 0..n-1 -> (value at x = 0, slope)."""
    n = len(ys); mx = (n - 1) / 2; my = sum(ys) / n
    b = sum((x - mx) * (y - my) for x, y in enumerate(ys)) / sum((x - mx) ** 2 for x in range(n))
    return my - b * mx, b


def flags(D, o, h, l, c, v):
    out = []; done = -1
    for i in range(60, len(c)):
        T = max(range(i - 21, i - 5), key=lambda j: (h[j], j))          # the pole's top: the flag is the 5-20 sessions T+1..i-1
        if T == done: continue
        fh, fl = h[T + 1:i], l[T + 1:i]; f = len(fh)
        if max(fh) > h[T] or c[i] <= c[i - 1]: continue
        s0 = min(range(T - 25, T - 4), key=lambda j: (l[j], -j))        # the pole's start: the lowest low of the 5-25 sessions before the top
        if l[s0] <= 0 or h[T] < 1.3 * l[s0] or max(h[s0:T]) > h[T]: continue
        rt = (h[T] - min(fl)) / (h[T] - l[s0])
        if rt > 0.5: continue
        a, b = _fit(fh); b2 = _fit(fl)[1]; e = 0.0012 * h[T]            # a slope counts from 0.12% of the top per session
        if b > -e or abs(b2) <= e: continue                             # the highs must fall; flat lows are neither a flag nor a pennant
        fv = sum(v[T + 1:i]) / f
        if fv >= sum(v[s0 + 1:T + 1]) / (T - s0): continue              # volume contracts in the flag
        line = a + max(y - (a + b * x) for x, y in enumerate(fh)) + b * f   # the upper line at the breakout bar
        if c[i] <= line or v[i] <= fv: continue
        done = T; out.append((i, [r1((h[T] / l[s0] - 1) * 100), T - s0, f, r1(rt * 100), 1 if b2 > e else 0, i - s0]))
    return out


def cups(D, o, h, l, c, v):
    out = []; done = -1
    for i in range(170, len(c)):
        B = max(range(i - 16, i - 4), key=lambda j: (h[j], j))          # the right rim: the handle is the 4-15 sessions B+1..i-1
        if B == done: continue
        P = max(h[B + 1:i])
        if P > h[B] or c[i] <= P: continue
        A = max(range(B - 65, B - 34), key=lambda j: (h[j], -j))        # the old high: 35-65 sessions before the right rim
        if max(h[A + 1:B]) > h[A] or not 0.92 * h[A] <= h[B] <= 1.03 * h[A]: continue
        k = min(range(A + 1, B), key=lambda j: l[j]); low = l[k]
        if low <= 0 or not 0.20 <= 1 - low / h[A] <= 0.35 or not 0.25 <= (k - A) / (B - A) <= 0.75: continue
        if max(h[A - 85:A]) > h[A] or h[A] < 1.3 * min(l[A - 85:A]): continue   # the advance before the cup
        hlow = min(l[B + 1:i])
        if hlow < 0.88 * h[A] or hlow < low + (h[A] - low) * 0.5: continue
        done = B; out.append((i, [r1((1 - low / h[A]) * 100), B - A, i - 1 - B, r1((1 - hlow / h[A]) * 100), i - A]))
    return out


def eps(D, o, h, l, c, v):
    out = []
    for i in range(51, len(c)):
        if c[i - 1] > 0 and o[i] and o[i] >= 1.10 * c[i - 1]:
            av = sum(v[i - 50:i]) / 50
            if av > 0 and v[i] >= 3 * av: out.append((i, [r1((o[i] / c[i - 1] - 1) * 100), 1 if c[i] >= o[i] else 0]))
    return out


def _selftest():
    flat = lambda n, p: ([p] * n, [p] * n, [p] * n, [p] * n, [100] * n)
    def bars(cl, vol, spread=0.005):                                    # candles from closes: high / low a hair around the close
        return None, cl[:], [x * (1 + spread) for x in cl], [x * (1 - spread) for x in cl], cl[:], vol[:]
    # flag: 60 flat sessions at 10, a 10-session pole to 15 on heavy volume, 8 sessions drifting down to 14.2 on light volume, then a close at 15.2
    cl = [10.0] * 60 + [10 + 0.5 * k for k in range(1, 11)] + [14.9 - 0.1 * k for k in range(8)] + [15.2, 15.3]
    vol = [100] * 60 + [400] * 10 + [120] * 8 + [300, 100]
    ev = flags(*bars(cl, vol)); assert len(ev) == 1 and ev[0][0] == 78 and ev[0][1][4] == 0, ev
    assert not flags(*bars(cl, [100] * 60 + [400] * 10 + [500] * 8 + [900, 100]))          # no volume contraction: not a flag
    assert not flags(*bars(cl[:78] + [14.1, 14.0], vol))                                    # still drifting under its upper line: no row
    # cup: a rise from 10 to 20, a 50-session round cup 25% deep back to 19.6, a 6-session handle down to 18.8, then a close above the handle
    up = [10 + 10 * k / 99 for k in range(100)]; cup = [20 - 5 * (1 - ((k - 25) / 25) ** 2) for k in range(1, 50)] + [19.6]
    cl = [10.0] * 80 + up + cup + [19.3, 19.1, 18.9, 18.8, 18.9, 19.0] + [19.6, 19.7]
    ev = cups(*bars(cl, [100] * len(cl), 0.002)); assert len(ev) == 1 and ev[0][0] == 237 and 24 <= ev[0][1][0] <= 26, ev   # 237: the first close above every high of the handle
    assert not cups(*bars(cl[:236] + [19.0, 19.0], [100] * len(cl), 0.002))                 # no close above the handle: no row
    shallow = [10.0] * 80 + up + [20 - 2 * (1 - ((k - 25) / 25) ** 2) for k in range(1, 50)] + [19.6, 19.3, 19.1, 18.9, 18.8, 18.9, 19.0, 19.6, 19.7]
    assert not cups(*bars(shallow, [100] * len(shallow), 0.002))                            # a 10% dip is not a cup
    # episodic pivot: a 12% gap on 4x volume that closes above its open; a 12% gap on 2x volume is not one
    n = 60; o = [10.0] * n + [11.2]; c = [10.0] * n + [11.5]; v = [100] * n + [400]
    assert eps(None, o, None, None, c, v) == [(60, [12.0, 1])], eps(None, o, None, None, c, v)
    assert not eps(None, o, None, None, c, [100] * n + [200])


def write(C):
    try: _selftest()
    except AssertionError as e: print("patarch selftest failed", str(e)[:200], flush=True); return
    gaparch.write(C, flags, KF, "flags"); gaparch.write(C, cups, KC, "cups"); gaparch.write(C, eps, KE, "eps")


if __name__ == "__main__":
    d = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if not d or not d.is_dir(): raise SystemExit("usage: patarch.py <dir with the ohlc files>")
    C = {}
    for f in d.glob("*.json"):
        if f.stem.startswith("_"): continue
        try: C[f.stem] = json.loads(f.read_text(encoding="utf-8"))
        except Exception: pass
    write(C)
