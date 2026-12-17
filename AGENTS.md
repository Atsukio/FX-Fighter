# AGENTS.md

Notes for AI coding agents (and humans) working on FX Fighter. Keep this file current: add anything a future session would otherwise have to rediscover.

## What this is
A browser trading game. Play money only: start with ¥300,000, goal ¥20,000,000, leverage, three wallets (Forex, Crypto, Options). Inspired by FX Fighter Kurumi-Chan (concept only: no artwork or assets are used). Live at https://atsukio.github.io/FX-Fighter/, repo https://github.com/Atsukio/FX-Fighter.

## Layout and rules of the road
- `index.html` is the whole UI (HTML, CSS, one inline script at the end of `<body>`). `engine.js` is DOM-free and runs in Node. `scenarios.js` (replays, parodies, newsroom items), `academy.js` (lessons, quizzes, glossary).
- No build step and no runtime dependencies. Keep it that way: plain JS, low resource use.
- State is plain JSON (`ver: 4`) in `localStorage` keys `fxfighter-meta`, `fxfighter-free`, `fxfighter-sc`. Never break old saves: guard new fields (`s.alts || []`).
- `E.INS` is a shared, mutable instrument table. Made-up coins are added and removed at runtime. Always call `E.restore(s)` after loading or cloning a state (the UI's `initState` does; `step` also self-heals).
- Everything is valued in USD internally; the account currency is JPY via `qv()`.

## Design decisions to preserve
- Replays are inspired by history, never exact: `vary()` in the engine jitters start prices, event timing and sizes every run, and the replay list is shuffled. Do not hard-code exact historic paths.
- Every replay has a funny parody twin (`id-fun`, `of` links back) with made-up entities and the same moves.
- Newsroom items (`wire` in scenarios, `k`: `leak` whisper before the move, `late` headline after it, `wire` ordinary) use real outlet names but paraphrased, hedged content. Do not invent quotes from real people.
- Made-up coins (engine `ALTS`, `planFor`) must never use real coin names or tickers (see `TAKEN`). Archetypes: sleeper, moon, rug, ponzi, hack, fall, l1. Options are not offered on them. Max 3 listed; delisted after the story ends and no position is open.
- Negative balances are clamped at zero (rugs cannot push a wallet below zero).
- Keep copy in plain, friendly English. Prices of real events are approximate; say so.

- Academy (`academy.js`): 31 lessons in levels Start here, Basics, Risk, Analysis, Crypto, Options, Mindset, History (level order = first appearance in the array). Written for complete beginners, plain English, yen examples, 3-question quizzes with varied answer positions. Glossary additions at the bottom skip duplicates. Educational only, never advice. Keep facts conservative (loss rates 65-85%, Japan forex leverage cap 25x, 21 million BTC).

- Exchange hacks (`newHack` in `engine.js`, open market only): every 4 to 9 game days a made-up exchange (never a real one) is hacked or falsely rumoured to be. It runs as one story with a multi-step plan (whisper, theft, aftermath), so plan steps can carry `text`, `mv` (several coins at once) and `out`. A real hack hits one coin hardest, the other coins and any made-up coins fall too, JPY and CHF firm, and part of it reverses when the exchange promises to repay. A false alarm dips and recovers. Crypto implied volatility carries a small jump-risk loading (x1.25) so options stay fair; the realised/implied test limit is 1.6.
- Exchange fees (`E.FEE`): forex margin 0.02% and crypto margin 0.05% of the full position size on open and on close, options 0.1% of the premium on buy and on sell. `pos.fee0` holds the opening fee, history `gain` is net of fees, `s.fees` is the running total. The engine tests zero `E.FEE` at the top so older exact-maths tests still hold; the fees block restores it.
- Forex up to 500x for every rank (crypto is fixed 5x). Random pairs are halted for a few game hours now and then. The News page shows per-run stories (rumours, scams, FOMO, bull and bear runs) with fake-user threads.
- Rejected idea: a Binance-style Spot wallet where you hold individual currencies. The user dropped it (forex margin does not need the quote currency), so do not rebuild it.

- The open (random) market is real time and never pauses: no pause button or Space, no pausing for modals or hidden tabs. `S.at` (set in `save`) lets the loop catch up on return, up to 7 real days at 1 tick per 150 s (real time), via `catchUp` and a "While you were away" modal. The open market is real time only (no speed buttons): a full tick (2.5 game minutes) every 150 real seconds (`E.LIVE`), plus `E.micro(s)` once a second when `s.live` is set. With `s.live`, `step` queues the random drift in `s.dr` and `micro` pays it out over `s.left` seconds with a little noise, updates the current candle and runs `settle` (orders, stops, margin calls). `create({clockMin})` starts on the real GMT time of day. Catch-up after being away turns `live` off and runs plain steps. Only historic replays (`M.mode==='sc'`) can pause.

- Phone layout (under 820px, modelled on the Binance app): `#qbar` bottom bar (positions pill, Buy, Sell; `#qopt` for options), `#sbk` backdrop. `#ticket`, `#optbox` and `.lists` become bottom sheets via `body.sh-t` / `body.sh-p` (`sheet('t'|'p'|null)`). Position rows (`.tbl.pos`) collapse to one line under 700px (`U.exp` holds expanded rows); Close needs two taps there (`armClose`). Bulk close: `bulkClose` then `doBulk` after a modal. One-tap lives in localStorage `fxfighter-1tap`. From 1180px the grid has areas book | ctr | watch/side with `.lists` full width below (`.main` is `display:contents`, `.colL` (book, wallet) and `.colR` (watch, trades, options box) are independent flex columns so neither leaves gaps; `.ctr` wraps chips, chart, tip bar and ticket). `renderBook` draws a simulated depth ladder and `renderTape` a simulated market-trades feed with a real My trades tab (no engine data, cosmetic only). From 820px up the chart and the main column sit beside the watch list and account; the ticket is a Binance-style form: a params row (Now or At price, leverage, stops, quick sizes) over two panels, Buy left and Sell right, each with a size input and a 0-100% slider (`#size`/`#size2` and `#pct`/`#pct2` mirror each other via `syncAmt`) directly under the chart and above the trades list, and the chart height shrinks a little on short screens so the strip stays in view. `body.pin` (localStorage `fxfighter-pin`, default on) makes the strip sticky at the bottom of the window and hides the cost summary behind a Details toggle (`body.pin-d`).

- Train page (`training.js`, DOM-free, tests in `tests/training.test.js`): drills with an answer key. `STOCKS` holds paraphrased, approximate market events (old to recent); currency rounds are derived from `scenarios.js` events (effect = base move minus quote move). Never invent facts about real people or companies. Write contested or allegation-based stories (for example the November 2026 Nvidia CEO controversy) only from a source the user supplied and that has been read, state them as reports and allegations, keep to figures the source confirms, and leave out names of private individuals and personal details. A clearly labelled made-up parody (`fun: true`) is the fallback. Stats live in `M.train`. Each real stock or gold round shows a price chart (`CHARTS` in `training.js`: symbol, decision day, judged-until day; drawn by `drawPx` in `index.html`, indexed to 100 on the decision day, up to five years of history before it, the ticker hidden until the answer). The prices live in `prices.js` (about 165 KB, weekly closes far from the decision day and daily ones near it, split-adjusted; it loads the first time the Train page opens). `prices.js` is generated from Yahoo's daily closes, so keep the moves quoted in the text in line with the chart (a test checks that every real event has data covering its dates). Stock and gold figures were checked against public daily closes (Yahoo Finance's chart data and Nasdaq's historical API both worked from the tool shell; Google Finance and Stooq blocked bots). Use split-adjusted closes, quote rounded percentages only, and keep the "approximate" label. `rounds('callit')` cycles buy, sell, buy, sell, stay out so the drill does not teach one answer; keep a mix when adding events. Yahoo has no data for delisted names, so Enron, SVB and Wirecard were dropped; do not add events whose price moves cannot be checked, and leave out market-value ($ billions) claims. A stock wallet and playable stock replays do not exist yet: stocks appear only as Training decisions.

## Commands
- `npm test`: engine tests (must pass; they are seeded and sampling-sensitive, e.g. the realised/implied volatility ratio allows up to 1.6).
- `npm run test:ui`: headless Edge/Chrome self-test (`tools/run-ui-test.sh WIDTH HEIGHT`).
- `npm run capture`: regenerates `docs/gameplay.gif` and screenshots (needs ffmpeg and a Chromium browser).
- `npm run serve`: local server on :8080.

## Git, commits and hosting (important)
- **Use Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `ci:`, `refactor:`, `perf:`), with a scope when helpful, e.g. `feat(engine): list made-up altcoins`. One logical change per commit.
- The GitHub repo uses the **SHA-256 git object format**. Initialise or clone with `--object-format=sha256`; a sha1 repo cannot push to it. `actions/checkout` cannot fetch it, so CI downloads the commit tarball instead (see `.github/workflows/ci.yml`). Do not "fix" CI back to `actions/checkout`.
- Pages serves `main` at the repo root (`.nojekyll` present). Never force-push. No secrets live in this repo.
- Commit trailer used in this project: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Backlog and ideas
- More made-up coin archetypes; a Profile page "coin graveyard" listing past stories.
- Replay variation could also reorder minor events when the story allows it.
- Academy lesson on rug pulls, Ponzi schemes and counterparty risk (glossary terms exist or should be added).
