"""Report dates from SEC: the results 8-K (Item 2.02) each company filed, with the time of day.

The jumps-on-volume list (leaders.py) needs the session that traded on a report. Yahoo's earnings dates miss many reports
and do not say before the open / after the close; the 8-K does: EDGAR's acceptanceDateTime is Eastern time (the trailing
Z is not UTC).
  before 9:30 ET   -> "b": the reaction is that day
  9:30 to 16:00    -> "m": that day (released during the session, or the filing came after the release)
  from 16:00 ET    -> "a": the reaction is the next session
Kept in REPD.json on the ohlc branch: {"at": {T: "YYYY-MM-DD" last check}, "d": {T: [["YYYY-MM-DD", "b|m|a"], ...]}}, newest first,
two years back. Each run refreshes the stocks that moved 8%+ in the last 45 sessions and were not checked today, then the
oldest-checked others, within a request budget (SEC asks for at most 10 requests a second). Foreign companies that file 6-K
have no Item 2.02: they keep Yahoo's dates. Fail-soft: any error keeps what was there."""
import json, os, re, time, gzip, urllib.request, datetime as dt

UA = " ".join(re.sub(r"[^\x20-\x7e]", " ", os.environ.get("SEC_UA") or "").split()) or "Wallstreeter bot@users.noreply.github.com"
RAW = "https://raw.githubusercontent.com/{repo}/ohlc/REPD.json"

def _get(url, js=True):
    for k in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "gzip"})
            with urllib.request.urlopen(req, timeout=30) as r:
                b = r.read()
                if b[:2] == b"\x1f\x8b": b = gzip.decompress(b)
                return json.loads(b) if js else b
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            time.sleep(2 + 3 * k)
        except Exception:
            time.sleep(2 + 3 * k)
    return None

def _kind(acc):
    m = re.match(r"(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})", acc or "")
    if not m: return None
    hm = int(m[2]) * 60 + int(m[3])
    return [m[1], "b" if hm < 9 * 60 + 30 else "a" if hm >= 16 * 60 else "m"]

def build(C, uni, repo, budget=900):
    """C: the candles of this run (to find the stocks that jumped). Returns the REPD dict (old entries kept)."""
    old = _get(RAW.format(repo=repo)) or {}
    AT, D = dict(old.get("at") or {}), dict(old.get("d") or {})
    if not os.environ.get("SEC_UA"): print("repdates: no SEC_UA (SEC refuses a generic User-Agent), kept", len(D), flush=True); return old or None
    m = _get("https://www.sec.gov/files/company_tickers.json")
    if not m: print("repdates: no CIK map, kept", len(D), flush=True); return old or None
    cik = {v["ticker"].upper(): v["cik_str"] for v in m.values()}
    today = dt.date.today().isoformat(); lim = (dt.date.today() - dt.timedelta(days=3660)).isoformat()
    jumped = set()
    for t in uni:
        j = C.get(t)
        if not j or len(j["c"]) < 47: continue
        c = j["c"]
        if any(c[i - 1] and c[i] / c[i - 1] >= 1.08 for i in range(len(c) - 45, len(c))): jumped.add(t)
    order = sorted((t for t in uni if AT.get(t) != today), key=lambda t: (t not in jumped, AT.get(t, "")))
    n = 0
    for t in order:
        if n >= budget: break
        c = cik.get(t.upper()) or cik.get(t.upper().replace("-", ".")) or cik.get(t.upper().replace(".", "-"))
        if not c: AT[t] = today; continue
        s = _get(f"https://data.sec.gov/submissions/CIK{int(c):010d}.json"); n += 1; time.sleep(0.13)
        if not s: continue
        r = (s.get("filings") or {}).get("recent") or {}
        out = []
        for f, items, acc in zip(r.get("form", []), r.get("items", []), r.get("acceptanceDateTime", [])):
            if f not in ("8-K", "8-K/A") or "2.02" not in (items or ""): continue
            k = _kind(acc)
            if k and k[0] >= lim and k not in out: out.append(k)
        if out: D[t] = out[:40]   # ten years: the jumps archive (gaparch.py) marks report days back to its first year
        AT[t] = today
    print("repdates:", n, "companies read,", len(D), "with SEC report dates,", len(jumped), "recent movers", flush=True)
    return {"at": AT, "d": D}

def reaction_days(rows, sessions):
    """[[date, b|m|a], ...] -> the set of sessions that traded on the report (after the close: the next session)."""
    import bisect
    out = set()
    for d0, k in rows or []:
        i = bisect.bisect_left(sessions, d0)
        if k == "a" and i < len(sessions) and sessions[i] == d0: i += 1
        if 0 <= i < len(sessions): out.add(sessions[i])
    return out
