// Historic replays. Each one starts at roughly the real price levels of the day and fires the real
// sequence of events as a script. Sizes are rounded log moves: simplified and compressed, not tick data.
// start: currency values in dollars (EUR 1.18 means EUR/USD 1.18) or coin prices. h = hours after the 08:00 start.
(function (root) {
  const cr = x => [['BTC', x], ['ETH', x * 1.2], ['SOL', x * 1.7], ['DOGE', x * 1.4]];
  const FXALL = ['EUR/USD', 'GBP/USD', 'AUD/USD', 'USD/JPY', 'USD/CAD', 'USD/CHF', 'EUR/GBP', 'GBP/JPY', 'AUD/NZD'];
  const S = [
    {
      id: 'brexit', title: 'Brexit night', date: '23 to 24 June 2016', len: 36, level: 'Medium', tag: 'Forex',
      blurb: 'The UK votes on leaving the EU. Polls say Remain. The pound is priced for it.',
      ins: ['GBP/USD', 'EUR/USD', 'USD/JPY', 'EUR/GBP', 'GBP/JPY', 'AUD/USD', 'BTC'],
      start: { GBP: 1.49, EUR: 1.13, JPY: 1 / 104.5, AUD: 0.75, NZD: 0.7, CAD: 1 / 1.29, CHF: 1 / 0.97, BTC: 650 },
      events: [
        { h: 6, text: 'Final polls lean to Remain; traders buy sterling', m: [['GBP', 0.008]] },
        { h: 14.5, text: 'Polls close. An early poll hints at a Remain win', m: [['GBP', 0.01], ['EUR', 0.004]] },
        { h: 16.5, text: 'First results arrive and Leave is running stronger than forecast', m: [['GBP', -0.02]] },
        { h: 18.5, text: 'Leave pulls ahead: sterling plunges, the yen soars', m: [['GBP', -0.06, 0.8], ['JPY', 0.03], ['EUR', -0.015], ['BTC', 0.05]], hot: 30, spr: 5 },
        { h: 20.5, text: 'Leave wins 52% to 48%. Pound hits its lowest in over 30 years', m: [['GBP', -0.04, 0.7], ['JPY', 0.025], ['EUR', -0.02], ['AUD', -0.02]], hot: 30, spr: 5 },
        { h: 23.5, text: 'The Bank of England says it stands ready to supply extra cash. Sterling steadies', m: [['GBP', 0.03], ['JPY', -0.01]], hot: 10 },
      ],
      real: 'GBP/USD fell from about 1.50 to a low near 1.32 in a few hours, the biggest one-day drop of a major currency in decades. It closed the day around 1.37. USD/JPY fell from about 104 to 99 as traders ran to the yen.',
      lesson: 'Binary events gap. Stop losses do not protect you from a price that jumps over them, and spreads widen exactly when you most need to trade.',
    },
    {
      id: 'snb', title: 'The Swiss franc shock', date: '15 January 2015', len: 12, level: 'Hard', tag: 'Forex',
      blurb: 'For three years the Swiss central bank has promised to hold the franc down. The market is dead calm.',
      ins: ['USD/CHF', 'EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CAD'],
      start: { CHF: 1 / 1.02, EUR: 1.18, GBP: 1.52, JPY: 1 / 117.7, AUD: 0.82, NZD: 0.78, CAD: 1 / 1.18 },
      vol: { CHF: 0.2 },
      events: [
        { h: 2.5, text: 'The Swiss National Bank abandons its cap on the franc without warning', m: [['CHF', 0.33, 0.9], ['EUR', -0.015]], vol: { CHF: 1.6 }, hot: 60, spr: 8 },
        { h: 3.5, text: 'Brokers freeze Swiss franc trading as losses mount', m: [['CHF', -0.1]], hot: 40, spr: 6 },
        { h: 6, text: 'The franc settles well above where it started', m: [['CHF', -0.06]], vol: { CHF: 1 }, hot: 20 },
      ],
      real: 'The franc jumped about 30% against the dollar in minutes (USD/CHF from about 1.02 to under 0.75) then recovered to about 0.86. Several brokers went bust and others took heavy losses because traders could not exit at their stops.',
      lesson: 'A "safe" peg is a promise, not a law. Quiet markets can hide huge risk, and a stop loss fills at the next available price, which can be far away.',
    },
    {
      id: 'covid', title: 'The Covid dash for cash', date: '6 to 23 March 2020', len: 96, level: 'Hard', tag: 'Forex + crypto',
      blurb: 'A virus, an oil price war and a stampede into dollars. Everything falls, even gold and bitcoin.',
      ins: ['EUR/USD', 'GBP/USD', 'AUD/USD', 'USD/JPY', 'USD/CAD', 'USD/CHF', 'AUD/NZD', 'BTC', 'ETH'],
      start: { EUR: 1.13, GBP: 1.31, JPY: 1 / 105, AUD: 0.66, NZD: 0.64, CAD: 1 / 1.34, CHF: 1 / 0.94, BTC: 8900, ETH: 245 },
      events: [
        { h: 4, text: 'Saudi Arabia starts an oil price war. Oil falls by a quarter', m: [['CAD', -0.03], ['AUD', -0.012], ['BTC', -0.05]] },
        { h: 12, text: 'Stock markets halt trading after a 7% fall. Investors flee to the yen', m: [['JPY', 0.035], ['AUD', -0.02], ['BTC', -0.1], ['ETH', -0.1]] },
        { h: 30, text: 'The dash for cash: everyone sells everything to hold dollars', m: [['GBP', -0.07], ['AUD', -0.07], ['NZD', -0.06], ['CAD', -0.03], ['EUR', -0.03], ['CHF', -0.01], ['BTC', -0.5, 0.6], ['ETH', -0.55, 0.6]], hot: 40, spr: 4 },
        { h: 40, text: 'Crypto exchanges overload and shut down as bitcoin halves in two days', m: [['BTC', -0.25, 0.5], ['ETH', -0.25, 0.5]], hot: 30, spr: 5 },
        { h: 50, text: 'Bargain hunters step in. A sharp bounce', m: [['BTC', 0.25], ['ETH', 0.25]] },
        { h: 56, text: 'Central banks open emergency dollar lines. The squeeze eases', m: [['GBP', 0.04], ['AUD', 0.04], ['EUR', 0.02], ['JPY', -0.03], ['BTC', 0.1]] },
        { h: 80, text: 'The Fed promises unlimited bond buying. Risk assets rally', m: [['GBP', 0.03], ['AUD', 0.04], ['NZD', 0.03], ['EUR', 0.02], ['BTC', 0.1], ['ETH', 0.1]] },
      ],
      real: 'Between early and late March 2020 the Australian dollar fell about 10% and sterling about 12% against the dollar before recovering. Bitcoin lost around half its value in two days (12 to 13 March), then rebounded.',
      lesson: 'In a real panic correlations go to one: everything except cash falls together. Diversification fails when you need it, and leverage turns a bad week into a margin call.',
    },
    {
      id: 'bubble', title: 'The bitcoin bubble and bust', date: '2017 to 2018, compressed', len: 96, level: 'Medium', tag: 'Crypto',
      blurb: 'Bitcoin is $1,000. Everyone says it is a toy. Each hour here is about three weeks of real time.',
      ins: ['BTC', 'ETH'], start: { BTC: 1000, ETH: 8 },
      events: [
        { h: 2, text: 'Chinese regulators investigate bitcoin exchanges', m: [['BTC', -0.22], ['ETH', -0.2]] },
        { h: 8, text: 'New "initial coin offerings" raise millions in minutes. Ethereum takes off', m: [['BTC', 0.5], ['ETH', 0.9]] },
        { h: 14, text: 'Spring rally runs into summer', m: [['BTC', 0.75], ['ETH', 1.3]] },
        { h: 18, text: 'Late-summer buying frenzy', m: [['BTC', 0.56], ['ETH', 0.7]] },
        { h: 20, text: 'China bans token sales and shuts exchanges', m: [['BTC', -0.46], ['ETH', -0.6]], hot: 30, spr: 4 },
        { h: 26, text: 'A major exchange announces bitcoin futures. Rally resumes', m: [['BTC', 1.2], ['ETH', 1.4]] },
        { h: 30, text: 'Bitcoin nears $20,000. Taxi drivers give tips', m: [['BTC', 0.65], ['ETH', 0.9]] },
        { h: 36, text: 'Korea threatens bans and a big exchange is hacked. The bubble pops', m: [['BTC', -0.6], ['ETH', -0.9]], hot: 40, spr: 4 },
        { h: 52, text: 'Slow bleed through spring as buyers disappear', m: [['BTC', -0.43], ['ETH', -0.8]] },
        { h: 70, text: 'Summer of nothing: trading volumes dry up', m: [['BTC', -0.13], ['ETH', -0.25]] },
        { h: 84, text: 'Crypto winter: miners and funds capitulate', m: [['BTC', -0.43], ['ETH', -0.9]], hot: 30, spr: 3 },
        { h: 92, text: 'The last holders give up', m: [['BTC', -0.23], ['ETH', -0.45]] },
      ],
      real: 'Bitcoin rose from about $1,000 to nearly $20,000 in 2017, then fell about 84% to about $3,200 by December 2018. Ethereum went from about $8 to $1,400 and back to about $100.',
      lesson: 'Bubbles feel obvious only afterwards. Trends can run far longer than seems sensible, and the fall comes faster than the rise.',
    },
    {
      id: 'yen', title: 'The yen carry unwind', date: 'July to 5 August 2024', len: 72, level: 'Medium', tag: 'Forex + crypto',
      blurb: 'The yen is the cheapest money in the world and the whole market is borrowing it. What if it turns?',
      ins: ['USD/JPY', 'GBP/JPY', 'EUR/USD', 'GBP/USD', 'AUD/USD', 'BTC', 'ETH'],
      start: { EUR: 1.08, GBP: 1.28, JPY: 1 / 161.5, AUD: 0.67, NZD: 0.61, CAD: 1 / 1.37, CHF: 1 / 0.9, BTC: 62000, ETH: 3400 },
      events: [
        { h: 18, text: 'US inflation cools. Traders bet on rate cuts', m: [['JPY', 0.03], ['BTC', 0.07]] },
        { h: 36, text: 'The Bank of Japan raises rates and the Fed hints at cuts', m: [['JPY', 0.03]] },
        { h: 48, text: 'US jobs report is far weaker than expected', m: [['JPY', 0.05], ['BTC', -0.12], ['ETH', -0.15], ['AUD', -0.02], ['GBP', -0.01]], hot: 20, spr: 3 },
        { h: 54, text: 'Global stocks tumble as yen-funded trades are closed all at once', m: [['JPY', 0.02, 0.7], ['BTC', -0.18, 0.6], ['ETH', -0.22, 0.6], ['AUD', -0.025]], hot: 30, spr: 5 },
        { h: 66, text: 'Markets calm down. The yen gives back part of its gain', m: [['JPY', -0.033], ['BTC', 0.1], ['ETH', 0.1], ['AUD', 0.01]] },
      ],
      real: 'USD/JPY fell from about 162 in early July to about 142 on 5 August (a yen gain of about 13%). On the same day bitcoin briefly fell to about $49,000 from $65,000 a few days earlier, and the Japanese stock market had its worst day since 1987.',
      lesson: 'Crowded trades unwind violently. When everyone is on the same side of a trade, the exit is narrow, and "safe" income trades hide tail risk.',
    },
    {
      id: 'collapse', title: 'The 2022 crypto collapses', date: 'May and November 2022', len: 90, level: 'Hard', tag: 'Crypto',
      blurb: 'A year of rising rates. Two giant failures, six months apart. Not your keys, not your coins.',
      ins: ['BTC', 'ETH', 'SOL', 'DOGE'], start: { BTC: 34000, ETH: 2500, SOL: 85, DOGE: 0.12 },
      events: [
        { h: 6, text: 'A big "stablecoin" slips off its dollar peg', m: cr(-0.08) },
        { h: 12, text: 'Panic spreads: crypto sells off hard across the board', m: cr(-0.25), hot: 30, spr: 4 },
        { h: 30, text: 'Crypto lenders freeze withdrawals one after another', m: cr(-0.3), hot: 30, spr: 4 },
        { h: 48, text: 'Summer relief rally', m: cr(0.35) },
        { h: 62, text: 'Rumours about the balance sheet of a giant exchange', m: cr(-0.1) },
        { h: 68, text: 'The exchange halts withdrawals and files for bankruptcy. Contagion', m: [['BTC', -0.22], ['ETH', -0.25], ['SOL', -0.95], ['DOGE', -0.35]], hot: 40, spr: 5 },
        { h: 80, text: 'The dust settles. Prices stay low', m: cr(0.03) },
      ],
      real: 'Bitcoin fell from about $34,000 to about $17,600 by June 2022, then to about $16,000 after the November collapse of a top-three exchange. Solana lost over 90% of its value in 2022.',
      lesson: 'Counterparty risk is real. Leverage and trust in a middleman can both disappear overnight, and smaller coins fall furthest.',
    },
  ];
  // Newsroom items around the scripted events. d = hours before (negative, a leak or rumour) or after (positive, a late
  // headline) the event they belong to. k: 'leak' = unconfirmed whisper that may nudge price early, 'late' = reported after the
  // market already moved, 'wire' = ordinary headline. Sources follow the real record as best as I can recall it, paraphrased.
  const WIRE = {
    brexit: {
      1: [{ d: -1.5, k: 'leak', src: 'Desk whisper', fsrc: 'Pond gossip', text: 'Hedge funds are said to have paid for private polls and think the race is tighter than the public ones', fun: 'Rich ducks are said to have paid a heron for private polls and think the race is tighter than the goose polls', m: [['GBP', -0.004]] }],
      2: [{ d: -1.1, k: 'wire', src: 'Sky News', fsrc: 'Pond News', text: 'Newcastle votes Remain by a far smaller margin than forecast', fun: 'Reedbed votes Stay by a far smaller margin than forecast', m: [['GBP', -0.005]] }],
      3: [{ d: 0.7, k: 'late', src: 'Reuters', fsrc: 'Reedters', text: 'Sterling heads for its biggest one-day fall on record', fun: 'The Quack heads for its biggest one-day belly-flop on record' }],
      4: [{ d: 3.7, k: 'late', src: 'BBC', fsrc: 'BDC (Beak Duck Company)', text: 'David Cameron says he will step down by October', fun: 'The Head Duck says he will paddle off by October', m: [['GBP', -0.008]] }],
      5: [{ d: -1, k: 'leak', src: 'Desk whisper', fsrc: 'Pond gossip', text: 'The Bank of England is said to be preparing a statement before the open', fun: 'The Pond Bank is said to be preparing a statement before the bread opens', m: [['GBP', 0.005]] }]
    },
    snb: {
      0: [{ d: -2, k: 'wire', src: 'Reuters', fsrc: 'Curdters', text: 'SNB chief Thomas Jordan has called the franc cap a key policy tool. Dealers see little risk', fun: 'The Grand Fromager has called the cheese cap a key tool. Dealers see little risk' },
          { d: 0.2, k: 'late', src: 'Bloomberg', fsrc: 'Bloomcheddar', text: 'SNB also cuts its deposit rate to -0.75%', fun: 'The Fromager also cuts the cheese rate to -0.75%' }],
      1: [{ d: 2, k: 'late', src: 'FXCM statement', fsrc: 'FondueCM statement', text: 'FXCM says clients owe it about $225 million after negative balances', fun: 'FondueCM says clients owe it about 225 million wheels after negative balances' }]
    },
    covid: {
      0: [{ d: -3, k: 'wire', src: 'Reuters', fsrc: 'Gravyters', text: 'OPEC+ talks collapse as Russia refuses deeper output cuts', fun: 'Sauce Alliance talks collapse as the Ketchup Tsar refuses deeper pours' }],
      2: [{ d: -4, k: 'leak', src: 'Desk whisper', fsrc: 'Aisle gossip', text: 'Dealers whisper that dollar funding costs are blowing out', fun: 'Shoppers whisper that trolley-token costs are blowing out', m: [['AUD', -0.008]] }],
      3: [{ d: 1, k: 'late', src: 'Exchange status page', fsrc: 'Till status page', text: 'BitMEX is offline for about 25 minutes as bitcoin crashes', fun: 'The meme-coin till is offline for about 25 minutes as the meme coin crashes' }],
      6: [{ d: -3, k: 'late', src: 'ProPublica', fsrc: 'ProPickle', text: 'Reports say some US senators sold stock after private virus briefings', fun: 'Reports say some aisle managers sold loo roll futures after private briefings' }]
    },
    bubble: {
      4: [{ d: -3, k: 'leak', src: 'Chinese media', fsrc: 'Beanstalk Times', text: 'Local media report a draft ban on token sales', fun: 'Local gossip says a draft ban on bean sales is coming', m: [['BTC', -0.05]] }],
      6: [{ d: -2, k: 'leak', src: 'Desk whisper', fsrc: 'Hot-dog stand gossip', text: 'Futures launch next week; funds are said to be loading up ahead', fun: 'Bean futures launch next week; fat ducks are said to be loading up ahead', m: [['BTC', 0.04]] }],
      7: [{ d: 2, k: 'late', src: 'Coincheck', fsrc: 'Beanstalk Vault', text: 'Coincheck halts withdrawals after about $530 million of NEM is stolen', fun: 'The Beanstalk Vault halts withdrawals after about 530 million magic beans are stolen' }]
    },
    yen: {
      1: [{ d: -3, k: 'leak', src: 'Nikkei', fsrc: 'Piggy Nikkei', text: 'Sources say the Bank of Japan will debate a rate rise at this meeting', fun: 'Sources say the Piggy Bank will debate a rate rise at this meeting', m: [['JPY', 0.006]] }],
      2: [{ d: -2, k: 'wire', src: 'CFTC data', fsrc: 'Playground data', text: 'Positioning data shows record bets against the yen', fun: 'Playground data shows record bets against the piggy' }],
      3: [{ d: 2, k: 'late', src: 'Reuters', fsrc: 'Pigsters', text: 'Japan\'s Nikkei 225 has its worst day since 1987', fun: 'The Playground Index has its worst day since the great slide incident' }],
      4: [{ d: 4, k: 'late', src: 'BOJ', fsrc: 'Piggy Bank', text: 'BOJ deputy governor Uchida says no rate hikes while markets are unstable', fun: 'The Piggy Bank deputy says no rate hikes while the playground is unstable', m: [['JPY', -0.01]] }]
    },
    collapse: {
      2: [{ d: -2, k: 'leak', src: 'Desk whisper', fsrc: 'Beach gossip', text: 'Celsius withdrawals are said to be lagging and stETH is trading at a discount', fun: 'Bucket withdrawals are said to be lagging and the wet-sand token trades at a discount', m: [['ETH', -0.03]] }],
      4: [{ d: -2, k: 'leak', src: 'CoinDesk', fsrc: 'SandDesk', text: 'CoinDesk reports that Alameda\'s balance sheet is heavy with FTX\'s own token', fun: 'SandDesk reports that the shell stall\'s books are heavy with its own shells', m: [['SOL', -0.04]] }],
      5: [{ d: -1.5, k: 'wire', src: 'Binance CEO', fsrc: 'Big Bucket CEO', text: 'Binance\'s CEO says it will sell its holdings of the FTX token', fun: 'The Big Bucket boss says it will sell its holdings of the shell token', m: [['SOL', -0.05]] },
          { d: 1.5, k: 'late', src: 'Reuters', fsrc: 'Sandters', text: 'Binance walks away from the rescue deal', fun: 'The Big Bucket walks away from the rescue deal', m: [['SOL', -0.03]] }]
    }
  };
  for (const r of S) for (const [i, ws] of Object.entries(WIRE[r.id] || {})) r.events[+i].wire = ws;
  // Funny twins: the same scripted moves and levels as the real replay, retold with made-up entities.
  // Each keeps `of` (the real event it parodies) so the two stay linked. Prices still trade as the usual tickers.
  const FUN = {
    brexit: {
      title: 'Quackxit night', date: 'One very damp night at the pond',
      blurb: 'The ducks of Lake Pound vote on leaving the Pond Union. The geese forecast "stay". The Quack is priced for it. (Plays as GBP/USD.)',
      ev: ['Final honk-polls lean to Stay; ducks hoard breadcrumbs and buy Quacks', 'Polls close. A sleepy goose swears the Stay side is winning', 'First ballot boxes float in and Leave is paddling faster than forecast', 'Leave surges ahead: the Quack belly-flops, the Swan Yen soars', 'Leave wins 52% to 48%. The Quack hits its lowest in 30 years', 'The Pond Bank says it stands ready to supply extra bread. The Quack floats back up'],
      real: 'This one is a joke, but the moves are the real ones: GBP/USD fell from about 1.50 to a low near 1.32 in a few hours, the biggest one-day drop of a major currency in decades. Ducks were not harmed.',
      lesson: 'Same lesson as the real night: binary events gap, stops do not protect you from a jump, and spreads widen exactly when you need to trade. Also, never trust a goose with a poll.'
    },
    snb: {
      title: 'The Swiss cheese shock', date: 'One Thursday at the dairy',
      blurb: 'For three years the Grand Fromager has promised the wheel of Emmental will never roll away. The market is dead calm. (Plays as USD/CHF.)',
      ev: ['The Grand Fromager drops the cap on the cheese wheel without warning', 'Cheese brokers lock the shop doors as losses pile up', 'The wheel settles far from where it started'],
      real: 'Joke version of the real event: the franc jumped about 30% against the dollar in minutes (USD/CHF from about 1.02 to under 0.75), then recovered to about 0.86. Real brokers went bust. No cheese was lost.',
      lesson: 'A "safe" peg is a promise, not a law. Quiet markets hide huge risk, and a stop fills at the next available price, which can be a whole cheese wheel away.'
    },
    covid: {
      title: 'The Great Toilet Paper Dash', date: 'Three chaotic weeks at the supermarket',
      blurb: 'A sniffle, a gravy price war and a stampede into the dollar aisle. Everything falls, even the golden bananas and the meme coin. (Plays as the March 2020 markets.)',
      ev: ['The Sauce Kingdom starts a gravy price war. Gravy falls by a quarter', 'Aisle 7 halts trading after a 7% pile-up. Shoppers flee to the Swan Yen', 'The dash for cash: everyone sells everything to hold dollars and loo roll', 'Crypto exchanges overload and shut as the meme coin halves in two days', 'Bargain hunters step in. A sharp bounce', 'The Big Supermarket opens emergency dollar lines. The squeeze eases', 'The Head Cashier promises unlimited shopping trolleys. Risk assets rally'],
      real: 'Joke version. The moves are real: between early and late March 2020 the Australian dollar fell about 10% and sterling about 12% against the dollar before recovering, and bitcoin lost around half its value in two days.',
      lesson: 'In a real panic correlations go to one: everything except cash falls together. Diversification fails when you need it, and leverage turns a bad week into a margin call.'
    },
    bubble: {
      title: 'The tulip-and-trampoline bubble', date: 'A few suspicious summers, compressed',
      blurb: 'A magic bean costs one dollar. Everyone says it is a toy. Each hour here is about three weeks of beanstalk growth. (Plays as BTC and ETH.)',
      ev: ['The Beanstalk Inspectors investigate bean exchanges', 'New "Initial Bean Offerings" raise millions in minutes. The giant bean takes off', 'Spring rally runs into summer', 'Late-summer bean frenzy', 'The Beanstalk Inspectors ban bean sales and shut the markets', 'A major market announces bean futures. Rally resumes', 'Beans near $20,000. Hot-dog sellers give tips', 'The bean regulators threaten bans and a bean vault is robbed. The bubble pops', 'Slow bleed through spring as buyers disappear', 'Summer of nothing: trading volumes dry up', 'Bean winter: miners and funds capitulate', 'The last holders give up and eat the beans'],
      real: 'Joke version. The moves are real: bitcoin rose from about $1,000 to nearly $20,000 in 2017, then fell about 84% to about $3,200 by December 2018.',
      lesson: 'Bubbles feel obvious only afterwards. Trends run longer than seems sensible, and when the hot-dog seller starts giving tips, the fall comes faster than the rise.'
    },
    yen: {
      title: 'The pocket-money piggy-bank unwind', date: 'One long summer of holiday borrowing',
      blurb: 'Piggy-bank money is the cheapest money in the playground and every kid is borrowing it. What if the piggy wants it back? (Plays as USD/JPY and friends.)',
      ev: ['Dinner-lady prices cool. Kids bet on cheaper sweets', 'The Piggy Bank raises rates and the Sweet Shop hints at cuts', 'The playground chore report is far weaker than expected', 'Everyone sells their trading cards at once as piggy-funded trades are closed together', 'The playground calms down. The piggy gives back part of its gain'],
      real: 'Joke version. The moves are real: USD/JPY fell from about 162 in early July to about 142 on 5 August (a yen gain of about 13%), and bitcoin briefly fell to about $49,000.',
      lesson: 'Crowded trades unwind violently. When every kid is on the same side of the seesaw, the exit is narrow, and "safe" pocket-money income trades hide tail risk.'
    },
    collapse: {
      title: 'The 2022 sandcastle collapses', date: 'Two big tides, six months apart',
      blurb: 'A year of rising tides. Two giant sandcastles fall, half a year apart. Not your bucket, not your sand. (Plays as BTC, ETH, SOL, DOGE.)',
      ev: ['A big "steady-sand" slips off its flat-beach peg', 'Panic spreads: the whole beach sells off hard', 'Sandcastle lenders freeze buckets one after another', 'Summer sunshine relief rally', 'Rumours about the bucket count of the giant sandcastle', 'The giant sandcastle halts withdrawals and files for bankruptcy. Contagion', 'The sand settles. Prices stay low'],
      real: 'Joke version. The moves are real: bitcoin fell from about $34,000 to about $17,600 by June 2022, then to about $16,000 after the November collapse of a top-three exchange. Solana lost over 90% in 2022.',
      lesson: 'Counterparty risk is real. Leverage and trust in a middleman can both wash away overnight, and the smallest sandcastles fall furthest.'
    },
  };
  const twins = S.map(r => { const f = FUN[r.id]; return Object.assign({}, r, { id: r.id + '-fun', of: r.id, fun: true, title: f.title, date: f.date, blurb: f.blurb, tag: '🦆 Parody · ' + r.tag, real: f.real, lesson: f.lesson, events: r.events.map((e, i) => Object.assign({}, e, { text: f.ev[i], wire: (e.wire || []).map(w => Object.assign({}, w, { text: w.fun, src: w.fsrc || w.src })) })) }); });
  S.push.apply(S, twins);
  const api = { list: S, byId: Object.fromEntries(S.map(x => [x.id, x])), FXALL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Scenarios = api;
})(typeof window === 'undefined' ? globalThis : window);
