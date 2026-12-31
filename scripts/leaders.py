"""Market-leadership lists for the research page (#mlead). Facts only: each list is a plain, stated screen on price,
volume and reported sales. Nothing here is a signal or a recommendation.

Input: the daily candles that ohlc.py has just downloaded ({ticker: {"d","o","h","l","c","v"}}), stocks.json (names,
industries), data.json (S&P 500 members, for the RS rating), earndates.json (report dates) and s/<T>.json (sales growth).
Output: leaders.json = {"asOf": last session, "L": {list id: rows}}.

Run by ohlc.py after its download; `python scripts/leaders.py <dir of ohlc files>` runs it on saved files.

The lists
  hold   stocks that fell least (or rose) while the S&P 500 dropped 5% or more from a high: the current drop, else the last one
  rsline RS line (close / SPY close) at a 52-week high while the price is still 3% or more below its own 52-week high
  groups industries with the most stocks at a new 52-week high in the last 5 sessions
  climb  RS rating up 15 points or more in 20 sessions, now 70 or higher
  gap    up 8% or more on 1.5x the 50-day average volume on any day of the last 35 days (a report or not; 7th field 1 = the day of
         or after a report, and never the session just before one; 8th / 9th = that day's low / close), and since then the price never traded below that day's low (intraday lows included); every such day (a stock can appear more than once)
  ind    the stock with the highest RS rating in each industry; the 40 strongest industries (median RS rating of the industry's stocks), strongest first
  mkt    market leaders: in the top 10% by RS score, an industry among the strongest 20%, a trend (price > 50-day > 200-day, 200-day rising)
         and within 15% of the high; all measured inside the trend list's universe
  trend  of the 50 stocks with the highest RS score ($10+, $20M a day, worth $1B+), those that closed above their 50-day average;
         with the session's low (the stop the research tested) and whether the S&P 500 is over a rising 200-day average
"""
import bisect, datetime as dt, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import repdates

root = pathlib.Path(__file__).resolve().parent.parent
TOP = 30


def _load(name, default):
    try: return json.loads((root / name).read_text(encoding="utf-8"))
    except Exception: return default


def _rs_score(c, i):
    """The site's RS score at bar i: 0.4*3M + 0.2*6M + 0.2*9M + 0.2*12M (9M = the 6M / 12M average), as in build.py."""
    if i < 252 or c[i - 252] <= 0 or c[i - 126] <= 0 or c[i - 63] <= 0: return None
    q = (c[i] / c[i - 63] - 1) * 100; h = (c[i] / c[i - 126] - 1) * 100; y = (c[i] / c[i - 252] - 1) * 100
    return 0.4 * q + 0.2 * h + 0.2 * (h + y) / 2 + 0.2 * y


def atr_mult(o, a=14, m=50):
    """Stretch above the average in units of the stock's daily range ("ATR% multiple from the 50-MA"), at the last close:
    (close / SMA50 - 1) / (ATR14 / close), ATR Wilder's. The same count as the chart's option (ocAxVals in src/chart.js). None without enough bars."""
    h, l, c = o["h"], o["l"], o["c"]; n = len(c)
    if n < max(a, m) + 1 or c[-1] <= 0: return None
    atr = ts = 0.0
    for i in range(n):
        tr = h[i] - l[i] if i == 0 else max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1]))
        if i < a:
            ts += tr
            if i == a - 1: atr = ts / a
        else: atr = (atr * (a - 1) + tr) / a
    ma = sum(c[-m:]) / m
    return round((c[-1] / ma - 1) / (atr / c[-1]), 1) if atr > 0 and ma > 0 else None


def report_days(C):
    """of(t, D) -> (rd, pre): rd = the sessions that traded on a report of stock t; pre(i) = session i is the session before one."""
    ed = (_load("earndates.json", {}).get("d") or {})
    # every known report date per stock: Yahoo's past dates, our report cards, and the next date of the calendar
    # Yahoo's dates are the reaction day (the session that trades on the report); a card's date is the release day, which for a report
    # after the close is the session before the reaction: a card date counts only when Yahoo has no date within 4 days of it
    _dj = _load("data.json", {}); RP = {}; CD = {}
    SECD = ((C.get("REPD") or {}).get("d") or {})   # scripts/repdates.py
    for t_, L_ in ed.items(): RP.setdefault(t_, set()).update(L_ or [])
    for c_ in _dj.get("reports") or []:
        if c_.get("t") and c_.get("date"): CD.setdefault(c_["t"], set()).add(str(c_["date"])[:10])
    for t_, S_ in CD.items():
        Y_ = [dt.date.fromisoformat(y) for y in RP.get(t_, ())]
        for c0 in S_:
            if not any(abs((dt.date.fromisoformat(c0) - y).days) <= 4 for y in Y_): RP.setdefault(t_, set()).add(c0)
    for t_, e_ in (_dj.get("earnDates") or {}).items():
        if isinstance(e_, dict) and e_.get("d") and not e_.get("est"): RP.setdefault(t_, set()).add(e_["d"])
    _nx = lambda d0: (lambda x: x + dt.timedelta(days=3 if x.weekday() == 4 else 1))(dt.date.fromisoformat(d0)).isoformat()   # the next weekday
    def of(t, D):
        rd = set(); RT = sorted(RP.get(t) or []); Y = set(ed.get(t) or [])
        SR = (SECD.get(t) or [])
        if SR:   # SEC's results 8-K with its time of day: the exact reaction session; other sources only for dates SEC does not have
            rd = repdates.reaction_days(SR, D); sd = [dt.date.fromisoformat(x[0]) for x in SR]
            RT = sorted(set(x[0] for x in SR) | {r_ for r_ in RT if not any(abs((dt.date.fromisoformat(r_) - y).days) <= 4 for y in sd)})
        for rep in (RT if not SR else [r_ for r_ in RT if r_ not in {x[0] for x in SR}]):   # the reaction day: Yahoo's date as it is; a card's date and the next session (time of day unknown)
            i0 = bisect.bisect_left(D, rep); rd.update(D[k] for k in ((i0,) if rep in Y else (i0, i0 + 1)) if 0 <= k < len(D))
        # a jump the session before a report's reaction day is a run-up, not a reaction: skipped
        pre = lambda i: D[i] not in rd and ((D[i + 1] in rd) if i + 1 < len(D) else any(D[i] < r_ <= _nx(D[i]) for r_ in RT))
        return rd, pre
    return of


def build(C):
    stocks = _load("stocks.json", {}).get("stocks", {})
    ind_of = {s[0]: ind for ind, lst in stocks.items() for s in lst}
    uni = [t for t in ind_of if t in C and len(C[t]["c"]) >= 60]
    spx_mem = {t for l in ((_load("data.json", {}).get("sectors") or {}).get("mem") or {}).values() for t in l}
    ref = C.get("SPX") or C.get("SPY")
    spy = C.get("SPY") or ref
    if not ref or not uni: return None
    last = ref["d"][-1]
    # only stocks whose last bar is the last session (a halted or stale file would skew every list)
    uni = [t for t in uni if C[t]["d"][-1] == last]

    # ---- RS rating now and 20 sessions ago, against the S&P 500 stocks ----
    def ratings(back):
        sc = {}
        for t in uni:
            c = C[t]["c"]; i = len(c) - 1 - back
            s = _rs_score(c, i) if i >= 0 else None
            if s is not None: sc[t] = s
        base = sorted(v for t, v in sc.items() if t in spx_mem)
        if len(base) < 100: base = sorted(sc.values())
        if len(base) < 100: return {}
        return {t: max(1, min(99, round(bisect.bisect_left(base, v) / len(base) * 99))) for t, v in sc.items()}
    RS, RS0 = ratings(0), ratings(20)

    hi52 = {}; dist = {}
    for t in uni:
        h = C[t]["h"][-252:]; m = max(h); hi52[t] = m; dist[t] = round((C[t]["c"][-1] / m - 1) * 100, 1) if m > 0 else None
    r1 = lambda x: None if x is None else round(x, 1)
    L = {}

    # ---- hold: the S&P 500's drop of 5%+ from a high (current, else the last one within 2 years) ----
    rc, rd = ref["c"][-504:], ref["d"][-504:]
    peak_i = 0; dd = []
    for i, v in enumerate(rc):
        if v >= rc[peak_i]: peak_i = i
        dd.append((v / rc[peak_i] - 1, peak_i))
    hold = None
    if dd and dd[-1][0] <= -0.05:
        hold = (dd[-1][1], len(rc) - 1, 1)
    else:
        idx = [i for i, (x, _) in enumerate(dd) if x <= -0.05]
        if idx:
            p = dd[idx[-1]][1]
            end = next((i for i in range(p + 1, len(rc)) if rc[i] >= rc[p]), len(rc) - 1)   # the day the index was back at the high
            tr = min(range(p, end + 1), key=lambda i: rc[i])
            hold = (p, tr, 0)
    if hold:
        d0, d1 = rd[hold[0]], rd[hold[1]]; rows = []
        for t in uni:
            D = C[t]["d"]; a = bisect.bisect_left(D, d0); b = bisect.bisect_left(D, d1)
            if a < len(D) and b < len(D) and D[a] == d0 and D[b] == d1 and C[t]["c"][a] > 0:
                rows.append([t, round((C[t]["c"][b] / C[t]["c"][a] - 1) * 100, 1), RS.get(t), dist[t]])
        rows.sort(key=lambda r: -r[1])
        L["hold"] = {"from": d0, "to": d1, "now": hold[2], "spx": round((rc[hold[1]] / rc[hold[0]] - 1) * 100, 1), "rows": rows[:TOP]}

    # ---- rsline: the RS line is at a 52-week high before the price ----
    sd = {d: v for d, v in zip(spy["d"], spy["c"])}; rows = []
    for t in uni:
        D, c = C[t]["d"][-252:], C[t]["c"][-252:]
        if len(c) < 200: continue
        rl = [x / sd[d] for d, x in zip(D, c) if sd.get(d)]
        if len(rl) < 200 or dist[t] is None: continue
        if rl[-1] >= max(rl) * 0.995 and dist[t] <= -3: rows.append([t, RS.get(t), dist[t]])
    rows.sort(key=lambda r: (-(r[1] or 0), -r[2]))
    L["rsline"] = rows[:TOP]

    # ---- groups: new 52-week highs in the last 5 sessions, by industry ----
    newhi = set()
    for t in uni:
        h = C[t]["h"]
        if len(h) >= 200 and max(h[-5:]) >= max(h[-252:-5]): newhi.add(t)
    g = []
    for ind, lst in stocks.items():
        mem = [s[0] for s in lst if s[0] in hi52]; hit = sorted((t for t in mem if t in newhi), key=lambda t: -(RS.get(t) or 0))
        if len(hit) >= 2 and len(mem) >= 4: g.append([ind, len(hit), len(mem), hit[:12]])
    g.sort(key=lambda r: (-r[1], -r[1] / r[2]))
    L["groups"] = g[:15]

    # ---- climb: the RS rating rose 15 points or more in 20 sessions ----
    rows = [[t, RS0[t], RS[t], dist[t]] for t in uni if t in RS and t in RS0 and RS[t] >= 70 and RS[t] - RS0[t] >= 15]
    rows.sort(key=lambda r: (-(r[2] - r[1]), -r[2]))
    L["climb"] = rows[:TOP]

    # ---- gap: a jump of 8%+ on 1.5x volume that has held (any day of the last 35 days, a report or not) ----
    lim = (dt.date.fromisoformat(last) - dt.timedelta(days=35)).isoformat(); rows = []
    _dj = _load("data.json", {}); rep_of = report_days(C)
    for t in uni:
        D, c, l, v = C[t]["d"], C[t]["c"], C[t]["l"], C[t]["v"]
        rd, pre = rep_of(t, D)
        i = len(D) - 1
        while i >= 51 and D[i] >= lim:
            if c[i - 1] > 0:
                ch = (c[i] / c[i - 1] - 1) * 100; av = sum(v[i - 50:i]) / 50
                if ch >= 8 and av > 0 and v[i] >= 1.5 * av and not (i + 1 < len(l) and min(l[i + 1:]) < l[i]) and not pre(i):   # held: since then no low (not even intraday) below that day's low
                    rows.append([t, D[i], round(ch, 1), round(v[i] / av, 1), round((c[-1] / c[i] - 1) * 100, 1), RS.get(t), 1 if D[i] in rd else 0, round(l[i], 4), round(c[i], 4)])   # every jump that holds (a stock can have more than one); + that day's low and close, for the live check on the page
            i -= 1
    # a jump without a report: the site's own news item about the stock from that day or the next (10th field: [title, url, body])
    NWB, NMS = {}, {x[0]: x[1] for g_ in stocks.values() for x in g_ if isinstance(x, list) and len(x) > 1}
    for n_ in _dj.get("news") or []:
        for t_ in n_.get("t") or []:
            if n_.get("url") and n_.get("date"): NWB.setdefault(t_, []).append(n_)
    for r in rows:
        if r[6]: continue
        d0 = dt.date.fromisoformat(r[1])
        m_ = [n_ for n_ in NWB.get(r[0], []) if 0 <= (dt.date.fromisoformat(str(n_["date"])[:10]) - d0).days <= 1 or (d0 - dt.date.fromisoformat(str(n_["date"])[:10])).days == 1]
        if m_:
            # the item about the stock itself first (its name or symbol opens or is in the headline, as on the home movers), then the nearest day
            w_ = re.split(r"[\s,.]+", NMS.get(r[0], ""))[0]; keys = [k.lower() for k in (r[0], w_ if len(w_) >= 3 else "") if k]
            def sc(n_):
                h_ = re.sub(r"^[a-z]{2,10}:\s*", "", str(n_.get("title", "")).lower())
                return 3 if any(h_.startswith(k) for k in keys) else 2 if any(k in h_ for k in keys) else 1 if n_.get("k") == "stock" else 0
            m_.sort(key=lambda n_: (-sc(n_), abs((dt.date.fromisoformat(str(n_["date"])[:10]) - d0).days), str(n_.get("time", ""))))
            r.append([m_[0].get("title", "")[:140], m_[0]["url"], (lambda b_: b_[:277].rstrip() + "…" if len(b_) > 280 else b_)(str(m_[0].get("body", "")))])
    WHY = _load("gapwhy.json", {})   # hand-checked reasons, for jumps with no report and no site news item
    for r in rows:
        w_ = WHY.get(r[0] + "|" + r[1])
        if not r[6] and len(r) < 10 and isinstance(w_, dict) and w_.get("url"): r.append([w_.get("title", ""), w_["url"], w_.get("body", "")])
    rows.sort(key=lambda r: (r[1], r[2]), reverse=True)
    L["gap"] = rows[:600]

    # ---- sales and EPS growth by quarter (year over year, newest first), from the stock files ----
    def growth(t):
        try: eh = json.loads((root / "s" / f"{t}.json").read_text(encoding="utf-8")).get("eh") or []
        except Exception: return [], []
        return [q.get("ry") for q in eh[:4]], [q.get("ay") for q in eh[:4]]
    sales = lambda t: growth(t)[0]

    # ---- ind: the highest RS rating in each industry ----
    rows = []
    for ind, lst in stocks.items():
        mem = [s[0] for s in lst if s[0] in RS]
        if len(mem) < 4: continue
        t = max(mem, key=lambda x: (RS[x], dist[x] or -999)); sg = sales(t)
        v = sorted(RS[x] for x in mem); m = len(v) // 2
        med = v[m] if len(v) % 2 else (v[m - 1] + v[m]) / 2          # the industry's strength: the median RS rating of its stocks
        rows.append([ind, t, RS[t], dist[t], sg[0] if sg else None, len(mem), round(med), atr_mult(C[t])])   # 8th: the leader's ATR multiple from its 50-day average
    rows.sort(key=lambda r: (-r[6], -r[2], -(r[3] or -999)))        # the strongest industry first
    L["ind"] = rows[:40]

    # ---- trend: RS leaders in a trend template (the rules the research page tested; facts only) ----
    caps = {s[0]: s[2] for lst in stocks.values() for s in lst}
    def capn(x):
        try: return float(x[:-1]) * {"T": 1e12, "B": 1e9, "M": 1e6}[x[-1]]
        except Exception: return 0
    sma = lambda c, n, e: sum(c[e - n:e]) / n
    lead = []
    for t in uni:
        c, v = C[t]["c"], C[t]["v"]; n = len(c)
        if n < 275 or c[-1] < 10 or capn(caps.get(t) or "") < 1e9: continue
        if sum(c[i] * v[i] for i in range(n - 20, n)) / 20 < 20e6: continue
        s_ = _rs_score(c, n - 1)
        if s_ is not None: lead.append((s_, t))
    lead.sort(reverse=True); rows = []
    for rank, (s_, t) in enumerate(lead[:50], 1):
        c, l = C[t]["c"], C[t]["l"]; n = len(c); m50 = sma(c, 50, n)
        if c[-1] > m50:
            rows.append([t, rank, RS.get(t), dist[t], r1((c[-1] / c[-64] - 1) * 100), r1((c[-1] / m50 - 1) * 100), round(l[-1], 2), r1((1 - l[-1] / c[-1]) * 100)])
    rc_ = ref["c"]; m = sma(rc_, 200, len(rc_)); m21 = sma(rc_, 200, len(rc_) - 20)
    L["trend"] = {"on": 1 if rc_[-1] > m and m > m21 else 0, "spx": r1((rc_[-1] / m - 1) * 100), "up": 1 if m > m21 else 0, "rows": rows}

    # ---- mkt: market leaders, by the traits the research found in the stocks that went on to lead (2018-2026), measured as the research
    # measured them, inside the trend list's universe ($10+, $20M a day, $1B+): among the top 10% by RS score; an industry among the strongest 20%
    # (the median rank of its stocks in that universe, 4+ stocks); price > 50-day > 200-day with the 200-day rising; within 15% of the 52-week high.
    # Row: [t, industry, the industry's median rank, RS rating, % from the high, value $B], strongest RS score first
    n_ = len(lead); pr = {t: max(1, min(99, round((n_ - 1 - i) / n_ * 99))) for i, (s_, t) in enumerate(lead)}; gi = {}
    for t, p_ in pr.items(): gi.setdefault(ind_of[t], []).append(p_)
    gmed = {}
    for g_, v in gi.items():
        if len(v) >= 4: v.sort(); m = len(v) // 2; gmed[g_] = v[m] if len(v) % 2 else (v[m - 1] + v[m]) / 2
    iv = sorted(gmed.values()); cut = iv[int(len(iv) * 0.8)] if iv else 999
    rows = []
    for s_, t in lead:
        c = C[t]["c"]; n = len(c); g = gmed.get(ind_of[t])
        if g is None or g < cut or pr[t] < 90 or dist[t] is None or dist[t] < -15: continue
        m50 = sma(c, 50, n); m200 = sma(c, 200, n)
        if c[-1] > m50 > m200 > sma(c, 200, n - 20): rows.append([t, ind_of[t], round(g), RS.get(t), dist[t], round(capn(caps[t]) / 1e9, 1), atr_mult(C[t])])   # 7th: ATR multiple from the 50-day average
    L["mkt"] = rows

    return {"asOf": last, "n": len(uni), "L": L}


def write(C):
    try:
        out = build(C)
        if not out: print("leaders: no data", flush=True); return
        (root / "leaders.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print("leaders:", out["asOf"], {k: (len(v["rows"]) if isinstance(v, dict) else len(v)) for k, v in out["L"].items()}, flush=True)
    except Exception as e:
        print("leaders failed", type(e).__name__, str(e)[:200], flush=True)


if __name__ == "__main__":
    d = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if not d or not d.is_dir(): raise SystemExit("usage: leaders.py <dir with the ohlc files>")
    C = {}
    for f in d.glob("*.json"):
        if f.stem.startswith("_"): continue
        try: C[f.stem] = json.loads(f.read_text(encoding="utf-8"))
        except Exception: pass
    write(C)
