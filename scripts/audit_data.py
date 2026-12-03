"""Data audit: lists report cards and per-stock figures that look wrong, for a person (or the scheduled audit run) to check
against the company's release and fix. It changes nothing.

Run after `python scripts/build.py` (it reads data.json, s/<T>.json and fund/<T>.json):
    python scripts/audit_data.py [days back, default 45]
Each line: TICKER · card date · what is suspicious · the numbers. Checks:
  yoy-is-eps   epsYoy looks like last year's EPS (a small number equal to the year-ago figure), not a percent
  yoy-off      epsYoy differs by 15+ points from the growth worked out from the card's own EPS and the year-ago EPS
  rev-yoy-off  revYoy differs by 10+ points from the SEC revenue of the same quarter a year earlier
  rev-off      revAct differs by 10%+ from the SEC revenue of the same quarter
  q-year       the quarter's year in `q` is far from the report date (e.g. "Q3 2027" for a November 2026 report)
  q-name       `q` is not the company's own name for the quarter (fiscal.py: SEC quarter-ends + Finnhub's fiscal quarter),
               e.g. "Q3 2026" for Netskope's quarter to July 31, 2026, which Netskope calls "Q2 FY27"
  surprise     the actual EPS is 5x the estimate or more (or the opposite sign), worth a second look
  missing      a card without epsAct / revAct, or without an estimate"""
import json, pathlib, re, sys, datetime as dt
import fiscal

root = pathlib.Path(__file__).resolve().parent.parent
days = int(sys.argv[1]) if len(sys.argv) > 1 else 45
data = json.loads((root / "data.json").read_text(encoding="utf-8"))
since = (dt.date.today() - dt.timedelta(days=days)).isoformat()
cq = lambda s: (lambda m: (int(m.group(1)), int(m.group(2)) % 100) if m else None)(re.search(r"Q([1-4])\D{0,4}?(?:FY)?\s*'?(\d{2,4})\b", str(s or "")))
num = lambda v: isinstance(v, (int, float))
out = []

def sdet(t):
    try: return json.loads((root / "s" / f"{t}.json").read_text(encoding="utf-8"))
    except Exception: return {}

def fund(t):
    try: return json.loads((root / "fund" / f"{t}.json").read_text(encoding="utf-8"))
    except Exception: return {}

cards = {}
for c in sorted(data.get("reports", []), key=lambda c: str(c.get("date", "")), reverse=True): cards.setdefault(c.get("t"), []).append(c)
for c in data.get("reports", []):
    d = str(c.get("date", ""))[:10]
    if d < since: continue
    t = c.get("t"); tag = f"{t} · {d} · {c.get('q', '')}"
    a, e, y = c.get("epsAct"), c.get("epsEst"), c.get("epsYoy")
    if c.get("auto"): tag += " · auto"
    if (not num(a) or not num(c.get("revAct"))) and not c.get("auto"): out.append(f"{tag} · missing · epsAct={a} revAct={c.get('revAct')}")
    elif not num(e) and not c.get("auto"): out.append(f"{tag} · missing · no EPS estimate")
    q = cq(c.get("q"))
    if q and abs((2000 + q[1]) - int(d[:4])) > 1: out.append(f"{tag} · q-year · quarter year {2000 + q[1]} vs report {d[:4]}")
    fq_ = fiscal.quarter_of(t, c, None, cards.get(t, []))
    qn = fiscal.label(t, *fq_, cards=cards.get(t, [])) if fq_ else None
    if qn and (fiscal.qname(qn) != fiscal.qname(c.get("q")) or ("FY" in qn) != ("FY" in str(c.get("q")))): out.append   # also "Q1 2027" for Copart's Q1 FY27(f"{tag} · q-name · the company calls this quarter {qn}")
    if num(a) and num(e) and e and not c.get("auto"):
        if (a * e < 0 and abs(a - e) > 0.1) or (abs(a) >= 5 * abs(e) and abs(a - e) > 0.25): out.append(f"{tag} · surprise · actual {a} vs estimate {e}")
    eh = (sdet(t).get("eh") or [])
    r0 = next((r for r in eh if cq(r.get("q")) and q and cq(r.get("q")) == (q[0], q[1] % 100)), None)
    # last year's EPS: the row of the same quarter a year earlier, else the year-ago figure the table holds
    ly = next((r.get("a") for r in eh if q and cq(r.get("q")) == (q[0], (q[1] - 1) % 100) and not r.get("g")), None)
    if ly is None and r0 and num(r0.get("pa")) and not r0.get("g") and not num(y): ly = r0["pa"]
    if num(y) and num(a):
        if num(ly) and abs(y - ly) < 0.006 and abs(y) < 20: out.append(f"{tag} · yoy-is-eps · epsYoy={y} equals last year's EPS {ly}; growth should be {round((a / ly - 1) * 100, 1) if ly > 0 else 'n/a'}%")
        elif num(ly) and ly > 0 and abs((a / ly - 1) * 100 - y) > 15: out.append(f"{tag} · yoy-off · epsYoy={y} vs {a} / {ly} = {round((a / ly - 1) * 100, 1)}% (check the release: basis or year-ago figure)")
    f = fund(t); fq, rv = f.get("q") or [], f.get("rev") or []
    if num(c.get("revAct")) and fq and rv and not c.get("revCur"):
        try: rd = dt.date.fromisoformat(d)
        except Exception: rd = None
        if rd:
            i = next((k for k, x in enumerate(fq) if 10 <= (rd - dt.date.fromisoformat(x)).days <= 75), None)
            if i is not None and i < len(rv) and rv[i]:
                sec = rv[i] / 1e9
                if abs(c["revAct"] / sec - 1) > .10: out.append(f"{tag} · rev-off · card {c['revAct']}B vs SEC {round(sec, 3)}B for the quarter ended {fq[i]}")
                j = next((k for k, x in enumerate(fq) if 340 <= (dt.date.fromisoformat(fq[i]) - dt.date.fromisoformat(x)).days <= 390), None)
                if j is not None and j < len(rv) and rv[j] and num(c.get("revYoy")):
                    g = (rv[i] / rv[j] - 1) * 100
                    if abs(g - c["revYoy"]) > 10: out.append(f"{tag} · rev-yoy-off · revYoy={c['revYoy']} vs SEC {round(g, 1)}%")

out.sort(key=lambda l: (" · auto" in l, " · missing" in l))   # cards written by hand first, missing fields last
print(f"audit of report cards since {since}: {len(out)} items")
for l in out: print(l)
