// FX Fighter engine: forex, crypto and options markets, three separate yen wallets,
// historic replay scenarios and a coaching module. No DOM in here, so it runs in Node (node test.js).
(function (root) {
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
    sig: Math.sqrt((beta * MK) ** 2 + idio ** 2) * 24 * 1.15 }));
  const INS = Object.fromEntries([...FX, ...COINS].map(i => [i.id, i]));

  const TPC = 6, DAY = TPC * 96, HOUR = DAY / 24, WARM = DAY * 8 + DAY / 3, KEEP = 800, DAYOFF = Math.floor(WARM / DAY) - 1;
  const START = { fx: 200000, cx: 60000, op: 40000 };     // 300,000 yen of capital in total
  const GOAL = 20000000;                                   // the quest: turn it into 20 million yen
  const WALLETS = [['fx', 'Forex'], ['cx', 'Crypto'], ['op', 'Options']];
  const CLEV = 5, STOP_OUT = 0.5, LESSON_BONUS = 2000;
  const LEVS = [1, 2, 3, 5, 10, 15, 25, 50, 75, 100];
  const RANKS = [
    { name: 'Rookie', at: 0, lev: 10 }, { name: 'Sparring partner', at: 600000, lev: 15 },
    { name: 'Challenger', at: 1500000, lev: 25 }, { name: 'Contender', at: 4000000, lev: 50 },
    { name: 'Champion', at: 10000000, lev: 75 }, { name: 'Legend', at: 20000000, lev: 100 },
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
    ['million', 'Seven figures', 'Reach 1,000,000 yen'], ['goal', 'FX Fighter', 'Reach the 20,000,000 yen goal'],
  ];

  const SESS = (r => r.map(x => x / (r.reduce((a, b) => a + b) / 24)))(Array.from({ length: 24 }, (_, h) => h < 7 ? 0.75 : h < 12 ? 1.1 : h < 16 ? 1.4 : h < 21 ? 1.0 : 0.65));
let rnd = Math.random;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const pick = a => a[Math.floor(rnd() * a.length)];
  const between = (a, b) => a + rnd() * (b - a);
  const round = (x, lot) => { const d = Math.max(0, -Math.floor(Math.log10(lot))); return Number((Math.round(x / lot) * lot).toFixed(d)); };
  const nice = x => { const p = 10 ** Math.floor(Math.log10(x)), m = x / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };

  // ---------- prices ----------
  const mid = (s, id) => { const i = INS[id]; return i.kind === 'cx' ? s.c[id] : s.v[i.b] / s.v[i.q]; };
  const qv = (s, id) => (INS[id].kind === 'fx' ? s.v[INS[id].q] : 1) / s.v.JPY;     // yen value of one unit of the quote currency
  const allowed = (s, id) => !(s.sc && s.sc.ins && !s.sc.ins.includes(id));
  function quote(s, id) {
    const i = INS[id], m = mid(s, id), t = s.t;
    let hot, k = 2.5, ccy = i.kind === 'fx' ? [i.b, i.q] : [id, 'CRYPTO'];
    hot = ccy.some(c => s.hot[c] > t) || (i.kind === 'fx' && s.cal.some(e => (e.c === i.b || e.c === i.q) && e.t - t < 12));
    for (const c of ccy) if (s.hot[c] > t && s.hotm[c]) k = Math.max(k, s.hotm[c]);
    const spr = (i.kind === 'fx' ? i.spread * i.pip : m * i.spreadF) * (hot ? k : 1);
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
    const hot = i.kind === 'cx' ? (s.hot[id] > t || s.hot.CRYPTO > t) : (s.hot[i.b] > t || s.hot[i.q] > t);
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
  function account(s, a) {
    const ps = s.pos.filter(p => p.a === a);
    const open = ps.reduce((x, p) => x + pnl(s, p), 0), used = ps.reduce((x, p) => x + p.margin, 0);
    const held = ps.reduce((x, p) => x + p.cost, 0);          // option premiums are paid up front
    const equity = s.w[a].bal + open + held;
    return { open, used, equity, free: Math.max(0, Math.min(s.w[a].bal, equity - used)), level: used ? equity / used : Infinity, n: ps.length };
  }
  const netWorth = s => WALLETS.reduce((x, [a]) => x + account(s, a).equity, 0);
  const rank = s => RANKS[s.rank];
  const leverage = (s, id) => INS[id].kind === 'cx' ? CLEV : rank(s).lev;                 // the most you may use
  const levOf = (s, id, lev) => Math.max(1, Math.min(leverage(s, id), lev || leverage(s, id)));
  const levels = (s, id) => LEVS.filter(l => l <= leverage(s, id));
  const marginFor = (s, id, units, lev) => units * (INS[id].kind === 'cx' ? s.c[id] : s.v[INS[id].b]) / s.v.JPY / levOf(s, id, lev);
  function maxUnits(s, id, lev) {
    const i = INS[id], q = quote(s, id);
    const per = marginFor(s, id, 1, lev) + q.spr * 1.5 * qv(s, id);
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
    const sc = opts && opts.sc;
    const s = {
      ver: 4, t: 0, v: { ...BASE }, c: Object.fromEntries(COINS.map(c => [c.id, c.base])), hot: {}, hotm: {}, vm: {}, shocks: [], cal: [], news: [],
      nextNews: 60, nextCNews: 80, sc: null,
      candles: Object.fromEntries(Object.keys(INS).map(id => [id, []])),
      w: Object.fromEntries(WALLETS.map(([a]) => [a, { bal: START[a], start: START[a] }])),
      peak: 0, rank: 0, pos: [], orders: [], hist: [], curve: [], id: 1, lessons: {},
      stats: { n: 0, wins: 0, gross: 0, loss: 0, best: 0, worst: 0, streak: 0, pairs: [] }, badges: [], busted: false, bust: false, won: false,
    };
    if (sc) {
      for (const k in sc.start) { const j = Math.exp(between(-1, 1) * (k in s.c ? 0.05 : 0.015)); if (k in s.c) s.c[k] = sc.start[k] * j; else s.v[k] = sc.start[k] * j; }   // every run starts a little differently
      Object.assign(s.vm, sc.vol || {});
      s.sc = { id: sc.id, ins: sc.ins, len: sc.len, i: 0, t0: 0, done: false, p0: {}, lo: {}, hi: {} };
    }
    s.peak = netWorth(s); s.curve = [Math.round(s.peak)];
    newGoal(s); if (!sc) schedule(s, 0);
    while (s.t < WARM) step(s, true);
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
    pushNews(s, { t: s.t, c: w.c, up: w.up, text: w.text, src: w.src, kind: w.k, wire: true }, ev);
  }
  function bump(s, c, d) {
    if (c === 'CRYPTO') for (const k of Object.keys(s.c)) s.c[k] *= Math.exp(d * INS[k].beta / 1.2);
    else if (c in s.c) s.c[c] *= Math.exp(d); else s.v[c] *= Math.exp(d);
  }
  const pushNews = (s, n, ev) => { s.news.unshift(n); s.news.length = Math.min(s.news.length, 30); ev.push({ k: 'news', n }); };
  function shock(s, c, size, headline, ev) {
    bump(s, c, size * 0.25);
    s.shocks.push({ c, rem: size * 0.75 });
    if (rnd() < 0.22) s.shocks.push({ c, rem: -size * 1.3, wait: Math.round(between(20, 40)) });   // some stories are hot air
    s.hot[c] = s.t + 10;
    pushNews(s, { t: s.t, c, up: size > 0, text: headline, big: Math.abs(size) > (c in s.c || c === 'CRYPTO' ? 0.03 : 0.008) }, ev);
  }
  function runEvent(s, e, ev) {                           // a scripted historic event: [currency or coin, log move, share applied at once]
    for (const [c, size, jf] of e.m) {
      const j = size * (jf == null ? 0.25 : jf);
      bump(s, c, j); s.shocks.push({ c, rem: size - j });
      s.hot[c] = s.t + (e.hot || 14); if (e.spr) s.hotm[c] = e.spr;
    }
    if (e.vol) Object.assign(s.vm, e.vol);
    pushNews(s, { t: s.t, c: e.m[0][0], up: e.m[0][1] > 0, text: e.text, big: true, real: true }, ev);
  }
  const fresh = (s, c, up) => NEWS[c][up ? 0 : 1].filter(h => !s.news.slice(0, 12).some(n => n.text === h));

  function step(s, quiet) {
    const ev = [], sc = s.sc, scripted = sc && !sc.done, random = !sc || sc.done;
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
      if (s.t >= s.nextCNews) {
        const c = rnd() < 0.3 ? 'CRYPTO' : pick(COINS).id, up = rnd() < 0.5, f = fresh(s, c, up);
        if (f.length) shock(s, c, (up ? 1 : -1) * between(0.012, 0.045), pick(f), ev);
        s.nextCNews = s.t + Math.round(between(45, 110));
      }
    }
    if (scripted && !quiet) while (sc.i < sc.events.length && sc.t0 + sc.events[sc.i].h * HOUR <= s.t) runEvent(s, sc.events[sc.i++], ev);
    if (scripted && !quiet && sc.wire) while (sc.w < sc.wire.length && sc.t0 + sc.wire[sc.w].h * HOUR <= s.t) runWire(s, sc.wire[sc.w++], ev);
    const sm = SESS[Math.floor((s.t % DAY) / HOUR)], dollar = gauss() * FXV * 0.6 * sm, pull = sc ? 0 : 1;
    for (const c of CCY) {
      if (c === 'USD') continue;
      s.v[c] *= Math.exp(gauss() * FXV * 0.8 * sm * (s.hot[c] > s.t ? 1.8 : 1) * (s.vm[c] == null ? 1 : s.vm[c]) + dollar * (s.vm[c] == null ? 1 : Math.max(s.vm[c], 0.3)) + pull * Math.log(BASE[c] / s.v[c]) * 0.0006);
    }
    const market = gauss() * MK * (s.hot.CRYPTO > s.t ? 1.6 : 1);
    for (const k of COINS) {
      s.c[k.id] *= Math.exp(k.beta * market + gauss() * k.idio * (s.hot[k.id] > s.t ? 1.6 : 1) + pull * Math.log(k.base / s.c[k.id]) * 0.0002);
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
    for (const o of [...s.orders]) {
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
    for (const a of ['fx', 'cx']) {
      while (s.pos.some(p => p.a === a) && account(s, a).level < STOP_OUT) {
        const worst = s.pos.filter(p => p.a === a).reduce((x, y) => (pnl(s, y) < pnl(s, x) ? y : x));
        ev.push({ k: 'margin', h: close(s, worst.n, 1, 'Margin call', ev) });
        s.busted = true;
      }
      if (s.w[a].bal < 0) s.w[a].bal = 0;
    }
    if (!s.pos.length && !s.bust && WALLETS.every(([a]) => s.w[a].bal < 3000)) { s.orders = []; s.bust = true; ev.push({ k: 'bust' }); }
    if (s.t % TPC === 0) { s.curve.push(Math.round(netWorth(s))); if (s.curve.length > 600) s.curve = s.curve.filter((_, i) => i % 2 === 0); }
    if (s.t % DAY === 0) { ev.push({ k: 'day', profit: s.today.profit, done: s.goal.done }); checkRank(s, ev); newGoal(s); }
    return ev;
  }

  // ---------- trading ----------
  function open(s, id, dir, units, slD, tpD, lev) {            // stop and target are distances in price units
    const i = INS[id];
    if (!allowed(s, id)) return { error: id + ' is not trading in this replay.' };
    units = round(units, i.lot);
    if (!(units >= i.lot - 1e-12)) return { error: 'The smallest trade is ' + i.lot.toLocaleString('en-US') + ' ' + (i.kind === 'fx' ? 'units' : id) + '.' };
    lev = levOf(s, id, lev);
    if (units > maxUnits(s, id, lev) + 1e-12) return { error: 'Not enough free margin in the ' + (i.a === 'fx' ? 'forex' : 'crypto') + ' wallet for that size at ' + lev + 'x.' };
    const q = quote(s, id), px = dir > 0 ? q.ask : q.bid, eq = account(s, i.a).equity;
    const pos = { n: s.id++, a: i.a, kind: i.kind, id, dir, units, px, t: s.t, cost: 0, lev, margin: marginFor(s, id, units, lev),
      sl: slD > 0 ? px - dir * slD : 0, tp: tpD > 0 ? px + dir * tpD : 0 };
    pos.hadSL = !!pos.sl; pos.sz = pos.margin / Math.max(1, eq);
    s.pos.push(pos);
    return { pos };
  }
  function place(s, id, dir, units, at, slD, tpD, lev) {
    const i = INS[id];
    if (!allowed(s, id)) return { error: id + ' is not trading in this replay.' };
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
    if (!(n >= 1)) return { error: 'Buy at least one contract.' };
    if (exp <= s.t) return { error: 'That expiry has passed.' };
    if (s.pos.filter(p => p.kind === 'op').length >= 20) return { error: 'You already hold 20 option positions.' };
    const mult = multOf(s, id), q = optQuote(s, id, type, k, exp, mult), cost = q.ask * n;
    if (cost > s.w.op.bal + 1e-9) return { error: 'Not enough cash in the options wallet.' };
    const sz = cost / Math.max(1, s.w.op.bal);
    s.w.op.bal -= cost;
    const pos = { n: s.id++, a: 'op', kind: 'op', id, type, k, exp, mult, dir: 1, units: n, px: q.ask, t: s.t, cost, margin: 0, sz };
    s.pos.push(pos);
    return { pos };
  }
  function award(s, k, ev) { if (!s.badges.includes(k)) { s.badges.push(k); ev.push({ k: 'badge', b: BADGES.find(b => b[0] === k) }); } }
  function checkRank(s, ev) {
    const w = netWorth(s);
    while (s.rank < RANKS.length - 1 && w >= RANKS[s.rank + 1].at) { s.rank++; ev.push({ k: 'rank', r: rank(s) }); }
    if (w >= 2 * (START.fx + START.cx + START.op)) award(s, 'double', ev);
    if (w >= 1e6) award(s, 'million', ev);
    if (w >= GOAL && !s.won) { s.won = true; award(s, 'goal', ev); ev.push({ k: 'win' }); }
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
    let px, gain, mv;
    if (op) {
      const per = why === 'Expired' ? intrinsic(s, p.id, p.type, p.k, p.mult) : optQuote(s, p.id, p.type, p.k, p.exp, p.mult).bid;
      const value = per * units, costPart = p.cost * frac;
      px = per; gain = value - costPart; w.bal += value; mv = costPart ? gain / costPart * 100 : 0; p.cost -= costPart;
    } else {
      px = exitPx(s, p);
      gain = p.dir * (px - p.px) * units * qv(s, p.id);
      w.bal += gain; mv = p.kind === 'fx' ? p.dir * (px - p.px) / i.pip : p.dir * (px / p.px - 1) * 100;
      p.margin *= 1 - frac;
    }
    if (units >= p.units) s.pos = s.pos.filter(x => x !== p); else p.units -= units;
    const h = { a: p.a, id: p.id, kind: p.kind, dir: p.dir, units, px: p.px, out: px, gain, mv, why, t: s.t, t0: p.t, sl: !!p.hadSL, sz: p.sz || 0, type: p.type, k: p.k };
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

  // ---------- coaching ----------
  const usd = x => (x < 0 ? '-¥' : '¥') + Math.abs(Math.round(x)).toLocaleString('en-US');
  function insights(s) {
    const h = [...s.hist].reverse(), out = [], tips = [];
    for (const p of s.pos) {
      const nm = p.kind === 'op' ? INS[p.id].name + ' ' + (p.type === 'C' ? 'call' : 'put') : INS[p.id].name;
      if (p.kind !== 'op' && !p.sl) tips.push({ tone: 'warn', title: nm + ' has no stop loss', body: 'If the market runs against you nothing caps the loss. Add a stop from the Positions tab.' });
      if (p.kind === 'op' && p.exp - s.t < DAY / 4) tips.push({ tone: 'warn', title: nm + ' expires within 6 hours', body: 'Time value drains fastest at the end. Close it for what is left, or hold only if you expect a move now.' });
    }
    for (const a of ['fx', 'cx']) { const c = account(s, a); if (c.used && c.level < 1.3) tips.push({ tone: 'bad', title: 'Margin level is ' + Math.round(c.level * 100) + '% in your ' + (a === 'fx' ? 'forex' : 'crypto') + ' wallet', body: 'A margin call happens at 50%. Close a position or move cash in with a transfer.' }); }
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
    const days = Math.max(1, (s.t - WARM) / DAY);
    if (N / days > 12) out.push({ tone: 'warn', title: 'About ' + Math.round(N / days) + ' trades per day', body: 'Every round trip pays the spread. Trading more often does not make you right more often.' });
    const dd = s.peak ? 1 - netWorth(s) / s.peak : 0;
    if (dd > 0.1) out.push({ tone: 'warn', title: 'You are ' + Math.round(dd * 100) + '% below your peak net worth',
      body: 'Recovering a ' + Math.round(dd * 100) + '% drop needs a ' + Math.round(dd / (1 - dd) * 100) + '% gain. Losses hurt more than the same-sized gain helps.' });
    return { tips, list: out };
  }

  const api = {
    INS, WALLETS, RANKS, BADGES, PLACE, START, GOAL, LEVS, TPC, DAY, HOUR, WARM, SESS, CLEV, LESSON_BONUS,
    create, step, quote, mid, qv, multOf, account, netWorth, maxUnits, marginFor, leverage, levOf, levels, rank, clock, timeAt, when, goalAt, allowed,
    open, place, close, setStops, buyOption, transfer, lesson, report, pnl, exitPx, optQuote, optMid, intrinsic, expiries, strikes, bs, insights,
    seed: f => { rnd = f; },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window === 'undefined' ? globalThis : window);
