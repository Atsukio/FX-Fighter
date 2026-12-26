// FX Fighter engine: forex, crypto and options markets, three separate yen wallets,
// historic replay scenarios and a coaching module. No DOM in here, so it runs in Node (node test.js).
(function (root) {
  const Loans = typeof require !== 'undefined' ? require('./loans.js') : root.Loans;
  const BASE = { USD: 1, EUR: 1.09, GBP: 1.28, AUD: 0.66, NZD: 0.6, JPY: 1 / 150, CAD: 0.73, CHF: 1.13 };
  const CCY = Object.keys(BASE);
  const FXV = 0.00045;                         // per-tick volatility of a currency against the dollar
  const FX = [['EUR', 'USD', 1], ['GBP', 'USD', 1.4], ['AUD', 'USD', 1.2], ['USD', 'JPY', 1.2], ['USD', 'CAD', 1.6],
    ['USD', 'CHF', 1.5], ['EUR', 'GBP', 1.4], ['GBP', 'JPY', 2.6], ['AUD', 'NZD', 2]].map(([b, q, spread]) => {
    const jpy = q === 'JPY';
    return { id: b + '/' + q, kind: 'fx', a: 'fx', b, q, name: b + '/' + q, spread, pip: jpy ? 0.01 : 0.0001, dp: jpy ? 3 : 5,
      lot: 100, mult: 10000, sig: (b === 'USD' || q === 'USD' ? 1 : 1.15) * FXV * 24 * 1.15 };
  });
  const MK = 0.0012;                           // crypto market-wide per-tick volatility
  const COINS = [
    ['BTC', 'Bitcoin', 95000, 1, 0.0007, 0.0004, 0.001], ['ETH', 'Ethereum', 3400, 1.2, 0.0009, 0.0005, 0.01],
    ['SOL', 'Solana', 190, 1.5, 0.0012, 0.0008, 0.1], ['DOGE', 'Dogecoin', 0.35, 1.6, 0.0016, 0.0012, 100],
  ].map(([id, name, base, beta, idio, spreadF, lot]) => ({ id, name, kind: 'cx', a: 'cx', base, beta, idio, spreadF, lot,
    sig: Math.sqrt((beta * MK) ** 2 + idio ** 2) * 24 * 1.25 }));   // a little extra for jump risk: exchange hacks and other shocks
  // Stocks, an index and gold: simulated prices (not real quotes), a stock-market factor plus each one's own noise. Per-tick volatility is daily volatility / 24.
  const MKS = 0.00035;
  const STOCKS = [
    ['SPX', 'S&P 500 index', 6970, 1, 0.00008, 0.0001, 0.01], ['NVDA', 'Nvidia', 123, 1.7, 0.0012, 0.0003, 0.1], ['AAPL', 'Apple', 327, 1, 0.00055, 0.0002, 0.1],
    ['TSLA', 'Tesla', 364, 1.9, 0.00108, 0.0003, 0.1], ['META', 'Meta', 678, 1.3, 0.00101, 0.0003, 0.1], ['AMZN', 'Amazon', 250, 1.2, 0.00078, 0.0002, 0.1],
    ['MSFT', 'Microsoft', 422, 1, 0.00082, 0.0002, 0.1], ['GOLD', 'Gold (per ounce)', 3700, 0.1, 0.00075, 0.0002, 0.01],
  ].map(([id, name, base, beta, idio, spreadF, lot]) => ({ id, name, kind: 'st', a: 'st', base, beta, idio, spreadF, lot,
    sig: Math.sqrt((beta * MKS) ** 2 + idio ** 2) * 24 * 1.15 }));
  const INS = Object.fromEntries([...FX, ...COINS, ...STOCKS].map(i => [i.id, i]));

  const TPC = 6, DAY = TPC * 96, HOUR = DAY / 24, WARM = DAY * 8 + DAY / 3, KEEP = 800, DAYOFF = Math.floor(WARM / DAY) - 1;
  const START = { fx: 170000, cx: 50000, op: 40000, st: 40000 };     // 300,000 yen of capital in total
  const START_SC = { fx: 200000, cx: 60000, op: 40000, st: 0 };    // historic replays have no stocks, so they start as before
  const GOALS = [20000000, 100000000];                     // stage 0: 20 million; after that, the chase for 100 million
  const GOAL = GOALS[0];                                   // the quest: turn it into 20 million yen
  const WALLETS = [['fx', 'Forex'], ['cx', 'Crypto'], ['st', 'Stocks'], ['op', 'Options']];
  const WNAME = { fx: 'forex', cx: 'crypto', st: 'stocks', op: 'options' };
  // Exchange fees, a percentage of each trade's value, like popular exchanges charge: forex margin 0.02% and crypto margin 0.05% of the
  // position's full size on opening and on closing, options 0.1% of the premium on buying and on selling.
  const FEE = { fx: 0.0002, cx: 0.0005, st: 0.0003, op: 0.001 };
  const CLEV = 5, SLEV = 3, STOP_OUT = 0.5, LESSON_BONUS = 2000;
  const LEVS = [1, 2, 3, 5, 10, 15, 25, 50, 75, 100, 200, 300, 500];
  const RANKS = [
    { name: 'Rookie', at: 0, lev: 500 }, { name: 'Sparring partner', at: 600000, lev: 500 },
    { name: 'Challenger', at: 1500000, lev: 500 }, { name: 'Contender', at: 4000000, lev: 500 },
    { name: 'Champion', at: 10000000, lev: 500 }, { name: 'Legend', at: 20000000, lev: 500 }, { name: 'Mythic', at: 100000000, lev: 500 },
  ];
  const NEWS = {
    USD: [['American shoppers buy everything twice', 'US factories run out of things left to fix', 'Record harvest of American tech profits'],
          ['US budget talks end in a food fight', 'American printers jam, and it was the money ones', 'US shoppers discover saving']],
    EUR: [['Eurozone exports roll out on time for once', 'European wine sales pop', 'Eurozone factories skip August holidays'],
          ['Eurozone summit fails to agree on lunch', 'European trains, ports and bakers strike together', 'Eurozone orders slump as everyone goes to the beach']],
    GBP: [['British tea exports boil over', 'Sunshine in Britain, spending soars', 'UK services sector queues up growth'],
          ['Britain runs low on biscuits', 'UK growth delayed by leaves on the line', 'British retailers report a very soggy month']],
    JPY: [['Nervous investors pile into the yen', 'Japanese robot orders double', 'Japanese carmakers beat every forecast'],
          ['Investors feel brave and dump the yen', 'Japanese exports stall in port', 'Japan signals money stays cheap for ages']],
    AUD: [['Iron ore price jumps, Australia grins', 'Australian miners strike a very big rock', 'Flat white exports hit a record'],
          ['Kangaroo blocks Australian ore railway', 'Iron ore slumps, Australia sighs', 'Australian brunch spending collapses']],
    NZD: [['Milk prices surge, New Zealand moos', 'New Zealand wool in fashion again', 'Film crews flood New Zealand with cash'],
          ['New Zealand cows take the week off', 'Milk prices curdle', 'New Zealand left off another world map']],
    CAD: [['Oil jumps, Canada politely celebrates', 'Maple syrup reserve hits record value', 'Canadian hiring is on fire, sorry'],
          ['Oil slides, Canada apologises', 'Moose shuts down Canadian pipeline', 'Canadian housing cools to minus thirty']],
    CHF: [['Worried money heads for Swiss vaults', 'Swiss watch orders tick up', 'Chocolate boom sweetens Swiss trade'],
          ['Swiss bank hints the franc is too strong', 'Calm markets leave Swiss vaults empty', 'Swiss cheese found to have too many holes']],
    BTC: [['A big company adds Bitcoin to its piggy bank', 'Bitcoin fund sees record inflows', 'Bitcoin miners report a calm week'],
          ['Bitcoin whale moves a very large wallet', 'Exchange pauses Bitcoin withdrawals', 'Bitcoin miners sell their stash']],
    ETH: [['Ethereum upgrade goes live without a hitch', 'Ethereum fees fall as apps boom', 'Big fund stakes Ethereum'],
          ['Ethereum app suffers a big hack', 'Ethereum fees spike, users grumble', 'Ethereum developers delay the next upgrade']],
    SOL: [['Solana app goes viral overnight', 'Solana network posts record activity', 'Solana ecosystem fund opens its wallet'],
          ['Solana network stalls for an hour', 'Solana token unlock floods the market', 'Solana app drained by hackers']],
    DOGE: [['A famous tweet mentions the dog again', 'Dogecoin accepted at a pizza chain', 'Dogecoin trading volume doubles'],
           ['The dog meme loses its bark', 'Dogecoin whales take profit', 'Dogecoin fans argue and leave']],
    CRYPTO: [['A major country clears the way for crypto funds', 'Big bank launches a crypto desk', 'Crypto market cap hits a fresh high'],
             ['Regulators announce a crypto crackdown', 'A large exchange freezes withdrawals', 'Crypto lender admits a hole in its books']],
    STOCKS: [['Shares rally as investors feel brave', 'Big funds pour money into shares', 'Holiday shopping lifts company profits'], ['Shares slip as investors turn cautious', 'Profit warnings pile up this week', 'Bond yields jump and stocks wobble']],
    SPX: [['Companies report stronger profits than forecast', 'Index funds see record inflows'], ['Market jitters hit the main US index', 'The index slides as traders take profits']],
    NVDA: [['Chip orders beat every forecast', 'A new AI chip draws a long queue of buyers'], ['Chip demand cools for a week', 'Export limits worry chip investors']],
    AAPL: [['A new phone sells out in a day', 'Services sales hit a record'], ['Phone sales soften in a big market', 'Regulators look at the app store']],
    TSLA: [['Electric-car deliveries beat forecasts', 'A cheaper model is unveiled'], ['A batch of cars is recalled', 'Price cuts squeeze car margins']],
    META: [['Ad sales grow faster than expected', 'People spend more time in the apps'], ['Spending on new projects worries investors', 'Advertisers pull back for a week']],
    AMZN: [['Cloud sales surge again', 'Holiday shopping beats forecasts'], ['Warehouse costs rise', 'Cloud growth slows a touch']],
    MSFT: [['Office software subscriptions climb', 'Cloud deals pile up'], ['A software upgrade is delayed', 'Big customers trim cloud spending']],
    GOLD: [['Investors seek safety and buy gold', 'Central banks keep adding gold'], ['Gold slips as the dollar firms', 'Higher interest rates dim the shine of gold']],
  };
  const PLACE = { USD: 'US', EUR: 'Eurozone', GBP: 'UK', JPY: 'Japan', AUD: 'Australia', NZD: 'New Zealand', CAD: 'Canada', CHF: 'Swiss' };
  const REPORTS = [
    ['interest rate decision', 'raises rates in a surprise', 'cuts rates in a surprise', 3],
    ['jobs report', 'hiring smashes forecasts', 'hiring falls short', 3],
    ['inflation report', 'prices run hot, rate rises likely', 'prices cool, rate cuts likely', 3],
    ['growth figures', 'economy beats forecasts', 'economy shrinks', 2],
  ];
  const BADGES = [
    ['first', 'First crumbs', 'Close a trade in profit'], ['short', 'Upside down', 'Profit from a falling price'],
    ['pips', 'Long tail', 'Close a forex winner of 100 pips or more'], ['streak', 'On a roll', 'Win five trades in a row'],
    ['tour', 'World tour', 'Profit on every forex pair'], ['coin', 'Hodler', 'Close a profitable crypto trade'],
    ['option', 'Strike price', 'Close a profitable option'], ['expire', 'Tick tock', 'Let an option expire in the money'],
    ['scholar', 'Teacher\'s pet', 'Pass 5 Academy lessons'], ['history', 'Time traveller', 'Finish a historic replay in profit'],
    ['double', 'Double up', 'Double your starting 300,000 yen'], ['margin', 'Knocked down', 'Get a margin call and keep playing'],
    ['million', 'Seven figures', 'Reach 1,000,000 yen'], ['debtfree', 'Debt free', 'Pay a loan back in full'], ['sharkfree', 'Shark escape', 'Pay a loan shark back in full'], ['goal2', 'Hundred million', 'Reach 100,000,000 yen'], ['goal', 'FX Fighter', 'Reach the 20,000,000 yen goal'],
  ];

  const SESS = (r => r.map(x => x / (r.reduce((a, b) => a + b) / 24)))(Array.from({ length: 24 }, (_, h) => h < 7 ? 0.75 : h < 12 ? 1.1 : h < 16 ? 1.4 : h < 21 ? 1.0 : 0.65));
let rnd = Math.random;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const pick = a => a[Math.floor(rnd() * a.length)];
  const between = (a, b) => a + rnd() * (b - a);
  const round = (x, lot) => { const d = Math.max(0, -Math.floor(Math.log10(lot))); return Number((Math.round(x / lot) * lot).toFixed(d)); };
  const nice = x => { const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };

  // ---------- prices ----------
  const mid = (s, id) => { const i = INS[id]; return i.kind !== 'fx' ? s.c[id] : s.v[i.b] / s.v[i.q]; };
  const qv = (s, id) => (INS[id].kind === 'fx' ? s.v[INS[id].q] : 1) / s.v.JPY;     // yen value of one unit of the quote currency
  // Trading halts: now and then a market is suspended. You cannot open trades or place orders on it, and closing costs a much wider spread.
  const HALTWHY = ['liquidity providers pulled their quotes', 'the broker is doing emergency maintenance', 'a regulator paused trading', 'the exchange had a technical fault', 'officials are intervening in the market', 'the price feed failed'];
  const halted = (s, id) => { const h = s.halts && s.halts[id]; return h && h.u > s.t ? h : null; };
  const haltMsg = (s, id) => { const h = halted(s, id); return id + ' is halted because ' + h.w + '. It should reopen in about ' + Math.max(1, Math.round((h.u - s.t) / HOUR)) + ' game hours.'; };
  const allowed = (s, id) => !(s.sc && s.sc.ins && !s.sc.ins.includes(id));
  function quote(s, id) {
    const i = INS[id], m = mid(s, id), t = s.t;
    let hot, k = 2.5, ccy = i.kind === 'fx' ? [i.b, i.q] : [id, i.kind === 'st' ? 'STOCKS' : 'CRYPTO'];
    hot = ccy.some(c => s.hot[c] > t) || (i.kind === 'fx' && s.cal.some(e => (e.c === i.b || e.c === i.q) && e.t - t < 12));
    for (const c of ccy) if (s.hot[c] > t && s.hotm[c]) k = Math.max(k, s.hotm[c]);
    const spr = (i.kind === 'fx' ? i.spread * i.pip : m * i.spreadF) * (hot ? k : 1) * (halted(s, id) ? 4 : 1);
    return { bid: m - spr / 2, ask: m + spr / 2, mid: m, hot, spr };
  }
  const exitPx = (s, p) => { const q = quote(s, p.id); return p.dir > 0 ? q.bid : q.ask; };

  // ---------- options: Black-Scholes, zero interest, cash settled, buy to open ----------
  const cdf = x => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
  function bs(S, K, T, sig, type) {                 // T in days, sig per sqrt(day), result in underlying units
    const iv = type === 'C' ? Math.max(0, S - K) : Math.max(0, K - S);
    if (T <= 0) return iv;
    const v = sig * Math.sqrt(T), d1 = (Math.log(S / K) + v * v / 2) / v, d2 = d1 - v;
    return type === 'C' ? S * cdf(d1) - K * cdf(d2) : K * cdf(-d2) - S * cdf(-d1);
  }
  const multOf = (s, id) => INS[id].kind === 'fx' ? INS[id].mult : Number((10 ** Math.floor(Math.log10(10000 / s.c[id]))).toPrecision(1));
  function ivol(s, id) {
    const i = INS[id], t = s.t;
    const hot = i.kind !== 'fx' ? (s.hot[id] > t || s.hot[i.kind === 'st' ? 'STOCKS' : 'CRYPTO'] > t) : (s.hot[i.b] > t || s.hot[i.q] > t);
    return i.sig * (hot ? 1.5 : 1);
  }
  function optMid(s, id, type, k, exp, mult) {      // dollars per contract
    return Math.max(0, bs(mid(s, id), k, (exp - s.t) / DAY, ivol(s, id), type)) * (mult || multOf(s, id)) * qv(s, id);
  }
  function optQuote(s, id, type, k, exp, mult) { const m = optMid(s, id, type, k, exp, mult); return { mid: m, ask: m * 1.04 + 5, bid: Math.max(0, m * 0.96 - 5) }; }
  const intrinsic = (s, id, type, k, mult) => { const S = mid(s, id); return (type === 'C' ? Math.max(0, S - k) : Math.max(0, k - S)) * (mult || multOf(s, id)) * qv(s, id); };
  function expiries(s) {
    const d0 = Math.floor(s.t / DAY);
    return [1, 3, 7].map(d => { if (d === 1 && (d0 + 1) * DAY - s.t < DAY / 6) d = 2; return { d, exp: (d0 + d) * DAY }; })
      .filter((e, i, a) => a.findIndex(x => x.exp === e.exp) === i);
  }
  function strikes(s, id, d) {
    const m = mid(s, id), st = nice(m * INS[id].sig * 0.45) * (d <= 1 ? 1 : d <= 3 ? 2 : 4), c = Math.round(m / st) * st;
    const dp = Math.max(0, 1 - Math.floor(Math.log10(st)));
    return [-3, -2, -1, 0, 1, 2, 3].map(n => Number((c + n * st).toFixed(dp)));
  }

  // ---------- accounts ----------
  function pnl(s, p) {
    if (p.kind === 'op') return optQuote(s, p.id, p.type, p.k, p.exp, p.mult).bid * p.units - p.cost;
    const d = p.dir * (exitPx(s, p) - p.px) * p.units;
    return d * qv(s, p.id);
  }
  const notional = (s, id, units) => units * (INS[id].kind !== 'fx' ? s.c[id] : s.v[INS[id].b]) / s.v.JPY;
  function account(s, a) {
    const ps = s.pos.filter(p => p.a === a);
    const open = ps.reduce((x, p) => x + pnl(s, p), 0), used = ps.reduce((x, p) => x + p.margin, 0);
    const held = ps.reduce((x, p) => x + p.cost, 0);          // option premiums are paid up front
    const equity = s.w[a].bal + open + held;
    return { open, used, equity, free: Math.max(0, Math.min(s.w[a].bal, equity - used)), level: used ? equity / used : Infinity, n: ps.length };
  }
  const grossWorth = s => WALLETS.reduce((x, [a]) => x + account(s, a).equity, 0);
  const debt = s => (s.loans || []).reduce((x, l) => x + l.bal, 0);                 // what you owe lenders today
  const netWorth = s => grossWorth(s) - debt(s);
  const rank = s => RANKS[s.rank];
  const leverage = (s, id) => INS[id].kind === 'cx' ? CLEV : INS[id].kind === 'st' ? SLEV : rank(s).lev;                 // the most you may use
  const levOf = (s, id, lev) => Math.max(1, Math.min(leverage(s, id), lev || leverage(s, id)));
  const levels = (s, id) => LEVS.filter(l => l <= leverage(s, id));
  const marginFor = (s, id, units, lev) => units * (INS[id].kind !== 'fx' ? s.c[id] : s.v[INS[id].b]) / s.v.JPY / levOf(s, id, lev);
  function maxUnits(s, id, lev) {
    const i = INS[id], q = quote(s, id);
    const per = marginFor(s, id, 1, lev) + q.spr * 1.5 * qv(s, id) + notional(s, id, 1) * FEE[i.kind];
    return round(Math.floor(account(s, i.a).free * 0.999 / per / i.lot + 1e-9) * i.lot, i.lot);
  }
  const clock = s => { const d = Math.floor(s.t / DAY), m = Math.floor((s.t % DAY) / TPC) * 15;
    return { day: d - DAYOFF, hour: m / 60, text: String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') }; };
  const timeAt = t => clock({ t }).text;
  const when = t => 'Day ' + clock({ t }).day + ' ' + timeAt(t);

  // ---------- goals ----------
  function newGoal(s) {
    const size = Math.max(3000, Math.round(netWorth(s) * 0.012 / 500) * 500);
    s.goal = pick([
      { k: 'wins', n: 3, text: 'Close 3 winning trades' },
      { k: 'profit', n: size, text: 'Bank ¥' + size.toLocaleString('en-US') + ' of profit today' },
      { k: 'pips', n: 60, text: 'Close a forex winner of 60 pips' },
      { k: 'pairs', n: 2, text: 'Win on 2 different markets' },
    ]);
    s.today = { wins: 0, profit: 0, pips: 0, pairs: [] };
    s.goal.done = false;
  }
  const goalAt = s => { const v = s.today[s.goal.k]; return Math.max(0, Math.min(s.goal.n, Array.isArray(v) ? v.length : v)); };
  function schedule(s, from) {
    const [name, up, down, imp] = pick(REPORTS);
    s.cal.push({ t: Math.round(from + between(170, 300)), c: pick(CCY), name, up, down, imp });
    s.cal.sort((a, b) => a.t - b.t);
  }

  // create() starts free play; create({ sc }) starts a historic replay from a scenario object (see scenarios.js)
  function create(opts) {
    const sc = opts && opts.sc, broke = !!(opts && opts.broke), stake = Math.max(0.1, Math.min(1, ((opts && opts.stake) || 300000) / 300000));
    for (const k of Object.keys(INS)) if (INS[k].alt) delete INS[k];
    altSig = '';
    const s = {
      ver: 4, t: 0, v: { ...BASE }, c: Object.fromEntries([...COINS, ...STOCKS].map(c => [c.id, c.base])), hot: {}, hotm: {}, vm: {}, shocks: [], cal: [], news: [],
      nextNews: 60, nextCNews: 80, sc: null, alts: [], nextAlt: 0, stories: [], users: [], theme: null, themeEnd: 0, nextStory: 0, sid: 0, halts: {}, nextHalt: 0, stake,
      candles: Object.fromEntries(Object.keys(INS).map(id => [id, []])),
      w: Object.fromEntries(WALLETS.map(([a]) => { const v = (sc ? START_SC : START)[a]; return [a, { bal: broke ? 0 : Math.round(v * stake), start: broke ? 0 : Math.round(v * stake) }]; })), fees: 0,
      peak: 0, rank: 0, loans: [], lh: [], lid: 0, credit: 0, pos: [], orders: [], hist: [], curve: [], id: 1, lessons: {},
      stats: { n: 0, wins: 0, gross: 0, loss: 0, best: 0, worst: 0, streak: 0, pairs: [] }, badges: [], busted: false, bust: false, won: false,
    };
    if (sc) {
      for (const k in sc.start) { const j = Math.exp(between(-1, 1) * (k in s.c ? 0.05 : 0.015)); if (k in s.c) s.c[k] = sc.start[k] * j; else s.v[k] = sc.start[k] * j; }   // every run starts a little differently
      Object.assign(s.vm, sc.vol || {});
      s.sc = { id: sc.id, ins: sc.ins, len: sc.len, i: 0, t0: 0, done: false, p0: {}, lo: {}, hi: {} };
    }
    s.peak = netWorth(s); s.curve = [Math.round(s.peak)];
    newGoal(s); if (!sc) schedule(s, 0);
    s.warm = !sc && opts && opts.clockMin != null ? WARM - DAY / 3 + Math.floor(((opts.clockMin % 1440) + 1440) % 1440 * TPC / 15) : WARM;   // start on the real clock's time of day
    while (s.t < s.warm) step(s, true);
    s.nextAlt = s.t + Math.round(DAY * between(0.6, 1.5));
    if (!sc) { const th = pick(THEMES); s.theme = th.id; s.themeEnd = s.t + Math.round(DAY * between(12, 24)); s.users = makeUsers(th); s.nextStory = s.t + Math.round(HOUR * between(2, 5)); if (th.alt) s.nextAlt = s.t + Math.round(DAY * 0.4); } else s.users = makeUsers(null);
    s.news = [];
    if (sc) {
      s.sc.t0 = s.t;
      for (const id of sc.ins) { s.sc.p0[id] = mid(s, id); s.sc.lo[id] = s.sc.hi[id] = s.sc.p0[id]; }
      s.sc.events = vary(sc.events); s.sc.wire = wireOf(s.sc.events); s.sc.w = 0; s.sc.varied = true;
    } else { s.news = s.news.slice(0, 3); s.nextNews = s.t + 24; s.nextCNews = s.t + 40; }
    return s;
  }

  // Each replay run is a variation on the real night: event times drift, sizes scale 0.7 to 1.3x, and newsroom items move with their event.
  // The order of the story is kept (headlines must make sense) but nobody can memorise the exact path.
  function vary(evs) {
    const n = evs.length;
    return evs.map((e, i) => {
      const prev = i ? evs[i - 1].h : 0, next = i < n - 1 ? evs[i + 1].h : e.h + 4, k = between(0.7, 1.3);
      const h = Math.max(0.3, between(e.h - (e.h - prev) * 0.3, e.h + (next - e.h) * 0.3));
      const sz = x => +(x * k * between(0.9, 1.1)).toPrecision(4);
      return Object.assign({}, e, { h, m: e.m.map(([c, x, j]) => [c, sz(x), j]), wire: (e.wire || []).map(w => Object.assign({}, w, { m: w.m && w.m.map(([c, x]) => [c, sz(x)]) })) });
    });
  }
  function wireOf(evs) {
    const out = [];
    for (const e of evs) for (const w of e.wire || []) out.push({ h: Math.max(0.2, e.h + w.d * between(0.85, 1.15)), k: w.k, src: w.src, text: w.text, m: w.m, up: w.m ? w.m[0][1] > 0 : e.m[0][1] > 0, c: w.m ? w.m[0][0] : e.m[0][0] });
    return out.sort((a, b) => a.h - b.h);
  }
  function runWire(s, w, ev) {
    if (w.m) for (const [c, size] of w.m) { const j = size * 0.5; bump(s, c, j); s.shocks.push({ c, rem: size - j }); s.hot[c] = s.t + 10; }
    const n = { t: s.t, c: w.c, up: w.up, text: w.text, src: w.src, kind: w.k, wire: true }; pushNews(s, n, ev);
    if (w.k === 'leak') storyNews(s, n, 'rumour', ev, { out: 'WAS TRUE', tone: 'up', note: 'In this event the whisper turned out to be right.' }); else storyNews(s, n, 'news', ev, { out: w.k === 'late' ? 'LATE REPORT' : 'REAL NEWS' });
  }
  function bump(s, c, d) {
    if (c === 'CRYPTO' || c === 'STOCKS') { const kd = c === 'CRYPTO' ? 'cx' : 'st'; for (const k of Object.keys(s.c)) if (INS[k] && INS[k].kind === kd) s.c[k] *= Math.exp(d * INS[k].beta / 1.2); }
    else if (c in s.c) s.c[c] *= Math.exp(d); else s.v[c] *= Math.exp(d);
  }
  const pushNews = (s, n, ev) => { s.news.unshift(n); s.news.length = Math.min(s.news.length, 30); ev.push({ k: 'news', n }); };
  function shock(s, c, size, headline, ev) {
    bump(s, c, size * 0.25);
    s.shocks.push({ c, rem: size * 0.75 });
    if (rnd() < 0.22) s.shocks.push({ c, rem: -size * 1.3, wait: Math.round(between(20, 40)) });   // some stories are hot air
    s.hot[c] = s.t + 10;
    const n = { t: s.t, c, up: size > 0, text: headline, big: Math.abs(size) > (c in s.c || c === 'CRYPTO' || c === 'STOCKS' ? 0.03 : 0.008) }; pushNews(s, n, ev); storyNews(s, n, 'news', ev);
  }
  function runEvent(s, e, ev) {                           // a scripted historic event: [currency or coin, log move, share applied at once]
    for (const [c, size, jf] of e.m) {
      const j = size * (jf == null ? 0.25 : jf);
      bump(s, c, j); s.shocks.push({ c, rem: size - j });
      s.hot[c] = s.t + (e.hot || 14); if (e.spr) s.hotm[c] = e.spr;
    }
    if (e.vol) Object.assign(s.vm, e.vol);
    const n = { t: s.t, c: e.m[0][0], up: e.m[0][1] > 0, text: e.text, big: true, real: true }; pushNews(s, n, ev); storyNews(s, n, 'news', ev);
  }
  // ---------- made-up altcoins ----------
  // New coins are listed now and then. None is a real coin; each follows the life story of a famous kind of crypto tale:
  // a sleeper nothing happens to, a meme rocket, a rug pull, a "guaranteed returns" scheme, a game-token bridge hack,
  // an exchange-token collapse, or a fast chain that stumbles. Whispers may come first and late headlines after the move.
  const ALTS_MAX = 3, TAKEN = new Set(['BTC', 'ETH', 'SOL', 'DOGE', 'XRP', 'ADA', 'AXS', 'RON', 'FTT', 'BNB', 'SHIB', 'PEPE', 'LUNA', 'UST', 'USDT', 'USDC', 'AVAX', 'DOT', 'LINK', 'BCC']);
  const WORDA = ['Floof', 'Mochi', 'Zoomer', 'Nimbus', 'Tano', 'Quark', 'Glim', 'Yuzu', 'Orbit', 'Pixel', 'Moji', 'Nori', 'Bloop', 'Kiri', 'Hodl', 'Gloop', 'Snoot', 'Wombat', 'Pogo', 'Vexa', 'Lumi', 'Brio', 'Cobalt', 'Tikka', 'Mango', 'Zeppo', 'Rilo', 'Fenn'];
  const WORDB = ['Coin', 'Inu', 'Swap', 'Chain', 'Token', 'Verse', 'Finance', 'DAO', 'Pay', 'Cash'];
  const ARCH = [['sleeper', 0.22], ['moon', 0.18], ['rug', 0.16], ['ponzi', 0.12], ['hack', 0.12], ['fall', 0.1], ['l1', 0.1]];
  const POST = {
    sleeper: 'Post-mortem: a sleeper. Nothing happened for ages. Quiet coins tie up your money and usually stay quiet.',
    moon: 'Post-mortem: a meme rocket. A joke coin rode a wave of hype, and the people who bought the top paid for the people who sold it.',
    rug: 'Post-mortem: a rug pull. A pump that looked organic, then the team pulled the liquidity and vanished.',
    ponzi: 'Post-mortem: a "guaranteed returns" scheme. Steady gains with no real business behind them, until the regulators arrived.',
    hack: 'Post-mortem: a game-token hack. A craze, then a bridge drained, and the team did not notice for days.',
    fall: 'Post-mortem: an exchange-token collapse. The coin was only worth what the company behind it was worth, and the company was not what it looked like.',
    l1: 'Post-mortem: a fast chain that stumbled. Real technology, real outages, and a market that sold first and asked later.',
  };
  function planFor(a, id, name) {
    const ev = [], D = DAY, r = between, t0 = a.t0, at = d => Math.round(t0 + d * D);
    const add = (d, text, size, o) => ev.push(Object.assign({ t: at(d), text, up: size >= 0, m: size ? [[id, +size.toFixed(3), 0.2]] : null }, o));
    const last = () => Math.max(...ev.map(e => e.t)), S = 'Crypto Twitter';
    if (a.arch === 'sleeper') {
      if (rnd() < 0.5) { const d = r(9, 17); add(d, 'An unexpected partnership is announced. Is it real?', r(0.5, 1.4), { src: S, hot: 20 }); add(d + r(1.5, 3), 'The hype fades', -r(0.3, 0.7)); }
    } else if (a.arch === 'moon') {
      add(r(1, 2), 'A celebrity tweets about ' + name, r(0.8, 1.6), { src: S }); add(r(3, 4.5), name + ' is trending everywhere', r(0.7, 1.4), { src: S, hot: 24 });
      add(r(5.5, 7), 'Whales take profit', -r(0.4, 0.9), { src: 'Desk whisper', k: 'leak' });
      if (rnd() < 0.5) { add(r(9, 11), 'Second wave: retail piles in again', r(0.6, 1.6), { src: S }); add(r(12, 14), 'The crowd moves on to the next joke coin', -r(0.4, 0.8)); }
    } else if (a.arch === 'rug') {
      add(r(1, 2), 'Influencers start promoting ' + name, r(0.7, 1.2), { src: S }); add(r(3, 5), 'A small exchange lists ' + name, r(0.8, 1.6), { src: 'The Block' }); add(r(6, 8), 'Volume explodes and "to the moon" trends', r(0.6, 1.2), { src: S, hot: 24 });
      const d = r(8.6, 11); add(d - 0.4, 'An anonymous developer wallet is moving large amounts to exchanges', -0.07, { k: 'leak', src: 'On-chain sleuths' });
      add(d, 'Liquidity pulled: the developers vanish and the website goes dark', -r(3.4, 4.4), { src: 'CoinDesk', hot: 60, spr: 8 }); add(d + 0.5, 'On-chain data shows the team cashed out hours before the news broke', 0, { k: 'late', src: 'On-chain sleuths' });
    } else if (a.arch === 'ponzi') {
      const n = Math.round(r(6, 9)); for (let i = 0; i < n; i++) add(0.8 + i, i % 2 ? 'Weekly "guaranteed returns" paid out. Deposits pour in' : name + ' referral bonuses go viral', r(0.08, 0.16), { src: 'Telegram group', hot: 6 });
      add(n + 0.2, 'A regulator publishes a warning about unregistered lending schemes', -0.05, { k: 'wire', src: 'Reuters' });
      add(n + r(0.7, 1.2), 'Cease-and-desist: the lending platform shuts down', -r(2.2, 3), { src: 'Reuters', hot: 60, spr: 6 }); add(n + 2, 'Exchanges delist ' + name, -r(0.5, 1), { src: 'CoinDesk' });
    } else if (a.arch === 'hack') {
      add(r(1, 2), 'A play-to-earn craze: players flood in', r(0.9, 1.5), { src: S }); add(r(3.5, 5), 'A big studio partners with the game', r(0.5, 1), { src: 'The Block' });
      const d = r(8.5, 11.5); add(d - 1.5, 'Unusual outflows noticed on the game bridge', -0.04, { k: 'leak', src: 'Desk whisper' });
      add(d, 'The bridge is hacked: hundreds of millions drained and withdrawals paused', -r(0.35, 0.6), { src: 'The Block', hot: 40, spr: 6 }); add(d + 0.3, 'The team admits the hack happened days ago and went unnoticed', 0, { k: 'late', src: 'Team statement' });
      add(d + 3, 'Players leave and prices slowly bleed', -r(0.3, 0.7));
    } else if (a.arch === 'fall') {
      add(r(1, 2), name + ' soars as its exchange sponsors stadiums and sports teams', r(0.8, 1.3), { src: S }); add(r(4, 6), 'Celebrity ads and a huge funding round', r(0.4, 0.9), { src: 'Bloomberg' });
      const d = r(8.2, 10); add(d, 'Report: the sister trading firm\'s books are full of ' + name, -r(0.12, 0.2), { k: 'leak', src: 'CoinDesk' });
      add(d + 0.6, 'A rival exchange boss says he will sell all his ' + name, -r(0.25, 0.4), { src: S, mk: -0.015 });
      add(d + 1.2, 'Withdrawals halted: "a temporary liquidity issue"', -r(1, 1.6), { src: 'Bloomberg', hot: 60, spr: 7, mk: -0.035 }); add(d + 2, 'The rescue deal falls through and the exchange files for bankruptcy', -r(0.6, 1.2), { src: 'Reuters', mk: -0.025 });
    } else {
      add(r(1, 2), 'Fast confirmations and low fees attract developers', r(0.8, 1.2), { src: S }); add(r(4, 5), 'An NFT and DeFi boom', r(0.7, 1.2), { src: 'The Block' });
      add(r(7, 8), 'Network outage: the chain halts for hours', -r(0.15, 0.3), { src: 'Status page', hot: 24 }); add(r(9, 10), 'Another outage. Confidence wobbles', -r(0.15, 0.3), { src: 'Status page' });
      add(r(11, 12), 'A market-wide sell-off drags it down', -r(0.8, 1.3), { src: 'Bloomberg', mk: -0.025 }); if (rnd() < 0.6) add(r(15, 18), 'Developers keep building. A slow recovery', r(0.5, 1.1), { src: S });
    }
    ev.sort((x, y) => x.t - y.t);
    ev.push({ t: last() + Math.round(D * 1.5), text: POST[a.arch], up: true, m: null, k: 'late', src: 'Post-mortem' });
    return ev;
  }
  const altIns = a => ({ id: a.id, name: a.name, kind: 'cx', a: 'cx', alt: true, base: a.base, beta: a.beta, idio: a.idio, spreadF: a.spreadF, lot: a.lot, sig: Math.sqrt((a.beta * MK) ** 2 + a.idio ** 2) * 24 * 1.15 });
  let altSig = '';
  function restore(s) {                                // make the shared instrument table match this game's listed coins
    for (const k of Object.keys(INS)) if (INS[k].alt) delete INS[k];
    for (const k of STOCKS) { if (!(k.id in s.c)) s.c[k.id] = k.base; if (s.candles && !s.candles[k.id]) s.candles[k.id] = []; }   // saves from before the Stocks wallet
    if (s.w && !s.w.st) s.w.st = { bal: 0, start: 0 };
    s.alts = s.alts || []; for (const a of s.alts) { INS[a.id] = altIns(a); if (!s.candles[a.id]) s.candles[a.id] = []; }
    altSig = s.alts.map(a => a.id).join(); return s;
  }
  function listAlt(s, ev) {
    let x = rnd() * ARCH.reduce((p, q) => p + q[1], 0), arch = 'l1'; for (const [n, w] of ARCH) { if ((x -= w) < 0) { arch = n; break; } }
    let id, name, tries = 0; do { const w = pick(WORDA); id = w.slice(0, 3 + (tries > 3 ? 2 : Math.floor(rnd() * 2))).toUpperCase(); name = w + ' ' + pick(WORDB); tries++; } while ((TAKEN.has(id) || INS[id]) && tries < 30);
    if (TAKEN.has(id) || INS[id]) return;
    const base = +Math.exp(between(Math.log(0.4), Math.log(60))).toPrecision(3), lotVal = 25;
    const idio = { sleeper: 0.0004, moon: 0.0025, rug: 0.0028, ponzi: 0.0006, hack: 0.0022, fall: 0.0018, l1: 0.0018 }[arch];
    const a = { id, name, arch, base, beta: +between(1.2, 1.8).toFixed(2), idio, spreadF: +between(0.005, 0.011).toFixed(4), lot: Math.pow(10, Math.round(Math.log10(lotVal / base))), t0: s.t, plan: [], done: 0 };
    a.plan = planFor(a, id, name);
    s.alts.push(a); INS[id] = altIns(a); s.c[id] = base; s.candles[id] = []; altSig = s.alts.map(q => q.id).join();
    pushNews(s, { t: s.t, c: id, up: true, text: 'New listing: ' + name + ' (' + id + ') is now in your crypto wallet. Made-up coins can do anything, so size your trades small.', src: 'Exchange', kind: 'wire', wire: true }, ev);
    ev.push({ k: 'list', id });
  }
  function runAlt(s, a, e, ev) {
    if (e.m) for (const [c, size, jf] of e.m) { const j = size * jf; bump(s, c, j); s.shocks.push({ c, rem: size - j }); s.hot[c] = s.t + (e.hot || 14); if (e.spr) s.hotm[c] = e.spr; }
    if (e.mk) { bump(s, 'CRYPTO', e.mk * 0.4); s.shocks.push({ c: 'CRYPTO', rem: e.mk * 0.6 }); s.hot.CRYPTO = s.t + 20; }
    const n = { t: s.t, c: a.id, up: e.up, text: e.text, src: e.src };
    if (e.k) { n.kind = e.k; n.wire = true; } else n.big = true;
    pushNews(s, n, ev);
    const bad = a.arch === 'rug' || a.arch === 'ponzi', m0 = e.m && e.m[0][1];
    if (e.src === 'Post-mortem') resolveAlt(s, a);
    else if (e.k === 'leak') storyNews(s, n, 'rumour', ev, { live: true, alt: a.id });
    else if (e.k === 'late') storyNews(s, n, 'news', ev, { out: 'LATE REPORT', tone: 'dn', alt: a.id });
    else if (m0 > 0.3) storyNews(s, n, 'bullrun', ev, { live: true, alt: a.id });
    else if (m0 < -0.5 && bad) storyNews(s, n, 'scam', ev, { live: true, alt: a.id });
    else if (m0 < -0.1) storyNews(s, n, 'news', ev, { out: 'REAL NEWS', tone: 'dn', alt: a.id });
  }
  function delist(s, a, ev) {
    s.alts = s.alts.filter(x => x !== a); delete INS[a.id]; delete s.c[a.id]; delete s.candles[a.id]; delete s.hot[a.id]; delete s.hotm[a.id];
    s.shocks = s.shocks.filter(h => h.c !== a.id); altSig = s.alts.map(q => q.id).join();
    pushNews(s, { t: s.t, c: a.id, up: false, text: a.name + ' (' + a.id + ') has been delisted from the exchange', src: 'Exchange', kind: 'wire', wire: true }, ev); ev.push({ k: 'delist', id: a.id });
  }
  // ---------- the world: this run's theme, a cast of fake commenters, and stories that may or may not move the market ----------
  const CNAME = { USD: 'the US dollar', EUR: 'the euro', GBP: 'sterling', JPY: 'the yen', AUD: 'the Aussie dollar', NZD: 'the Kiwi dollar', CAD: 'the Canadian dollar', CHF: 'the Swiss franc' };
  const THEMES = [
    { id: 'cuts', name: 'Rate-cut hopes', blurb: 'Traders bet that central banks will cut rates. Risk assets are in favour.', drift: { AUD: 1, NZD: 1, JPY: -1, CHF: -0.5 }, crypto: 0.6, w: { bullrun: 1.6, fomo: 1.5, bearrun: 0.7 } },
    { id: 'infl', name: 'Inflation scare', blurb: 'Prices are rising faster than expected and everyone expects higher rates.', drift: { USD: 1, JPY: -0.5, EUR: -0.5 }, crypto: -0.4, w: { bearrun: 1.5, rumour: 1.4, conspiracy: 1.3 } },
    { id: 'mania', name: 'Crypto mania', blurb: 'Everybody has a coin tip. Even the taxi driver.', drift: {}, crypto: 1, w: { fomo: 2, scam: 2, bullrun: 1.6, conspiracy: 1.2 }, alt: 0.6 },
    { id: 'riskoff', name: 'Risk-off wobble', blurb: 'Investors are nervous and running to safe havens.', drift: { JPY: 1, CHF: 1, AUD: -1, NZD: -0.8 }, crypto: -0.8, w: { bearrun: 1.8, rumour: 1.4, conspiracy: 1.4 } },
    { id: 'quiet', name: 'Quiet summer', blurb: 'Thin trading and few headlines. Boredom is a risk of its own.', drift: {}, crypto: 0, w: { rumour: 0.7, fomo: 0.6 }, slow: 1.8 },
    { id: 'bank', name: 'Banking jitters', blurb: 'Rumours about weak banks are everywhere. Some of them are true.', drift: { CHF: 0.8, USD: 0.4, EUR: -0.6 }, crypto: -0.2, w: { rumour: 2, conspiracy: 1.8 } },
    { id: 'comm', name: 'Commodity boom', blurb: 'Resource exporters are in favour and everyone is talking about metal and oil.', drift: { AUD: 1, CAD: 1, NZD: 0.6, JPY: -0.5 }, crypto: 0.2, w: { bullrun: 1.4 } },
  ];
  const theme = s => THEMES.find(t => t.id === s.theme) || null;
  const CATS = { news: 'Real news', rumour: 'Rumour', conspiracy: 'Conspiracy', bullrun: 'Bull run', bearrun: 'Bear run', fomo: 'FOMO', scam: 'Scam' };
  const H1 = ['pip', 'yen', 'kiwi', 'moon', 'lambo', 'hodl', 'chart', 'candle', 'bull', 'bear', 'whale', 'sato', 'neko', 'tora', 'ronin', 'kumo', 'sushi', 'night', 'coffee', 'delta', 'gamma', 'macro', 'swing', 'tokyo', 'sydney', 'london'];
  const H2 = ['wizard', 'hunter', 'king', 'dad', 'queen', 'sensei', 'ninja', 'trader', 'guy', 'girl', 'master', 'monk', 'cat', 'dojo', 'pilot', 'bandit', 'farmer', 'panda'];
  const KINDS = { bull: 3, bear: 3, skeptic: 2, newbie: 3, insider: 1, scammer: 1, veteran: 2 };
  function makeUsers(th) {
    const w = Object.assign({}, KINDS); if (th && th.id === 'mania') { w.scammer = 3; w.newbie = 4; } if (th && th.id === 'bank') w.insider = 2; if (th && (th.id === 'riskoff' || th.id === 'infl')) w.bear = 5; if (th && th.id === 'cuts') w.bull = 5;
    const tot = Object.values(w).reduce((a, b) => a + b, 0), out = [], used = new Set();
    for (let i = 0; i < 14; i++) {
      let x = rnd() * tot, k = 'bull'; for (const [kk, ww] of Object.entries(w)) { if ((x -= ww) < 0) { k = kk; break; } }
      let n, tries = 0; do { n = pick(H1) + (rnd() < 0.5 ? '_' : '') + pick(H2) + (rnd() < 0.5 ? Math.floor(rnd() * 99) : ''); tries++; } while (used.has(n) && tries < 20); used.add(n);
      out.push({ n, k, h: Math.floor(rnd() * 360) });
    }
    return out;
  }
  const PAST = { news: ['the March 2020 panic', 'the yen carry unwind'], rumour: ['the Swiss franc shock', 'Brexit night'], conspiracy: ['2008', 'the 2022 exchange collapse'], bullrun: ['the 2017 bitcoin run', 'the dot-com bubble'], bearrun: ['the March 2020 panic', 'the 2018 crypto winter'], fomo: ['the 2017 bitcoin run', 'the dot-com bubble'], scam: ['the 2018 crypto winter', 'the 2022 stablecoin collapse'] };
  const REF = ['This feels like {y} all over again.', 'Same setup as {y}. Be careful.', 'People said exactly this before {y}.', 'I got burned in {y}. Never again without a stop.', 'Rhymes with {y}.', 'Flashback to {y}. We all know how that ended.'];
  const SAY = {
    bull: ['Loading up on {m}. This is the breakout.', '{m} to the moon, you will thank me later.', 'Not selling a single bit of {m}. Diamond hands.', 'Told you {m} was undervalued. Next stop higher.', 'Dip bought. Easy.'],
    bear: ['This is a trap. {m} is going lower.', 'Shorting {m} here, stop above the high.', 'Everyone is bullish. That is my signal to sell.', 'Smart money is selling into this.', 'Priced for perfection. One bad headline and it drops.'],
    skeptic: ['Source? Screenshots are not evidence.', 'Anonymous account, no link. I would wait for confirmation.', 'If this were true it would already be priced in.', 'Even if it is true, how does it change rates?', 'Correlation is not causation, people.'],
    newbie: ['Is it too late to buy? I only have ¥30,000.', 'Should I go 100x on this? asking for a friend.', 'What is a stop loss? Can someone explain?', 'I just opened a long, was that dumb?', 'My friend says to buy everything. Is that how this works?'],
    insider: ['Hearing the same thing from a desk friend. Not saying more.', 'Look at the volume before the post. Someone knew.', 'No comment. But I would not be short here.', 'Positions were built last week. That is all I will say.', 'Funny how the move started before the headline.'],
    scammer: ['DM me, my signals made 400% this week!', 'Join my private group, only 3 spots left, guaranteed profits.', 'I can double your deposit, trusted since 2019, check my screenshots.', 'Send 0.1 and get 1 back, giveaway ends tonight.', 'Real traders use my bot. Link in bio.'],
    veteran: ['Size small, use a stop, let it play out.', 'The news is rarely the move. The positioning is.', 'Fade the first reaction, trade the second.', 'Do not trade a headline you cannot verify.', 'Boring plan, boring profits. Works for me.'],
  };
  const AFTER = {
    true: { bull: 'Called it. Easy money.', bear: 'Okay, I was wrong. Closing my short.', skeptic: 'Fair, it was real. Credit where it is due.', newbie: 'I bought late and I am up a bit! Or down? Confused.', insider: 'I said nothing. Told you.', scammer: 'See, I was right! Join my group now!', veteran: 'Good. Now manage the position.' },
    false: { bull: 'Ouch. That was fake.', bear: 'Called it. Fade the hype.', skeptic: 'Told you: no source, no trade.', newbie: 'I lost ¥12,000 on this. Lesson learned.', insider: 'Some stories are planted. Be careful.', scammer: 'Still join my group, I never lie!', veteran: 'Classic. Rumours sell, the news is the exit.' },
    none: { bull: 'Nothing happened. Still bullish.', bear: 'The market just shrugged.', skeptic: 'As expected, nothing came of it.', newbie: 'So... did I miss something?', insider: 'Not every story is a trade.', scammer: 'Sold out of spots, sorry!', veteran: 'Most stories are noise. Most.' },
  };
  const BANK = {
    rumour: { up: [['Sources say a big fund has quietly built a large long position in {c}', 'Desk chatter says a large buyer has been quietly accumulating.'], ['Whisper: a surprise good-news announcement for {c} is coming before the open', 'Nobody has confirmed it, but traders are positioning.'], ['Desk chatter: a central bank may be buying {c} this week', 'Unconfirmed reports from two trading desks.']], dn: [['Unconfirmed: a large holder is preparing to dump {c}', 'A thread says a big holder has been moving funds.'], ['Whisper that a bank is about to cut its {c} forecast sharply', 'The note has not been published yet.'], ['Desk chatter: {c} may be hit by a surprise announcement', 'No official comment so far.']] },
    conspiracy: { dn: [['Is a secret group of banks rigging {c}? A viral thread says yes', 'No documents have been published. Several traders note the same pattern appears on random charts.'], ['"They" are pushing {c} down to shake out small traders, says a popular video', 'The video shows two charts and no sources.'], ['Leaked "memo" claims central banks coordinate {c} moves (unverified)', 'The file has no author or date. Experts are unconvinced.'], ['Whales manipulate {c} every Sunday night, claims a viral post', 'Thin weekend trading does exaggerate moves, but that is not a conspiracy.'], ['The {c} chart "proves" prices are scripted before big news', 'Pattern-hunting on charts finds patterns everywhere.']] },
    bullrun: { real: [['{c} breaks out as buyers pile in on strong fundamentals', 'Analysts call it a trend, not a spike. Volume is rising with price.'], ['Strong data and rate hopes lift {c} for a third day', 'Buying is broad, not just a few big orders.']], fake: [['Social media buzz sends {c} soaring. Is the rally real?', 'Look at who is buying: mostly brand-new accounts.'], ['Influencers "guarantee" {c} will double. Volume is thin', 'Several promoters disclosed holdings only in small print.']] },
    bearrun: { real: [['{c} slides as the economy cools', 'Selling is broad and steady, with rising volume.'], ['Selling accelerates in {c} after weak data', 'Several banks cut their forecasts overnight.']], fake: [['Viral post spreads fear about {c}: "it is over"', 'The post links to no evidence, but thousands have shared it.'], ['Panic over a fake screenshot sends {c} lower', 'The screenshot was edited. Official sources deny it.']] },
    fomo: { up: [['Everyone is buying {c}! Is it too late?', 'Your feed, your friends and your barber all have an opinion.'], ['{c} is up again. Friends keep texting me to buy', 'The longer the rise lasts, the louder the crowd gets.'], ['Missing out on {c}? Millions are already in', 'Crowds usually arrive after the move is well underway.'], ['Chart only goes up: why you must buy {c} now', 'Urgency is a sales technique, not an analysis.']] },
    scam: { x: [['Fake giveaway promises to double any {c} you send', 'The account is an impersonator. Real giveaways never ask you to send money first.'], ['"Guaranteed signal group" charges ¥5,000 a month and shows only wins', 'Screenshots are easy to fake and losers are never shown.'], ['Fake trading app steals logins from {c} traders', 'It copies the real app and asks for your seed phrase.'], ['Impersonator says a celebrity backs {c}. It is not him', 'The account was created last week and has bought followers.'], ['"Recover your lost funds" services are a second scam, warns regulator', 'People who were scammed are targeted again.']] },
  };
  const valueOf = (s, c) => c in s.c ? s.c[c] : s.v[c];
  const nameOf = c => INS[c] ? INS[c].name : CNAME[c] || c;
  const pairOf = c => INS[c] ? c : (Object.keys(INS).find(k => INS[k].kind === 'fx' && (INS[k].b === c || INS[k].q === c)) || 'EUR/USD');
  const fill = (t, c) => t.replace(/\{c\}/g, nameOf(c)).replace(/\{m\}/g, nameOf(c));
  function thread(s, st, truth) {                      // the discussion under a story: some comments appear over time, the rest after it resolves
    const out = [], us = s.users || [], n = 4 + Math.floor(rnd() * 4), cat = st.cat, past = pick(PAST[cat] || PAST.news);
    const lean = cat === 'scam' ? ['skeptic', 'veteran', 'scammer', 'newbie'] : cat === 'fomo' ? ['newbie', 'bull', 'bull', 'scammer', 'veteran'] : cat === 'rumour' ? ['insider', 'skeptic', 'bull', 'bear', 'newbie'] : cat === 'conspiracy' ? ['skeptic', 'bear', 'newbie', 'veteran', 'insider'] : null;
    const who = k => { const m = us.map((u, i) => [u, i]).filter(([u]) => u.k === k); return m.length ? pick(m)[1] : Math.floor(rnd() * us.length); };
    const stance = k => k === 'bull' || k === 'scammer' || k === 'newbie' ? 1 : k === 'bear' ? -1 : k === 'insider' ? (st.up ? 1 : -1) : 0;
    for (let i = 0; i < n && us.length; i++) {
      const k = lean && rnd() < 0.7 ? pick(lean) : pick(us).k, ui = who(k), u = us[ui];
      let text = fill(pick(SAY[u.k]), st.c); if (rnd() < 0.35) text += ' ' + pick(REF).replace('{y}', past);
      out.push({ u: ui, t: st.t + 1 + Math.floor(rnd() * 40) + i * 3, x: text, l: Math.floor(rnd() ** 2 * 120), s: stance(u.k), re: i > 1 && rnd() < 0.3 ? Math.floor(rnd() * i) : null });
    }
    if (truth !== undefined) for (let i = 0; i < 3 && us.length; i++) { const ui = Math.floor(rnd() * us.length), u = us[ui]; out.push({ u: ui, t: -1, x: AFTER[truth === true ? 'true' : truth === false ? 'false' : 'none'][u.k], l: Math.floor(rnd() ** 2 * 80), s: stance(u.k), re: null, after: true }); }
    return out.sort((a, b) => (a.after ? 1 : 0) - (b.after ? 1 : 0) || a.t - b.t);
  }
  function addStory(s, st, ev) {
    st.id = s.sid = (s.sid || 0) + 1; st.p0 = valueOf(s, st.c); st.plan = (st.plan || []).sort((a, b) => a.t - b.t);
    s.stories.unshift(st);
    const keepN = s.stories.filter(x => x.cat === 'news'); if (keepN.length > 12) s.stories.splice(s.stories.indexOf(keepN[keepN.length - 1]), 1);
    if (s.stories.length > 40) s.stories.length = 40;
    ev.push({ k: 'story', id: st.id, st: 'new' });
  }
  function storyNews(s, n, cat, ev, o) {               // a headline the engine already published also becomes a story with a thread
    if (!s.stories) s.stories = []; o = o || {};
    const st = { t: s.t, cat, c: n.c || 'USD', up: !!n.up, head: n.text, body: n.src ? 'Reported by ' + n.src + '.' : '', src: n.src || 'Newswire', st: o.live ? 'live' : 'done', out: o.out || 'REAL NEWS', tone: o.tone || (n.up ? 'up' : 'dn'), note: o.note || '', truth: o.live ? undefined : true, alt: o.alt || null };
    st.plan = o.live ? [] : [{ t: s.t + HOUR * 6, measure: true }]; st.thread = thread(s, st, o.live ? undefined : true);
    addStory(s, st, ev); return st;
  }
  function newStory(s, ev) {
    const th = theme(s), W = { rumour: 3, conspiracy: 1.5, bullrun: 2, bearrun: 2, fomo: 2, scam: 1.5 };
    if (th) for (const k in th.w) W[k] *= th.w[k];
    let x = rnd() * Object.values(W).reduce((a, b) => a + b, 0), cat = 'rumour'; for (const [k, w] of Object.entries(W)) { if ((x -= w) < 0) { cat = k; break; } }
    const cryptoish = ['fomo', 'scam', 'conspiracy'].includes(cat) ? 0.6 : 0.3, coins = [...COINS.map(c => c.id), ...s.alts.map(a => a.id)];
    const c = rnd() < cryptoish && coins.length ? (s.alts.length && rnd() < 0.4 ? pick(s.alts).id : pick(coins)) : pick(CCY), coin = c in s.c, sz = coin ? between(0.03, 0.08) : between(0.005, 0.012), h = HOUR;
    const up = cat === 'bullrun' || cat === 'fomo' ? true : cat === 'bearrun' ? false : cat === 'conspiracy' ? rnd() < 0.4 : rnd() < 0.5, dir = up ? 1 : -1;
    const mv = (t, x) => ({ t: s.t + Math.round(t * h), mv: [[c, +(x).toFixed(4)]] });
    const st = { t: s.t, cat, c, alt: s.alts.some(a => a.id === c) ? c : null, up, src: pick(['Trader chat', 'Forum thread', 'Telegram group', 'Anonymous post', 'Social media', 'Desk whisper']), st: 'live', plan: [], truth: undefined };
    let pickB, truth;
    if (cat === 'rumour') { pickB = pick(BANK.rumour[up ? 'up' : 'dn']); truth = rnd() < 0.5; const moves = rnd() < 0.7; if (moves) st.plan.push(mv(0, dir * sz * 0.5));
      st.plan.push(Object.assign(mv(between(10, 30), truth ? dir * sz * 1.2 : moves ? -dir * sz * 0.7 : 0), { out: truth ? 'TRUE' : 'FALSE', tone: truth ? 'up' : 'dn', note: truth ? 'The rumour about ' + nameOf(c) + ' turned out to be right.' : 'The rumour about ' + nameOf(c) + ' was false and the move reversed.' })); }
    else if (cat === 'conspiracy') { pickB = pick(BANK.conspiracy.dn); truth = rnd() < 0.35 ? false : null; if (rnd() < 0.25) st.plan.push(mv(0, -sz * 0.4));
      st.plan.push(Object.assign(mv(between(24, 60), 0), { out: truth === false ? 'DEBUNKED' : 'NO PROOF', tone: '0', note: truth === false ? 'The claims about ' + nameOf(c) + ' were debunked. Pattern-hunting on charts finds patterns everywhere.' : 'No evidence ever appeared, and prices carried on as before.' })); }
    else if (cat === 'bullrun' || cat === 'bearrun') { const fake = rnd() < 0.5, key = fake ? 'fake' : 'real'; pickB = pick(BANK[cat][key]); truth = !fake; st.plan.push(mv(0, dir * sz * 0.8));
      if (fake) st.plan.push(Object.assign(mv(between(14, 36), -dir * sz * 1.3), { out: up ? 'FAKE PUMP' : 'FAKE FEAR', tone: 'dn', note: up ? 'The pump faded: thin volume and fake hype.' : 'The scare was false and the price recovered.' }));
      else { st.plan.push(mv(between(6, 14), dir * sz * 0.8)); st.plan.push(Object.assign(mv(between(18, 40), 0), { out: up ? 'REAL RALLY' : 'REAL SELL-OFF', tone: up ? 'up' : 'dn', note: 'The move was backed by real buying and selling.' })); } }
    else if (cat === 'fomo') { pickB = pick(BANK.fomo.up); const trap = rnd() < 0.65; truth = !trap; st.plan.push(mv(0, sz * 0.6));
      st.plan.push(Object.assign(mv(between(12, 32), trap ? -sz * 1.1 : sz * 0.5), { out: trap ? 'TRAP' : 'RAN ON', tone: trap ? 'dn' : 'up', note: trap ? 'Late buyers were trapped near the top.' : 'It ran on, but joining late was luck, not skill.' })); }
    else { pickB = pick(BANK.scam.x); truth = false; if (coin && rnd() < 0.2) st.plan.push(mv(0, -sz * 0.4));
      st.plan.push(Object.assign(mv(between(20, 50), 0), { out: 'SCAM', tone: 'dn', note: 'Reported as a scam. Scams rarely move prices but they empty accounts.' })); }
    st.head = fill(pickB[0], c); st.body = fill(pickB[1], c); st.truth = truth; st.thread = thread(s, st, truth === null ? undefined : truth);
    addStory(s, st, ev); return st;
  }
  // Exchange hacks happen every few days in the open market. Names are made up. Real hack: a whisper of odd outflows, then the theft, then the exchange
  // promises to cover users. The coin the exchange held most falls hardest, the rest of crypto follows, the yen and franc firm, and part of it comes back.
  // False alarm: social media claims a hack, the price dips, the exchange proves its reserves and the dip reverses.
  const EXCH = ['Orbitex', 'Kitebase', 'Zenmarket', 'Lumenx', 'Pepperdex', 'Halvex', 'Mochibit', 'Brightport'];
  function newHack(s, ev) {
    const coins = COINS.map(c => c.id), real = rnd() < 0.6, x = pick(EXCH), hit = pick(coins), h = HOUR, r = between;
    const at = t => s.t + Math.round(t * h), mv = (c, v) => [c, +v.toFixed(4)], rest = coins.filter(c => c !== hit), plan = [], alts = s.alts.map(a => a.id);
    const st = { t: s.t, cat: real ? 'news' : 'rumour', c: hit, alt: null, up: false, src: real ? 'The Block' : 'Social media', st: 'live', plan, truth: real, arc: true };
    if (real) {
      const big = r(0.06, 0.11), back = r(0.4, 0.55), t1 = r(0.7, 1.3), t2 = t1 + r(4, 8), hits = [mv(hit, -big), ...rest.map(c => mv(c, -big * r(0.2, 0.4))), ...alts.map(c => mv(c, -big * r(0.8, 1.6))), mv('JPY', 0.004), mv('CHF', 0.003)];
      st.head = x + ' exchange hacked: hackers drain its wallets'; st.body = 'Withdrawals at ' + x + ' are paused after an attack. ' + nameOf(hit) + ' was the coin most affected.';
      plan.push({ t: at(0), text: 'Traders notice odd ' + nameOf(hit) + ' outflows from the ' + x + ' exchange', k: 'leak', src: 'On-chain sleuths', c: hit, up: false, mv: [mv(hit, -0.012)] });
      plan.push({ t: at(t1), text: x + ' exchange hacked: hot wallets drained, withdrawals paused', src: 'The Block', c: hit, up: false, mv: hits, m2: hits.map(q => [q[0], 40]) });
      plan.push({ t: at(t1 + 0.6), text: 'Stolen ' + nameOf(hit) + ' starts moving through mixers, on-chain data shows', k: 'late', src: 'On-chain sleuths', c: hit, up: false });
      plan.push({ t: at(t2), text: x + ' says it will cover customer losses from its reserves and reopen withdrawals', src: 'Bloomberg', c: hit, up: true, mv: [mv(hit, big * back), ...rest.map(c => mv(c, big * back * 0.3)), mv('JPY', -0.002), mv('CHF', -0.0015)], out: 'REAL HACK', tone: 'dn', note: 'The hack was real. ' + nameOf(hit) + ' fell hard, other coins fell with it and safe-haven currencies firmed, then part of the move reversed when the exchange promised to repay.' });
    } else {
      const dip = r(0.025, 0.045), t1 = r(0.5, 1), t2 = t1 + r(2, 4);
      st.head = 'Posts claim ' + x + ' exchange has been hacked'; st.body = 'Screenshots spread on social media. The exchange has not yet commented.';
      plan.push({ t: at(0), text: 'Posts claim the ' + x + ' exchange has been hacked. Screenshots spread', k: 'leak', src: 'Social media', c: hit, up: false, mv: [mv(hit, -dip * 0.5)] });
      plan.push({ t: at(t1), text: x + ' exchange: withdrawals look slow, users panic', src: 'Social media', c: hit, up: false, k: 'wire', mv: [mv(hit, -dip), ...rest.map(c => mv(c, -dip * 0.5))] });
      plan.push({ t: at(t2), text: x + ' says it was a false alarm: a maintenance delay, and publishes proof its funds are safe', src: 'Reuters', c: hit, up: true, mv: [mv(hit, dip * 1.5), ...rest.map(c => mv(c, dip * 0.7))], out: 'FALSE ALARM', tone: 'up', note: 'No hack happened. The scare was a slow withdrawal and panic posts, and the price recovered.' });
    }
    st.arc = true; st.thread = thread(s, st, real ? true : false); addStory(s, st, ev); return st;
  }
  function runStories(s, ev) {
    for (const st of s.stories || []) {
      while (st.plan.length && st.plan[0].t <= s.t) {
        const e = st.plan.shift();
        if (e.mv) for (const [c, x] of e.mv) { if (!(c in s.c) && !(c in s.v)) continue; const j = x * 0.3; bump(s, c, j); s.shocks.push({ c, rem: x - j }); s.hot[c] = s.t + 8; }
        if (e.text) { if (e.m2) for (const [c, x, hot] of e.m2) s.hot[c] = s.t + (hot || 20); pushNews(s, { t: s.t, c: e.c || st.c, up: !!e.up, text: e.text, src: e.src, kind: e.k, wire: !!e.k, big: !e.k }, ev); }
        if (e.out) { st.st = 'done'; st.out = e.out; st.tone = e.tone; st.note = e.note; }
        if (e.measure || e.out) { const v = valueOf(s, st.c); if (v && st.p0) st.moved = +((v / st.p0 - 1) * 100).toFixed(2); }
        if (e.out && st.arc) ev.push({ k: 'story', id: st.id, st: 'done' });
        if (e.out && !st.arc) { pushNews(s, { t: s.t, c: st.c, up: st.tone !== 'dn', text: 'Fact check: ' + e.note, src: 'Fact check', kind: 'late', wire: true }, ev); ev.push({ k: 'story', id: st.id, st: 'done' }); }
      }
    }
  }
  function resolveAlt(s, a) {                          // when a made-up coin's story ends, settle the stories told about it
    const bad = a.arch === 'rug' || a.arch === 'ponzi';
    for (const st of s.stories) if (st.alt === a.id && st.st === 'live') { st.st = 'done'; st.out = st.cat === 'scam' ? 'SCAM' : bad ? 'FAKE PUMP' : a.arch === 'sleeper' || a.arch === 'moon' || a.arch === 'l1' ? 'RAN ITS COURSE' : 'HYPE, THEN HURT'; st.tone = bad || a.arch === 'hack' || a.arch === 'fall' ? 'dn' : '0'; st.note = POST[a.arch]; const v = valueOf(s, st.c); if (v && st.p0) st.moved = +((v / st.p0 - 1) * 100).toFixed(2); }
  }
  const fresh = (s, c, up) => NEWS[c][up ? 0 : 1].filter(h => !s.news.slice(0, 12).some(n => n.text === h));

  const addFee = (s, a, x) => { if (!(x > 0)) return; s.fees = (s.fees || 0) + x; (s.fw = s.fw || {})[a] = (s.fw[a] || 0) + x; const d = clock(s).day; (s.fd = s.fd || {})[d] = (s.fd[d] || 0) + x; for (const k of Object.keys(s.fd)) if (k < d - 29) delete s.fd[k]; };
  function settle(s, ev) {
    for (const o of [...s.orders]) {
      if (halted(s, o.id)) continue;
      const q = quote(s, o.id), px = o.dir > 0 ? q.ask : q.bid;
      if (o.above ? px >= o.at : px <= o.at) {
        s.orders = s.orders.filter(x => x !== o);
        const r = open(s, o.id, o.dir, o.units, o.sl, o.tp, o.lev);
        ev.push(r.error ? { k: 'cancel', o, why: r.error } : { k: 'fill', p: r.pos });
      }
    }
    for (const p of [...s.pos]) {
      if (p.kind === 'op') { if (p.exp <= s.t) ev.push({ k: 'close', h: close(s, p.n, 1, 'Expired', ev) }); continue; }
      const px = exitPx(s, p);
      if (p.sl && p.dir * (px - p.sl) <= 0) ev.push({ k: 'close', h: close(s, p.n, 1, 'Stop loss', ev) });     // fills at the gapped price, as in real life
      else if (p.tp && p.dir * (px - p.tp) >= 0) ev.push({ k: 'close', h: close(s, p.n, 1, 'Take profit', ev) });
    }
    for (const a of ['fx', 'cx', 'st']) {
      while (s.pos.some(p => p.a === a) && account(s, a).level < STOP_OUT) {
        const worst = s.pos.filter(p => p.a === a).reduce((x, y) => (pnl(s, y) < pnl(s, x) ? y : x));
        ev.push({ k: 'margin', h: close(s, worst.n, 1, 'Margin call', ev) });
        s.busted = true;
      }
      if (s.w[a].bal < 0) s.w[a].bal = 0;
    }
    if (!s.pos.length && !s.bust && !s.rpg && WALLETS.every(([a]) => s.w[a].bal < 3000)) { s.orders = []; s.bust = true; s.end = ending(s); ev.push({ k: 'bust', end: s.end }); }
  }
  // A live tick: once a second the open market moves a little, like an exchange feed. The random drift of the last full tick (2.5 game minutes = LIVE real seconds)
  // is paid out smoothly over those seconds, plus a little noise; orders, stops and margin calls are checked every time.
  const LIVE = 150, MICRO = 0.041;
  function micro(s) {
    const ev = []; if (s.sc && !s.sc.done) return ev;
    if (!s.dr) s.dr = {};
    const sm = SESS[Math.floor((s.t % DAY) / HOUR)], left = Math.max(1, s.left || 1); s.left = left - 1;
    const dollar = gauss() * FXV * 0.6 * sm * MICRO, market = gauss() * MK * MICRO;
    for (const c of CCY) {
      if (c === 'USD') continue;
      const d = (s.dr[c] || 0) / left; s.dr[c] = (s.dr[c] || 0) - d;
      s.v[c] *= Math.exp(d + gauss() * FXV * 0.8 * sm * MICRO + dollar);
    }
    for (const k of COINS) { const d = (s.dr[k.id] || 0) / left; s.dr[k.id] = (s.dr[k.id] || 0) - d; s.c[k.id] *= Math.exp(d + k.beta * market + gauss() * k.idio * MICRO); }
    { const sm = gauss() * MKS * MICRO; for (const k of STOCKS) { const d = (s.dr[k.id] || 0) / left; s.dr[k.id] = (s.dr[k.id] || 0) - d; s.c[k.id] *= Math.exp(d + k.beta * sm + gauss() * k.idio * MICRO); } }
    for (const a of s.alts || []) if (s.c[a.id] > 0) s.c[a.id] *= Math.exp(gauss() * 0.0008);
    for (const id in INS) { const ca = s.candles[id]; if (!ca || !ca.length) continue; const m = +mid(s, id).toPrecision(7), k = ca[ca.length - 1]; k[2] = Math.max(k[2], m); k[3] = Math.min(k[3], m); k[4] = m; }
    settle(s, ev);
    return ev;
  }

  function step(s, quiet) {
    const ev = [], sc = s.sc, scripted = sc && !sc.done, random = !sc || sc.done;
    if (!s.alts || s.alts.map(a => a.id).join() !== altSig || !(STOCKS[0].id in s.c)) restore(s);
    if (!s.stories) s.stories = []; if (!s.users || !s.users.length) s.users = makeUsers(theme(s));
    if (random && !s.theme) { const th = pick(THEMES); s.theme = th.id; s.themeEnd = s.t + Math.round(DAY * between(12, 24)); s.nextStory = s.t + Math.round(HOUR * between(2, 5)); }
    s.t++;
    if (random) {
      while (s.cal.length && s.cal[0].t <= s.t) {
        const e = s.cal.shift(), up = rnd() < 0.5;
        shock(s, e.c, (up ? 1 : -1) * between(0.007, 0.014), PLACE[e.c] + ' ' + e.name + ': ' + (up ? e.up : e.down), ev);
      }
      while (s.cal.length < 3) schedule(s, s.cal.length ? s.cal[s.cal.length - 1].t : s.t);
      if (s.t >= s.nextNews) {
        const c = pick(CCY), up = rnd() < 0.5, f = fresh(s, c, up);
        if (f.length) shock(s, c, (up ? 1 : -1) * between(0.003, 0.009), pick(f), ev);
        s.nextNews = s.t + Math.round(between(60, 130));
      }
      if (!(s.nextSNews > 0)) s.nextSNews = s.t + Math.round(between(30, 90));
      if (s.t >= s.nextSNews) {
        const c = rnd() < 0.2 ? 'STOCKS' : pick(STOCKS).id, up = rnd() < 0.5, f = fresh(s, c, up), sz = c === 'SPX' ? [0.003, 0.009] : c === 'GOLD' ? [0.005, 0.015] : c === 'STOCKS' ? [0.003, 0.009] : [0.01, 0.035];
        if (f.length) shock(s, c, (up ? 1 : -1) * between(sz[0], sz[1]), pick(f), ev);
        s.nextSNews = s.t + Math.round(between(55, 130));
      }
      if (s.t >= s.nextCNews) {
        const c = rnd() < 0.3 ? 'CRYPTO' : pick(COINS).id, up = rnd() < 0.5, f = fresh(s, c, up);
        if (f.length) shock(s, c, (up ? 1 : -1) * between(0.012, 0.045), pick(f), ev);
        s.nextCNews = s.t + Math.round(between(45, 110));
      }
    }
    if (scripted && !quiet) while (sc.i < sc.events.length && sc.t0 + sc.events[sc.i].h * HOUR <= s.t) runEvent(s, sc.events[sc.i++], ev);
    if (scripted && !quiet && sc.wire) while (sc.w < sc.wire.length && sc.t0 + sc.wire[sc.w].h * HOUR <= s.t) runWire(s, sc.wire[sc.w++], ev);
    if (s.live) { if (!s.dr) s.dr = {}; s.left = LIVE; }
    const sm = SESS[Math.floor((s.t % DAY) / HOUR)], dollar = gauss() * FXV * 0.6 * sm, pull = sc ? 0 : 1;
    for (const c of CCY) {
      if (c === 'USD') continue;
      const x = gauss() * FXV * 0.8 * sm * (s.hot[c] > s.t ? 1.8 : 1) * (s.vm[c] == null ? 1 : s.vm[c]) + dollar * (s.vm[c] == null ? 1 : Math.max(s.vm[c], 0.3)) + pull * Math.log(BASE[c] / s.v[c]) * 0.0006;
      if (s.live) s.dr[c] = (s.dr[c] || 0) + x; else s.v[c] *= Math.exp(x);
    }

    const smarket = gauss() * MKS * (s.hot.STOCKS > s.t ? 1.6 : 1);
    for (const k of STOCKS) {
      const x = k.beta * smarket + gauss() * k.idio * (s.hot[k.id] > s.t ? 1.6 : 1) + pull * Math.log(k.base / s.c[k.id]) * 0.0002;
      if (s.live) s.dr[k.id] = (s.dr[k.id] || 0) + x; else s.c[k.id] *= Math.exp(x);
    }
    const market = gauss() * MK * (s.hot.CRYPTO > s.t ? 1.6 : 1);
    for (const k of COINS) {
      const x = k.beta * market + gauss() * k.idio * (s.hot[k.id] > s.t ? 1.6 : 1) + pull * Math.log(k.base / s.c[k.id]) * 0.0002;
      if (s.live) s.dr[k.id] = (s.dr[k.id] || 0) + x; else s.c[k.id] *= Math.exp(x);
    }
    if (!quiet) runStories(s, ev);
    if (random && !quiet && s.theme) {
      const th = theme(s);
      if (th) { for (const c in th.drift) s.v[c] *= Math.exp(th.drift[c] * 0.000008); for (const k in s.c) if (INS[k] && INS[k].kind === 'cx') s.c[k] *= Math.exp((th.crypto || 0) * 0.00002); }
      if (s.t >= s.themeEnd) { const nt = pick(THEMES.filter(x => x.id !== s.theme)); s.theme = nt.id; s.themeEnd = s.t + Math.round(DAY * between(12, 24)); pushNews(s, { t: s.t, c: 'USD', up: true, text: 'The mood has shifted: ' + nt.name + '. ' + nt.blurb, src: 'Market mood', kind: 'wire', wire: true }, ev); }
      if (s.t >= s.nextStory) { newStory(s, ev); s.nextStory = s.t + Math.round(HOUR * between(5, 11) * (th && th.slow || 1)); }
    }
    if (random && !quiet) {
      s.halts = s.halts || {}; for (const id of Object.keys(s.halts)) if (s.halts[id].u <= s.t) { const q = id; delete s.halts[id]; pushNews(s, { t: s.t, c: q, up: true, text: q + ' trading has resumed', src: 'Exchange', kind: 'wire', wire: true }, ev); ev.push({ k: 'resume', id: q }); }
      if (!(s.nextHalt > 0)) s.nextHalt = s.t + Math.round(DAY * between(1.5, 4));
      if (s.t >= s.nextHalt) {
        s.nextHalt = s.t + Math.round(DAY * between(1.5, 4));
        const pool = Object.keys(INS).filter(i => !INS[i].alt && !s.halts[i]);
        if (pool.length && Object.keys(s.halts).length < 2) { const id = pick(pool), why = pick(HALTWHY), hrs = between(2, 7); s.halts[id] = { u: s.t + Math.round(hrs * HOUR), w: why };
          pushNews(s, { t: s.t, c: id, up: false, text: id + ' trading is suspended: ' + why, src: 'Exchange notice', kind: 'wire', wire: true }, ev); ev.push({ k: 'halt', id }); }
      }
    }
    if (random && !quiet) {
      if (!(s.nextHack > 0)) s.nextHack = s.t + Math.round(DAY * between(1.5, 4));
      if (s.t >= s.nextHack) { s.nextHack = s.t + Math.round(DAY * between(4, 9)); if (!(s.stories || []).some(q => q.arc && q.st === 'live')) newHack(s, ev); }
    }
    for (const a of s.alts) s.c[a.id] *= Math.exp(a.beta * market + gauss() * a.idio * (s.hot[a.id] > s.t ? 1.6 : 1));
    if (random && !quiet) {
      if (s.t >= s.nextAlt) { if (s.alts.length < ALTS_MAX) listAlt(s, ev); s.nextAlt = s.t + Math.round(DAY * between(3.5, 7)); }
      for (const a of s.alts.slice()) {
        while (a.plan.length && a.plan[0].t <= s.t) runAlt(s, a, a.plan.shift(), ev);
        if (!a.plan.length && !a.done) a.done = s.t;
        if (a.done && s.t > a.done + DAY * 4 && !s.pos.some(p => p.id === a.id) && !s.orders.some(o => o.id === a.id)) delist(s, a, ev);
      }
    }
    for (const h of s.shocks) {
      if (h.wait > 0) { h.wait--; continue; }
      const d = h.rem * 0.06; bump(s, h.c, d); h.rem -= d;
    }
    s.shocks = s.shocks.filter(h => Math.abs(h.rem) > 0.00005);
    if (s.v.USD !== 1) { const u = s.v.USD; for (const c of CCY) s.v[c] /= u; }

    const n = Math.floor((s.t - 1) / TPC), isNew = (s.t - 1) % TPC === 0;
    for (const id in INS) {
      const a = s.candles[id], m = +mid(s, id).toPrecision(7);
      if (isNew || !a.length) {
        const o = a.length ? a[a.length - 1][4] : m;
        a.push([n, o, Math.max(o, m), Math.min(o, m), m]);
        if (a.length > KEEP) a.shift();
      } else { const k = a[a.length - 1]; k[2] = Math.max(k[2], m); k[3] = Math.min(k[3], m); k[4] = m; }
    }
    if (quiet) return ev;

    if (scripted) {
      for (const id of sc.ins) { const m = mid(s, id); if (m < sc.lo[id]) sc.lo[id] = m; if (m > sc.hi[id]) sc.hi[id] = m; }
      if (s.t >= sc.t0 + sc.len * HOUR) { sc.done = true; sc.end = s.t; sc.worth = netWorth(s); ev.push({ k: 'scEnd' }); }
    }
    if (s.loans && s.loans.length) loans(s, ev);
    settle(s, ev);
    if (s.t % TPC === 0) { s.curve.push(Math.round(netWorth(s))); if (s.curve.length > 600) s.curve = s.curve.filter((_, i) => i % 2 === 0); }
    if (s.t % DAY === 0) { ev.push({ k: 'day', profit: s.today.profit, done: s.goal.done }); checkRank(s, ev); newGoal(s); }
    return ev;
  }

  // ---------- trading ----------
  function open(s, id, dir, units, slD, tpD, lev) {            // stop and target are distances in price units
    const i = INS[id];
    if (!allowed(s, id)) return { error: id + ' is not trading in this replay.' };
    if (halted(s, id)) return { error: haltMsg(s, id) };
    units = round(units, i.lot);
    if (!(units >= i.lot - 1e-12)) return { error: 'The smallest trade is ' + i.lot.toLocaleString('en-US') + ' ' + (i.kind === 'fx' ? 'units' : id) + '.' };
    lev = levOf(s, id, lev);
    if (units > maxUnits(s, id, lev) + 1e-12) return { error: 'Not enough free margin in the ' + WNAME[i.a] + ' wallet for that size at ' + lev + 'x.' };
    const q = quote(s, id), px = dir > 0 ? q.ask : q.bid, eq = account(s, i.a).equity;
    const pos = { n: s.id++, a: i.a, kind: i.kind, id, dir, units, px, t: s.t, cost: 0, lev, margin: marginFor(s, id, units, lev),
      sl: slD > 0 ? px - dir * slD : 0, tp: tpD > 0 ? px + dir * tpD : 0 };
    pos.hadSL = !!pos.sl; pos.sz = pos.margin / Math.max(1, eq);
    pos.fee0 = notional(s, id, units) * FEE[i.kind]; s.w[i.a].bal -= pos.fee0; addFee(s, i.a, pos.fee0);
    s.pos.push(pos);
    return { pos };
  }
  function place(s, id, dir, units, at, slD, tpD, lev) {
    const i = INS[id];
    if (!allowed(s, id)) return { error: id + ' is not trading in this replay.' };
    if (halted(s, id)) return { error: haltMsg(s, id) };
    if (!(units >= i.lot - 1e-12)) return { error: 'The smallest trade is ' + i.lot.toLocaleString('en-US') + '.' };
    if (!(at > 0)) return { error: 'Enter the price to trade at.' };
    if (Math.abs(at / mid(s, id) - 1) > 0.25) return { error: 'That price is too far from the market.' };
    if (s.orders.length >= 12) return { error: 'You already have 12 waiting orders.' };
    const q = quote(s, id);
    const order = { n: s.id++, a: i.a, id, dir, units: round(units, i.lot), at, above: at > (dir > 0 ? q.ask : q.bid), sl: slD, tp: tpD, lev: levOf(s, id, lev) };
    s.orders.push(order);
    return { order };
  }
  function buyOption(s, id, type, k, exp, n) {
    n = Math.floor(n);
    if (!allowed(s, id)) return { error: id + ' is not trading in this replay.' };
    if (INS[id].alt) return { error: 'Options are not offered on new listings.' };
    if (halted(s, id)) return { error: haltMsg(s, id) };
    if (!(n >= 1)) return { error: 'Buy at least one contract.' };
    if (exp <= s.t) return { error: 'That expiry has passed.' };
    if (s.pos.filter(p => p.kind === 'op').length >= 20) return { error: 'You already hold 20 option positions.' };
    const mult = multOf(s, id), q = optQuote(s, id, type, k, exp, mult), cost = q.ask * n, fee0 = cost * FEE.op;
    if (cost + fee0 > s.w.op.bal + 1e-9) return { error: 'Not enough cash in the options wallet (the exchange fee is ' + (FEE.op * 100).toFixed(1) + '% of the premium).' };
    const sz = cost / Math.max(1, s.w.op.bal);
    s.w.op.bal -= cost + fee0; addFee(s, 'op', fee0);
    const pos = { n: s.id++, a: 'op', kind: 'op', id, type, k, exp, mult, dir: 1, units: n, px: q.ask, t: s.t, cost, margin: 0, sz, fee0 };
    s.pos.push(pos);
    return { pos };
  }
  function award(s, k, ev) { if (!s.badges.includes(k)) { s.badges.push(k); ev.push({ k: 'badge', b: BADGES.find(b => b[0] === k) }); } }
  function checkRank(s, ev) {
    const w = netWorth(s);
    while (s.rank < RANKS.length - 1 && w >= RANKS[s.rank + 1].at) { s.rank++; ev.push({ k: 'rank', r: rank(s) }); }
    if (w >= 2 * (START.fx + START.cx + START.op + START.st)) award(s, 'double', ev);
    if (w >= 1e6) award(s, 'million', ev);
    if (w >= targetOf(s) && !s.won) { const st = s.stage || 0; s.won = true; award(s, st ? 'goal2' : 'goal', ev); ev.push({ k: 'win', stage: st }); }
    s.peak = Math.max(s.peak, w);
  }

  function close(s, n, part, why, ev) {
    const p = s.pos.find(x => x.n === n);
    if (!p) return null;
    const i = INS[p.id], op = p.kind === 'op';
    let units = p.units;
    if (part < 1) units = op ? Math.max(1, Math.round(p.units * part)) : Math.max(i.lot, round(p.units * part, i.lot));
    if (units >= p.units) units = p.units;
    const frac = units / p.units, w = s.w[p.a];
    let px, gain, mv, feeC = 0;
    if (op) {
      const per = why === 'Expired' ? intrinsic(s, p.id, p.type, p.k, p.mult) : optQuote(s, p.id, p.type, p.k, p.exp, p.mult).bid;
      const value = per * units, costPart = p.cost * frac;
      feeC = value * FEE.op; px = per; gain = value - costPart; w.bal += value - feeC; mv = costPart ? gain / costPart * 100 : 0; p.cost -= costPart;
    } else {
      px = exitPx(s, p);
      gain = p.dir * (px - p.px) * units * qv(s, p.id);
      feeC = notional(s, p.id, units) * FEE[p.kind]; w.bal += gain - feeC; mv = p.kind === 'fx' ? p.dir * (px - p.px) / i.pip : p.dir * (px / p.px - 1) * 100;
      p.margin *= 1 - frac;
    }
    const f0 = (p.fee0 || 0) * frac; p.fee0 = (p.fee0 || 0) - f0; addFee(s, p.a, feeC); gain -= feeC + f0;
    if (units >= p.units) s.pos = s.pos.filter(x => x !== p); else p.units -= units;
    const h = { a: p.a, id: p.id, kind: p.kind, dir: p.dir, units, px: p.px, out: px, gain, mv, why, t: s.t, t0: p.t, sl: !!p.hadSL, sz: p.sz || 0, type: p.type, k: p.k, fee: feeC + f0 };
    s.hist.unshift(h); s.hist.length = Math.min(s.hist.length, 200);

    const st = s.stats, d = s.today;
    st.n++; d.profit += gain; st.best = Math.max(st.best, gain); st.worst = Math.min(st.worst, gain);
    if (gain > 0) {
      st.wins++; st.gross += gain; st.streak++; d.wins++;
      if (p.kind === 'fx') d.pips = Math.max(d.pips, mv);
      if (!d.pairs.includes(p.id)) d.pairs.push(p.id);
      if (p.kind === 'fx' && !st.pairs.includes(p.id)) st.pairs.push(p.id);
      award(s, 'first', ev);
      if (p.dir < 0) award(s, 'short', ev);
      if (p.kind === 'fx' && mv >= 100) award(s, 'pips', ev);
      if (st.streak >= 5) award(s, 'streak', ev);
      if (st.pairs.length === FX.length) award(s, 'tour', ev);
      if (p.kind === 'cx') award(s, 'coin', ev);
      if (op) { award(s, 'option', ev); if (why === 'Expired') award(s, 'expire', ev); }
      if (s.busted) award(s, 'margin', ev);
    } else { st.loss -= gain; st.streak = 0; }
    if (!s.goal.done && goalAt(s) >= s.goal.n) {
      s.goal.done = true;
      const bonus = Math.max(1000, Math.round(netWorth(s) * 0.01 / 100) * 100);
      s.w.fx.bal += bonus; ev.push({ k: 'goal', bonus });
    }
    checkRank(s, ev);
    return h;
  }
  function setStops(s, n, slD, tpD) {
    const p = s.pos.find(x => x.n === n);
    if (!p || p.kind === 'op') return { error: 'That trade is not open.' };
    const px = exitPx(s, p), sl = slD > 0 ? p.px - p.dir * slD : 0, tp = tpD > 0 ? p.px + p.dir * tpD : 0;
    if (sl && p.dir * (px - sl) <= 0) return { error: 'The stop loss must be on the losing side of the price.' };
    if (tp && p.dir * (tp - px) <= 0) return { error: 'The take profit must be on the winning side of the price.' };
    p.sl = sl; p.tp = tp; if (sl) p.hadSL = true;
    return {};
  }
  function transfer(s, from, to, amt) {
    if (from === to) return { error: 'Pick two different wallets.' };
    amt = Math.floor(amt);
    if (!(amt >= 100)) return { error: 'Enter at least ¥100.' };
    const free = account(s, from).free;
    if (amt > free + 1e-9) return { error: 'Only ¥' + Math.floor(free).toLocaleString('en-US') + ' is free in that wallet.' };
    s.w[from].bal -= amt; s.w[to].bal += amt;
    return {};
  }
  function lesson(s, id, score, total) {                  // pass mark 60%; the first pass pays a bonus
    const old = s.lessons[id], passed = score / total >= 0.6, first = passed && !(old && old.passed), ev = [];
    s.lessons[id] = { score: Math.max(old ? old.score : 0, score), total, passed: passed || !!(old && old.passed) };
    if (first) { s.w.fx.bal += LESSON_BONUS; if (Object.values(s.lessons).filter(l => l.passed).length >= 5) award(s, 'scholar', ev); }
    return { bonus: first ? LESSON_BONUS : 0, passed, ev };
  }
  // what happened in a replay: how far each market moved, and how you did against it
  function report(s) {
    const sc = s.sc; if (!sc) return null;
    const start = Object.values(START).reduce((x, y) => x + y), now = sc.done && sc.worth != null ? sc.worth : netWorth(s);
    return { start, now, pct: (now / start - 1) * 100,
      moves: sc.ins.map(id => { const p0 = sc.p0[id], p1 = mid(s, id);
        return { id, to: (p1 / p0 - 1) * 100, lo: (sc.lo[id] / p0 - 1) * 100, hi: (sc.hi[id] / p0 - 1) * 100 }; }) };
  }

  // ---------- loans ----------
  // Loan time runs fast: one loan day is one game hour (one real hour), a week is 7 of them, a month 30. Payments come out of your wallets by themselves.
  const LDAY = HOUR, PER = { d: LDAY, w: 7 * LDAY, m: 30 * LDAY }, MINLOAN = 5000, MAXLOANS = 6;
  const LENDERS = Loans.LENDERS, lender = id => LENDERS.find(l => l.id === id);
  const payoffCost = l => (l.status === 'default' ? l.bal : l.pre === 'full' && !l.io ? Math.max(l.bal, l.pay * Math.max(0, l.left)) : l.bal);   // flat-rate lenders want every remaining payment even if you pay early
  function pull(s, amt, first) {                                                // take cash from free (not margin) money, the chosen wallet first
    let got = 0; const order = [first, ...WALLETS.map(w => w[0])].filter((a, i, r) => a && s.w[a] && r.indexOf(a) === i);
    for (const a of order) { if (got >= amt - 1e-9) break; const x = Math.min(account(s, a).free, amt - got); if (x > 0) { s.w[a].bal -= x; got += x; } }
    return got;
  }
  const freeCash = s => WALLETS.reduce((x, [a]) => x + account(s, a).free, 0);
  const spend = (s, amt, first) => pull(s, amt, first), earn = (s, amt, a) => { a = a && s.w[a] ? a : 'fx'; s.w[a].bal += amt; return amt; };   // Story mode: pay for living costs, receive wages
  function offer(s, L) {
    if (s.sc) return { ok: false, max: 0, why: 'Loans are only in the open market, not in historic replays.' };
    const gross = netWorth(s), owed = debt(s), ls = s.loans || [];
    if (ls.length >= MAXLOANS) return { ok: false, max: 0, why: 'You already have ' + MAXLOANS + ' loans open. Pay one off first.' };
    if (L.kind === 'bank') {
      if (s.credit) return { ok: false, max: 0, why: 'They turned you down: you defaulted on a loan before, and banks remember.' };
      if (ls.some(l => l.late || l.status === 'default')) return { ok: false, max: 0, why: 'They will not lend while you have a late or defaulted loan.' };
    }
    if (gross < L.min) return { ok: false, max: 0, why: 'You need a net worth of at least ¥' + L.min.toLocaleString('en-US') + ' (you have ¥' + Math.max(0, Math.round(gross)).toLocaleString('en-US') + ').' };
    let max = L.kind === 'shark' ? Math.max(50000, gross * L.cap) - owed : gross * L.cap - owed;   // sharks lend to the desperate: at least ¥50,000 whatever your record
    max = Math.floor(max / 1000) * 1000;
    if (max < MINLOAN) return { ok: false, max: 0, why: 'You have used up what they will lend you (' + Math.round(L.cap * 100) + '% of your net worth, in total).' };
    return { ok: true, max: Math.min(max, 5e6) };
  }
  function borrow(s, lid, amount, freq, n, wallet) {
    const L = lender(lid); if (!L) return { error: 'Unknown lender.' };
    const o = offer(s, L); if (!o.ok) return { error: o.why };
    amount = Math.floor(amount);
    if (!L.freqs.includes(freq)) return { error: L.name + ' does not offer that payment schedule.' };
    if (!L.ns[freq].includes(n)) return { error: 'Pick one of the loan lengths on offer.' };
    if (!(amount >= MINLOAN)) return { error: 'The smallest loan is ¥' + MINLOAN.toLocaleString('en-US') + '.' };
    if (amount > o.max) return { error: 'The most ' + L.name + ' will lend you right now is ¥' + o.max.toLocaleString('en-US') + '.' };
    if (!s.w[wallet]) wallet = 'fx';
    const c = Loans.offerCalc(L, freq, n, amount), io = L.mode === 'io';
    if (!s.loans) s.loans = []; if (!s.lh) s.lh = [];
    s.lid = (s.lid || 0) + 1;
    const l = { id: s.lid, lid: L.id, name: L.name, kind: L.kind, freq, per: PER[freq], n, left: n, p: amount, got: c.got, fee: c.feeAmt, pay: c.pay, r: c.r, bal: amount, next: s.t + PER[freq], t0: s.t,
      paid: 0, missed: 0, late: 0, ip: 0, tot: 0, pen: 0, status: 'open', io, lf: L.late, miss: L.miss, pre: L.pre, wl: wallet, mode: L.mode,
      real: io ? c.r * Loans.PPY[freq] : c.ear, post: Loans.posted(L, freq) };
    s.w[wallet].bal += c.got; s.loans.push(l);
    return { loan: l };
  }
  function finish(s, l, ev, how) {
    s.loans = s.loans.filter(x => x !== l);
    (s.lh = s.lh || []).unshift({ name: l.name, kind: l.kind, p: l.p, tot: Math.round(l.tot), ip: Math.round(l.ip), pen: Math.round(l.pen), fee: Math.round(l.fee), how, t: s.t }); if (s.lh.length > 30) s.lh.length = 30;
    if (how === 'paid') { award(s, 'debtfree', ev); if (l.kind === 'shark') award(s, 'sharkfree', ev); }
    ev.push({ k: 'loandone', l, how });
  }
  function repay(s, id, amt) {                                                  // amt: a number of yen, or 'all'
    const l = (s.loans || []).find(x => x.id === id); if (!l) return { error: 'That loan is already closed.' };
    const full = amt === 'all' || amt >= payoffCost(l) - 0.5, cost = payoffCost(l); amt = full ? cost : Math.floor(amt);
    if (!full) {
      if (l.status === 'default') { /* collectors take any amount */ }
      else if (l.pre === 'full' && !l.io) return { error: l.name + ' only takes the whole remaining ¥' + Math.round(cost).toLocaleString('en-US') + ' at once, which is every remaining payment, interest included.' };
      if (!(amt >= 100)) return { error: 'Enter at least ¥100.' };
    }
    const have = freeCash(s); if (amt > have + 1e-9) return { error: 'You only have ¥' + Math.floor(have).toLocaleString('en-US') + ' free to repay with (money tied up as margin does not count).' };
    const took = pull(s, amt, l.wl), ev = [];
    l.tot += took;
    if (full) { l.ip += Math.max(0, took - l.bal); l.bal = 0; finish(s, l, ev, 'paid'); return { paid: took, done: true, ev }; }
    l.bal = Math.max(0, l.bal - took);
    if (!l.io && l.status !== 'default' && l.left > 0) l.pay = Loans.amortPay(l.bal, l.r, l.left);
    if (l.bal <= 0.5) { finish(s, l, ev, 'paid'); return { paid: took, done: true, ev }; }
    return { paid: took, done: false, ev };
  }
  function defaultLoan(s, l, ev, why) {
    l.status = 'default'; l.late = 0; s.credit = 1;
    let closed = 0;
    if (l.kind === 'shark') for (const p of [...s.pos]) { close(s, p.n, 1, 'Collectors', ev); closed++; }
    const took = pull(s, l.bal, l.wl); l.bal -= took; l.tot += took;
    ev.push({ k: 'loandefault', l, took, closed, why });
    if (l.bal <= 0.5) finish(s, l, ev, 'seized');
  }
  function duePay(s, l, ev) {
    const intr = l.bal * l.r; l.next += l.per;
    if (l.status === 'default') {                                               // collections: they take whatever is free each period
      const grow = l.kind === 'bank' ? 0 : intr, owe = l.bal + grow, took = pull(s, owe, l.wl);
      l.bal = owe - took; l.tot += took; if (l.bal <= 0.5) { l.bal = 0; finish(s, l, ev, 'seized'); }
      return;
    }
    const last = !l.io && l.left <= 1, due = l.io ? intr : last ? l.bal + intr : Math.min(l.pay, l.bal + intr), took = pull(s, due, l.wl);
    l.bal += intr - took; l.tot += took; l.ip += Math.min(took, intr);
    if (l.n > 0) l.left--;
    if (took >= due - 0.5) {
      l.late = 0; l.paid++; if (l.bal < 0.5) l.bal = 0;
      ev.push({ k: 'loanpay', l, amt: took });
      if (l.n > 0 && l.left <= 0 && l.bal <= 0.5) finish(s, l, ev, 'paid');
      return;
    }
    l.late++; l.missed++;
    const pen = l.lf * (l.io ? l.bal : due); l.bal += pen; l.pen += pen;
    ev.push({ k: 'loanmiss', l, short: due - took, pen });
    if (l.late >= l.miss) defaultLoan(s, l, ev, 'missed ' + l.late + ' payments in a row');
    else if (l.n > 0 && l.left <= 0 && l.bal > 0.5) defaultLoan(s, l, ev, 'the loan ended with money still owed');
  }
  function loans(s, ev) {
    for (const l of [...s.loans]) for (let g = 0; g < 400 && s.loans.includes(l) && l.next <= s.t; g++) duePay(s, l, ev);
  }

  // ---------- coaching ----------
  const usd = x => (x < 0 ? '-¥' : '¥') + Math.abs(Math.round(x)).toLocaleString('en-US');
  function insights(s) {
    const h = [...s.hist].reverse(), out = [], tips = [];
    for (const p of s.pos) {
      const nm = p.kind === 'op' ? INS[p.id].name + ' ' + (p.type === 'C' ? 'call' : 'put') : INS[p.id].name;
      if (p.kind !== 'op' && !p.sl) tips.push({ tone: 'warn', title: nm + ' has no stop loss', body: 'If the market runs against you nothing caps the loss. Add a stop from the Positions tab.' });
      if (p.kind === 'op' && p.exp - s.t < DAY / 4) tips.push({ tone: 'warn', title: nm + ' expires within 6 hours', body: 'Time value drains fastest at the end. Close it for what is left, or hold only if you expect a move now.' });
    }
    for (const a of ['fx', 'cx', 'st']) { const c = account(s, a); if (c.used && c.level < 1.3) tips.push({ tone: 'bad', title: 'Margin level is ' + Math.round(c.level * 100) + '% in your ' + WNAME[a] + ' wallet', body: 'A margin call happens at 50%. Close a position or move cash in with a transfer.' }); }
    for (const l of s.loans || []) {
      const rl = Loans.fmtPct(l.real), nm = l.name;
      if (l.status === 'default') tips.push({ tone: 'bad', title: nm + ' loan is in default', body: 'You owe ¥' + Math.round(l.bal).toLocaleString('en-US') + ' and collectors take whatever cash is free. Rebuild a little cash and clear it, or the debt follows you.' });
      else if (l.late) tips.push({ tone: 'bad', title: 'You missed a payment to ' + nm, body: 'Penalties are added to what you owe. Keep free cash in your wallets (not tied up as margin) so payments can come out.' });
      else if (l.kind !== 'bank') tips.push({ tone: 'warn', title: nm + ' is costing you about ' + rl + ' a year', body: 'The poster said "' + l.post + '". The real yearly cost, once the fee and the way interest is charged are counted, is far bigger. Trading profits rarely beat that, so clear it as soon as you can.' });
    }
    { const g = grossWorth(s), d = debt(s); if (d > 0 && d > 0.5 * g) tips.push({ tone: 'warn', title: 'Your debts are ' + Math.round(d / Math.max(1, g) * 100) + '% of what you own', body: 'Borrowed money does not pause when trades go wrong. One bad day can leave you unable to pay and without any trades to fall back on.' }); }
    const fxp = s.pos.filter(p => p.kind === 'fx');
    const dollar = p => (INS[p.id].q === 'USD' ? p.dir : INS[p.id].b === 'USD' ? -p.dir : 0);   // +1: wins when the dollar weakens
    const weak = fxp.filter(p => dollar(p) > 0).length, strong = fxp.filter(p => dollar(p) < 0).length;
    if (weak > 1 || strong > 1) tips.push({ tone: 'warn', title: 'Your forex trades are one bet', body: (weak > 1 ? weak + ' trades win if the dollar weakens' : strong + ' trades win if the dollar strengthens') + '. They are correlated, so one dollar move hits them all.' });
    if (s.pos.filter(p => p.kind === 'cx').length > 1) tips.push({ tone: 'info', title: 'Crypto coins move together', body: 'Holding several coins is less diversified than it looks: most of their moves come from the same market factor.' });
    if (h.length < 5) return { tips, list: [], need: 5 - h.length };
    const wins = h.filter(x => x.gain > 0), loss = h.filter(x => x.gain <= 0), N = h.length;
    const aw = wins.reduce((x, y) => x + y.gain, 0) / (wins.length || 1), al = -loss.reduce((x, y) => x + y.gain, 0) / (loss.length || 1);
    const wr = wins.length / N, ex = wr * aw - (1 - wr) * al, ratio = al ? aw / al : 9;
    out.push({ tone: ex > 0 ? 'good' : 'warn', title: 'You win ' + Math.round(wr * 100) + '% of trades and each trade earns ' + usd(ex) + ' on average',
      body: 'Winners average ' + usd(aw) + ' and losers ' + usd(-al) + ' (' + ratio.toFixed(1) + ' to 1). ' + (ex > 0 ?
        (wr < 0.5 ? 'You lose more often than you win, yet you are ahead because winners are bigger. That is how many professionals earn.' : 'Both your hit rate and your payoff are working.') :
        (ratio < 1 ? 'Your losers are bigger than your winners. Cut losses sooner with a stop, or let winners run to a take profit.' : 'Your winners are bigger but too rare. Wait for better entries.')) });
    const sl = h.filter(x => x.kind !== 'op'), withSL = sl.filter(x => x.sl).length;
    if (sl.length >= 5) out.push({ tone: withSL / sl.length < 0.5 ? 'warn' : 'good', title: withSL + ' of ' + sl.length + ' leveraged trades had a stop loss',
      body: withSL / sl.length < 0.5 ? 'Your worst trade lost ' + usd(s.stats.worst) + '. A stop set before you enter turns an unknown loss into a chosen one.' : 'Good habit: the loss on each trade was chosen before you entered.' });
    const sz = h.filter(x => x.sz > 0), avgSz = sz.reduce((x, y) => x + y.sz, 0) / (sz.length || 1), maxSz = Math.max(0, ...sz.map(x => x.sz));
    if (sz.length >= 5) out.push({ tone: avgSz > 0.5 ? 'warn' : 'good', title: 'You commit ' + Math.round(avgSz * 100) + '% of a wallet to a typical trade',
      body: 'Your biggest was ' + Math.round(maxSz * 100) + '%. ' + (avgSz > 0.5 ? 'A few losses in a row at this size could end the game. Many traders risk only 1 to 2% of the account per trade, sizing around the stop distance.' : 'That leaves room to survive a losing streak.') });
    let rev = 0;
    for (let i = 1; i < h.length; i++) if (h[i - 1].gain < 0 && h[i].t0 - h[i - 1].t <= 12 && h[i].sz > h[i - 1].sz * 1.3) rev++;
    if (rev >= 2) out.push({ tone: 'bad', title: 'Revenge trading: ' + rev + ' times you sized up right after a loss',
      body: 'Opening a bigger trade within minutes of a loss to win it back is driven by emotion, not by a setup. Step away for a candle or two after a loss.' });
    const hold = a => a.reduce((x, y) => x + (y.t - y.t0), 0) / (a.length || 1);
    if (wins.length >= 2 && loss.length >= 2 && hold(loss) > hold(wins) * 1.6) out.push({ tone: 'warn', title: 'You hold losers ' + (hold(loss) / hold(wins)).toFixed(1) + ' times longer than winners',
      body: 'This is the disposition effect: selling winners quickly to lock in a gain while hoping losers come back. It shrinks the average win and grows the average loss.' });
    const by = {}; for (const x of h) by[x.id] = (by[x.id] || 0) + x.gain;
    const ranked = Object.entries(by).sort((a, b) => b[1] - a[1]);
    if (ranked.length > 1) out.push({ tone: 'info', title: 'Best market: ' + ranked[0][0] + ' (' + usd(ranked[0][1]) + '). Worst: ' + ranked.at(-1)[0] + ' (' + usd(ranked.at(-1)[1]) + ')',
      body: 'A few dozen trades is a small sample, so do not read too much into it. If one market keeps costing you, trade it less or smaller.' });
    const lv = h.filter(x => x.kind !== 'op'), longs = lv.filter(x => x.dir > 0).length;
    if (lv.length >= 8 && (longs / lv.length > 0.85 || longs / lv.length < 0.15)) out.push({ tone: 'info', title: 'You almost always trade ' + (longs / lv.length > 0.5 ? 'long' : 'short'),
      body: 'Markets fall as well as rise and both are tradable here. A one-way habit only pays in one kind of market.' });
    const ops = h.filter(x => x.kind === 'op');
    if (ops.length >= 3) { const z = ops.filter(x => x.why === 'Expired' && x.gain <= 0).length;
      out.push({ tone: z / ops.length > 0.5 ? 'warn' : 'info', title: z + ' of your ' + ops.length + ' options expired worthless',
        body: 'An option needs the price to move past the strike by more than the premium you paid, before time runs out. Cheap far-out-of-the-money options feel like bargains because they are usually wrong.' }); }
    const days = Math.max(1, (s.t - (s.warm || WARM)) / DAY);
    if ((s.fees || 0) > 0 && N >= 3) {
      const fy = Math.round(s.fees), gross = h.reduce((x, y) => x + (y.gain > 0 ? y.gain + (y.fee || 0) : 0), 0);
      out.push({ tone: s.fees > 0.1 * Math.max(1, gross) ? 'warn' : 'info', title: 'Exchange fees so far: ¥' + fy.toLocaleString('en-US'),
        body: 'That is about ¥' + Math.round(s.fees / N).toLocaleString('en-US') + ' per trade' + (gross > 0 ? ' and ' + Math.round(s.fees / gross * 100) + '% of your winning trades\' gross profit' : '') + '. Fees are charged on the full size of every trade, in and out, so many small trades and high leverage make them add up. Fewer, better trades keep more of what you earn.' });
    }
    if (N / days > 12) out.push({ tone: 'warn', title: 'About ' + Math.round(N / days) + ' trades per day', body: 'Every round trip pays the spread. Trading more often does not make you right more often.' });
    const dd = s.peak ? 1 - netWorth(s) / s.peak : 0;
    if (dd > 0.1) out.push({ tone: 'warn', title: 'You are ' + Math.round(dd * 100) + '% below your peak net worth',
      body: 'Recovering a ' + Math.round(dd * 100) + '% drop needs a ' + Math.round(dd / (1 - dd) * 100) + '% gain. Losses hurt more than the same-sized gain helps.' });
    return { tips, list: out };
  }


  // ---------- endings ----------
  // What happens to a knocked-out trader: a short story in three beats built from the real cause and your real statistics.
  // Historic references are kept general and true: the Hunt brothers and silver (1980), Long-Term Capital Management (1998), debtors\' prisons.
  const ENDINGS = [['shark', 'The collectors came'], ['debtor', 'The long repayment'], ['legend', 'The fallen legend'], ['flameout', 'The seven-figure flameout'], ['margin', 'Margin called'], ['burnout', 'Burned out'], ['theta', 'Time ran out'], ['rugged', 'Rugged'], ['student', 'The teacher'], ['early', 'Not for me'], ['quiet', 'The quiet exit']];
  function ending(s) {
    const h = s.hist || [], n = (s.stats && s.stats.n) || h.length, wins = s.stats ? s.stats.wins : h.filter(x => x.gain > 0).length, last = h[0];
    const mc = h.filter(x => x.why === 'Margin call').length, ops = h.filter(x => x.kind === 'op').length, cxn = h.filter(x => x.kind === 'cx').length;
    const worst = h.reduce((m, x) => (x.gain < (m ? m.gain : 0) ? x : m), null), best = h.reduce((m, x) => (x.gain > (m ? m.gain : 0) ? x : m), null);
    const days = Math.max(1, Math.round((s.t - (s.warm || WARM)) / DAY)), lessons = Object.values(s.lessons || {}).filter(l => l.passed).length, owed = debt(s), peak = Math.round(s.peak || 0), wr = n ? Math.round(wins / n * 100) : 0;
    const sharkDef = (s.loans || []).some(l => l.kind === 'shark' && l.status === 'default') || (s.lh || []).some(x => x.kind === 'shark' && x.how === 'seized');
    const lo = (s.lh || []).concat(s.loans || []), st = { bestId: best ? best.id : '', worstId: worst ? worst.id : '', rank: rank(s).name, badges: (s.badges || []).length, loansN: lo.length, loanPaid: Math.round(lo.reduce((a, x) => a + (x.tot || 0), 0)), loanInt: Math.round(lo.reduce((a, x) => a + (x.ip || 0), 0)), n, wr, peak, days, fees: Math.round(s.fees || 0), mc, owed: Math.round(owed), lessons, ops, worst: worst ? Math.round(worst.gain) : 0, best: best ? Math.round(best.gain) : 0 };
    const nm = x => (x ? x.id + (x.kind === 'op' ? (x.type === 'C' ? ' call' : ' put') : x.dir > 0 ? ' long' : ' short') : 'your last trade');
    const cause = !last ? 'You never really got going.' : last.why === 'Margin call' ? 'The end came as a margin call: the broker closed your ' + nm(last) + ' trade at a loss of ' + usd(-last.gain) + ' because your equity fell below half of the margin held.'
      : last.why === 'Expired' ? 'The last blow was quiet: your ' + nm(last) + ' option expired and took ' + usd(-last.gain) + ' with it.' : last.why === 'Stop loss' ? 'The last blow was your ' + nm(last) + ' trade hitting its stop for ' + usd(-last.gain) + '. The stop did its job; there just was not enough left.'
      : last.why === 'Collectors' ? 'The collectors closed your ' + nm(last) + ' trade at market price to get their money.' : 'You closed your ' + nm(last) + ' trade for ' + (last.gain < 0 ? 'a loss of ' + usd(-last.gain) : 'a small win of ' + usd(last.gain)) + ', and the wallets sat below ¥3,000.';
    const dd = days + (days === 1 ? ' day' : ' days'), age = 68 + ((s.t || 0) % 27), life = 'You lived to ' + age + '.';
    const fact = 'You peaked at ' + usd(peak) + ', placed ' + n + ' trade' + (n === 1 ? '' : 's') + ' over ' + days + ' day' + (days === 1 ? '' : 's') + ' (' + wr + '% winners)' + (mc ? ', and took ' + mc + ' margin call' + (mc > 1 ? 's' : '') : '') + ' and paid ' + usd(st.fees) + ' in fees.';
    const sh = (title, a, b, c, id) => ({ id, name: title, beats: [a, b, c], stats: st, life });
    const quiet = [['You walked into a bank and asked for a steady job. The manager asked what you had learned. "That I like Sundays off," you said. You kept a small index fund, put a little in each month, and never looked at a chart again except on holiday.', 'a bank counter'], ['You bought a second-hand ferry ticket to a small island and took a job on the harbour. The pay was modest, the work was honest, and nobody there had ever heard of leverage. Winters were quiet, summers were busy.', 'a harbour'], ['You opened a small bakery. The bread did not move in 15-minute candles, and the only margin you worried about was the profit on a loaf. Customers called you "the one who used to trade".', 'a bakery']][(s.t || 0) % 3];
    if (sharkDef) return sh(ENDINGS[0][1], 'Big Tomo\'s collectors did not shout. They just took what was left in your wallets, closed your open trades at market price and left a note with the total you still owed' + (owed > 0 ? ' (' + usd(owed) + ')' : '') + '. ' + cause, 'Interest-only loans are built so the debt never shrinks. You had paid ' + usd((s.lh || []).concat(s.loans || []).filter(x => x.kind === 'shark').reduce((a, x) => a + (x.tot || 0), 0)) + ' to the shark and still lost the account. You left town on the night train and changed your name.', 'For years you washed dishes at a hot-spring inn where nobody asked about money. You never again signed anything that promised "cash now, no questions". ' + life + ' ' + fact, 'shark');
    if (owed > 0) return sh(ENDINGS[1][1], cause + ' But the wallets were not the whole story: you still owed ' + usd(owed) + ' to your lenders.', 'The letters kept coming. People have repaid debts like this for centuries, back when unpaid debtors could even be jailed, and the way out is always the same: a little every month. You took two jobs and paid it off in small steps.', 'It took years, but the day the last payment cleared you framed the receipt. You borrowed nothing for trading ever again. ' + life + ' ' + fact, 'debtor');
    if (peak >= 5e6) return sh(ENDINGS[2][1], 'You were so near the top that people still tell the story. At ' + usd(peak) + ' you were a legend. ' + cause, 'It is an old tale. In 1980 the Hunt brothers tried to corner the silver market, and when the price turned it turned hard. You also made the one mistake that wipes out a great run: sizing up because you felt unbeatable. Your best trade made ' + usd(st.best) + ' and your worst lost ' + usd(-st.worst) + '.', 'You wrote a book called "How I Lost It All". It sold well, which is a funny way to end up with money. ' + life + ' ' + fact, 'legend');
    if (peak >= 1e6) return sh(ENDINGS[3][1], 'You saw ' + usd(peak) + ' on the screen, then the slow slide to nothing. ' + cause, 'The classic path: a big run, a bigger position, a market that disagreed. With ' + wr + '% winners the problem was never picking direction, it was how much you risked when it went wrong. Your worst trade lost ' + usd(-st.worst) + '.', 'You moved to a smaller flat and taught evening classes on risk to anyone who would listen. Students loved the part where you showed them your own chart. ' + life + ' ' + fact, 'flameout');
    if (mc >= 3) return sh(ENDINGS[4][1], cause + ' It was margin call number ' + mc + ' of this run.', 'Leverage works both ways. In 1998 the hedge fund Long-Term Capital Management, run by very clever people, needed a rescue after borrowing too much, and nobody rescued you. The broker simply closed trade after trade until there was nothing left to close.', 'You went to work in a bank back office, where risk limits are everybody\'s job and the best part of the day is lunch. ' + life + ' ' + fact, 'margin');
    if (n >= 120) return sh(ENDINGS[5][1], cause + ' This was trade ' + n + '.', 'More than ' + n + ' trades in ' + dd + ' is a lot of clicking. Every trade pays the spread and a fee, and yours added up to ' + usd(st.fees) + '. Trading more often does not make you right more often.', 'You closed the laptop and opened a ramen shop. Customers pay on time, never ask where the yen is going next and leave happy. ' + life + ' ' + fact, 'burnout');
    if (ops >= 8 && ops >= n * 0.5) return sh(ENDINGS[6][1], cause, 'Most of your trades were options, and options have a clock. You were sometimes right about the direction, but not in time, and the value melted away every day as expiry came closer.', 'You took up bonsai, a hobby where waiting is the whole point and time works for you. ' + life + ' ' + fact, 'theta');
    if (cxn >= 8 && cxn >= n * 0.6) return sh(ENDINGS[7][1], cause, 'Crypto never closes, and it never forgives. Most of your trades were in coins, where a story can flip from moon to rug in an hour.', 'You became a minor meme, "the one who held to zero", moved somewhere without Wi-Fi and still say you were early. ' + life + ' ' + fact, 'rugged');
    if (lessons >= 8) return sh(ENDINGS[8][1], cause, 'You lost the money but you did the homework: ' + lessons + ' Academy lessons passed. Knowing the rules is not the same as following them when a position is red, and that gap is where most accounts go.', 'You became a teacher who explains stop losses to teenagers, and your best lesson starts with "I blew up once." ' + life + ' ' + fact, 'student');
    if (n < 6) return sh(ENDINGS[9][1], cause, 'You tried it, watched a few candles, placed ' + n + ' trade' + (n === 1 ? '' : 's') + ' and decided it was not for you. That is a perfectly good result: the only losing move would have been to chase it.', 'You went back to gardening, grew very good tomatoes and never once checked the yen. ' + life + ' ' + fact, 'early');
    return sh(ENDINGS[10][1], cause, 'No drama, no villain. You simply ran out of money after ' + n + ' trades over ' + dd + ', and you decided that was enough. Plenty of traders leave quietly, and most of them are happier for it. You ended up near ' + quiet[1] + '.', quiet[0] + ' ' + life + ' ' + fact, 'quiet');
  }

  // ---------- the chase: after 20 million comes 100 million ----------
  const targetOf = s => GOALS[Math.min(s.stage || 0, GOALS.length - 1)], baseOf = s => ((s.stage || 0) ? GOALS[Math.min(s.stage, GOALS.length) - 1] : 300000);
  function chase(s) { if (!s.won || (s.stage || 0) >= GOALS.length - 1) return { error: 'There is no higher goal.' }; s.stage = (s.stage || 0) + 1; s.won = false; return { target: targetOf(s) }; }
  // The victory story: three beats built from the real run. Stage 0 ends with the choice to chase 100 million; stage 1 is the last victory.
  function victory(s, stage) {
    const en = ending(s), st = en.stats, w = Math.round(netWorth(s)), plural = (x, one, many) => x + ' ' + (x === 1 ? one : many);
    const run = st.n + ' trades over ' + plural(st.days, 'day', 'days'), bestT = st.best ? ' Your best trade, ' + (st.bestId || 'one of them') + ', made ' + usd(st.best) + '.' : '';
    const borrowed = st.loansN ? ' You borrowed ' + plural(st.loansN, 'time', 'times') + ' along the way and paid ' + usd(st.loanInt) + ' in interest.' : '', scars = st.mc ? ' You survived ' + plural(st.mc, 'margin call', 'margin calls') + '.' : '';
    if (!stage) return { id: 'win0', name: 'The summit', win: true, stage: 0, stats: st, beats: [
      'The screen reads ' + usd(w) + '. You started with ¥300,000, and after ' + run + ' you are standing on the number the whole game was pointing at. ' + st.wr + '% of your trades won.' + scars + borrowed + bestT + ' Your rank now says Legend.',
      'Then your phone buzzes. A stranger on a trading forum, moonwolf_88, has seen your result: "Twenty million? Cute. Come back when it\'s a hundred." You laugh and tell yourself it does not matter. But the number no longer feels like a mountain. It feels like a flat stretch of road, and the pass ahead is ¥100,000,000.',
      'A hundred million is five times higher. At that size a bad day of 5% costs ' + usd(5e6) + ', and the markets neither know nor care how far you have come. Real traders who chase one more round tend to hand it back, and in real life most traders lose money. Here it costs nothing. Do you go for ¥100,000,000, or hang up your boots a legend?'] };
    return { id: 'win1', name: 'The hundred-million legend', win: true, stage: 1, stats: st, beats: [
      usd(w) + '. The screen shows it and you read it twice, because you do not quite believe it. ' + run + ' ago this was ¥300,000.' + scars + borrowed + bestT,
      'moonwolf_88 has gone quiet, and then posts: "ok. respect." You do not reply. You are thinking about the first ¥300,000, about the ' + plural(st.lessons, 'lesson', 'lessons') + ' you passed, and about every stop loss that saved you from yourself.',
      'You close the laptop. Somewhere a market is still moving, as markets always do, but you are no longer the person who needs to watch it. ' + 'You lived to ' + (68 + ((s.t || 0) % 27)) + ', and people still ask how you did it. You always say the same thing: small risks, a plan, and quitting while it is fun.'] };
  }
  const ENDING_IDS = ENDINGS.map(e => e[0]);

  const api = {
    INS, WALLETS, RANKS, BADGES, PLACE, START, GOAL, LEVS, TPC, DAY, HOUR, WARM, SESS, CLEV, LESSON_BONUS,
    ending, ENDING_IDS, GOALS, targetOf, baseOf, chase, victory, Loans, LENDERS, PER, MINLOAN, offer, borrow, repay, payoffCost, debt, grossWorth, freeCash, spend, earn, create, step, micro, LIVE, restore, halted, FEE, notional, THEMES, CATS, theme, pairOf, nameOf, quote, mid, qv, multOf, account, netWorth, maxUnits, marginFor, leverage, levOf, levels, rank, clock, timeAt, when, goalAt, allowed,
    open, place, close, setStops, buyOption, transfer, lesson, report, pnl, exitPx, optQuote, optMid, intrinsic, expiries, strikes, bs, insights,
    seed: f => { rnd = f; },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window === 'undefined' ? globalThis : window);
