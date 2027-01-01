# Wallstreeter (וולסטריטר) – notes for every Claude session

Hebrew research site on US stocks, live at https://wallstreeter.co.il (GitHub Pages from `main`). Owner: Sagi. Scheduled content runs follow `AUTOMATION.md`; open ideas are in `TODO.md`.

## How the owner works
- Replies in Hebrew, short, answer first; lists and small tables (he reads on a phone). End with what was skipped or not checked.
- "כן / תעשה / תוסיף / צור / תמשיך" = go. "תרשום קודם" = write the plan only. "רעיונות / איך לשפר" = list ideas and ask which. "המחשה לפני" = show a mockup first.
- A screenshot with no text points at a bug. Accuracy first: check numbers against a second source and say what was not checked.
- Facts only, never investment advice; add "מידע בלבד, לא ייעוץ השקעות" where a reply touches markets.
- Research rule: an idea enters the site only if it holds in two periods, in most years, in an account simulation (account $10,000, $2.5 a trade, risk up to 1%, stop at the day's low, at most 5 positions, momentum with exit at MA50).

## Site rules
- Hebrew news only; never Al Jazeera. Company names in English. Universe: market cap above $1B, average volume at least 500k.
- TradingView attribution wherever its widgets are used. Do not copy other sites' designs. Position calculator: long only. Patterns: bullish only.
- Scheduled Claude tasks run on Opus 5.5. Unattended runs open only URLs from search results or already in `data.json` / `news_src.json` (Finnhub links are always allowed).

## Security
- No passwords or API keys in chat. Keys live only as GitHub secrets (SEC_UA, FINNHUB_KEY, MASSIVE_KEY, CLERK_SECRET_KEY, RESEND_KEY, ALPACA_KEY_ID, ALPACA_SECRET). Never ask for a Clerk secret key, a Google client secret or a Supabase service_role key. Never print a URL that holds a key.
- Free data plans are for personal use: a display licence is needed before the site earns money; do not help hide unlicensed use. Alpaca data stays in the private lab (`lab-data`), never on the public site.
- `update.yml` (nightly, uses secrets) runs only with the owner's explicit yes. A new GitHub workflow needs his explicit yes. Do not cancel running workflows; do not work around a denied action.
- `ohlc.yml` may be dispatched freely. Clerk `unsafeMetadata` holds at most 8KB per user. No connection to the Blink broker.

## Code layout
- The page's source is `template.html` plus the files it includes from `src/` (`app.css`, `hub.js` screener, `journal.js`, `chart.js`); the rest of the script is still in `template.html`. `python3 scripts/src.py > /tmp/full.html` gives the whole text (line numbers of the built script).
- The menu is `SUBNAV` (five areas) + `NAV_GRP` + `NAV_MRG` (pages shown as one entry with tabs) in `template.html`; a new page joins an area there and gets an icon in `SD_IC`.
- A new chart button must be listed in `OC_TB` (`src/chart.js`), off the bar by default: the bars stay short, the "all tools" panel holds the rest.
- The chart's movement follows the method of TradingView's Lightweight Charts (Apache 2.0, credited in `src/chart.js`): the glide after a flick (`ocKinV`, `ocKin`), a wheel notch = a tenth of the bar width, the time axis keeps the grabbed date under the pointer, and a drag moves the price only while the price scale is manual (`box._y`). On touch a long press leaves the crosshair on after the finger lifts (`box._trk`: a drag anywhere moves it, a touch that does not move ends it, `ocTrkOff`), and `ocToLast` returns to the last bar in 400ms. `MOVE` and `TRACK` in `scripts/smoke.py` check these (the glide under a stopped clock); do not retune the numbers by feel.
- Home shows index figures in one place only (`renderIdx`), one change per asset; its sections are ordered by `body[data-mk]` (pre / open / closed).
- Everything shares one global scope: a name declared twice stops the build. New CSS goes before `main.wrap{min-height:100vh}` in `src/app.css`.
- `data.json` is the single source of data (written with `indent=1`); `scripts/build.py` derives `index.html`, `assets/`, `core.json`, `s/`, `stock/` and more. Never edit derived files by hand.
- `scripts/stage.py` (called by `mktx.py` nightly, from the `history` branch): each stock's Stage Analysis stage (`stg` in its figures; a screener filter chip) and the rotation map points (`themes.x.rmap`; page `#rotation`, `src/rotmap.js`). The map counts sessions (21 / 63) between 5-close averages, so its figures are near the tables' but not equal; the sector table counts calendar months.
- Data branches: `ohlc` (daily candles, `h/` hourly), `intra` and `live` (quotes during the day), `px`, `history`, `backup`, `lab-data`.
- Hand-typed numbers, when the site has any, live in `manual.json` as `{what, value, updated, every_days}`; the health check reports overdue ones. (The Israel housing page that used it was removed on 18.12.2026.)

## Changing the site
1. `git pull --rebase` first. Change the sources only.
2. `SMOKE_CANDIDATE=1 python3 scripts/build.py` – stops on an error in the page's code.
3. `python3 scripts/smoke.py` – opens every main page on a computer, a phone and in the light theme; add a check there for a new page. For a closer look write a short script with `from smoke import serve, mk, openc`.
4. Reset the derived files (`git checkout -- index.html assets core.json ...`), commit the sources, push. Never commit `assets/approved.txt` by hand.
5. `build.yml` runs the same test with Safari's engine and only then publishes the new code (`assets/approved.txt` = hash of the tested source; until then every job keeps the old page). A failed test opens an issue labelled `smoke`. About 5 to 8 minutes from push to live.
6. After each deploy `livecheck.yml` opens the live site; a problem opens an issue labelled `live`.

## Data safety
- `scripts/commit.sh` is the only way jobs commit: it runs the data gate (`scripts/guard.py`: a section whose date went backward, a breadth day counted on a fraction of the index or a vanished section is put back and logged under `data.json` → `guard`), builds, and aborts when the build fails.
- Yahoo is the main source and sometimes answers with a half-empty last day or refuses the quote endpoint: scripts must check coverage before they overwrite (see `update.py`, `premarket.py`).
- `health.yml` (mornings) checks dates, counts, overdue manual numbers, gate entries and failed runs, opens an issue labelled `health` and re-runs the nightly update when a day is stale.
