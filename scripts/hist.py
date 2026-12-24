"""Our own daily close history (split-adjusted), built from Massive (Polygon) grouped-daily bars.
Stored as close.csv.gz (rows = dates, columns = tickers) on the `history` branch, force-pushed as one commit
so it never grows the main history. Needs MASSIVE_KEY (free tier: 5 calls/min, previous sessions only).

load()            -> DataFrame (may be empty)
update(df, keep)  -> appends missing sessions; rescales older rows for splits that happened since (data-driven); returns (df, report)
save(df)          -> pushes to the history branch (needs GH_TOKEN or a git remote with push rights)
"""
import io, json, os, gzip, subprocess, tempfile, time, pathlib, urllib.request, datetime as dt
import pandas as pd

KEY = os.environ.get("MASSIVE_KEY", "").strip()
REPO = os.environ.get("GITHUB_REPOSITORY", "sagirozio/wallstreet-he")
ROOT = pathlib.Path(__file__).resolve().parent.parent
_last = [0.0]

def _get(url):
    wait = 12.5 - (time.time() - _last[0])          # 5 calls / minute
    if wait > 0: time.sleep(wait)
    for k in range(4):
        _last[0] = time.time()
        try:
            with urllib.request.urlopen(url, timeout=90) as r: return json.loads(r.read().decode())
        except Exception as e:
            msg = str(e)
            if "403" in msg or "NOT_AUTHORIZED" in msg: return {"_denied": True}
            time.sleep(15 * (k + 1))
    return {}

def grouped(day):
    j = _get(f"https://api.massive.com/v2/aggs/grouped/locale/us/market/stocks/{day:%Y-%m-%d}?adjusted=true&apiKey={KEY}")
    if j.get("_denied"): return None                 # not available yet on the free plan (today / future)
    return {x["T"].replace(".", "-"): float(x["c"]) for x in j.get("results", []) or [] if x.get("c")}

def splits_since(day):
    j = _get(f"https://api.massive.com/v3/reference/splits?execution_date.gte={day:%Y-%m-%d}&limit=1000&apiKey={KEY}")
    return j.get("results", []) or []

def fix_jumps(df):
    """Splits the split feed missed: a one-day move of x3.5+ (or /3.5) that holds for the next 3 sessions is treated as a
    split (no $1B stock really moves 300% in a day and stays there) -> earlier prices are rescaled by that ratio."""
    n = 0
    for t in df.columns:
        c = df[t].dropna()
        if len(c) < 5: continue
        r = c / c.shift(1)
        for day in r[(r > 3.5) | (r < 0.28)].index:
            i = c.index.get_loc(day)
            after = c.iloc[i:i + 4]
            # holds for 3 more sessions, or it is one of the last sessions (an ADR-ratio / split change that just happened)
            if (after / c.iloc[i]).between(0.6, 1.6).all() and (len(after) >= 4 or i >= len(c) - 3):
                ratio = c.iloc[i] / c.iloc[i - 1]
                df.loc[df.index < day, t] *= ratio; c = df[t].dropna(); n += 1
                print("missed split fixed", t, day.date(), round(float(ratio), 3), flush=True)
    return df

def load():
    try:
        subprocess.run(["git", "fetch", "-q", "--depth", "1", "origin", "history"], cwd=ROOT, check=True, capture_output=True)
        raw = subprocess.run(["git", "show", "origin/history:close.csv.gz"], cwd=ROOT, check=True, capture_output=True).stdout
        df = pd.read_csv(io.BytesIO(gzip.decompress(raw)), index_col=0, parse_dates=True)
        print("history loaded", df.shape, df.index[-1].date() if len(df) else None, flush=True)
        return fix_jumps(df)
    except Exception as e:
        print("no history yet", type(e).__name__, flush=True)
        return pd.DataFrame()

def fill_sessions(close, bench="SPY", hist=None):
    """Yahoo dropped a whole session once: on 23.12.2026 every symbol went from 21.12 straight to 23.12, so the "day" change
    of SPY and the sector ETFs was a two-day change (+0.40% shown, +0.8% true). A session our own history holds inside the
    frame's dates and the frame lacks is put back: each column's previous value moved by our history's change that day
    (so the frame's own scale - adjusted or not - is kept). A column the history does not hold (an index such as ^GSPC)
    moves by the benchmark's change. Any failure returns the frame untouched. Returns (frame, [sessions added])."""
    try:
        h = load() if hist is None else hist
        have = close.dropna(how="all").index
        if not len(h) or len(have) < 2: return close, []
        # missing = the row is absent, or nearly empty: in the 500-stock download of 23.12.2026 the row of 22.12 was there with one stock in it
        cover = close.notna().mean(axis=1); usual = cover.median()
        miss = [d for d in h.index if have[0] < d < have[-1] and (d not in have or cover[d] < 0.5 * usual) and h.loc[d].notna().mean() >= 0.5]
        out, added = close, []
        for d in miss:
            prev = out.index[out.index < d][-1]
            if prev not in h.index: continue
            chg = (h.loc[d] / h.loc[prev]).reindex(out.columns)
            if bench in h.columns: chg = chg.fillna(h.loc[d, bench] / h.loc[prev, bench])   # shortcut: an index follows its ETF for that one day (off by a few hundredths of a percent); upgrade when the history holds the indexes
            out = out.reindex(out.index.union([d])); out.loc[d] = out.loc[d].fillna(out.loc[prev] * chg); added.append(d)   # a value Yahoo does have stays
        # single symbols Yahoo has no value for on a recent session (24.12.2026: XLC and XLRE ended a day early, so their
        # last close was shown under the next day's date): the same repair, cell by cell, where our history has that session
        cells = 0
        for d in out.index[-10:]:
            before = out.index[out.index < d]
            if d not in h.index or not len(before) or before[-1] not in h.index: continue
            prev = before[-1]; hole = out.loc[d].isna() & out.loc[prev].notna()
            cols = [c for c in out.columns[hole.values] if c in h.columns and h.loc[d, c] > 0 and h.loc[prev, c] > 0]
            if cols:
                if out is close: out = close.copy()
                out.loc[d, cols] = out.loc[prev, cols] * (h.loc[d, cols] / h.loc[prev, cols]); cells += len(cols)
        if added: print("sessions missing at Yahoo, put back from our history:", [str(d.date()) for d in added], flush=True)
        if cells: print("single closes missing at Yahoo, put back from our history:", cells, flush=True)
        return out, added
    except Exception as e:
        print("fill_sessions failed", type(e).__name__, flush=True)
        return close, []

def update(df, keep, start=None):
    """Append every session after the last stored one (up to yesterday, New York) and apply splits."""
    rep = {"added": [], "splits": 0}
    had = len(df) > 0
    if not KEY: return df, rep
    ny_today = pd.Timestamp.now(tz="America/New_York").normalize().tz_localize(None)
    d = (df.index[-1] + pd.Timedelta(days=1)) if len(df) else (start or ny_today - pd.Timedelta(days=640))   # ~440 sessions: 200-day averages for the whole year-to-date chart
    since = d
    rows = {}
    while d < ny_today:
        if d.weekday() < 5:
            g = grouped(d)
            if g is None: break
            if g: rows[d] = {t: g[t] for t in keep if t in g}; rep["added"].append(str(d.date()))
        d += pd.Timedelta(days=1)
    if rows:
        new = pd.DataFrame.from_dict(rows, orient="index")
        df = pd.concat([df, new]).sort_index()
        df = df[~df.index.duplicated(keep="last")]
    # Splits. Massive's bars are fetched with adjusted=true, i.e. already adjusted for every split known on the fetch day.
    # So a full rebuild (empty history) needs nothing, and an incremental run must adjust only rows stored BEFORE a split
    # happened. We decide from the data itself (idempotent): if the series still shows the split-sized jump at the
    # execution date, the older rows are unadjusted -> rescale them; if there is no such jump, nothing to do.
    if had and len(df):
        import math
        for s in splits_since(since - pd.Timedelta(days=10)):
            t = (s.get("ticker") or "").replace(".", "-"); ex = pd.Timestamp(s.get("execution_date"))
            f, to = s.get("split_from"), s.get("split_to")
            if t not in df.columns or not f or not to or ex > ny_today: continue
            k = f / to                                           # price after = price before * k
            if abs(math.log(k)) < math.log(1.2): continue        # tiny stock dividends: can't tell from a normal move
            c = df[t].dropna(); a, b = c[c.index < ex], c[c.index >= ex]
            if not len(a) or not len(b): continue
            jump = b.iloc[0] / a.iloc[-1]
            if abs(math.log(jump / k)) < math.log(1.35):         # the split-sized jump is in the data -> old rows unadjusted
                df.loc[df.index < ex, t] = df.loc[df.index < ex, t] * k; rep["splits"] += 1
                print("split applied", t, ex.date(), f"{f}:{to}", flush=True)
    return df, rep

def save(df):
    tok = os.environ.get("GH_TOKEN", "")
    buf = io.BytesIO()
    with gzip.GzipFile(fileobj=buf, mode="wb", mtime=0) as z: z.write(df.round(4).to_csv().encode())
    with tempfile.TemporaryDirectory() as tmp:
        (pathlib.Path(tmp) / "close.csv.gz").write_bytes(buf.getvalue())
        run = lambda *a: subprocess.run(["git", *a], cwd=tmp, check=True, capture_output=True)
        run("init", "-q"); run("checkout", "-q", "--orphan", "history")
        c = ["-c", "user.name=wallstreet-bot", "-c", "user.email=bot@users.noreply.github.com"]
        run(*c, "add", "close.csv.gz"); run(*c, "commit", "-qm", "daily close history")
        url = f"https://x-access-token:{tok}@github.com/{REPO}.git" if tok else str(ROOT)
        run("push", "-fq", url, "history")
    print("history saved", df.shape, flush=True)
