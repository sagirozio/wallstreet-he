"""Morning health check: is every table fresh and plausible, did the jobs run? Problems -> one GitHub issue
("בדיקת בריאות") that is opened / updated / closed automatically, so the owner gets a GitHub notification."""
import json, os, re, pathlib, urllib.request, datetime as dt
from zoneinfo import ZoneInfo
root = pathlib.Path(__file__).resolve().parent.parent
import sys
REPO = os.environ.get("GITHUB_REPOSITORY", "sagirozio/wallstreet-he"); TOK = os.environ.get("GH_TOKEN", "")
def gh(method, path, body=None):
    req = urllib.request.Request(f"https://api.github.com/repos/{REPO}{path}", method=method, data=json.dumps(body).encode() if body else None,
                                 headers={"Authorization": f"Bearer {TOK}", "Accept": "application/vnd.github+json"})
    return json.loads(urllib.request.urlopen(req, timeout=30).read().decode() or "null")
if sys.argv[1:] == ["live"]:
    # ---- during the session (called by loop.py every 10 min): are the live files moving? ----
    RAW = f"https://raw.githubusercontent.com/{REPO}"
    def get(u):
        try: return json.loads(urllib.request.urlopen(f"{u}?x={int(dt.datetime.now().timestamp())}", timeout=30).read().decode())
        except Exception as e: return {"_err": str(e)}
    now = dt.datetime.now(dt.timezone.utc); P = []
    L = get(f"{RAW}/live/live.json")
    m = re.match(r"(\d{2})\.(\d{2})\.(\d{4}) · (\d{2}):(\d{2})", L.get("asOf", ""))
    lt = dt.datetime(int(m[3]), int(m[2]), int(m[1]), int(m[4]), int(m[5]), tzinfo=ZoneInfo("Asia/Jerusalem")) if m else None
    age = (now - lt).total_seconds() / 60 if lt else None
    if age is None or age > 20: P.append(f"המחירים החיים (live.json) לא התעדכנו {round(age) if age else '?'} דקות")
    elif L.get("state") == "REGULAR":
        q = L.get("q") or {}
        if len(q) < 1700: P.append(f"המחירים החיים: רק {len(q)} מניות")
        # every page that shows a live level (index, dollar, oil, gold, crypto) draws its chart's last candle from live.json idx: a level missing there leaves that chart at last night's close
        try:
            need = set(re.findall(r"lv:'([^']+)'", __import__("src").template())) | {"BTC-USD", "ETH-USD"}
            miss = sorted(need - set(L.get("idx") or {}))
            if miss: P.append("מחיר חי חסר (הגרף של העמוד יישאר בסגירה של אתמול): " + ", ".join(miss))
        except Exception as e: print("idx check failed", e)
        I = get(f"{RAW}/intra/intra.json")
        ia = (now.timestamp() - I.get("ts", 0)) / 60
        if ia > 25: P.append(f"טבלאות זמן המסחר (intra.json) לא התעדכנו {round(ia)} דקות")
        rows = (I.get("breadth") or {}).get("rows") or []; r0 = rows[0] if rows else {}; BL = (I.get("brL") or {}).get(r0.get("d"))
        if not BL: P.append("רוחב שוק: אין רשימות מניות להיום")
        elif [len(BL["hi"]), len(BL["lo"]), len(BL["u"]), len(BL["n"])] != [r0.get("hi"), r0.get("lo"), r0.get("up10"), r0.get("dn10")]:
            P.append("רוחב שוק: הרשימות לא תואמות לספירות")
        if r0.get("up", 0) + r0.get("dn", 0) < 400: P.append(f"רוחב שוק: רק {r0.get('up', 0) + r0.get('dn', 0)} מניות בספירת עלו/ירדו")
    # self-repair: live.json stuck during US hours -> make sure a live run is going (restart a stuck one)
    nyh = dt.datetime.now(ZoneInfo("America/New_York")); nym = nyh.hour * 60 + nyh.minute
    if TOK and age is not None and age > 15 and nyh.weekday() < 5 and 4 * 60 <= nym < 20 * 60:
        try:
            runs = (gh("GET", "/actions/workflows/live.yml/runs?per_page=10") or {}).get("workflow_runs", [])
            act = [r for r in runs if r.get("status") == "in_progress"]; que = [r for r in runs if r.get("status") in ("queued", "pending", "waiting")]
            if act and age > 30:
                gh("POST", f"/actions/runs/{act[0]['id']}/cancel"); P.append("הריצה של המחירים החיים נתקעה: בוטלה והופעלה מחדש")
                if not que: gh("POST", "/actions/workflows/live.yml/dispatches", {"ref": "main"})
            elif not act and not que:
                gh("POST", "/actions/workflows/live.yml/dispatches", {"ref": "main"}); P.append("המחירים החיים לא רצו: הופעלו מחדש אוטומטית")
        except Exception as e: print("self-repair failed", e)
    print("\n".join(P) or "live ok")
    # open an issue only after 2 failing checks in a row (one slow round is normal)
    cnt = pathlib.Path("/tmp/health_live_fails"); n = int(cnt.read_text()) + 1 if P and cnt.exists() else (1 if P else 0); cnt.write_text(str(n))
    if TOK:
        iss = gh("GET", "/issues?state=open&labels=health-live&per_page=5") or []
        stamp = dt.datetime.now(ZoneInfo("Asia/Jerusalem")).strftime("%d.%m %H:%M")
        if n == 2 or (n > 2 and n % 6 == 0):   # first alert, then once an hour
            body = f"בדיקה בזמן המסחר, {stamp} (שעון ישראל)\n\n" + "\n".join(f"- {x}" for x in P)
            if iss: gh("POST", f"/issues/{iss[0]['number']}/comments", {"body": body})
            else: gh("POST", "/issues", {"title": "בזמן המסחר: נתונים לא מתעדכנים", "body": body, "labels": ["health-live"]})
        elif not P and iss and "בזמן המסחר" in iss[0].get("title", ""):
            gh("POST", f"/issues/{iss[0]['number']}/comments", {"body": f"חזר לעבוד ✓ ({stamp})"}); gh("PATCH", f"/issues/{iss[0]['number']}", {"state": "closed"})
    raise SystemExit(0)
d = json.loads((root / "data.json").read_text(encoding="utf-8"))
ny = dt.datetime.now(ZoneInfo("America/New_York")).date()
# NYSE full-day closures; shortcut: hard-coded through 2027, extend yearly
HOL = {dt.date.fromisoformat(x) for x in ("2026-01-01 2026-01-19 2026-02-16 2026-04-03 2026-05-25 2026-06-19 2026-07-03 2026-09-07 "
       "2026-11-26 2026-12-25 2027-01-01 2027-01-18 2027-02-15 2027-03-26 2027-05-31 2027-06-18 2027-07-05 2027-09-06 2027-11-25 2027-12-24").split()}
exp = ny - dt.timedelta(days=1)                      # last completed session
while exp.weekday() >= 5 or exp in HOL: exp -= dt.timedelta(days=1)
def date_of(s):
    m = re.search(r"(\d{1,2})\.(\d{1,2})\.(\d{4})", s or ""); return dt.date(int(m[3]), int(m[2]), int(m[1])) if m else None
P = []
for name, s in [("טבלת התעשיות", d.get("themes", {}).get("asOf")), ("סקטורים", d.get("sectors", {}).get("asOf")),
                ("רוחב שוק", d.get("breadth", {}).get("asOf")), ("הכפילו ב-2026", d.get("ytd", {}).get("asOf")),
                ("זינקו בחודש", d.get("gainers", {}).get("asOf"))]:
    x = date_of(s)
    if not x or x < exp: P.append(f"{name}: הנתונים מ-{x or 'לא ידוע'}, מצופה {exp:%d.%m}")
T = d.get("themes", {}); st = T.get("stocks", {})
for r in T.get("rows", []):
    n = len(st.get(r["en"], []))
    if n >= 3 and abs(r.get("d") or 0) > 15: P.append(f"תעשייה {r['en']}: שינוי יומי חשוד {r['d']}% ({n} מניות)")
    if n >= 3 and abs(r.get("m") or 0) > 120: P.append(f"תעשייה {r['en']}: שינוי חודשי חשוד {r['m']}% ({n} מניות)")
if len(T.get("rows", [])) < 120: P.append(f"טבלת התעשיות: רק {len(T.get('rows', []))} תעשיות")
nst = sum(len(v) for v in st.values())
if nst < 1700: P.append(f"רק {nst} מניות ביקום (בדרך כלל ~1,950)")
# the data's own last dates (an "as of" label can claim a day the numbers don't have)
S = d.get("sectors", {}); pyd = (S.get("pyDates") or [None])[-1]
if pyd and dt.date.fromisoformat(pyd) < exp: P.append(f"סקטורים: המחירים עד {pyd}, מצופה {exp:%d.%m}")
try:
    pxd = json.loads(urllib.request.urlopen(f"https://raw.githubusercontent.com/{REPO}/px/_dates.json?x={int(dt.datetime.now().timestamp())}", timeout=30).read().decode())
    if dt.date.fromisoformat(pxd["dates"][-1]) < exp: P.append(f"גרפי המניות (px): עד {pxd['dates'][-1]}, מצופה {exp:%d.%m}")
except Exception as e: print("px check failed", e)
try:   # own candlestick chart: daily OHLC of every stock on the `ohlc` branch (scripts/ohlc.py, nightly)
    om = json.loads(urllib.request.urlopen(f"https://raw.githubusercontent.com/{REPO}/ohlc/_meta.json?x={int(dt.datetime.now().timestamp())}", timeout=30).read().decode())
    if dt.date.fromisoformat(om["asOf"]) < exp: P.append(f"גרף הנרות (ohlc): עד {om['asOf']}, מצופה {exp:%d.%m}")
    if om.get("n", 0) < 1700: P.append(f"גרף הנרות (ohlc): רק {om.get('n')} מניות")
except Exception as e: print("ohlc check failed", e)
# a session missing at Yahoo: on 23.12.2026 its daily data went from 21.12 straight to 23.12, and the "day" change of SPY and the sector ETFs
# was a two-day change. Our own close history (Massive, branch `history`) is the second source: every session it holds must be in the site's
# series and in the chart's candles, and the day change the site shows must match the history's. "מצופה" makes the self-repair re-run the update.
# the Macro and rates page is written by the content runs only: from late November to 30.12.2026 it showed a Fed meeting that had passed
def macro_check(m, today):
    out = []
    mt = date_of(m.get("meeting"))
    if not mt: out.append("מאקרו וריבית: אין תאריך לישיבת הפד הבאה")
    elif mt < today: out.append(f"מאקרו וריבית: ישיבת הפד שמוצגת כ\"הבאה\" ({m.get('meeting')}) כבר עברה, הריבית וההסתברויות לא עודכנו")
    us = [x for x in (date_of(c.get("u")) for c in m.get("cards", [])) if x]
    if not us or (today - max(us)).days > 45: out.append(f"מאקרו וריבית: הנתון האחרון בכרטיסים מ-{max(us) if us else 'לא ידוע'}, לא עודכן יותר מ-45 יום")
    f = date_of(m.get("fedU"))
    if not f or (today - f).days > 14: out.append(f"מאקרו וריבית: ההסתברויות של FedWatch מ-{f or 'לא ידוע'}, יותר מ-14 יום")
    return out
def sessions_check(d, H, candles=None):
    """H = {date: {symbol: close}} from our history. Returns the list of problems (pure, so it can be tested)."""
    out = []; sec = d.get("sectors") or {}; dates = sec.get("pyDates") or []; hd = sorted(H)
    if len(dates) < 3 or not hd: return out
    miss = [x for x in hd if dates[-15 if len(dates) >= 15 else 0] < x < dates[-1] and x not in dates]
    if miss: out.append(f"יום מסחר חסר בנתוני Yahoo ({', '.join(miss)}): השינוי היומי של SPY והסקטורים חושב על יותר מיום אחד, מצופה יום מלא")
    if dates[-1] in H and hd.index(dates[-1]) > 0:
        prev = hd[hd.index(dates[-1]) - 1]
        for r in [dict(sec.get("spy") or {}, t="SPY")] + (sec.get("rows") or []):
            a, b = H[dates[-1]].get(r.get("t")), H[prev].get(r.get("t"))
            if a and b and r.get("d") is not None and abs((a / b - 1) * 100 - r["d"]) > 0.1:
                out.append(f"שינוי יומי שגוי ל-{r['t']}: באתר {r['d']}%, לפי מאגר המחירים {round((a / b - 1) * 100, 2)}%, מצופה התאמה")
    if candles:
        cm = [x for x in hd if candles[-15 if len(candles) >= 15 else 0] < x < candles[-1] and x not in candles]
        if cm: out.append(f"גרף הנרות: חסר יום מסחר ({', '.join(cm)}), השינוי היומי בגרף חושב על יותר מיום אחד")
    return out
try:
    import gzip, csv, io
    _raw = gzip.decompress(urllib.request.urlopen(f"https://raw.githubusercontent.com/{REPO}/history/close.csv.gz?x={int(dt.datetime.now().timestamp())}", timeout=60).read()).decode()
    _rd = csv.reader(io.StringIO(_raw)); _hdr = next(_rd); _want = {"SPY"} | {r.get("t") for r in (d.get("sectors") or {}).get("rows") or []}
    _ix = {c: i for i, c in enumerate(_hdr) if c in _want}; _H = {}
    for _row in list(_rd)[-30:]:
        _v = {c: float(_row[i]) for c, i in _ix.items() if _row[i] not in ("", "nan")}
        if "SPY" in _v: _H[_row[0][:10]] = _v
    try: _cd = json.loads(urllib.request.urlopen(f"https://raw.githubusercontent.com/{REPO}/ohlc/SPY.json?x={int(dt.datetime.now().timestamp())}", timeout=30).read().decode())["d"]
    except Exception: _cd = None
    P += sessions_check(d, _H, _cd)
except Exception as e: print("sessions check failed", e)
# breadth rows counted on too few stocks (a session Yahoo had only partly filled: 0 up / 1 down on 15.12.2026). "מצופה" makes the self-repair below re-run the update
for r in (d.get("breadth", {}).get("rows") or [])[:5]:
    if (r.get("up") or 0) + (r.get("dn") or 0) < 400: P.append(f"רוחב שוק {r.get('d')}: חושב על {(r.get('up') or 0) + (r.get('dn') or 0)} מניות בלבד, מצופה ~500")
try: P += macro_check(d.get("overview", {}).get("macro", {}), ny)
except Exception as e: print("macro check failed", e)
# hand-typed numbers (manual.json) whose check against the source is overdue
try:
    for k, m in (json.loads((root / "manual.json").read_text(encoding="utf8")) if (root / "manual.json").exists() else {}).items():
        if isinstance(m, dict) and m.get("updated") and (dt.date.today() - dt.date.fromisoformat(m["updated"])).days > m.get("every_days", 120):
            P.append(f"מספר ידני לא נבדק מאז {m['updated']}: {m.get('what', k)} (manual.json: {k})")
except Exception as e: print("manual check failed", e)
# sections the data gate (scripts/guard.py) put back in the last 24 hours: a source answered with worse data
for g in d.get("guard") or []:
    try:
        if dt.datetime.now(dt.timezone.utc) - dt.datetime.fromisoformat(g["t"].replace("Z", "+00:00")) < dt.timedelta(hours=24): P.append(f"שער הנתונים החזיר את '{g['k']}' למצב הקודם ({g['t']}): {g['why']}")
    except Exception: pass
chk = T.get("check") or {}
if chk.get("histTo") and (exp - dt.date.fromisoformat(chk["histTo"])).days > 4: P.append(f"מאגר המחירים של Massive עומד על {chk['histTo']}")
# workflows whose newest finished run, in the last 24h, failed
if TOK:
    try:
        req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/actions/runs?per_page=60", headers={"Authorization": f"Bearer {TOK}"})
        runs = json.loads(urllib.request.urlopen(req, timeout=30).read().decode())["workflow_runs"]
        since = dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=24)
        last = {}      # the newest finished run of each workflow (the list is newest first): a failure that a later run of the same workflow got past is not a problem any more
        for r in runs:
            if r.get("conclusion") in ("success", "failure"): last.setdefault(r["name"], r)
        bad = sorted(n for n, r in last.items() if r["conclusion"] == "failure" and dt.datetime.fromisoformat(r["created_at"].replace("Z", "+00:00")) > since)
        for b in bad: P.append(f"ריצה נכשלה ב-24 השעות האחרונות: {b}")
    except Exception as e: print("runs check failed", e)
# self-repair: stale day data -> run the nightly update again (once per morning check; it is gated to run only when needed)
STALE = [p for p in P if "מצופה" in p or "Massive" in p]
if STALE and TOK:
    try:
        runs = (gh("GET", "/actions/workflows/update.yml/runs?per_page=5") or {}).get("workflow_runs", [])
        if not [r for r in runs if r.get("status") in ("in_progress", "queued", "pending", "waiting")]:
            gh("POST", "/actions/workflows/update.yml/dispatches", {"ref": "main"}); P.append("העדכון הלילי הופעל מחדש אוטומטית")
    except Exception as e: print("update re-run failed", e)
print("\n".join(P) or "הכל תקין")
# one issue, reused
if TOK:
    H = {"Authorization": f"Bearer {TOK}", "Accept": "application/vnd.github+json"}
    def call(method, path, body=None):
        req = urllib.request.Request(f"https://api.github.com/repos/{REPO}{path}", method=method, headers=H, data=json.dumps(body).encode() if body else None)
        return json.loads(urllib.request.urlopen(req, timeout=30).read().decode() or "null")
    issues = [i for i in call("GET", "/issues?state=open&labels=health&per_page=5") or []]
    body = f"בדיקה של {dt.datetime.now(ZoneInfo('Asia/Jerusalem')):%d.%m.%Y %H:%M} (שעון ישראל), יום מסחר מצופה: {exp:%d.%m}\n\n" + "\n".join(f"- {p}" for p in P)
    if P:
        if issues: call("POST", f"/issues/{issues[0]['number']}/comments", {"body": body})
        else: call("POST", "/issues", {"title": "בדיקת בריאות: יש בעיה בנתונים", "body": body, "labels": ["health"]})
    elif issues:
        call("POST", f"/issues/{issues[0]['number']}/comments", {"body": "הכל תקין שוב ✓"}); call("PATCH", f"/issues/{issues[0]['number']}", {"state": "closed"})
