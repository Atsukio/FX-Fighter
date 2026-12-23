// Training games for the Train page: short decision drills with instant coaching. DOM-free, runs in Node.
// Stock events are paraphrased and approximate (rounded, hedged). No quotes from real people. Educational only.
(function (root) {
  const Loans = typeof require !== 'undefined' ? require('./loans.js') : root.Loans;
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
      move: 'Stocks jumped around 9% the next day, rose about 45% over the next six months, and ended the year roughly two thirds above the March low.',
      lesson: 'Central banks can turn the mood fast. The worst news often arrives close to the low, but nobody rings a bell.' },
    { id: 'apple-warn', date: 'January 2019', title: 'The phone maker\'s warning', asset: 'a big phone maker\'s shares', hz: 'one day later', ans: 1,
      head: 'The company cuts its revenue forecast for the first time in years, blaming weaker sales in China.',
      move: 'The shares fell about 10% the next day.',
      lesson: 'Even giant companies can be hit by a profit warning. Prices react to the gap between what was expected and what arrived.' },
    { id: 'meta', date: 'February 2022', title: 'A record one-day loss', asset: 'a social-media giant\'s shares', hz: 'one day later', ans: 1,
      head: 'The company reports its first-ever drop in daily users and gives a weak forecast for the next quarter.',
      move: 'The shares fell roughly 26% in a day.',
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
      move: 'The shares fell more than 80% from the peak close within two weeks.',
      lesson: 'When everyone is talking about it, most of the move is often done. Ask who is left to buy.' },
    { id: 'vw', date: 'September 2015', title: 'The emissions scandal', asset: 'a big European carmaker\'s shares', hz: 'over the next two days', ans: 1,
      head: 'A US regulator says the carmaker used software to cheat emissions tests on diesel cars, and it may face fines in the billions.',
      move: 'The shares fell about 19% on the first trading day and by roughly a third within three days.',
      lesson: 'Scandals cost trust, fines and sales. The first drop usually is not the full cost.' },
    { id: 'boeing', date: 'March 2019', title: 'Grounded jets', asset: 'an aircraft maker\'s shares', hz: 'over the next two weeks', ans: 1,
      head: 'Over the weekend a second brand-new jet of the maker\'s best-selling model crashes, the second deadly crash in five months. Regulators around the world begin to ground it.',
      move: 'The shares fell about 14% over the next two weeks, and the problem lasted for years.',
      lesson: 'Safety problems can hit sales, cost and reputation for a long time.' },
    { id: 'nv-2022', date: '2022', title: 'The chip bust', asset: 'a big chip designer\'s shares (Nvidia)', hz: 'across the year', ans: 1,
      head: 'Crypto mining demand collapses, gaming sales slow after the lockdown boom, and the US tightens limits on selling advanced chips to China.',
      move: 'The shares lost roughly half their value over 2022, and more than 60% from the late-2021 peak to the autumn low.',
      lesson: 'A hot sector can be driven by one buyer type. When that buyer disappears the whole story changes.' },
    { id: 'nv-2023', date: 'May 2023', title: 'The AI forecast', asset: 'a big chip designer\'s shares (Nvidia)', hz: 'one day later', ans: 0,
      head: 'The chip designer forecasts quarterly sales far above analysts\' expectations, saying demand for chips used in artificial intelligence is surging.',
      move: 'The shares jumped about 24% the next day.',
      lesson: 'Prices move on surprises versus expectations. A big beat plus a raised outlook can reprice a whole sector.' },
    { id: 'nv-2025', date: 'January 2025', title: 'The cheap-AI shock', asset: 'a big chip designer\'s shares (Nvidia)', hz: 'on that day', ans: 1,
      head: 'A Chinese start-up says its AI model rivals leading US ones but was built with far fewer and cheaper chips. Investors ask if the huge chip spending is needed.',
      move: 'The shares fell about 17% in one day. Chip shares fell too and later partly recovered.',
      lesson: 'Stories that change what people think a company\'s future demand is worth can move prices more than earnings do. A crowded, expensive stock is fragile.' },
    { id: 'nv-2026-out', date: 'November 2026', title: 'The chip maker\'s CEO controversy', asset: 'a big chip designer\'s shares (Nvidia)', hz: 'over the next three weeks', ans: 1,
      head: 'Newspapers report, citing anonymous sources, that US officials suspect a business contact of the chip maker\'s CEO of links to Chinese intelligence, and that he had a personal relationship with her. Officials reportedly disagree about the evidence. Days later the board accepts his resignation.',
      move: 'From about $214 on 29 October, the day of the first newspaper report, the shares fell about 41% in three weeks. Reports said the stock had lost about $1.5 trillion of value by 9 November from its early-October peak. Daily prices went from about $239 on 6 October to about $179 on 9 November, then it fell 14% on 20 November (its worst day since January 2025) to about $126, roughly 48% below the peak and about $2.7 trillion of value gone.',
      lesson: 'These are allegations reported from anonymous sources, and the evidence was disputed. Prices still move on the headline long before the facts settle. A company that depends on one person carries key-person risk.' },
    { id: 'nv-2026-back', date: 'November 2026', title: 'The CEO is reinstated', asset: 'the same chip designer\'s shares (Nvidia)', hz: 'on that day', ans: 0,
      head: 'About two weeks after accepting his resignation, the board reverses course and reinstates the CEO, who has denied wrongdoing. Congressional hearings are still to come.',
      move: 'The shares jumped about 31% that day, from about $126 to about $165, winning back roughly a third of the fall from the peak.',
      lesson: 'When the cause of a drop is removed, the price can snap back as hard as it fell. Even so, the rally faded: by mid-December the shares were back near $123. A sharp bounce is not the same as a new trend.' },

    { id: 'gold-2011', date: 'September 2011', title: 'Gold at a record', asset: 'gold', hz: 'over the next four years', ans: 1,
      head: 'Gold has risen for ten years in a row and has just set a record near $1,900 an ounce, as worries about debt and the economy fill the news.',
      move: 'Gold peaked that month at about $1,870 and then slid to about $1,050 by December 2015, roughly 44% lower.',
      lesson: 'Gold is called a safe haven, but it can fall for years. A record price, a crowded story and no income from holding it is a risky mix.' },
    { id: 'gold-2013', date: 'April 2013', title: 'The gold crash', asset: 'gold', hz: 'over the next two trading days', ans: 1,
      head: 'Gold has been drifting lower for months, sits near $1,560 and has just broken below a level many traders watched. Reports say some funds are selling.',
      move: 'Gold fell about 13% in two trading days, from about $1,560 to about $1,360, one of its largest drops in decades.',
      lesson: 'When a widely watched level breaks, forced and automatic selling can pile on. Even "safe" assets gap.' },
    { id: 'gold-covid', date: 'March 2020', title: 'Even gold got sold', asset: 'gold', hz: 'over the next four and a half months', ans: 0,
      head: 'Stocks are crashing and people are selling almost everything to raise cash. Gold has dropped about 11% in ten days, to about $1,480, even though it is meant to be a safe haven.',
      move: 'Gold bottomed that month, then rose about 40% to a record near $2,070 by early August as central banks cut rates and printed money.',
      lesson: 'In a cash scramble even safe havens fall at first. The reason it falls matters: forced selling ends, then the fundamentals take over. It is only obvious in hindsight.' },
    { id: 'gold-2022', date: 'March 2022', title: 'War spike, then rates', asset: 'gold', hz: 'over the next six months', ans: 1,
      head: 'After a war breaks out in Europe, gold has jumped about 7% in two weeks to about $2,040, close to its record. At the same time central banks are about to start raising interest rates to fight inflation.',
      move: 'The spike faded. Gold fell about 18% to about $1,670 by the end of September as rates and the US dollar rose.',
      lesson: 'Fear spikes often fade. Gold pays no interest, so higher rates make it less attractive, and a strong dollar tends to weigh on it.' },
    { id: 'gold-2025', date: 'January 2025', title: 'A record year for gold', asset: 'gold', hz: 'over the next twelve months', ans: 0,
      head: 'Gold ended last year around $2,640 an ounce, near its record, after a strong run. Central banks have been buying and the trend is up.',
      move: 'Gold rose about 64% over 2025, to about $4,340 by the year end, a record year.',
      lesson: 'Trends can run further than seems sensible, but this is hindsight: few expected a gain that large. Never size a trade on the hope of a repeat.' },
    { id: 'gold-2026', date: 'January 2026', title: 'Gold peaks above $5,000', asset: 'gold', hz: 'over the next ten months', ans: 1,
      head: 'Gold has climbed for over a year and closes at a record above $5,300 an ounce, up about 22% in a month.',
      move: 'The next day gold fell nearly 11%. It kept sliding and hit about $3,515 on 20 November, roughly a third below the peak.',
      lesson: 'Parabolic moves can reverse just as sharply. The higher and faster a price rises, the more fragile it gets.' },
    { id: 'nflx', date: 'April 2022', title: 'Losing subscribers', asset: 'a streaming company\'s shares', hz: 'one day later', ans: 1,
      head: 'The streaming giant reports it lost customers for the first time in about ten years and warns that it expects to lose millions more in the next quarter.',
      move: 'The shares fell about 35% the next day, after a roughly 23% drop in January.',
      lesson: 'A company priced for steady growth is punished hard when growth stops. The second warning can hurt as much as the first.' },
    { id: 'intc', date: 'August 2024', title: 'The chip maker\'s bad quarter', asset: 'a big US chip maker\'s shares (Intel)', hz: 'one day later', ans: 1,
      head: 'The company reports a loss, gives a weak forecast, says it will suspend its dividend and plans to cut about 15% of its staff.',
      move: 'The shares fell about 26% the next day, one of their largest one-day falls.',
      lesson: 'A suspended dividend and big job cuts show a business under real stress. A famous name is not a safe name.' },
    { id: 'crwd', date: 'July 2024', title: 'The global outage', asset: 'a cyber-security company\'s shares (CrowdStrike)', hz: 'on that day', ans: 1,
      head: 'A faulty software update from the security company crashes millions of Windows computers worldwide. Airlines, banks and hospitals are disrupted.',
      move: 'The shares fell about 11% that day, and about a third over the next two weeks, partly because the wider market also dropped.',
      lesson: 'A mistake from a trusted supplier can hit its own reputation and customers at once. The first-day drop was only a part of the move.' },
    { id: 'tsla-2022', date: 'January 2022', title: 'A high-flyer cools', asset: 'an electric-car maker\'s shares (Tesla)', hz: 'over the next twelve months', ans: 1,
      head: 'The shares have risen hugely and the company is valued at about a trillion dollars, far above any other car maker. Central banks are about to start raising interest rates, and growth stocks look expensive.',
      move: 'The shares fell about 65% during 2022, from about $352 to about $123 at the year end (split-adjusted prices).',
      lesson: 'When interest rates rise, shares priced on faraway profits are hit hardest. Quality of company and quality of price are two different things.' },
    { id: 'pton', date: 'January 2021', title: 'The lockdown darling', asset: 'an exercise-bike maker\'s shares (Peloton)', hz: 'over the next sixteen months', ans: 1,
      head: 'People stuck at home have bought its bikes and the shares have soared. Demand is unusually high and the company is spending heavily to keep up.',
      move: 'The shares fell about 91% by May 2022 as lockdowns ended, demand faded and costs piled up.',
      lesson: 'A one-off boom is not a trend. Ask whether the thing driving the demand will last.' },
    { id: 'luckin', date: 'April 2020', title: 'The made-up sales', asset: 'a Chinese coffee chain\'s shares (Luckin)', hz: 'over the next two days', ans: 1,
      head: 'The coffee chain tells investors that an internal probe found a large part of its 2019 sales had been faked, about 2 billion yuan, and that the staff involved have been suspended.',
      move: 'The shares fell about 80% in two days and the company was later delisted from the US exchange.',
      lesson: 'If a company admits its numbers were false, the old price means nothing. Trading halts and gaps can make exits hard.' },
    { id: 'smci', date: 'October 2024', title: 'The auditor walks away', asset: 'a server maker\'s shares (Super Micro)', hz: 'on that day', ans: 1,
      head: 'After months of questions about its accounting and a late annual report, the company\'s auditor resigns, saying it can no longer rely on what management told it.',
      move: 'The shares fell about 33% that day, and by mid-November were down about 63%.',
      lesson: 'An auditor resigning is one of the loudest warning signs in investing. Treat it as a stop-trading signal.' },
    { id: 'coin-2021', date: 'November 2021', title: 'A crypto exchange at the top', asset: 'a crypto exchange\'s shares (Coinbase)', hz: 'over the next year', ans: 1,
      head: 'Bitcoin is at a record and the exchange\'s shares are close to their high, with trading volume booming. Interest rates are about to go up.',
      move: 'The shares fell about 90% by the end of 2022 as crypto prices crashed and trading dried up.',
      lesson: 'A company that earns from trading volume is a bet on the market staying excited. Booms end, and so does the revenue.' },
    { id: 'spx-2022', date: 'January 2022', title: 'The inflation bear market', asset: 'the US stock market (S&P 500)', hz: 'over the next nine months', ans: 1,
      head: 'Inflation is at a forty-year high and the central bank says it will raise interest rates fast. Stocks are at a record after a big run.',
      move: 'The S&P 500 fell about 25% between January and mid-October 2022.',
      lesson: 'Rising interest rates change what everything is worth. Even broad indexes can fall a quarter or more.' },
    { id: 'tariff-down', date: 'April 2025', title: 'The tariff shock', asset: 'the US stock market (S&P 500)', hz: 'over the next four trading days', ans: 1,
      head: 'After the close the government announces far larger import taxes than expected on almost every trading partner. Economists warn of higher prices and slower growth.',
      move: 'The S&P 500 fell about 12% in four trading days, including a drop of about 6% on one day.',
      lesson: 'Policy shocks can reprice the whole market overnight. When the rules of trade change, nobody knows the new fair price.' },
    { id: 'tariff-up', date: 'April 2025', title: 'The tariff pause', asset: 'the US stock market (S&P 500)', hz: 'on that day', ans: 0,
      head: 'Midway through a brutal sell-off the government says many of the new import taxes will be paused for 90 days.',
      move: 'The S&P 500 jumped about 9.5% in one day, one of its best days ever, and ended the year about 25% higher.',
      lesson: 'When the cause of the panic is removed, a sharp reversal can arrive within hours. It is also why selling at the bottom of a panic is expensive.' },
    { id: 'n225-1989', date: 'December 1989', title: 'Japan\'s bubble', asset: 'the Nikkei 225, Japan\'s main stock index', hz: 'over the next two and a half years', ans: 1,
      head: 'Japan\'s stock index has just set a record near 38,900 after tripling in five years. Land and share prices are sky-high and people say Japan is different this time.',
      move: 'The Nikkei fell about 63% by August 1992. It took more than thirty years to get back above that peak.',
      lesson: 'A bubble can end suddenly and then last for years. "This time is different" is a famous warning, not a plan.' },
    { id: 'n225-2024-down', date: 'August 2024', title: 'The yen jolt', asset: 'Japan\'s Nikkei 225 stock index', hz: 'on the next trading day (Monday)', ans: 1,
      head: 'The yen has jumped after Japan raised interest rates and weak US jobs data came out on Friday. Traders who borrowed cheap yen to buy other assets are rushing to close their positions. Asia opens Monday.',
      move: 'The Nikkei fell about 12% on Monday, its biggest one-day drop since 1987.',
      lesson: 'When a popular borrowing trade unwinds, everyone heads for the same exit at once.' },
    { id: 'n225-2024-up', date: 'August 2024', title: 'The yen jolt, day two', asset: 'Japan\'s Nikkei 225 stock index', hz: 'on the next trading day (Tuesday)', ans: 0,
      head: 'After the sharpest drop in decades the yen has stopped rising, and many traders see the sell-off as overdone.',
      move: 'The Nikkei rose about 10% on Tuesday, its best day since 2008, recovering most of the drop within a week.',
      lesson: 'Panic moves overshoot. It is hard to buy into one, which is why position size matters before the panic, not during it.' },
    { id: 'amzn-2001', date: 'September 2001', title: 'The survivor', asset: 'an online retailer\'s shares (Amazon)', hz: 'over the next ten years', ans: 0,
      head: 'The dot-com bubble has burst. The online retailer\'s shares are down about 94% from their peak, many internet firms are going bust and people doubt it will survive.',
      move: 'Amazon survived. Over the next ten years the shares rose roughly thirty-fold.',
      lesson: 'A great business at a very low price can pay off hugely, but most of the cheap ones in a crash do not survive. It is survivorship bias to look only at the winners.' },

    { id: 'spx-2009', date: 'March 2009', title: 'The financial-crisis low', asset: 'the US stock market (S&P 500)', hz: 'over the next twelve months', ans: 0,
      head: 'Stocks have fallen for about a year and a half and are down roughly 55% from the peak. Banks are struggling and nearly every headline is gloomy. The central bank has already cut interest rates to almost zero.',
      move: 'The S&P 500 hit its low that very week, then rose about 67% in the next twelve months.',
      lesson: 'Lows come when the news is worst, not when it feels safe. Nobody rings a bell, so a plan and a small size beat trying to catch the exact bottom.' },
    { id: 'meta-2022', date: 'November 2022', title: 'The unloved social network', asset: 'a social-media giant\'s shares (Meta)', hz: 'over the next thirteen months', ans: 0,
      head: 'The shares are down about three quarters from their peak after huge spending on virtual-reality projects, falling ad sales and a weak forecast. Analysts are cutting targets.',
      move: 'The shares bottomed that month at about $89 and ended 2023 at about $354, roughly four times higher, after the company cut costs and staff.',
      lesson: 'A fall of 75% prices in a lot of bad news. When a firm changes course and costs fall, the story can turn fast. It is only obvious in hindsight.' },
    { id: 'meta-2023', date: 'February 2023', title: 'Cost cuts and buybacks', asset: 'that social-media giant\'s shares', hz: 'one day later', ans: 0,
      head: 'The company reports sales falling for the third quarter in a row, but says it is cutting costs and staff and plans to buy back about $40 billion of its shares.',
      move: 'The shares rose about 23% the next day.',
      lesson: 'The market trades what comes next. Bad numbers that were expected, plus better costs and buybacks, can be a positive surprise.' },
    { id: 'aapl-2019', date: 'January 2019', title: 'Buying the profit warning', asset: 'a big phone maker\'s shares (Apple)', hz: 'over the next twelve months', ans: 0,
      head: 'The shares have just dropped 10% in a day after the company cut its sales forecast, and are down nearly 40% from the autumn high. Analysts say the news is bad, but the company is still very profitable.',
      move: 'The shares bounced quickly and roughly doubled by the end of the year.',
      lesson: 'A strong business can recover from a bad quarter. But the same drop in a weaker company would not bounce: decide what has really changed.' },
    { id: 'nflx-2022', date: 'May 2022', title: 'Streaming after the crash', asset: 'a streaming company\'s shares', hz: 'over the next year and a half', ans: 0,
      head: 'The shares are down about 70% from their peak. The company says it will launch a cheaper plan with ads and charge for sharing passwords.',
      move: 'The shares roughly tripled from the 2022 low to the end of 2023.',
      lesson: 'After a crash, ask whether the company has a plan and the cash to survive it. Cheap is not the same as good, but sometimes it is both.' },
    { id: 'n225-2012', date: 'November 2012', title: 'A new plan for Japan', asset: 'the Nikkei 225, Japan\'s main stock index', hz: 'over the next six months', ans: 0,
      head: 'Japan has had two decades of weak growth and falling prices. The likely next prime minister promises bold stimulus and a weaker yen, and the yen has started to slide.',
      move: 'The Nikkei rose about 80% in six months, from about 8,700 to about 15,600.',
      lesson: 'A weaker yen lifts the profits of exporters and the stock index. Look at what a policy does to currencies, and then to shares.' },
    { id: 'gold-2016', date: 'December 2015', title: 'Gold after four years of falls', asset: 'gold', hz: 'over the next seven months', ans: 0,
      head: 'Gold has fallen for four years and is about 44% below its 2011 record, near $1,050. The US central bank has just raised interest rates for the first time in nine years.',
      move: 'Gold hit its low that week and rose about 30% to about $1,365 by early July 2016.',
      lesson: 'An expected event can already be in the price. When the news that everyone feared finally arrives, the move can go the other way.' },
    { id: 'quiet-gold', date: 'A summer month', title: 'Gold goes sideways', asset: 'gold', hz: 'over the next month', ans: 2,
      head: 'No big event is expected. Gold has been drifting for weeks, moving a few dollars a day with no clear direction and thin trading.',
      move: 'Gold ended the month about 0.4% from where it started after wandering inside a band of about 3%.',
      lesson: 'Waiting is a position. Spreads and fees add up quickly if you trade a market that is not going anywhere.' },
    { id: 'quiet-spx', date: 'A calm spring month', title: 'The sleepy index', asset: 'the US stock market (S&P 500)', hz: 'over the next month', ans: 2,
      head: 'The stock index is near its record, daily moves are tiny and the usual fear gauge is at a very low level. Nothing in the news calendar stands out.',
      move: 'The index ended the month about 1% higher and never strayed more than about 1.5% from its starting point.',
      lesson: 'A quiet market gives small rewards for a lot of effort. Saving your money for clear setups is also a skill.' },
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
  // Real daily closes behind each round: id -> [symbol, decision date (last day shown), judged-until date]. Prices live in prices.js (split-adjusted, loaded on the Train page).
  const CHARTS = {
    'dotcom': ['^IXIC', '2000-03-10', '2001-03-10'], 'lehman': ['^GSPC', '2008-09-12', '2008-09-15'], 'covid-top': ['^GSPC', '2020-02-20', '2020-03-23'], 'covid-low': ['^GSPC', '2020-03-23', '2020-09-23'],
    'apple-warn': ['AAPL', '2019-01-02', '2019-01-03'], 'meta': ['META', '2022-02-02', '2022-02-03'], 'tesla': ['TSLA', '2020-11-16', '2020-11-17'], 'gme-up': ['GME', '2021-01-11', '2021-01-27'], 'gme-down': ['GME', '2021-01-27', '2021-02-10'],
    'vw': ['VOW3.DE', '2015-09-18', '2015-09-22'], 'boeing': ['BA', '2019-03-08', '2019-03-22'], 'nv-2022': ['NVDA', '2021-12-31', '2022-12-30'], 'nv-2023': ['NVDA', '2023-05-24', '2023-05-25'], 'nv-2025': ['NVDA', '2025-01-24', '2025-01-27'],
    'nv-2026-out': ['NVDA', '2026-10-29', '2026-11-20'], 'nv-2026-back': ['NVDA', '2026-11-20', '2026-11-23'],
    'gold-2011': ['GC=F', '2011-09-06', '2015-12-17'], 'gold-2013': ['GC=F', '2013-04-11', '2013-04-15'], 'gold-covid': ['GC=F', '2020-03-19', '2020-08-06'], 'gold-2022': ['GC=F', '2022-03-08', '2022-09-28'],
    'gold-2025': ['GC=F', '2024-12-31', '2025-12-31'], 'gold-2026': ['GC=F', '2026-01-29', '2026-11-20'], 'gold-2016': ['GC=F', '2015-12-17', '2016-07-06'], 'quiet-gold': ['GC=F', '2014-07-31', '2014-09-01'],
    'nflx': ['NFLX', '2022-04-19', '2022-04-20'], 'intc': ['INTC', '2024-08-01', '2024-08-02'], 'crwd': ['CRWD', '2024-07-18', '2024-07-19'], 'tsla-2022': ['TSLA', '2021-12-31', '2022-12-30'], 'pton': ['PTON', '2020-12-31', '2022-05-12'],
    'luckin': ['LKNCY', '2020-04-01', '2020-04-03'], 'smci': ['SMCI', '2024-10-29', '2024-10-30'], 'coin-2021': ['COIN', '2021-11-08', '2022-12-30'], 'spx-2022': ['^GSPC', '2021-12-31', '2022-10-12'],
    'tariff-down': ['^GSPC', '2025-04-02', '2025-04-08'], 'tariff-up': ['^GSPC', '2025-04-08', '2025-04-09'], 'n225-1989': ['^N225', '1989-12-29', '1992-08-18'], 'n225-2024-down': ['^N225', '2024-08-02', '2024-08-05'], 'n225-2024-up': ['^N225', '2024-08-05', '2024-08-06'],
    'amzn-2001': ['AMZN', '2001-09-21', '2011-09-21'], 'spx-2009': ['^GSPC', '2009-03-06', '2010-03-09'], 'meta-2022': ['META', '2022-11-02', '2023-12-29'], 'meta-2023': ['META', '2023-02-01', '2023-02-02'], 'aapl-2019': ['AAPL', '2019-01-03', '2019-12-31'],
    'nflx-2022': ['NFLX', '2022-05-11', '2023-12-29'], 'n225-2012': ['^N225', '2012-11-14', '2013-05-22'], 'quiet-spx': ['^GSPC', '2017-04-28', '2017-05-31']
  };
  const CNAME = { '^GSPC': 'S&P 500', '^IXIC': 'Nasdaq Composite', '^N225': 'Nikkei 225', 'GC=F': 'Gold', 'VOW3.DE': 'Volkswagen', 'LKNCY': 'Luckin' };
  function stockRound(e) {
    const c = CHARTS[e.id], chart = c ? { tk: c[0], d: c[1], e: c[2], name: CNAME[c[0]] || c[0] } : null;
    return { tag: e.fun ? 'Stocks (made-up story)' : 'Stocks', head: e.head, q: 'You have ¥100,000 to play with. What is your call on ' + e.asset + ', judged ' + e.hz + '?', opts: CALL, ans: e.ans,
      why: e.move + ' ' + e.lesson, reveal: e.title + ' · ' + e.date, approx: !e.fun, fun: !!e.fun, chart };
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


  // ---- borrowing drills (maths shared with the Loans page through loans.js) ----
  const pctT = x => (Math.round(x * 1000) / 10) + '%', BANDS = ['Under 15% a year', '15% to 40% a year', '40% to 100% a year', 'Over 100% a year'], bandOf = e => (e < 0.15 ? 0 : e < 0.4 ? 1 : e < 1 ? 2 : 3);
  const per = { d: 'day', w: 'week', m: 'month', y: 'year' };
  function loanText(o, c) {
    const pay = yen(c.pay), n = o.n, f = per[o.freq];
    if (o.mode === 'amort') return 'A bank lends ' + yen(o.amount) + ' at ' + pctT(o.q) + ' a year, repaid in ' + n + ' ' + ({ d: 'daily', w: 'weekly', m: 'monthly' })[o.freq] + ' payments of ' + pay + '.';
    if (o.mode === 'flat') return 'A lender offers ' + yen(o.amount) + ' at "' + pctT(o.q) + ' a ' + per[o.qu] + ', flat" over ' + n + ' ' + f + 's. You pay ' + pay + ' every ' + f + (o.fee ? ', and a ' + pctT(o.fee) + ' fee is taken from the cash you receive' : '') + '.';
    return 'A lender gives ' + yen(o.amount) + ' at ' + pctT(o.q) + ' a ' + per[o.qu] + ', interest only. You pay ' + pay + ' every ' + f + ' and the ' + yen(o.amount) + ' itself is due after ' + n + ' payments' + (o.fee ? ', and a ' + pctT(o.fee) + ' fee is taken from the cash you receive' : '') + '.';
  }
  function loanRealRound(rng) {
    for (let t = 0; t < 600; t++) {
      const mode = pick(rng, ['amort', 'flat', 'flat', 'io']), freq = mode === 'amort' ? 'm' : pick(rng, ['d', 'w', 'm']), amount = pick(rng, [50000, 100000, 200000, 300000]);
      const n = freq === 'd' ? pick(rng, [10, 20, 30]) : freq === 'w' ? pick(rng, [4, 8, 12]) : pick(rng, [6, 12, 18]);
      let q, qu = freq;
      if (mode === 'amort') { qu = 'y'; q = pick(rng, [0.08, 0.11, 0.15, 0.2, 0.3]); }
      else if (mode === 'flat') q = freq === 'd' ? pick(rng, [0.002, 0.005, 0.01]) : freq === 'w' ? pick(rng, [0.01, 0.03, 0.05]) : pick(rng, [0.005, 0.009, 0.02]);
      else q = freq === 'd' ? pick(rng, [0.01, 0.03]) : freq === 'w' ? pick(rng, [0.05, 0.15]) : pick(rng, [0.1, 0.4]);
      const fee = mode === 'amort' ? 0 : pick(rng, [0, 0, 0.02, 0.05]), o = { amount, freq, n, mode, q, qu, fee }, c = Loans.calc(o), e = c.ear;
      if (!isFinite(e) || [0.15, 0.4, 1].some(x => Math.abs(e - x) / x < 0.2)) continue;
      const tip = { amort: 'A normal bank loan: interest only on what you still owe, so the yearly rate is close to the headline.', flat: 'A flat rate charges interest on the full amount even as you pay it back, and a fee means you receive less than you owe.', io: 'Interest only: none of the debt goes away, so the interest keeps being charged on the whole amount.' }[mode];
      return { tag: 'Borrowing', head: loanText(o, c), q: 'Roughly what is the real yearly cost of this loan (APR, with fees and compounding)?', opts: BANDS, ans: bandOf(e), chk: o,
        why: 'You receive ' + yen(c.got) + ' and repay ' + yen(c.total) + ' in all, so borrowing costs ' + yen(c.cost) + '. Counting how long you hold the money, the real cost is about ' + Loans.fmtPct(e) + ' a year. ' + tip };
    }
    return null;
  }
  function loanCmpRound(rng) {
    for (let t = 0; t < 600; t++) {
      const amount = pick(rng, [100000, 200000]), qa = pick(rng, [0.14, 0.16, 0.18, 0.2, 0.24]), qb = pick(rng, [0.006, 0.007, 0.008, 0.009, 0.01, 0.011, 0.012]), fee = pick(rng, [0, 0.02]);
      const A = { amount, freq: 'm', n: 12, mode: 'amort', q: qa, qu: 'y', fee: 0 }, B = { amount, freq: 'm', n: 12, mode: 'flat', q: qb, qu: 'm', fee }, a = Loans.calc(A), b = Loans.calc(B);
      if (qb * 12 >= qa || Math.abs(a.ear - b.ear) < 0.03) continue;
      const flip = rng() < 0.5, ta = 'Loan A: ' + pctT(qa) + ' a year on what you owe (reducing balance), ' + yen(a.pay) + ' a month for 12 months.', tb = 'Loan B: "only ' + pctT(qb) + ' a month, flat"' + (fee ? ' plus a ' + pctT(fee) + ' fee' : '') + ', ' + yen(b.pay) + ' a month for 12 months.';
      const first = flip ? tb : ta, second = flip ? ta : tb, cheapA = a.ear < b.ear, ans = flip ? (cheapA ? 1 : 0) : (cheapA ? 0 : 1);
      return { tag: 'Borrowing', head: first + ' ' + second, q: 'You borrow ' + yen(amount) + ' for a year. Which loan really costs less per year?', opts: ['The first loan', 'The second loan'], ans, chk: { A, B },
        why: 'Loan A costs about ' + Loans.fmtPct(a.ear) + ' a year and Loan B about ' + Loans.fmtPct(b.ear) + '. Loan B\'s poster rate (' + pctT(qb * 12) + ' a year if you just multiply by 12) looks lower, but a flat rate charges interest on the full amount while you pay it down' + (fee ? ', and the fee comes off your cash' : '') + '. Always compare the yearly rate.' };
    }
    return null;
  }
  const CASES = [
    { t: 'A credit union shows "APR 11%, total repayable ¥106,058, no fees, pay off early for free". You can take the contract home to read.', c: 0, why: 'It shows the yearly rate and total cost up front, has no hidden fees and lets you think. That is what a fair lender looks like.' },
    { t: 'A licensed bank offers ¥200,000 over 24 months at 9% APR, in writing, with a 14-day cooling-off period and a check of your income.', c: 0, why: 'A written yearly rate, time to cancel and an affordability check all protect you. The checks are a good sign, not a nuisance.' },
    { t: 'A lender puts the yearly rate and total cost on page one, charges a small fixed fee if you are late, and tells you what happens if you cannot pay.', c: 0, why: 'Plain numbers and clear rules for a late payment mean you can compare it with other lenders.' },
    { t: '"Only 0.5% a day! Cash in 10 minutes!" The yearly rate is not shown, and a 3% fee is taken from the money you receive.', c: 1, why: 'A small daily rate repeats 365 times, and the fee means you owe more than you get. It looks cheap and costs hundreds of percent a year.' },
    { t: '"Flat 0.9% a month" with a 2% set-up fee. If you repay early you still pay all the remaining interest.', c: 1, why: 'Flat-rate interest on the full amount, a fee and no benefit for paying early push the real rate far above the headline.' },
    { t: '"Borrow ¥50,000 until payday for just a ¥5,000 fee!" If you cannot repay, you can "roll over" for another ¥5,000.', c: 1, why: 'A ¥5,000 fee on ¥50,000 for two weeks is 10%, which is over 250% a year, and each rollover adds the fee again without reducing the debt.' },
    { t: 'A "tiny weekly instalments" loan adds a 15% late fee for every missed week, and charges interest on those late fees too.', c: 1, why: 'Penalties that themselves earn interest make debts balloon. Check what being late once really costs.' },
    { t: 'A man at a bar offers ¥100,000 in cash tonight, no paperwork. You pay ¥15,000 every Friday, and the ¥100,000 is due "whenever I say".', c: 2, why: 'Interest-only cash with no contract and no end date is the loan shark pattern. You can pay for years and owe the full amount.' },
    { t: 'A message says: "Loan approved, no checks! First send ¥10,000 as a processing fee."', c: 2, why: 'Honest lenders take fees out of the loan, not before it. Asking for money first is a classic scam, and no loan ever arrives.' },
    { t: 'When you ask what happens if you are late, the lender holds your ID and passbook "as a guarantee" and says he knows where your family lives.', c: 2, why: 'Holding your documents and making threats is illegal and a clear shark sign. Stop and get help from a legal-aid or consumer service.' },
    { t: '"Ten percent every ten days. Cash only, no contract." (In Japan this is called toichi.)', c: 2, why: '10% every 10 days compounds to many thousands of percent a year. Anything with no contract and an extreme rate is a loan shark.' },
    { t: 'A car dealer offers 0% finance for 12 months, in writing, and shows the total you repay, which equals the price of the car.', c: 0, why: 'A true 0% offer with the total in writing is fair. Always check the cash price is not raised to pay for it.' },
  ];
  function sharkSpotRound(rng) { const e = pick(rng, CASES); return { tag: 'Borrowing', head: e.t, q: 'Is this a fair lender, a deceptive trap, or a loan shark or scam?', opts: ['A fair lender', 'A deceptive trap', 'A loan shark or scam'], ans: e.c, why: e.why }; }

  const GAMES = [
    { id: 'callit', title: 'Call it: buy or sell?', blurb: 'Read a headline from a famous past event and make the call: buy, sell or stay out. Stocks, currencies and crypto, from the dot-com bubble to the AI-chip shocks.', rounds: 6, level: 'Start here' },
    { id: 'hilo', title: 'Higher or lower?', blurb: 'Look at a real-looking chart and guess the next hour. A humbling game about how noisy short-term prices are.', rounds: 8, level: 'Easy' },
    { id: 'size', title: 'Size it right', blurb: 'Work out how many units to buy so one stop-out costs only 1% or 2% of your wallet.', rounds: 5, level: 'Core skill' },
    { id: 'liq', title: 'Will it be force-closed?', blurb: 'Leverage maths: given the wallet, margin and a move against you, does the game close your trade?', rounds: 5, level: 'Core skill' },
    { id: 'loanreal', title: 'What does it really cost?', blurb: 'A lender shows a small-sounding rate per day, week or month. Work out roughly what the loan costs per year.', rounds: 5, level: 'Borrowing' },
    { id: 'loancmp', title: 'Which loan is cheaper?', blurb: 'Two loans, one with a lower-looking headline rate. Pick the one that really costs less over a year.', rounds: 5, level: 'Borrowing' },
    { id: 'sharkspot', title: 'Fair lender, trap or shark?', blurb: 'Read what a lender says and does, then sort it: fair, deceptive trap, or loan shark or scam.', rounds: 6, level: 'Borrowing' },
    { id: 'news', title: 'News, rumour or scam?', blurb: 'Sort headlines into confirmed news, unconfirmed rumour and scams. The same filters the Newsroom uses.', rounds: 8, level: 'Easy' }
  ];

  function rounds(game, o) {
    o = o || {}; const rng = o.rng || Math.random, n = o.n || (GAMES.find(g => g.id === game) || {}).rounds || 5, out = [];
    if (game === 'callit') {
      const pool = o.SC ? fxRounds(o.SC) : []; let stocks = shuffle(rng, STOCKS);
      const want = Math.min(n, stocks.length), nstock = Math.max(2, Math.round(want * 0.6));
      const bag = [0, 1, 2].map(a => stocks.filter(e => e.ans === a)), cyc = [0, 1, 0, 1, 2], used = new Set();
      for (let i = 0; i < nstock; i++) { let g = cyc[i % cyc.length]; if (!bag[g].length) g = [0, 1, 2].find(x => bag[x].length); const e = bag[g].shift(); used.add(e.id); out.push(stockRound(e)); }
      stocks = stocks.filter(e => !used.has(e.id));
      for (let i = 0, g = 0; out.length < n && g < 60; g++) { const r = pool.length ? eventRound(rng, o.SC, pool) : null; if (r && !out.some(x => x.head === r.head)) out.push(r); else if (!pool.length) out.push(stockRound(stocks[i++])); }
      return shuffle(rng, out);
    }
    const gen = { size: sizeRound, liq: liqRound, news: newsRound, loanreal: loanRealRound, loancmp: loanCmpRound, sharkspot: sharkSpotRound }[game]; if (!gen) return out;
    for (let g = 0; out.length < n && g < 200; g++) { const r = gen(rng); if (r && !out.some(x => x.q === r.q && x.head === r.head)) out.push(r); }
    return out;
  }
  function coach(game, score, total) {
    const p = total ? score / total : 0;
    const tips = { callit: ['Most big moves come from surprises against expectations. Ask: what did people expect, and what arrived?', 'Good. Notice how often "stay out" was right: skipping weak setups is a skill.', 'Strong reading. Remember that real prices gap, so size small enough to survive being wrong.'],
      hilo: ['Short-term direction is close to a coin flip, so 4 out of 8 is normal. Edge comes from risk and reward, not guessing.', 'A lucky streak does not mean skill. Over many trades the average wins.', 'Nice run, but do not size up because of it. Luck evens out.'],
      size: ['Practise: risk amount ÷ (stop distance × value per pip). Try it on paper before every trade.', 'Nearly there. Always start from the stop, not from the profit you want.', 'You size like a pro. Keep it small even when you feel sure.'],
      liq: ['Remember the line: the game closes your worst trade when equity is below half the margin held. Use the "Forced close" price on your positions.', 'Good grip. Leverage shrinks the move that closes you out, a lot.', 'Excellent. Now check it on your real trades: the Positions table shows the forced-close price.'],
      loanreal: ['Turn every rate into a yearly rate before you decide: a rate per day or week repeats 365 or 52 times, and fees and flat rates make it worse.', 'Good. Notice how fees and the flat-rate trick push the real cost above the poster number.', 'Sharp. You can see through the poster rate. Keep asking for the APR and the total repayment.'],
      loancmp: ['The lower headline is not always the cheaper loan. Flat-rate interest and fees make a loan cost more than they look.', 'Nice. A reducing-balance loan at a higher number can beat a flat-rate loan at a lower one.', 'You compare like a pro: yearly rate and total repaid, not the poster.'],
      sharkspot: ['Warning signs: no yearly rate shown, pressure, fees before the loan, holding your ID, threats, cash only. Fair lenders are clear and patient.', 'Good eye. Deceptive traps look legal, so check the yearly rate and what a late payment really costs.', 'Excellent. You spot the pattern fast: hidden total cost, pressure and interest-only debts.'],
      news: ['Ask three things: who says so, can I check it, and does it ask me for money or hurry?', 'Good filter. Rumours are the hardest. They might be true but you cannot tell yet.', 'Sharp. Scams share a pattern: guaranteed returns, urgency and a request to send money first.'] }[game] || ['Keep practising.', 'Good.', 'Great.'];
    return tips[p < 0.5 ? 0 : p < 0.85 ? 1 : 2];
  }
  const api = { STOCKS, NEWS, GAMES, CHARTS, rounds, coach, effect, yen };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Training = api;
})(typeof self !== 'undefined' ? self : this);
