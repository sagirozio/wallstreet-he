"""Data gate: run before data.json is committed (scripts/commit.sh does; the scheduled content runs do it by AUTOMATION.md).
Compares the file with the last committed one and puts a section back as it was when the new one is plainly worse:
  - its "as of" date went backward (a source answered with an older day),
  - a breadth day was counted on a fraction of the index, the industries table or the stock universe shrank,
  - a main section disappeared or came back empty.
What it put back is listed in data.json under "guard" (the morning health check reports the last day's entries). GUARD=0 turns it off for one run.
  python3 scripts/guard.py [revision]      revision: what to compare with (default HEAD)"""
import datetime as dt, json, os, pathlib, re, subprocess, sys
root = pathlib.Path(__file__).resolve().parent.parent
CORE = ("sectors", "breadth", "themes", "overview", "news", "ytd", "gainers", "recap", "etfs")

def day(s):
    m = re.search(r"(\d{1,2})\.(\d{1,2})\.(\d{4})", str(s or "")); n = re.search(r"(\d{4})-(\d{2})-(\d{2})", str(s or ""))
    try: return dt.date(int(m[3]), int(m[2]), int(m[1])) if m else dt.date(int(n[1]), int(n[2]), int(n[3])) if n else None
    except ValueError: return None

def _n(r): return (r.get("up") or 0) + (r.get("dn") or 0)

def check(old, new):
    """[(section, why)] for the sections of `new` that must go back to `old`"""
    bad = {}
    for k, o in old.items():
        v = new.get(k)
        if k in CORE and o and not v: bad[k] = "the section disappeared or is empty"; continue
        if isinstance(o, dict) and isinstance(v, dict):
            a, b = day(o.get("asOf")), day(v.get("asOf"))
            if a and b and b < a: bad[k] = f"its date went back from {a} to {b}"
    o, v = old.get("sectors") or {}, new.get("sectors") or {}
    a, b = (o.get("pyDates") or [None])[-1], (v.get("pyDates") or [None])[-1]
    if a and b and b < a: bad.setdefault("sectors", f"its prices went back from {a} to {b}")
    ob = {r.get("d"): r for r in (old.get("breadth") or {}).get("rows") or []}
    for r in ((new.get("breadth") or {}).get("rows") or [])[:5]:
        if _n(r) < 400 and (r.get("d") not in ob or _n(ob[r["d"]]) >= 400): bad.setdefault("breadth", f"the day {r.get('d')} was counted on {_n(r)} stocks only"); break
    ot, vt = old.get("themes") or {}, new.get("themes") or {}
    cnt = lambda t: (len(t.get("rows") or []), sum(len(x) for x in (t.get("stocks") or {}).values()))
    if cnt(ot)[0] >= 120 and (cnt(vt)[0] < 120 or cnt(vt)[1] < 0.85 * cnt(ot)[1]): bad.setdefault("themes", f"it shrank from {cnt(ot)} to {cnt(vt)} (industries, stocks)")
    return sorted(bad.items())

if __name__ == "__main__":
    if os.environ.get("GUARD") == "0": sys.exit(0)
    p = root / "data.json"
    try:
        old = json.loads(subprocess.check_output(["git", "show", (sys.argv[1] if len(sys.argv) > 1 else "HEAD") + ":data.json"], cwd=root))
        new = json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        print("guard: could not compare,", type(e).__name__, str(e)[:120]); sys.exit(0)      # a file that does not parse is stopped by the build, not here
    bad = check(old, new)
    if not bad: print("guard: ok"); sys.exit(0)
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    for k, why in bad:
        print(f"GUARD: {k} put back as it was: {why}"); new[k] = old[k]
    new["guard"] = ([{"t": now, "k": k, "why": why} for k, why in bad] + (new.get("guard") or []))[:20]
    p.write_text(json.dumps(new, ensure_ascii=False, indent=1), encoding="utf-8")
