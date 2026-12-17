// Training games for the Train page: short decision drills with instant coaching. DOM-free, runs in Node.
// Stock events are paraphrased and approximate (rounded, hedged). No quotes from real people. Educational only.
(function (root) {
  const pick = (rng, a) => a[Math.floor(rng() * a.length)];
  const shuffle = (rng, a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const yen = x => '¥' + Math.round(x).toLocaleString('en-US');
  const CALL = ['Buy (bet it rises)', 'Sell (bet it falls)', 'Stay out'];

  // ---- Stock and market events, from old to recent. ans: 0 buy, 1 sell, 2 stay out ----
  const STOCKS = [
    { id: 'dotcom', date: 'March 2000', title: 'The dot-com peak', asset: 'the Nasdaq tech index', hz: 'over the next 12 months', ans: 1,
      head: 'Tech shares have roughly tripled in two years. New internet companies with little or no profit list at huge valuations and the index hits a record.',
      move: 'The tech-heavy Nasdaq fell by roughly 60% over the following year and about three quarters by late 2002.',
      lesson: 'Prices can run far ahead of profits. Hype can last longer than you expect, but it does not last forever.' },
    { id: 'enron', date: 'October 2001', title: 'Enron', asset: 'an energy-trading company\'s shares', hz: 'over the next two months', ans: 1,
      head: 'The company surprises with a big one-off charge and then admits it has partnerships that kept debts off its books.',
      move: 'The shares went from the low $30s to well under $1 and the company went bankrupt in December.',
      lesson: 'Accounting surprises are a red flag. When a company hides something, the first bad headline is rarely the last.' },
    { id: 'lehman', date: 'September 2008', title: 'Lehman Brothers', asset: 'the US stock market (S&P 500)', hz: 'on that day', ans: 1,
      head: 'A major investment bank files for bankruptcy after talks to rescue it fail over the weekend.',
      move: 'The S&P 500 fell about 4.7% that day, then kept falling for months.',
      lesson: 'In a crisis, fear spreads between firms. Debt and leverage turn one failure into many.' },
    { id: 'covid-top', date: 'February 2020', title: 'The Covid crash', asset: 'the US stock market (S&P 500)', hz: 'over the next five weeks', ans: 1,
      head: 'A virus is spreading in Italy and South Korea. Stocks hit record highs only days ago and most people expect it to blow over.',
      move: 'The S&P 500 fell about a third in roughly five weeks, one of the fastest drops on record.',
      lesson: 'A calm market can hide big risks. A stop loss and a small size are your seat belt.' },
    { id: 'covid-low', date: 'March 2020', title: 'The Covid rebound', asset: 'the US stock market (S&P 500)', hz: 'over the next six months', ans: 0,
      head: 'The central bank says it will buy government and company bonds without a set limit, and the government prepares a huge support package.',
      move: 'Stocks jumped around 9% the next day and ended the year more than 50% above the March low.',
      lesson: 'Central banks can turn the mood fast. The worst news often arrives close to the low, but nobody rings a bell.' },
    { id: 'apple-warn', date: 'January 2019', title: 'The phone maker\'s warning', asset: 'a big phone maker\'s shares', hz: 'one day later', ans: 1,
      head: 'The company cuts its revenue forecast for the first time in years, blaming weaker sales in China.',
      move: 'The shares fell about 10% the next day.',
      lesson: 'Even giant companies can be hit by a profit warning. Prices react to the gap between what was expected and what arrived.' },
    { id: 'meta', date: 'February 2022', title: 'A record one-day loss', asset: 'a social-media giant\'s shares', hz: 'one day later', ans: 1,
      head: 'The company reports its first-ever drop in daily users and gives a weak forecast for the next quarter.',
      move: 'The shares fell roughly 26%, wiping out more than $200 billion in a day, a record at the time.',
      lesson: 'Growth stocks are priced for perfection. A single missed number can cost far more than a normal stop would allow if the price gaps.' },
    { id: 'tesla', date: 'November 2020', title: 'Joining the index', asset: 'an electric-car maker\'s shares', hz: 'on the next trading day', ans: 0,
      head: 'After the market closes, it is announced that the company will be added to the main US stock index, so index funds must buy it.',
      move: 'The shares rose about 8% the next trading day, and kept running up into the date it joined.',
      lesson: 'Forced buyers move prices. Index additions are a known event, which is why the price often moves before the change itself.' },
    { id: 'gme-up', date: 'January 2021', title: 'GameStop, part one', asset: 'a video-game retailer\'s shares', hz: 'over the next two weeks', ans: 0,
      head: 'Retail traders on online forums are piling into a shop chain that many hedge funds have bet against. The shares have gone from about $4 to about $20.',
      move: 'Shorts had to buy back, a "short squeeze". The shares reached roughly $480 at one point, more than twenty times the start of the run.',
      lesson: 'Heavily shorted stocks can explode upward. It is also extremely risky: this is not a plan, it is a rare event.' },
    { id: 'gme-down', date: 'January 2021', title: 'GameStop, part two', asset: 'that video-game retailer\'s shares', hz: 'over the next two weeks', ans: 1,
      head: 'The shares are up more than 1,500% in a month and are on every news channel. Some brokers limit new buying.',
      move: 'The shares fell about 80% from the peak within two weeks.',
      lesson: 'When everyone is talking about it, most of the move is often done. Ask who is left to buy.' },
    { id: 'svb', date: 'March 2023', title: 'A bank run', asset: 'a mid-sized US bank\'s shares', hz: 'over the next two days', ans: 1,
      head: 'The bank sells a pile of bonds at a loss and says it will raise new capital. Customers with big uninsured deposits start asking for their money back.',
      move: 'The shares fell about 60% the next day and the regulators closed the bank two days later.',
      lesson: 'Banks borrow short and lend long. Once depositors lose confidence, a bank run can finish a firm in days.' },
    { id: 'vw', date: 'September 2015', title: 'The emissions scandal', asset: 'a big European carmaker\'s shares', hz: 'over the next two days', ans: 1,
      head: 'A US regulator says the carmaker used software to cheat emissions tests on diesel cars, and it may face fines in the billions.',
      move: 'The shares fell about 20% on the first trading day and kept sliding.',
      lesson: 'Scandals cost trust, fines and sales. The first drop usually is not the full cost.' },
    { id: 'wirecard', date: 'June 2020', title: 'The missing billions', asset: 'a payments company\'s shares', hz: 'over the next week', ans: 1,
      head: 'The company says its auditors cannot confirm that about €1.9 billion supposed to be in bank accounts exists.',
      move: 'The shares lost well over half their value within days and the company filed for insolvency soon after.',
      lesson: 'If a company cannot show where its cash is, treat it as a warning, not a dip to buy.' },
    { id: 'boeing', date: 'March 2019', title: 'Grounded jets', asset: 'an aircraft maker\'s shares', hz: 'over the next two weeks', ans: 1,
      head: 'After a second deadly crash in five months, regulators around the world ground the maker\'s best-selling airliner.',
      move: 'The shares fell by more than 10% in the following days, and the problem lasted for years.',
      lesson: 'Safety problems can hit sales, cost and reputation for a long time.' },
    { id: 'nv-2022', date: '2022', title: 'The chip bust', asset: 'a big chip designer\'s shares (Nvidia)', hz: 'across the year', ans: 1,
      head: 'Crypto mining demand collapses, gaming sales slow after the lockdown boom, and the US tightens limits on selling advanced chips to China.',
      move: 'The shares lost roughly half their value over 2022, and more than 60% from the late-2021 peak to the autumn low.',
      lesson: 'A hot sector can be driven by one buyer type. When that buyer disappears the whole story changes.' },
    { id: 'nv-2023', date: 'May 2023', title: 'The AI forecast', asset: 'a big chip designer\'s shares (Nvidia)', hz: 'one day later', ans: 0,
      head: 'The chip designer forecasts quarterly sales far above analysts\' expectations, saying demand for chips used in artificial intelligence is surging.',
      move: 'The shares jumped about 24% the next day, adding roughly $180 billion of value.',
      lesson: 'Prices move on surprises versus expectations. A big beat plus a raised outlook can reprice a whole sector.' },
    { id: 'nv-2025', date: 'January 2025', title: 'The cheap-AI shock', asset: 'a big chip designer\'s shares (Nvidia)', hz: 'on that day', ans: 1,
      head: 'A Chinese start-up says its AI model rivals leading US ones but was built with far fewer and cheaper chips. Investors ask if the huge chip spending is needed.',
      move: 'The shares fell about 17% in one day, roughly $590 billion of market value, the biggest one-day loss for a single company. Chip shares fell too and later partly recovered.',
      lesson: 'Stories that change what people think a company\'s future demand is worth can move prices more than earnings do. A crowded, expensive stock is fragile.' },
    { id: 'nv-2026-out', date: 'November 2026', title: 'The chip maker\'s CEO controversy', asset: 'a big chip designer\'s shares (Nvidia)', hz: 'over the next two weeks', ans: 1,
      head: 'Newspapers report, citing anonymous sources, that US officials suspect a business contact of the chip maker\'s CEO of links to Chinese intelligence, and that he had a personal relationship with her. Officials reportedly disagree about the evidence. Days later the board accepts his resignation.',
      move: 'Reports said the stock had lost about $1.5 trillion of value by 9 November from its early-October peak, then fell nearly 14% on 20 November, its worst day since January 2025, leaving roughly $2.7 trillion gone from the peak.',
      lesson: 'These are allegations reported from anonymous sources, and the evidence was disputed. Prices still move on the headline long before the facts settle. A company that depends on one person carries key-person risk.' },
    { id: 'nv-2026-back', date: 'November 2026', title: 'The CEO is reinstated', asset: 'the same chip designer\'s shares (Nvidia)', hz: 'on that day', ans: 0,
      head: 'About two weeks after accepting his resignation, the board reverses course and reinstates the CEO, who has denied wrongdoing. Congressional hearings are still to come.',
      move: 'Major news outlets reported the shares soaring by more than 30% that day, recovering a large part of the fall.',
      lesson: 'When the cause of a drop is removed, the price can snap back as hard as it fell. Being sure of the direction was easy in hindsight, but the news that day was still uncertain.' },
    { id: 'fun-chip-out', fun: true, date: 'Made up', title: 'Voltaic Chips: the founder is ousted', asset: 'the shares of Voltaic Chips, a made-up chip company', hz: 'one day later', ans: 1,
      head: 'Made-up story: the board of Voltaic Chips suddenly removes its famous founder-CEO after a messy personal scandal, with no successor named and the biggest product launch weeks away.',
      move: 'In this made-up story the shares fall about 18% the next day. (Real firms have seen sharp drops when a founder leaves without a plan.)',
      lesson: 'Key-person risk is real. When one person is the story, a surprise exit makes the market price in uncertainty first and details later.' },
    { id: 'fun-chip-back', fun: true, date: 'Made up', title: 'Voltaic Chips: the founder returns', asset: 'the shares of Voltaic Chips, a made-up chip company', hz: 'over the next week', ans: 0,
      head: 'Made-up story: after staff threaten to quit and big customers complain, the Voltaic Chips board reverses itself. The founder-CEO is back, and two board members step down.',
      move: 'In this made-up story the shares recover all of the drop and gain about 5% more within a week.',
      lesson: 'Reversals happen. A fast fall on unclear news can retrace just as fast, which is why selling into panic often costs you.' },
    { id: 'quiet-1', date: 'A quiet August day', title: 'Nothing is happening', asset: 'a broad stock index', hz: 'on that day', ans: 2,
      head: 'No reports are due, no central bank meeting, trading volume is thin and the index is drifting sideways inside a narrow range.',
      move: 'The index finished within about 0.3% of where it started.',
      lesson: 'Not trading is a decision. Each trade costs fees and spread, so skip days with no edge.' },
    { id: 'quiet-2', date: 'A routine reporting day', title: 'As expected', asset: 'a large company\'s shares', hz: 'one day later', ans: 2,
      head: 'The company reports profit almost exactly in line with forecasts and keeps its dividend unchanged.',
      move: 'The shares ended the next day about 0.5% from where they started, a normal wobble.',
      lesson: 'If the news matches expectations, the price usually has nothing to react to.' }
  ];

  // ---- Real news, rumour or scam ----
  const NEWS = [
    { t: 'The central bank publishes its rate decision on its own website at the scheduled time. It matches what most analysts expected.', c: 0, why: 'Official source, scheduled, and checkable. That is real news.' },
    { t: 'Official data shows prices rose 3.1% over the year, slightly below forecasts. Several outlets quote the statistics office.', c: 0, why: 'A published statistic from the official agency, reported by several outlets.' },
    { t: 'A large exchange confirms in a statement on its verified site that it will list a new coin next week.', c: 0, why: 'It comes straight from the company on its own channel. Check it, but it is real news.' },
    { t: 'A listed company files its quarterly profit with the regulator, and the figures are posted on the filing site.', c: 0, why: 'Regulatory filings are public records you can read yourself.' },
    { t: 'The exchange posts planned maintenance times on its status page two days in advance.', c: 0, why: 'A routine notice from the official status page.' },
    { t: 'A court ruling is reported by several major outlets, each quoting the published judgement.', c: 0, why: 'Several independent sources and a primary document: real news.' },
    { t: 'Traders on a forum say a big bank "might" be about to announce job cuts, but nobody has confirmed it.', c: 1, why: 'No named source and no confirmation. It might be true, so treat it as a rumour, not a fact.' },
    { t: 'An unnamed source says a chip company is in talks to be bought. The company declined to comment.', c: 1, why: 'Anonymous and unconfirmed. Deals are often rumoured and not completed.' },
    { t: 'A screenshot of a chat claims the central bank will cut rates early. There is no link and no source.', c: 1, why: 'An unverifiable screenshot is a rumour at best.' },
    { t: 'Whispers say an exchange may delay withdrawals this week. Its support team has not replied.', c: 1, why: 'Fear spreads fast. Wait for official word, but do not ignore the risk.' },
    { t: 'A popular account posts "hearing big news on this coin soon 👀" and nothing else.', c: 1, why: 'A hint with no facts. Hype accounts often profit when you rush in.' },
    { t: 'A blog says a regulator is "close to banning" leveraged trading, citing "people familiar" with no details.', c: 1, why: 'Vague sourcing and no official statement: a rumour.' },
    { t: 'Send 0.1 BTC to this address and get 0.2 BTC back within an hour. Official giveaway, ends today!', c: 2, why: 'Real giveaways never ask you to send money first. This is a classic scam.' },
    { t: 'Guaranteed 5% a day from our trading bot. Only 10 places left, message me to join.', c: 2, why: 'Guaranteed high returns and pressure to hurry are the biggest scam signs.' },
    { t: 'Your account is locked! Click this link and enter your password within 10 minutes.', c: 2, why: 'A phishing message. Real companies do not demand your password through a link.' },
    { t: 'Our founder manages your money with zero risk and you can withdraw anytime, once you bring in three friends.', c: 2, why: 'Needing new recruits to pay old members is how a Ponzi scheme works.' },
    { t: 'A famous investor is giving away free coins. Connect your wallet to claim.', c: 2, why: 'Wallet-drainer scam. Never connect a wallet to a random "giveaway".' },
    { t: 'You won a trading contest! Pay a ¥30,000 fee to release your ¥300,000 prize.', c: 2, why: 'Advance-fee scam. Real prizes do not charge you first.' },
    { t: 'Someone says their cousin works at the company and that profits will miss badly tomorrow.', c: 1, why: 'Second-hand and unverified. And trading on real inside information would be illegal.' },
    { t: 'A new token promises "risk-free 300% staking" and the developers are anonymous.', c: 2, why: 'No such thing as risk-free 300%. Anonymous developers and huge promises point to a rug pull.' }
  ];

  // ---- Round builders. A round is { tag, head?, ctx?, q, opts[], ans, why, reveal? } ----
  function stockRound(e) {
    return { tag: e.fun ? 'Stocks (made-up story)' : 'Stocks', head: e.head, q: 'You have ¥100,000 to play with. What is your call on ' + e.asset + ', judged ' + e.hz + '?', opts: CALL, ans: e.ans,
      why: e.move + ' ' + e.lesson, reveal: e.title + ' · ' + e.date, approx: !e.fun, fun: !!e.fun };
  }
  function effect(m, base, quote) {
    let v = 0; for (const x of m || []) { if (x[0] === base) v += x[1]; if (x[0] === quote) v -= x[1]; } return v;
  }
  function pairsOf(ins) { return ins.filter(i => /^[A-Z]{3}\/[A-Z]{3}$/.test(i) || /^[A-Z]{3,5}$/.test(i)); }
  function fxRounds(SC) {
    const out = [];
    for (const sc of SC.list) {
      if (sc.of) continue;
      sc.events.forEach((ev, k) => {
        if (!ev.m || !ev.m.length) return;
        const cands = pairsOf(sc.ins).map(id => { const [b, q] = id.includes('/') ? id.split('/') : [id, 'USD']; return { id, e: effect(ev.m, b, q) }; });
        const big = cands.filter(c => Math.abs(c.e) >= 0.006).sort((a, b) => Math.abs(b.e) - Math.abs(a.e));
        const small = cands.filter(c => Math.abs(c.e) < 0.002);
        out.push({ sc, ev, k, big, small });
      });
    }
    return out;
  }
  function eventRound(rng, SC, pool) {
    const r = pick(rng, pool); const wantQuiet = r.small.length && rng() < 0.18;
    const c = wantQuiet ? pick(rng, r.small) : pick(rng, r.big.length ? r.big.slice(0, 3) : r.small);
    if (!c) return null; const prev = r.k > 0 ? r.sc.events[r.k - 1].text : null;
    const ans = Math.abs(c.e) < 0.004 ? 2 : c.e > 0 ? 0 : 1, pct = Math.abs(c.e * 100);
    return { tag: 'Currencies and crypto', head: r.ev.text, ctx: prev ? 'Earlier: ' + prev : '', q: 'Right after this headline, what is your call on ' + c.id + ' over the next few hours?', opts: CALL, ans,
      why: (ans === 2 ? c.id + ' barely moved (about ' + nfmt(pct) + '%) in the replay, so staying out saved you the cost of trading.' : c.id + ' moved about ' + nfmt(pct) + ' % ' + (c.e > 0 ? 'higher' : 'lower') + ' in the replay (simplified numbers).') + ' ' + (r.sc.lesson || ''),
      reveal: r.sc.title + ' · ' + r.sc.date, approx: true };
  }
  const nfmt = x => (Math.round(x * 10) / 10).toFixed(1);

  function sizeRound(rng) {
    for (let t = 0; t < 400; t++) {
      const W = pick(rng, [100000, 200000, 300000, 500000]), pc = pick(rng, [1, 2]), pips = pick(rng, [10, 20, 25, 40, 50]), pv = pick(rng, [10, 20, 25]);
      const risk = W * pc / 100, u = risk / (pips * pv) * 1000; if (!Number.isInteger(u) || u % 500 !== 0 || u < 1000 || u > 80000) continue;
      const set = [...new Set([u, u * 2, u / 2, risk / pv * 1000 / 4].map(Math.round))]; const wrong = [u * 2, u / 2, u * 4, u / 4].map(Math.round).filter(x => x >= 100 && x !== u);
      const opts = shuffle(rng, [u, ...shuffle(rng, wrong).slice(0, 3)]); void set;
      return { tag: 'Risk', q: 'Your wallet is ' + yen(W) + '. You risk ' + pc + '% on a trade, and your stop loss is ' + pips + ' pips away. Every 1,000 units gains or loses ' + yen(pv) + ' per pip. How many units should you buy?',
        opts: opts.map(x => x.toLocaleString('en-US') + ' units'), ans: opts.indexOf(u),
        why: 'Risk ' + yen(risk) + ' (' + pc + '% of ' + yen(W) + '). One stop-out on 1,000 units costs ' + pips + ' pips × ' + yen(pv) + ' = ' + yen(pips * pv) + '. So ' + yen(risk) + ' ÷ ' + yen(pips * pv) + ' × 1,000 = ' + u.toLocaleString('en-US') + ' units. Size from the stop, not from how much you want to win.' };
    }
    return null;
  }

  function liqRound(rng) {
    for (let t = 0; t < 400; t++) {
      const W = pick(rng, [100000, 200000, 300000, 500000]), L = pick(rng, [5, 10, 20, 50]), f = pick(rng, [0.3, 0.5, 0.8]), m = W * f, V = m * L;
      const thr = (W - 0.5 * m) / V; const mv = Math.round(thr * pick(rng, [0.55, 0.7, 1.35, 1.7]) * 200) / 200;   // to 0.5%
      if (mv < 0.005 || mv > 0.5) continue; const loss = V * mv, left = W - loss, line = 0.5 * m; if (Math.abs(left - line) / W < 0.04) continue;
      const closed = left < line;
      return { tag: 'Leverage', q: 'Your wallet holds ' + yen(W) + '. You open a ' + yen(V) + ' position at ' + L + 'x leverage, holding ' + yen(m) + ' as margin. The game force-closes your worst trade when your equity falls below half of the margin held. The price moves ' + nfmt(mv * 100) + '% against you. What happens?',
        opts: ['It is force-closed', 'It stays open'], ans: closed ? 0 : 1,
        why: 'Loss: ' + yen(V) + ' × ' + nfmt(mv * 100) + '% = ' + yen(loss) + '. Equity left: ' + yen(W) + ' − ' + yen(loss) + ' = ' + yen(left) + '. The line is half the margin: ' + yen(line) + '. ' + (closed ? yen(left) + ' is below it, so it is closed.' : yen(left) + ' is above it, so it survives.') + ' The break-even move is about ' + nfmt(thr * 100) + '%.' };
    }
    return null;
  }

  function newsRound(rng) {
    const n = pick(rng, NEWS); return { tag: 'News sense', q: 'Is this real news, a rumour, or a scam?', head: n.t, opts: ['Real news', 'A rumour', 'A scam'], ans: n.c, why: n.why };
  }

  const GAMES = [
    { id: 'callit', title: 'Call it: buy or sell?', blurb: 'Read a headline from a famous past event and make the call: buy, sell or stay out. Stocks, currencies and crypto, from the dot-com bubble to the AI-chip shocks.', rounds: 6, level: 'Start here' },
    { id: 'hilo', title: 'Higher or lower?', blurb: 'Look at a real-looking chart and guess the next hour. A humbling game about how noisy short-term prices are.', rounds: 8, level: 'Easy' },
    { id: 'size', title: 'Size it right', blurb: 'Work out how many units to buy so one stop-out costs only 1% or 2% of your wallet.', rounds: 5, level: 'Core skill' },
    { id: 'liq', title: 'Will it be force-closed?', blurb: 'Leverage maths: given the wallet, margin and a move against you, does the game close your trade?', rounds: 5, level: 'Core skill' },
    { id: 'news', title: 'News, rumour or scam?', blurb: 'Sort headlines into confirmed news, unconfirmed rumour and scams. The same filters the Newsroom uses.', rounds: 8, level: 'Easy' }
  ];

  function rounds(game, o) {
    o = o || {}; const rng = o.rng || Math.random, n = o.n || (GAMES.find(g => g.id === game) || {}).rounds || 5, out = [];
    if (game === 'callit') {
      const pool = o.SC ? fxRounds(o.SC) : [], stocks = shuffle(rng, STOCKS);
      const want = Math.min(n, stocks.length), nstock = Math.max(2, Math.round(want * 0.6));
      for (let i = 0; i < nstock; i++) out.push(stockRound(stocks[i]));
      for (let i = 0, g = 0; out.length < n && g < 60; g++) { const r = pool.length ? eventRound(rng, o.SC, pool) : null; if (r && !out.some(x => x.head === r.head)) out.push(r); else if (!pool.length) out.push(stockRound(stocks[nstock + i++])); }
      return shuffle(rng, out);
    }
    const gen = { size: sizeRound, liq: liqRound, news: newsRound }[game]; if (!gen) return out;
    for (let g = 0; out.length < n && g < 200; g++) { const r = gen(rng); if (r && !out.some(x => x.q === r.q && x.head === r.head)) out.push(r); }
    return out;
  }
  function coach(game, score, total) {
    const p = total ? score / total : 0;
    const tips = { callit: ['Most big moves come from surprises against expectations. Ask: what did people expect, and what arrived?', 'Good. Notice how often "stay out" was right: skipping weak setups is a skill.', 'Strong reading. Remember that real prices gap, so size small enough to survive being wrong.'],
      hilo: ['Short-term direction is close to a coin flip, so 4 out of 8 is normal. Edge comes from risk and reward, not guessing.', 'A lucky streak does not mean skill. Over many trades the average wins.', 'Nice run, but do not size up because of it. Luck evens out.'],
      size: ['Practise: risk amount ÷ (stop distance × value per pip). Try it on paper before every trade.', 'Nearly there. Always start from the stop, not from the profit you want.', 'You size like a pro. Keep it small even when you feel sure.'],
      liq: ['Remember the line: the game closes your worst trade when equity is below half the margin held. Use the "Forced close" price on your positions.', 'Good grip. Leverage shrinks the move that closes you out, a lot.', 'Excellent. Now check it on your real trades: the Positions table shows the forced-close price.'],
      news: ['Ask three things: who says so, can I check it, and does it ask me for money or hurry?', 'Good filter. Rumours are the hardest. They might be true but you cannot tell yet.', 'Sharp. Scams share a pattern: guaranteed returns, urgency and a request to send money first.'] }[game] || ['Keep practising.', 'Good.', 'Great.'];
    return tips[p < 0.5 ? 0 : p < 0.85 ? 1 : 2];
  }
  const api = { STOCKS, NEWS, GAMES, rounds, coach, effect, yen };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Training = api;
})(typeof self !== 'undefined' ? self : this);
