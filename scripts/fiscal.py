"""The company's own name for a fiscal quarter: "Q2 FY27" (Netskope, year ending January 2027), "Q3 FY26" (Home Depot,
which names the year ending February 2027 "fiscal 2026"), "Q3 2026" (a calendar year, also 52/53-week years that end in
the first days of January, like Stanley Black & Decker).

Finnhub (earnhist.json rows [period, year, quarter, eps, est]) gives the fiscal quarter and the calendar year the fiscal year
ends in; its period is the calendar quarter-end on or after the real quarter-end. The naming offset (-1 for companies that name
the year by the year it starts) comes from a card written by hand from the release, else from the 10-K (fund/<T>.json "fyo")."""
import json, pathlib, re, datetime as dt

root = pathlib.Path(__file__).resolve().parent.parent
_eh, _fund = None, {}

def qname(s):   # "Q3 FY27" / "Q3 27" / "Q3 2027" -> (3, 27); None when it does not read as a quarter
    m = re.search(r"Q([1-4])\D{0,4}?(?:FY)?\s*'?(\d{2,4})\b", str(s or ""))
    return (int(m.group(1)), int(m.group(2)) % 100) if m else None

def rows(t):
    global _eh
    if _eh is None:
        try: _eh = json.loads((root / "earnhist.json").read_text(encoding="utf-8")).get("h", {})
        except Exception: _eh = {}
    return clean(_eh.get(t) or [])

def clean(rs):
    """Finnhub sometimes repeats a quarter under a later period (TGT "2027-09-30", WWD "2026-12-31"): the earliest period of each
    quarter is kept, periods more than 3 months ahead are dropped, and the list ends at a row whose quarter does not fit the
    distance from the row above (NTSK's "Q1 2026" one quarter after its Q1 2027). Gaps are fine."""
    late = (dt.date.today() + dt.timedelta(days=92)).isoformat()   # a period label runs up to 3 months ahead of the real quarter-end
    first = {}
    for r in rs:
        if str(r[0]) <= late and (r[1], r[2]) not in first or str(r[0]) < str(first.get((r[1], r[2]), ["~"])[0]): first[(r[1], r[2])] = r
    out = []
    for r in sorted(first.values(), key=lambda r: str(r[0]), reverse=True):
        if str(r[0]) > late: continue
        if out:
            k = round((dt.date.fromisoformat(str(out[-1][0])) - dt.date.fromisoformat(str(r[0]))).days / 91.3)
            i = out[-1][1] * 4 + out[-1][2] - 1 - k
            if k < 1 or (r[1], r[2]) != (i // 4, i % 4 + 1): break
        out.append(r)
    return out

def fund(t):
    if t not in _fund:
        try: _fund[t] = json.loads((root / "fund" / f"{t}.json").read_text(encoding="utf-8"))
        except Exception: _fund[t] = {}
    return _fund[t]

def calendar(t, rs=None):
    """True for a calendar fiscal year: Finnhub's Q4 ends in December and the SEC quarters end at calendar quarter-ends
    (Sep 27 / Oct 10 for 52/53-week years). None when unknown."""
    rs = rows(t) if rs is None else rs
    q4 = next((r for r in rs if r[2] == 4), None)
    if not q4:   # no Finnhub rows: a year whose last 4 SEC quarters all end 4+ weeks off a calendar quarter-end is not a calendar year (AVO: October)
        ds = [dt.date.fromisoformat(x) for x in (fund(t).get("q") or [])[-4:]]
        off = lambda e: min(abs((e - _qend(e)).days), abs((e - _qend(e - dt.timedelta(days=95))).days))
        return False if len(ds) == 4 and all(off(e) > 25 for e in ds) else None
    if str(q4[0])[5:7] != "12": return False
    fq = fund(t).get("q") or []
    if not fq: return None   # no SEC quarters (foreign filer): Finnhub's December Q4 can be a year ending in October (BMO)
    near = lambda e, p: -7 <= (e - p).days <= 14   # a week before to two weeks after a calendar quarter-end
    ds = [dt.date.fromisoformat(x) for x in fq]
    return any(near(e, dt.date(e.year - (e.month == 1), 12, 31)) for e in ds) or near(ds[-1], _qend(ds[-1])) or near(ds[-1], _qend(ds[-1] - dt.timedelta(days=95)))   # PepsiCo: Dec 27, then Mar 21 / Jun 13 / Sep 5

def _qend(d):   # the calendar quarter-end Finnhub labels a fiscal quarter ending on d with (14 days' slack for 52/53-week years: AAP's Oct 10)
    d = d - dt.timedelta(days=14); m = (d.month + 2) // 3 * 3
    return dt.date(d.year, m, 30 if m in (6, 9) else 31)

def quarter_of(t, c, rs=None, cards=()):
    """(quarter, Finnhub year) of report card c, or None when it can not be told. The quarter is the last one that ended
    10-100 days before the report, by the SEC quarter-ends (fund/<T>.json; the newest one + 91 days when the 10-Q is not
    in yet), matched to Finnhub's row by its period; else, for a calendar year, the last calendar quarter that ended 5+ days
    before the report; else (another fiscal year, no SEC quarters) the one Finnhub row with the card's EPS."""
    rs = rows(t) if rs is None else rs
    if not rs: return None
    try: day = dt.date.fromisoformat(str(c.get("date"))[:10])
    except Exception: return None
    D = dt.date.fromisoformat
    fq = [D(x) for x in fund(t).get("q") or []]
    if len(fq) >= 2 and 70 <= (fq[-1] - fq[-2]).days <= 120:   # a quarterly SEC filer
        ends = [e for e in fq + [fq[-1] + dt.timedelta(days=91)] if 10 <= (day - e).days <= 100]
        if ends:
            p, r0 = _qend(ends[-1]), rs[0]
            r = next((r for r in rs if abs((D(str(r[0])) - p).days) <= 5), None)
            if r: return r[2], r[1]
            if 85 <= (p - D(str(r0[0]))).days <= 97: return r0[2] % 4 + 1, r0[1] + (r0[2] == 4)
            return None
    cal = calendar(t, rs)
    if cal:
        e = day - dt.timedelta(days=5); q = (e.month - 1) // 3   # quarters ended before e: q this year
        return (q, e.year) if q else (4, e.year - 1)
    a = c.get("epsAct")   # a fiscal year that is not the calendar year, without SEC quarters: the Finnhub row with the card's EPS
    h = [r for r in rs if isinstance(a, (int, float)) and isinstance(r[3], (int, float)) and abs(r[3] - a) <= 0.005 and -75 <= (day - D(str(r[0]))).days <= 130]
    return (h[0][2], h[0][1]) if cal is False and len(h) == 1 else None

def offset(t, rs=None, cards=()):
    """The company's fiscal-year number minus Finnhub's (0 or -1)."""
    rs = rows(t) if rs is None else rs
    if calendar(t, rs): return 0
    for c in cards:   # a card written by hand from the release holds the company's own name
        cq = qname(c.get("q"))
        if c.get("auto") or not cq or "FY" not in str(c.get("q")): continue
        m = quarter_of(t, c, rs, cards)
        if m and m[0] == cq[0] and cq[1] - m[1] % 100 in (-1, 0): return cq[1] - m[1] % 100
    q4 = next((r for r in rs if r[2] == 4), None)
    o = fund(t).get("fyo") or 0
    return o if q4 is None or str(q4[0])[5:7] == "03" else 0   # naming by the start year: only years that end in January-March

def label(t, n, y, cal=None, cards=()):
    """Card label for fiscal quarter n of the fiscal year Finnhub calls y."""
    rs = rows(t)
    cal = calendar(t, rs) if cal is None else cal
    if cal is None: return None   # unknown fiscal year: no label
    if cal: return f"Q{n} {y}"
    return f"Q{n} FY{(y + offset(t, rs, cards)) % 100:02d}"

if __name__ == "__main__":   # self-check on the cases this module was written for
    assert clean([["2027-09-30", 2027, 3, 1, 1], ["2026-12-31", 2027, 3, 1, 1], ["2026-09-30", 2027, 2, 1, 1]]) == [["2026-12-31", 2027, 3, 1, 1], ["2026-09-30", 2027, 2, 1, 1]] or dt.date.today().isoformat() > "2027-06"
    assert len(clean([["2026-12-31", 2026, 4, 0, 0], ["2026-09-30", 2026, 4, 0, 0], ["2026-06-30", 2026, 3, 0, 0]])) == 2 or dt.date.today().isoformat() > "2027-06"   # WWD
    assert len(clean([["2026-09-30", 2027, 2, 0, 0], ["2026-06-30", 2027, 1, 0, 0], ["2026-03-31", 2026, 1, 0, 0]])) == 2   # NTSK: Finnhub's "Q1 2026" is really Q4
    rs = [["2026-09-30", 2027, 2, -0.03, -0.07], ["2026-06-30", 2027, 1, -0.06, -0.07], ["2026-03-31", 2026, 4, -0.06, None]]
    c2, c3 = {"q": "Q2 FY27", "date": "2026-09-02", "epsAct": -0.03}, {"q": "Q3 FY27", "date": "2026-12-02", "epsAct": -0.01}
    _fund["X"] = {"q": ["2025-10-31", "2026-01-31", "2026-04-30", "2026-07-31"]}
    assert quarter_of("X", c2, rs) == (2, 2027) and quarter_of("X", c3, rs) == (3, 2027) and _qend(dt.date(2026, 10, 4)) == dt.date(2026, 9, 30) and _qend(dt.date(2026, 11, 1)) == dt.date(2026, 12, 31)
    assert offset("X", rs, [c3, c2]) == 0 and offset("X", rs, [{**c3, "q": "Q3 FY26"}, c2]) == -1
    _fund["Y"] = {"q": ["2026-09-27"]}; _fund["Z"] = {"q": ["2026-10-31"]}; _fund["P"] = {"q": ["2025-12-27", "2026-03-21", "2026-06-13", "2026-09-05"]}
    r4 = [["2025-12-31", 2025, 4, 0, 0]]
    assert calendar("Y", r4) and not calendar("Z", r4) and calendar("P", r4)
    _fund["A"] = {"q": ["2026-01-31", "2026-04-30", "2026-07-31", "2026-10-31"]}   # AVO, no Finnhub rows
    assert calendar("A", []) is False and calendar("P", []) is None and calendar("Y", []) is None and label("A", 4, 2026) == "Q4 FY26"
    assert qname("Q2 FY27") == (2, 27) and qname("Q3 2026") == (3, 26)
    print("ok")
