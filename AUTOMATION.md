# Content runs — instructions

Site "וולסטריטר" (Hebrew, US stock market). Repo `sagirozio/wallstreet-he`, served by GitHub Pages from `main`.
Edit only `data.json` (and `scripts/he_names.json`), then build. Everything else is generated or automatic.

**Automatic — never touch:** `analysts.json`, `earnhist.json`, `screen.json`, `themes.x` (mktx.py: sparklines, rank changes, sector breadth), RS ratings (build.py), prices, `sectors`, `themes`, `breadth`, `ytd`, `gainers`, `movers`, `premarket`, `calendar` list,
`insiders`, `recap`, basic earnings cards (`"auto": true`), facts. Raw English headlines per stock: `news_src.json` (research only).

**Banned source: Al Jazeera.** Never use aljazeera.com / Al Jazeera (any language) as a source, link or attribution: not for news items, the brief, report cards or anything else. If a story appears only there, find it on another reliable outlet or skip it.

## Health check — every run, first (2–3 minutes)
Applies to every scheduled run, including the short hourly / half-hour ones.
- Failed workflow runs in the last few hours: `gh api "repos/sagirozio/wallstreet-he/actions/runs?per_page=50" --jq '.workflow_runs[]|select(.conclusion=="failure")|[.name,.path,.created_at,.id]|@tsv'`. If a workflow's latest run is still a failure, read the log (`gh run view <id> --log-failed | tail -40`). Transient cause (network, rate limit, timeout, push race): re-dispatch it once with `gh api -X POST repos/sagirozio/wallstreet-he/actions/workflows/<file>/dispatches -f ref=main`. A real bug with a small, obvious fix: fix, test locally, commit with scripts/commit.sh. Otherwise report it.
- Open issues labeled `health` or `health-live`: read the latest comment and act the same way.
- During the US session (16:30–23:00 Israel): live.json `asOf` must be under 15 minutes old (`git fetch -q origin +live:refs/remotes/origin/live && git show origin/live:live.json | head -c 200`). Stale and no "Live quotes" run in progress: dispatch live.yml. (The intraday loop also restarts it automatically.)
- Never cancel a running "Intraday loop" run, never force-push main, never delete data.
- Start the final summary with one line on health: all OK, or what failed and what you did.

## Your job, in this order (stop when time runs out; the rest waits for the next run)

| Run | When (Israel) | Do |
|---|---|---|
| hourly | :52, 11:52–22:52 | the reason for every mover, news (main 3–5 + stock items), rewrite `overview.brief` |
| midday | 10:39 | news (main 6–10 + stock 20–40) |
| morning | 15:13 | brief, news, cards for today's reporters, enrich cards, profiles |
| evening | 23:47 | brief + `market` + `vix`, news, cards for after-close reporters, enrich cards, profiles |

1. `overview.brief` · 2. main news · 3. report cards of today's big reporters · 4. stock news · 5. enrich `auto` cards (≥15, largest first) · 6. `profiles` · 7. `calendar` notes, `ipos`.

## News volume and the Trump desk (owner's request)

The owner wants MORE main news. Every run (hourly included) must look for fresh market-relevant stories and add them:
morning / midday / evening 6–10 main items, hourly 3–5 main items whenever there is real news (macro data, the Fed, bonds, oil, big corporate stories, Asia/Europe, geopolitics that moves markets).
**Trump desk — check in every run:** what President Trump and the administration said or did since the last run that matters for markets:
tariffs and trade deals, China, the Fed and its chair, taxes and spending, executive orders, regulation of specific industries or companies,
antitrust, export controls, crypto, energy, defense, statements naming a company or sector. Search for it explicitly ("Trump" + today), also when the headlines are quiet.
Write each one as its own main item with `"tag":"טראמפ"` (or `"tag":"ממשל"` for agencies / cabinet members): what was said or done, when, the source, and the market reaction only if a source reports it.
Strictly factual and neutral: no opinion, no adjectives, no speculation about motives; quote or paraphrase with attribution ("לפי Reuters", "בפוסט ב-Truth Social"). If a company is named, add its ticker in `t`.
Do not pad: if nothing new happened, add nothing. No duplicates of a story already in today's news (update is not needed; a real new development is a new item).

## Research

Search per item; use only what you retrieved. Primary sources first (press release, IR, SEC, Reuters/CNBC/AP).
Earnings: actual vs consensus from 2 sources; if they conflict, skip and say so. Only companies above $1B.
Never invent a reason for a move — no source, no explanation.

**Unattended runs — no approval prompts.** Nobody is there to approve a request, and a run that waits for approval never finishes.
- Open (WebFetch) only URLs that appeared in a WebSearch result in this run, or that are already in data.json / news_src.json.
- Exception (owner-approved): Finnhub links (host `finnhub.io` or `<sub>.finnhub.io`, e.g. the news links in news_src.json) may always be opened directly, even if they did not appear in a search result.
  Never build or guess a URL yourself (e.g. `dol.gov/ui/data.pdf`, a press-release path, an IR page): search for it first and fetch the result's link.
- If a page can't be fetched, use the search result text or another source; do not retry the same URL another way (curl, mirrors).
- Do not use the browser or computer tools. Do not create, change or delete scheduled tasks.

## data.json — shapes

**`overview`**
- `brief`: 3–5 × `{"h": "<≤8 words>", "t": "<one sentence with numbers>", "tone": "pos|neg|neu"}`. First item = the market now
  (close / futures / session). No index % (the line above is live). Earnings only for significant companies (~$50B+, or a 10%+ move).
  The direction in that first item must agree with the live numbers at the moment you write, not with an article from earlier in the day (the site once
  said "the futures fall" under a live line that showed +0.4%). Read them first:
  `git fetch -q origin +refs/heads/intra:refs/remotes/origin/intra +refs/heads/live:refs/remotes/origin/live`, then before the open
  `git show origin/intra:intra.json` → `premarket.asOf` and `premarket.rows` (SPY, QQQ, DIA: % against the last close), and during the session
  `git show origin/live:live.json` → `idx`. If the articles and the numbers disagree, the numbers win: write the direction they show and what changed
  ("the futures erased the morning's losses"). If you cannot read the file, do not state a direction for the futures or the pre-market.
- `asOf` `"DD.MM.YYYY · HH:MM"` (Israel), `rev` `YYYYMMDDHHMM` (number, higher than before).
- Evening: `market` `{"note", "idx":[{"k":"S&P 500","v":"7,416.59","d":-1.92}, נאסד״ק, דאו ג׳ונס, ראסל 2000]}` and
  `vix` `{"v","c","week","from","note"}`. Macro labels keep the indicator name (CPI, PPI, PCE, ריבית…).
- `macro` (shown on the Macro and rates page): every card in `cards` gets `u` = the date the figure was released or last changed (`DD.MM.YYYY`, from the official release: BLS, BEA, the Fed); `rateU` = date of the last Fed decision, `fedU` = date of the FedWatch reading used. Never write today's date unless you re-read the source today. Without `u` the site shows "נבדק <date of the last run>" instead.
  **When to update it (the block stood unchanged from late November to 30.12.2026 because no run owned it): the evening run checks it every day.**
  Rewrite the matching part when (a) the Fed decided: `rate`, `rateU`, `rateNote`, `meeting` = the next meeting, and the odds for that meeting;
  (b) a card's figure was released or revised (CPI, PPI, jobs and unemployment, GDP estimate): the card and its `u`; (c) `fedU` is more than
  7 days old: read FedWatch again (`hold` / `hike25` / `hike50` or the cut keys the page knows, summing to 100, for the meeting in `meeting`);
  (d) an entry in `calendar` (`d` = `D.M`, no year) has passed: drop it and keep the next 3 to 5 events. Every figure from the official release
  and one second source. `meeting` always ends with the decision's full date (`26–27.1.2027`); the health check reports a meeting that has
  passed, cards with no release in 45 days and odds older than 14 days.

**`news`** — prepend; never edit or delete old items (archive). No duplicates (check today's titles and tickers).
`{"id":"YYYY-MM-DD-slug","date":"YYYY-MM-DD","t":["NVDA"],"tag":"…","tone":"pos|neg|neu","title":"<Hebrew>","body":"<1–3 sentences, numbers>","src":"…","url":"…","time":"HH:MM"}`
- `time`: when the source published the item, in Israel time (24h). If the source shows no time, use the time you write it. The site shows it next to the item; without it, the site falls back to the time the build first saw the item.
- Main items: no `k`. Stock items: `"k":"stock"`, one ticker, cover as many different stocks as possible.
- Stock priority: today's reporters → `movers` (why) → analyst actions on $10B+ → deals/guidance/legal/execs → mega caps.
  Prefer stocks without a recent item. Start from `news_src.json`, confirm in the article, write in your own Hebrew.

**`reports`** — one card per report, id `TICKER-YYYY-MM` (update if it exists). Copy an existing card's fields:
`t co sector date q epsAct epsEst epsYoy epsBasis revAct revEst revYoy guide guideText note react hook ir`.
`q` = the company's own name for the quarter ("Q2 FY27" for Netskope's quarter to July 31, 2026; "Q3 FY26" for Home Depot's quarter to November 2026; "Q3 2026" for a calendar year) — `python scripts/audit_data.py` flags a wrong one as `q-name`;
`revAct`/`revEst` in $B; `epsYoy` = the EPS change vs the same quarter last year **in percent** (e.g. 0.27 vs 0.10 → `170`), never last year's EPS itself, same basis as last year; `revYoy` likewise in percent; `guide` = raised|above|inline|below|given|none.
Enrich `auto` cards: add `revEst`, guidance, `note`, `hook`, fix numbers, then delete `auto` (and `src`).
For significant reporters (~$50B+ or a 10%+ move) also add research fields: `call` = 2–4 short Hebrew bullets of what management said about demand, guidance and risks (array of strings; sourced, paraphrased). Take them from the earnings call when there is one; many companies hold no call (e.g. Berkshire Hathaway, most foreign filers) — then use the press release, shareholder letter or prepared remarks, and if there is nothing reliable, leave the field out, and `delta` = one sentence on what changed versus last quarter (guidance raised/cut, trend change). The site shows last quarter's `guideText` next to the new one automatically.

**`profiles`** — `{"T": {"desc": "<one sentence>", "about": "<4–6 sentences>"}}` for stocks without `about`, up to 80 per run
(order: new cards → calendar → today's news → movers/ytd → largest caps). Research from `about_src.json` + search; never translate it line by line.
Missing Hebrew company name → add to `scripts/he_names.json`.

**`calendar`** — list is automatic. Add only `n` (one Hebrew line) on notable items, `econ` per day, `at` when known.
**`ipos`** — when something is priced/listed/filed. Same shape as existing.

## Rules

Facts only; no recommendations, targets or predictions (quoting an analyst with attribution is fine). Plain short Hebrew,
English company names. No number without a source. Paraphrase, no long quotes. Neutral wording about Anthropic.

## Build and publish

```bash
python3 -c "import json;json.load(open('data.json'))"
bash scripts/commit.sh "Content update DD.MM (hourly|midday|morning|evening)" data.json scripts/he_names.json
```
`commit.sh` builds, commits, rebases on the bots' pushes and retries. Before it builds it runs the data gate (`scripts/guard.py`): a section whose date went backward or that came back empty is put back as it was, with a line `GUARD: ...` — report such a line in your summary, do not fight it. "ABORT: the build failed" means nothing was committed: report it and stop. "page code ... is not approved by the browser test yet" is normal (new code waits for its test); your data still goes out. End commit messages with the attribution your environment requires.

## Report

Short Hebrew summary: brief changed?, N main + N stock items (distinct tickers), cards added/enriched, profiles, anything skipped and why.
