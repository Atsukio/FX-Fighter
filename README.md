<p align="center"><img src="docs/logo.svg" alt="FX Fighter" width="520"></p>

# 🥊 FX Fighter

[![Play it](https://img.shields.io/badge/play-in%20your%20browser-e0b100?style=flat-square)](https://atsukio.github.io/FX-Fighter/)
![version](https://img.shields.io/github/package-json/v/Atsukio/FX-Fighter?style=flat-square)
[![CI](https://img.shields.io/github/actions/workflow/status/Atsukio/FX-Fighter/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Atsukio/FX-Fighter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)
![no build step](https://img.shields.io/badge/build-none-brightgreen?style=flat-square)

**Turn ¥300,000 of play money into ¥20,000,000.** A virtual forex, crypto, stocks and options trading game with a terminal-style chart, real leverage and margin calls, historic replays and a built-in Academy. It runs entirely in your browser: no sign-up, no server, no real money.

**[▶ Play it](https://atsukio.github.io/FX-Fighter/)**

![FX Fighter gameplay](docs/gameplay.gif)

## Why this exists

FX Fighter is inspired by **FX Fighter Kurumi-Chan**: start with a small account, use leverage, and fight your way up the ranks.

It is also meant as a gentle deterrent for anyone thinking about jumping into forex or crypto. Leverage, margin calls, rug pulls and panic selling are easy to read about and very different to live through, so here you can try them out with play money and learn what they feel like **without losing actual money**. Plenty of people lose real savings in their first few weeks of leveraged trading; it is much cheaper to lose ¥300,000 of pretend yen first.

It is an original game and uses none of the original series' artwork or assets.

## The game

- **Goal:** reach ¥20,000,000 net worth from a ¥300,000 start. A progress bar on a log scale shows how far you are.
- **Four wallets:** Forex (¥170,000), Crypto (¥50,000), Stocks (¥40,000) and Options (¥40,000). Move free cash between them. The Stocks wallet has an index, seven big companies and gold, up to 3x leverage, shorting and a 0.03% fee. Prices are simulated, not real quotes. Options are available on all of them.
- **Leverage and margin:** choose leverage per trade, up to **500× on forex from the very first trade** (crypto is capped at 5×). At 500× a 0.1% move against you closes the trade, so it is a fast way to learn why leverage is dangerous. Go below a 50% margin level and your worst trade is closed.
- **Exchange-style desktop layout:** from 1180px wide the screen follows the familiar Binance arrangement: a simulated order book and wallet panel on the left, chart with the Buy and Sell strip in the middle, market watch and a market trades feed (with a My trades tab) on the right, and the full-width positions, orders and history table along the bottom. The depth ladder is for the look only: orders fill at the bid or ask.
- **Built for phones:** under 820px wide the screen works like an exchange app. A bottom bar shows your open trades, profit and margin level next to big Buy and Sell buttons. Tap one to open the order sheet (Buy | Sell switch, size, leverage, stops), or turn on One-tap to trade straight from the bar. Positions open in a sheet next to the chart: tap a row for details, Close needs a second tap (or swipe left), and Close all, Close winners and Close losers sit on top. Tablets and landscape get the chart and ticket side by side.
- **Stock replays:** play real stock, index and gold history day by day (14 episodes, from the tech bubble to the 2026 gold peak) with the name and dates hidden until the end. Go long or short with up to 5x leverage, set a stop and target, and see how you did against buy and hold.
- **Exchange hacks:** every few days a made-up exchange is hacked (or falsely rumoured to be) in the open market: a whisper of odd outflows, the theft, crypto and made-up coins drop, the yen and franc firm, then part of it comes back when the exchange promises to repay. The News page shows each one as a story.
- **Train:** a separate section of quick drills with instant coaching and no money at stake: *Call it* (read a headline, see the real price chart, from a famous past event, from the dot-com bubble and 2008 to the 2025 AI-chip shock, then buy, sell or stay out), *Higher or lower*, *Size it right*, *Will it be force-closed?*, *News, rumour or scam?* and three borrowing drills (*What does it really cost?*, *Which loan is cheaper?*, *Fair lender, trap or shark?*). A couple of the stories are clearly labelled made-up parodies.
- **Exit levels at a glance:** every open position shows its stop loss, take profit (each with what you would make or lose there) and the price where a margin call would force it closed (live, with the distance in pips). The chart draws the forced-close level as an orange line.
- **Exchange fees:** like real exchanges, every trade pays a small cut: 0.02% of the position size on forex and 0.05% on crypto (on opening and on closing), and 0.1% of the premium on options. Your Profile shows the total you have paid. The Profile page splits them by wallet and by day, and the Academy has a lesson on how they work.
- **Real-time market:** the open market runs on the real GMT clock and never pauses, so Tokyo, London and New York open when they really do. Prices update every second, like an exchange feed, while news, stories and candles follow the game's 2.5-minute ticks. It keeps running while you are away (up to 7 days, with a "While you were away" summary). Historic replays have speed buttons and can be paused.
- **Ranks:** Rookie, Sparring partner, Challenger, Contender, Champion, Legend.

| | |
|---|---|
| **Terminal chart** | Candles, bars, line and area. SMA 20, EMA 50, Bollinger bands, pivots, RSI and MACD. Horizontal and trend line drawing tools, bid/ask lines, position and order lines with live P&L. Fine grid like MT5 and TradingView. Zoom with the mouse wheel, pinch or the + and - buttons, and drag to look back in time. |
| **Made-up coins** | New fictional coins are listed as you play, each following the life story of a famous kind of crypto tale (never a real coin): a sleeper where nothing happens for ages, a meme rocket that goes to the moon, a rug pull, a "guaranteed returns" scheme, a game-token bridge hack, an exchange-token collapse, a fast chain that stumbles. Whispers can arrive early and a post-mortem tells you afterwards what kind of story it was. |
| **Market Watch** | 9 forex pairs and 4 real coins (plus any made-up listings) with sparklines, session pills (Sydney, Tokyo, London, New York) and session-based volatility. |
| **Orders** | Market and wait-for-price orders, stop loss, take profit, partial close, margin-call price shown before you trade. |
| **Options** | Buy calls and puts in the Options wallet. Black-Scholes pricing, 1, 3 and 7 day expiries, payoff chart, cash settled. |
| **Historic replays** | Six replays based on real forex and crypto events, each in a funny parody version too (13 modes with free play). Never in date order. |
| **Newsroom** | Headlines with real outlet names, unconfirmed whispers that arrive *before* the move (insider chatter), and late reports published *after* the market already moved. |
| **Story mode** | An 8-bit pixel RPG layer. Pick a generated animal (12 species, random names, traits and accessories) and start with **no money** on a park bench. Apply for jobs (rejections, ghosting, interviews with answer choices), work shifts, manage energy and rent, move up from a bench to a penthouse, then grow your first yen in the market through 14 story chapters with a talking cast. Everything is procedurally generated, so no run is the same. Stamps, coin bursts, confetti and shakes mark the big moments (all off with reduced motion). |
| **Music** | Procedural 8-bit lofi music (no audio files) with a theme for each part of the game: meadow lofi for Story, trading floor, library hours for lessons, a back-alley tune for loans, a fanfare for victory and a slow one for the fall. Sound is **off until you turn it on**: the speaker button opens a panel with an on/off switch and separate volume sliders for music and for the chunky chiptune sound effects (coins, stamps, level-ups). |
| **Loans** | Borrow play money from five made-up lenders, from an honest credit union to flat-rate and payday lenders and a loan shark. Daily, weekly and monthly payment schedules, penalties, defaults and collectors. A calculator shows the real yearly cost behind a small-sounding rate. |
| **Academy** | 34 short lessons for complete beginners, each with a three question quiz: start with what trading is and how forex works, then going long and short, your first trade, pips, leverage, interest rates, risk and drawdown, scams and traps, charts, support and resistance, candlestick patterns, volatility, blockchain and wallets, the life stories of crypto coins, options, psychology, practice, and borrowing and loan sharks, moving to real money. 95 term glossary. Each lesson pays a ¥2,000 bonus. |
| **Endings** | Run out of money and you get a story followed by end credits, not a game-over box: 11 different endings based on what really happened (a margin call, a loan shark, a lost fortune, burnout, or simply deciding to quit), with your own statistics. |
| **The chase** | Reach ¥20,000,000 and a short story asks whether you want to chase ¥100,000,000 instead (a forum stranger finds your result a bit measly). Reach it for the final victory story and credits. |
| **Coach** | Insights from your own trades: win rate, expectancy, stop use, position sizing, revenge trading, holding losers too long, correlated bets. |
| **Daily goals and badges** | A small daily challenge with a bonus, plus badges to collect. |

### Replays never repeat history exactly

Replays are *inspired by* real events (Brexit night, the Swiss franc shock, the Covid dash for cash, the bitcoin bubble, the yen carry unwind, the 2022 crypto collapses), not copies. Every run changes the start prices, shifts the timing and scales the size of each move, and the list is shuffled, so knowing the real chart will not let you cheat. Each replay also has a parody twin (Quackxit night, The Swiss cheese shock and so on) with made-up characters and the same linked story. Replay figures are approximate and compressed.

## Play locally

No build step and no dependencies. Open `index.html` in a browser, or:

```sh
npm run serve     # http://localhost:8080
```

Add `?theme=light` or `?theme=dark` to the URL to force a theme.

## Saves

Progress is saved automatically in your browser (`localStorage`). Free play and replays use separate slots. Clearing site data or using Profile → reset starts a fresh run. Nothing leaves your device.

## Performance and accessibility

Plain HTML, CSS and JavaScript with a DOM-free engine (about 5 µs per game second). Charts use a single canvas, the open market keeps running in real time while you are away (catching up when you return), and a save is a few hundred KB. Dark by default with a light theme toggle, an exchange-style layout, layouts adapt down to phone width, and controls are real buttons with labels and keyboard support.

## Testing

```sh
npm test            # engine tests (pricing, margin, stops, options, replays, saves)
npm run test:ui     # headless browser self-test (needs Edge or Chrome)
npm run capture     # regenerate docs/gameplay.gif and screenshots (needs ffmpeg)
```

CI runs the syntax checks and the engine tests on every push.

## Project layout

```
index.html        the whole UI (HTML, CSS and the UI script)
engine.js         market, accounts, leverage, options, news, coach (no DOM)
scenarios.js      historic replays, parody twins and the newsroom items
academy.js        lessons, quizzes and glossary
rpg.js            Story mode: pixel animal generator, job market and daily life, chapters (no DOM)
music.js          procedural 8-bit lofi themes and player (Web Audio)
tests/            engine tests
tools/            local server, UI self-test, GIF capture
docs/             README media
```

## Disclaimer

FX Fighter is a game with play money. Prices are simulated and simplified, spreads, swaps and execution are not those of a real broker, and the replays are approximate. High leverage (up to 500× here) is far beyond what Japanese retail brokers allow (25×); the higher tiers stand in for overseas brokers. This is not financial advice and no lesson here is a reason to trade real money.

## Credits and licence

MIT, see [LICENSE](LICENSE). Fonts (Outfit and Inter) are loaded from Google Fonts under the SIL Open Font License, see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
