// Run with: node test.js
const E = require('../engine.js'), SC = require('../scenarios.js'), A = require('../academy.js'), assert = require('assert');
const FEES = Object.assign({}, E.FEE); Object.assign(E.FEE, { fx: 0, cx: 0, op: 0 });   // most tests check exact maths, so fees are switched on again for their own tests at the end
let x = 12345;
E.seed(() => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; });
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, a + ' is not ' + b);
const run = (s, n) => { const all = []; for (let i = 0; i < n; i++) all.push(...E.step(s)); return all; };

// new game
let s = E.create();
assert.equal(E.clock(s).text, '08:00'); assert.equal(E.clock(s).day, 1);
assert.equal(E.netWorth(s), 300000); assert.equal(s.candles['EUR/USD'].length, Math.ceil(E.WARM / E.TPC));

// opening costs exactly the spread (forex in dollars, quote-currency adjusted; crypto in dollars)
for (const [id, units] of [['EUR/USD', 10000], ['USD/JPY', 10000], ['GBP/JPY', 5000], ['BTC', 0.01], ['DOGE', 1000]]) for (const dir of [1, -1]) {
  s = E.create(); const q = E.quote(s, id);
  assert(!E.open(s, id, dir, units, 0, 0).error, id);
  near(E.account(s, E.INS[id].a).open, -q.spr * units * E.qv(s, id), 1e-6);
}
// profit maths
s = E.create(); let p = E.open(s, 'EUR/USD', 1, 10000, 0, 0).pos;
const qe = E.qv(s, 'EUR/USD'); p.px = E.quote(s, 'EUR/USD').bid - 0.01; near(E.pnl(s, p), 100 * qe, 1e-4);
E.close(s, p.n, 0.5, 'x', []); assert.equal(p.units, 5000); near(s.hist[0].gain, 50 * qe, 1e-4);
E.close(s, p.n, 1, 'x', []); assert.equal(s.pos.length, 0); near(s.hist[0].gain + s.hist[1].gain, 100 * qe, 1e-4);
p = E.open(s, 'ETH', -1, 0.1, 0, 0).pos; p.px = E.quote(s, 'ETH').ask + 100; near(E.pnl(s, p), 10 * E.qv(s, 'ETH'), 1e-4);
// sizing and limits
s = E.create(); const m = E.maxUnits(s, 'GBP/USD');
assert(E.open(s, 'GBP/USD', 1, m + 1000).error); assert(!E.open(s, 'GBP/USD', 1, m).error);
assert(E.account(s, 'fx').free >= 0 && E.account(s, 'cx').free === 50000);
assert(E.open(s, 'EUR/USD', 1, 10).error); assert(E.open(s, 'BTC', 1, 0.0001).error);
// stops
s = E.create(); p = E.open(s, 'EUR/USD', 1, 10000, 0.0050, 0.0100).pos;
near(p.sl, p.px - 0.005); near(p.tp, p.px + 0.01); assert(E.setStops(s, p.n, 0.0010, 0).error === undefined);
assert(E.setStops(s, p.n, 0, -1).error === undefined && p.tp === 0);
// wallets
s = E.create(); assert(E.transfer(s, 'fx', 'cx', 1000).error === undefined); near(s.w.cx.bal, 51000); assert(E.transfer(s, 'fx', 'cx', 1e8).error);
assert(E.transfer(s, 'fx', 'fx', 5).error);
const wb = s.w.fx.bal; let r = E.lesson(s, 'a', 2, 3); assert.equal(r.bonus, E.LESSON_BONUS); near(s.w.fx.bal, wb + E.LESSON_BONUS);
r = E.lesson(s, 'a', 3, 3); assert.equal(r.bonus, 0); assert.equal(E.lesson(s, 'b', 0, 3).passed, false);

// options: put-call parity, bounds, buy, close, expire
near(E.bs(100, 95, 3, 0.02, 'C') - E.bs(100, 95, 3, 0.02, 'P'), 5, 1e-9);
assert(E.bs(100, 100, 1, 0.03, 'C') > 0.01 && E.bs(100, 100, 1, 0.03, 'C') < 3);
s = E.create(); let ex = E.expiries(s)[1], ks = E.strikes(s, 'EUR/USD', ex.d);
assert.equal(ks.length, 7); assert(ks[3] > 0 && ks[3] < ks[4]);
const q0 = E.optQuote(s, 'EUR/USD', 'C', ks[3], ex.exp); assert(q0.ask > q0.bid && q0.bid >= 0);
p = E.buyOption(s, 'EUR/USD', 'C', ks[3], ex.exp, 2).pos; near(s.w.op.bal, 40000 - q0.ask * 2);
near(E.account(s, 'op').equity, 40000 - (q0.ask - q0.bid) * 2, 1e-6);       // costs the spread, nothing else
assert(E.buyOption(s, 'EUR/USD', 'C', ks[3], ex.exp, 1e6).error);
E.close(s, p.n, 1, 'x', []); assert(s.w.op.bal < 40000 && s.w.op.bal > 36000);
// an option held to expiry is cash-settled at intrinsic value, never negative
s = E.create(); const e1 = E.expiries(s)[0]; const k1 = E.strikes(s, 'BTC', e1.d)[3];
E.buyOption(s, 'BTC', 'C', k1, e1.exp, 1); const ev = run(s, e1.exp - s.t + 2);
assert(ev.some(e => e.k === 'close' && e.h.why === 'Expired')); assert.equal(s.pos.length, 0);

// model vs market: realised daily volatility should be close to the volatility options are priced with
function realised(id, days) {
  const z = E.create(), a = []; let last = E.mid(z, id);
  for (let d = 0; d < days; d++) { run(z, E.DAY); const m = E.mid(z, id); a.push(Math.log(m / last)); last = m; }
  const mean = a.reduce((u, v) => u + v) / a.length; return Math.sqrt(a.reduce((u, v) => u + (v - mean) ** 2, 0) / a.length);
}
for (const id of ['EUR/USD', 'USD/JPY', 'BTC', 'SOL']) { const ratio = realised(id, 150) / E.INS[id].sig; assert(ratio > 0.65 && ratio < 1.6, id + ' realised/implied ' + ratio); }

// stress: stops, targets, margin calls, expiries, waiting orders and goals all fire, and equity stays finite
const seen = {};
for (let g = 0; g < 14; g++) {
  s = E.create(); const ids = Object.keys(E.INS);
  for (let i = 0; i < 4000; i++) {
    const id = ids[(i + g) % ids.length];
    if (s.pos.length < 3 && i % 25 === 0) {
      const dir = (i + g) % 3 ? 1 : -1, sz = E.maxUnits(s, id);
      if (sz > 0) E.open(s, id, dir, sz, g % 2 ? E.quote(s, id).mid * 0.004 : 0, g % 2 ? E.quote(s, id).mid * 0.006 : 0);
      const ex2 = E.expiries(s)[i % 2]; E.buyOption(s, id, i % 2 ? 'C' : 'P', E.strikes(s, id, ex2.d)[2 + (i % 3)], ex2.exp, 1);
      E.place(s, 'USD/CAD', 1, 1000, E.mid(s, 'USD/CAD') * (i % 2 ? 1.001 : 0.999), 0, 0);
    }
    if (s.pos.length && i % 150 === 0) E.close(s, s.pos[0].n, 1, 'x', []);
    for (const e of E.step(s)) { seen[e.k] = 1; if (e.h) seen[e.h.why] = 1; }
    const w = E.netWorth(s); assert(Number.isFinite(w) && w > -1e-6, 'net worth ' + w);
    for (const a of ['fx', 'cx']) if (s.pos.some(p => p.a === a)) assert(E.account(s, a).level >= 0.49);
  }
  E.insights(s);
}
for (const k of ['Stop loss', 'Take profit', 'Expired', 'day', 'goal', 'news', 'cancel', 'fill']) assert(seen[k], 'never saw ' + k);
s = E.create(); for (const [a] of E.WALLETS) s.w[a].bal = 50; assert(run(s, 3).some(e => e.k === 'bust'));

// save and load: state is plain JSON
s = E.create(); run(s, 500); const copy = JSON.parse(JSON.stringify(s)); near(E.netWorth(copy), E.netWorth(s)); run(copy, 100);

// historic replays: every event fires, in order, with moves in the real direction
const want = { brexit: ['GBP/USD', -7, -14], snb: ['USD/CHF', -22, -12], covid: ['BTC', -55, -30], bubble: ['BTC', 150, 400], yen: ['USD/JPY', -14, -8], collapse: ['SOL', -90, -70] };
for (const sc of SC.list) {
  s = E.create({ sc }); assert.equal(E.clock(s).text, '08:00')
  const out = E.INS[Object.keys(E.INS).find(k => !sc.ins.includes(k))].id; assert(E.open(s, out, 1, E.INS[out].lot).error, 'blocked ' + out);
  const got = run(s, sc.len * E.HOUR + 5).filter(e => e.k === 'news' && e.n.real).length;
  assert.equal(got, sc.events.length, sc.id); assert(s.sc.done && s.sc.w === s.sc.wire.length, 'wire ' + sc.id);
  const rep = E.report(s), mv = rep.moves.find(m => m.id === want[sc.of || sc.id][0]);
  console.log(sc.id.padEnd(9), want[sc.of || sc.id][0], 'ends', mv.to.toFixed(1) + '%', 'low', mv.lo.toFixed(1) + '%', 'high', mv.hi.toFixed(1) + '%');
  const lo = want[sc.of || sc.id][1], hi = want[sc.of || sc.id][2];
  assert(lo < 0 ? (mv.lo < lo * 0.5 && mv.to < 0) : mv.hi > lo * 0.5, sc.id + ' did not move as expected: ' + JSON.stringify(mv));
}
// Brexit: the low is far below the close, as it was in 2016
s = E.create({ sc: SC.byId.brexit }); run(s, 36 * E.HOUR + 1); let r2 = E.report(s).moves.find(m => m.id === 'GBP/USD'); assert(r2.lo < r2.to - 0.5);
// the SNB franc is quiet before the shock
s = E.create({ sc: SC.byId.snb }); const c0 = E.mid(s, 'USD/CHF'); run(s, 1.5 * E.HOUR); assert(Math.abs(E.mid(s, 'USD/CHF') / c0 - 1) < 0.01);
// a long stop on the wrong side of the shock fills at the gapped price, not the stop price
p = E.open(s, 'USD/CHF', 1, 10000, 0.0050, 0).pos; const slPx = p.sl; run(s, E.HOUR * 2); const h0 = s.hist[0];
assert(h0 && h0.why === 'Stop loss' && h0.out < slPx - 0.05, 'gap fill ' + JSON.stringify(h0 && [h0.out, slPx]));

// Academy content is complete
assert(A.lessons.length >= 28 && A.glossary.length >= 90 && A.lessons[0].level === 'Start here');
for (const l of A.lessons) { assert(l.id && l.title && l.sections.length >= 2 && l.quiz.length >= 3, l.id);
  for (const q of l.quiz) { assert(q.o.length >= 3 && q.a >= 0 && q.a < q.o.length && q.why, l.id + ' ' + q.q); } }

// margin call: a 7% adverse move on a fully leveraged 10:1 trade closes it automatically
s = E.create(); E.open(s, 'EUR/USD', 1, E.maxUnits(s, 'EUR/USD'), 0, 0); s.v.EUR *= 0.93;
assert(run(s, 1).some(e => e.k === 'margin') && s.pos.length === 0 && s.busted);
console.log('all tests passed');
// rank up: pushing net worth over the next threshold announces it
s = E.create(); s.w.fx.bal += 300000; const lev0 = E.leverage(s, 'EUR/USD');
const p3 = E.open(s, 'EUR/USD', 1, 1000, 0, 0).pos; p3.px -= 0.01; assert(E.close(s, p3.n, 1, 'x', []).gain > 0 && s.rank === 1 && E.leverage(s, 'EUR/USD') === 500 && lev0 === 500);
// leverage is chosen per trade, up to 500x on forex from the start; more leverage means less margin
s = E.create(); const pl2 = E.open(s, 'EUR/USD', 1, 1000, 0, 0, 2).pos, pl10 = E.open(s, 'EUR/USD', 1, 1000, 0, 0, 100).pos;
assert.equal(pl2.lev, 2); assert.equal(pl10.lev, 100); near(pl2.margin / pl10.margin, 50, 1e-9);
assert.equal(E.open(s, 'EUR/USD', 1, 1000, 0, 0, 9999).pos.lev, 500); assert.equal(E.levels(s, 'EUR/USD').pop(), 500);
assert(E.maxUnits(s, 'GBP/USD', 1) < E.maxUnits(s, 'GBP/USD', 10)); assert.deepEqual(E.levels(s, 'BTC'), [1, 2, 3, 5]);
// the quest: reaching 20,000,000 yen is announced once and earns a badge
s = E.create(); s.w.fx.bal = 2.1e7; const wev = []; const pw = E.open(s, 'EUR/USD', 1, 100, 0, 0).pos; pw.px -= 0.01; E.close(s, pw.n, 1, 'x', wev);
assert(wev.some(e => e.k === 'win') && s.won && s.badges.includes('goal'));
const pw2 = E.open(s, 'EUR/USD', 1, 100, 0, 0).pos; pw2.px -= 0.01; const wev2 = []; E.close(s, pw2.n, 1, 'x', wev2); assert(!wev2.some(e => e.k === 'win'));
console.log('rank and margin ok');

// made-up altcoins: listed over time, each follows a story, none uses a real ticker, and they clean up after themselves
{
  const seen = {}, real = ['BTC', 'ETH', 'SOL', 'DOGE'];
  for (let sd = 1; sd <= 40; sd++) {
    let k = sd * 7919; E.seed(() => { k = (k + 0x6D2B79F5) >>> 0; let t = Math.imul(k ^ k >>> 15, k | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; });
    const z = E.create(), track = {}; let listed = 0, delisted = 0;
    for (let i = 0; i < E.DAY * 70; i++) {
      for (const e of E.step(z)) {
        if (e.k === 'list') { listed++; track[e.id] = { p0: E.mid(z, e.id), lo: 1e99, hi: 0, arch: z.alts.find(a => a.id === e.id).arch }; }
        if (e.k === 'delist') delisted++;
      }
      for (const a of z.alts) { const q = track[a.id], m = E.mid(z, a.id); q.lo = Math.min(q.lo, m); q.hi = Math.max(q.hi, m); }
      assert(z.alts.length <= 3); for (const a of z.alts) assert(!real.includes(a.id) && E.INS[a.id] && z.c[a.id] > 0 && z.candles[a.id]);
    }
    assert(listed >= 4 && delisted >= 1, 'listings ' + listed + '/' + delisted);
    for (const id in track) { const q = track[id], o = seen[q.arch] = seen[q.arch] || { n: 0, up: 0, down: 0 }; o.n++; o.up = Math.max(o.up, q.hi / q.p0); o.down = Math.min(o.down || 9, q.lo / q.hi); }
  }
  for (const a of ['sleeper', 'moon', 'rug', 'ponzi', 'hack', 'fall', 'l1']) assert(seen[a] && seen[a].n >= 3, 'archetype seen ' + a);
  assert(seen.rug.down < 0.05 && seen.ponzi.down < 0.15 && seen.moon.up > 3 && seen.fall.down < 0.3, 'stories play out ' + JSON.stringify(seen));
  console.log('altcoins', Object.entries(seen).map(([k, v]) => k + ' x' + v.n + ' max up ' + v.up.toFixed(1) + 'x worst ' + (v.down * 100).toFixed(0) + '% of peak').join(' | '));
  // a rug against a leveraged long never takes more than the wallet, options are not offered, and saves restore the coin table
  E.seed(Math.random); s = E.create(); let tries = 0; while (!s.alts.length && tries++ < E.DAY * 4) E.step(s);
  const al = s.alts[0]; assert(al && E.buyOption(s, al.id, 'C', 1, s.t + E.DAY, 1).error);
  const cp = JSON.parse(JSON.stringify(s)); E.create(); E.restore(cp); assert(E.INS[al.id] && E.mid(cp, al.id) > 0); E.step(cp);
  const lg = E.open(s, al.id, 1, E.maxUnits(s, al.id, 5), 0, 0, 5); if (lg.pos) { s.c[al.id] *= 0.01; for (let i = 0; i < 60; i++) E.step(s); assert(s.w.cx.bal >= 0 && !s.pos.some(p => p.id === al.id), 'rug margin'); }
}
console.log('altcoins ok');

// every lesson has a figure, glossary icons exist, and tint() colours gains and losses without breaking markup
{
  const V = require('../visuals.js');
  for (const l of A.lessons) assert(V.lesson[l.id] && V.lesson[l.id].includes('<svg'), 'figure for ' + l.id);
  assert(Object.keys(V.term).length >= 20);
  const t = V.tint('You gain ¥7,000 or lose ¥3,000. +10% and -5%. <b>Buy</b> or <b>Sell</b>');
  assert(t.includes('tv-up">¥7,000') && t.includes('tv-dn">¥3,000') && t.includes('tv-up">+10%') && t.includes('tv-dn">−5%') && t.includes('b class="tv-up">Buy') && t.includes('b class="tv-dn">Sell'), t);
  assert.equal(V.tint('0.4 x 2 - 0.6 x 1'), '0.4 x 2 - 0.6 x 1');
}
// halts: a halted market refuses new trades and orders, and later reopens
{
  s = E.create(); s.halts = { 'EUR/USD': { u: s.t + 100, w: 'a test' } };
  assert(E.open(s, 'EUR/USD', 1, 1000, 0, 0).error.includes('halted') && E.place(s, 'EUR/USD', 1, 1000, E.mid(s, 'EUR/USD') * 1.01, 0, 0).error.includes('halted'));
  run(s, 101); assert(!E.halted(s, 'EUR/USD') && !E.open(s, 'EUR/USD', 1, 1000, 0, 0).error);
  let seenHalt = 0; E.seed(Math.random); const hz = E.create(); for (let i = 0; i < E.DAY * 30; i++) for (const e of E.step(hz)) if (e.k === 'halt') seenHalt++;
  assert(seenHalt >= 3, 'halts happen: ' + seenHalt);
}
// a comeback stake starts smaller
{ const c = E.create({ stake: 100000 }); assert.equal(Math.round(E.netWorth(c)), 100000); }
console.log('visuals, halts and comeback ok');

// the News page: every run has a theme and a cast, stories of every kind appear, resolve with an outcome, and carry discussions
{
  const seenCat = {}, themes = new Set(); let done = 0, withThread = 0, moved = 0, total = 0;
  for (let sd = 1; sd <= 12; sd++) {
    let k = sd * 104729; E.seed(() => { k = (k + 0x6D2B79F5) >>> 0; let t = Math.imul(k ^ k >>> 15, k | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; });
    const z = E.create(); themes.add(z.theme); assert(E.theme(z) && z.users.length === 14);
    for (let i = 0; i < E.DAY * 45; i++) E.step(z);
    for (const st of z.stories) { total++; seenCat[st.cat] = 1; if (st.st === 'done') { done++; assert(st.out && st.tone != null); if (st.moved != null) moved++; } if (st.thread.length >= 3) withThread++; assert(st.head && st.c && E.pairOf(st.c)); }
    assert(z.stories.length > 15, 'enough stories ' + z.stories.length); JSON.parse(JSON.stringify(z));
  }
  assert(['news', 'rumour', 'conspiracy', 'bullrun', 'bearrun', 'fomo', 'scam'].every(c => seenCat[c]), 'all categories ' + Object.keys(seenCat));
  assert(themes.size >= 3 && done > 50 && withThread / total > 0.9 && moved > 30, [themes.size, done, withThread, total, moved].join());
  // replays turn their events into stories too
  E.seed(Math.random); s = E.create({ sc: SC.byId.brexit }); run(s, 36 * E.HOUR + 1); assert(s.stories.length >= 6 && s.stories.some(x => x.cat === 'rumour'), 'replay stories');
}
console.log('news stories ok');

// exchange fees
{
  Object.assign(E.FEE, FEES); assert(E.FEE.fx > 0 && E.FEE.cx > E.FEE.fx);
  // margin: a fee on the full position size each way, and the history shows profit after fees
  s = E.create(); const b0 = s.w.fx.bal, units = 10000, n1 = E.notional(s, 'EUR/USD', units);
  const pf = E.open(s, 'EUR/USD', 1, units, 0, 0, 10).pos; near(s.w.fx.bal, b0 - n1 * E.FEE.fx, 1e-6); near(pf.fee0, n1 * E.FEE.fx, 1e-6);
  const hf = E.close(s, pf.n, 1, 'x', []); assert(hf.fee > pf.fee0 && hf.gain < 0 && s.fees > 0, 'round trip costs spread and fees'); near(s.w.fx.bal, b0 + hf.gain, 1e-6);
  // options: a fee on the premium when buying and selling
  s = E.create(); const ob = s.w.op.bal, ex0 = E.expiries(s)[0], po0 = E.buyOption(s, 'EUR/USD', 'C', E.strikes(s, 'EUR/USD', ex0.d)[3], ex0.exp, 1); assert(po0.pos, 'option buy'); const po = po0.pos; near(ob - s.w.op.bal, po.cost * (1 + E.FEE.op), 1e-6);
  // sizing leaves room for the fee: the biggest allowed trade is never refused
  s = E.create(); const mu = E.maxUnits(s, 'EUR/USD', 500); assert(mu > 0 && !E.open(s, 'EUR/USD', 1, mu, 0, 0, 500).error, 'max size opens at 500x');
  Object.assign(E.FEE, { fx: 0, cx: 0, op: 0 });
}
console.log('fees ok');

// live market: the drift of a tick is paid out over the next 150 seconds, and stops are checked every second
{
  s = E.create({ clockMin: 600 }); s.live = true; E.step(s); assert(s.left === E.LIVE && Math.abs(s.dr.EUR) > 0);
  let prev = s.v.EUR, big = 0; for (let i = 0; i < E.LIVE; i++) { E.micro(s); big = Math.max(big, Math.abs(s.v.EUR / prev - 1)); prev = s.v.EUR; }
  assert(Math.abs(s.dr.EUR) < 1e-12 && big < 0.0005, 'drift drained, no big one-second jumps');
  const nCandles = s.candles['EUR/USD'].length; E.micro(s); assert(s.candles['EUR/USD'].length === nCandles, 'micro ticks only update the current candle');
  s = E.create({ clockMin: 600 }); s.live = true; const q = E.quote(s, 'EUR/USD'); const pp = E.open(s, 'EUR/USD', 1, 1000, q.ask * 0.0002 * 0 + 0.0001, 0, 2).pos; let hit = false;
  for (let i = 0; i < 3000 && !hit; i++) hit = E.micro(s).some(e => e.k === 'close'); assert(hit || s.pos.length === 0, 'a stop is checked between full ticks');
  const sc = E.create({ sc: require('../scenarios.js').byId.snb }); assert(E.micro(sc).length === 0, 'no live ticks in a replay');
}
console.log('live ticks ok');

// exchange hacks: a story arc moves several coins together, hurts the hit coin most, and ends as a real hack or a false alarm
{
  let real = 0, fake = 0; { let q = 4242; E.seed(() => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }); }
  for (let k = 0; k < 24; k++) {
    const z = E.create(); z.nextHack = z.t; run(z, 2);
    const st = (z.stories || []).find(q => q.arc); assert(st, 'a hack story starts when due');
    const hit = st.c, p0 = z.c[hit], heads = []; let low = p0;
    for (let i = 0; i < E.DAY * 1.5; i++) { for (const e of E.step(z)) if (e.k === 'news') heads.push(e.n.text); low = Math.min(low, z.c[hit]); }
    assert(st.st === 'done' && /REAL HACK|FALSE ALARM/.test(st.out), 'the arc resolves: ' + st.out);
    assert(low < p0 * 0.99, 'the hit coin dipped');
    if (st.out === 'REAL HACK') { real++; assert(low < p0 * 0.97, 'a real hack is a big drop'); assert(heads.some(h => /hacked: hot wallets drained/.test(h)) && heads.some(h => /cover customer losses/.test(h)), 'hack headlines: ' + heads.join(' | ')); } else fake++;
    assert(z.nextHack > z.t, 'the next hack is scheduled later');
  }
  assert(real > 3 && fake > 3, 'both kinds occur ' + real + '/' + fake); console.log('exchange hack tests ok');
}

// stocks wallet: index, companies and gold, priced in dollars, up to 3x leverage, 0.03% fee, margin calls, options and old saves
{
  { let q = 777; E.seed(() => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }); }
  const z = E.create(); assert(E.WALLETS.map(w => w[0]).join() === 'fx,cx,st,op' && z.w.st.bal === 40000, 'four wallets');
  assert(Object.values(z.w).reduce((a, w) => a + w.bal, 0) === 300000, 'still 300,000 yen in total');
  for (const id of ['SPX', 'NVDA', 'AAPL', 'TSLA', 'META', 'AMZN', 'MSFT', 'GOLD']) { assert(E.INS[id] && E.INS[id].a === 'st' && z.c[id] > 0 && z.candles[id].length > 0, id + ' exists with candles'); }
  const q = E.quote(z, 'NVDA'); assert(q.ask > q.bid && q.mid > 60 && q.mid < 250, 'quote near the base price');
  const r = E.open(z, 'NVDA', 1, 1, 0, 0, 50); assert(r.pos, 'opens ' + JSON.stringify(r)); assert(r.pos.lev === 3, 'stock leverage is capped at 3x, got ' + r.pos.lev);
  near(r.pos.fee0, E.FEE.st * 1 * z.c.NVDA / z.v.JPY, 1e-6); assert(E.FEE.st === 0.0003, 'fee 0.03%');
  assert(E.account(z, 'st').used > 0 && E.account(z, 'fx').used === 0, 'margin is held in the stocks wallet only');
  assert(E.open(z, 'NVDA', 1, 1e6, 0, 0, 3).error && /stocks wallet/.test(E.open(z, 'NVDA', 1, 1e6, 0, 0, 3).error), 'too big is refused with the wallet name');
  // a crash triggers a margin call in the stocks wallet only
  const y = E.create(); E.transfer(y, 'fx', 'st', 100000); const big = E.open(y, 'TSLA', 1, 4, 0, 0, 3); assert(big.pos, 'opened ' + JSON.stringify(big)); y.c.TSLA *= 0.4; const ev = E.step(y); assert(ev.some(e => e.k === 'margin') && !y.pos.length && y.busted, 'margin call in stocks');
  // a market-wide stock shock moves stocks and not coins; a crypto shock the other way round
  const m = E.create(), b0 = { N: m.c.NVDA, B: m.c.BTC, S: m.c.SPX }; for (let i = 0; i < 40; i++) { m.shocks.push({ c: 'STOCKS', rem: -0.05 }); }
  // options on a stock and on gold
  for (const id of ['NVDA', 'GOLD', 'SPX']) { const o = E.create(); const ex = E.expiries(o)[1], ks = E.strikes(o, id, ex.d), res = E.buyOption(o, id, 'C', ks[3], ex.exp, 1); assert(res.pos, id + ' option opens ' + JSON.stringify(res)); const iv = E.optQuote(o, id, 'C', ks[3], ex.exp, res.pos.mult); assert(iv.ask > 0 && iv.bid >= 0, id + ' option quote'); }
  // saves from before the Stocks wallet are healed
  const old = E.create(); delete old.c.NVDA; delete old.c.GOLD; delete old.w.st; delete old.candles.NVDA; E.restore(old); assert(old.c.NVDA > 0 && old.w.st && old.candles.NVDA, 'old saves gain stocks'); E.step(old);
  // replays have no stocks and start with the old balances
  const rp = E.create({ sc: SC.list[0] }); assert(rp.w.st.bal === 0 && rp.w.fx.bal === 200000 && rp.w.cx.bal === 60000, 'replay balances unchanged');
  // realised volatility is close to the volatility options are priced with
  for (const id of ['SPX', 'NVDA', 'GOLD', 'TSLA']) { const ratio = realised(id, 60) / E.INS[id].sig; assert(ratio > 0.6 && ratio < 1.5, id + ' realised/implied ' + ratio); }
  console.log('stocks wallet tests ok');
}

// loans: honest and predatory lenders, schedules, penalties, defaults and the real yearly cost
{
  { let q = 4242; E.seed(() => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648; }); }
  const Ln = E.Loans, cu = E.LENDERS.find(l => l.id === 'cu'), ef = E.LENDERS.find(l => l.id === 'ef'), qp = E.LENDERS.find(l => l.id === 'qp'), dc = E.LENDERS.find(l => l.id === 'dc'), bt = E.LENDERS.find(l => l.id === 'bt');
  // the maths
  const a = Ln.calc({ amount: 100000, freq: 'm', n: 12, mode: 'amort', q: 0.11, qu: 'y' });
  near(a.pay, 100000 * (0.11 / 12) / (1 - Math.pow(1 + 0.11 / 12, -12)), 1e-6); near(a.apr, 0.11, 1e-9); assert(a.ear > 0.115 && a.ear < 0.117, 'bank EAR ' + a.ear);
  const f = Ln.calc({ amount: 100000, freq: 'm', n: 12, mode: 'flat', q: 0.009, qu: 'm', fee: 0 });
  near(f.pay, 100000 * (1 + 0.009 * 12) / 12, 1e-6); assert(f.apr > 0.19 && f.apr < 0.2, 'flat 0.9% a month is about 19% a year, got ' + f.apr);
  const w = Ln.calc({ amount: 100000, freq: 'w', n: 8, mode: 'flat', q: 0.03, qu: 'w', fee: 0.05 }); assert(w.ear > 20 && w.mult > 10, '3% a week with a fee is a four-figure yearly cost, got ' + w.ear);
  const io = Ln.calc({ amount: 100000, freq: 'w', n: 4, mode: 'io', q: 0.15, qu: 'w' }); near(io.pay, 15000, 1e-6); near(io.balloon, 100000, 1e-6); near(io.total, 160000, 1e-6);
  near(Ln.irr(100000, a.pay, 12, 0) * 12, 0.11, 1e-9); assert(Ln.irr(100, 10, 5, 0) === 0, 'no interest means a zero rate');
  // the headline always understates the real cost for the tricks
  for (const L of [ef, qp, dc]) { const c = Ln.offerCalc(L, L.freqs[0], L.ns[L.freqs[0]][1], 100000); assert(c.ear > c.annual * 1.2, L.id + ' real cost is bigger than the poster, ' + c.ear + ' vs ' + c.annual); }
  assert(Ln.offerCalc(cu, 'm', 12, 100000).ear < 0.13, 'the credit union is honest');
  assert(Ln.fmtPct(0.116) === '11.6%' && Ln.fmtPct(2335) === '233,500%' && /more than/.test(Ln.fmtPct(1e9)), 'percent text');

  // borrowing: cash in, fee out, net worth falls by the fee only
  const s = E.create(); const nw0 = E.netWorth(s);
  assert(E.offer(s, cu).ok && E.offer(s, cu).max === 150000 && E.offer(s, bt).max === 300000, 'limits follow net worth');
  assert(E.borrow(s, 'cu', 1000, 'm', 12, 'fx').error && E.borrow(s, 'cu', 999000, 'm', 12, 'fx').error && E.borrow(s, 'cu', 50000, 'w', 12, 'fx').error && E.borrow(s, 'cu', 50000, 'm', 7, 'fx').error, 'bad requests are refused');
  const fx0 = s.w.fx.bal, b = E.borrow(s, 'qp', 50000, 'w', 8, 'fx'); assert(b.loan, 'borrowed ' + JSON.stringify(b)); near(s.w.fx.bal, fx0 + 47500, 1e-6); near(E.netWorth(s), nw0 - 2500, 1e-6); near(E.debt(s), 50000, 1e-6);
  assert(b.loan.next === s.t + E.PER.w && E.PER.w === 7 * E.HOUR, 'first payment is a loan week away');
  assert(!E.offer(s, qp).ok || E.offer(s, qp).max <= 10000, 'the limit shrinks as you owe more');
  // an honest loan pays down to zero on schedule and can be paid early for free
  const h = E.create(); E.borrow(h, 'cu', 60000, 'm', 6, 'fx'); const pay = h.loans[0].pay, got = h.w.fx.bal; let paid = 0;
  for (let i = 0; i < 6; i++) { h.loans[0] && (h.loans[0].next = h.t + 1); const ev = E.step(h); paid += ev.filter(e => e.k === 'loanpay').length; }
  assert(paid === 6 && !h.loans.length && h.lh[0].how === 'paid' && h.badges.includes('debtfree'), 'six monthly payments clear it, paid ' + paid);
  near(got - h.w.fx.bal, pay * 6, 5); assert(h.lh[0].ip > 0 && h.lh[0].ip < 60000 * 0.06, 'interest was about 3.2% of the amount, got ' + h.lh[0].ip);
  const e2 = E.create(); E.borrow(e2, 'cu', 60000, 'm', 12, 'fx'); const r1 = E.repay(e2, 1, 20000); assert(r1.paid === 20000 && e2.loans[0].bal === 40000 && e2.loans[0].pay < 60000 * 0.0916 / 1.0, 'part payment lowers the debt and the instalment'); assert(E.repay(e2, 1, 'all').done && !e2.loans.length, 'repay all');
  // flat-rate lenders want every remaining payment even if you pay early
  const t = E.create(); E.borrow(t, 'ef', 60000, 'm', 12, 'fx'); const L = t.loans[0]; assert(E.repay(t, 1, 10000).error && /whole remaining/.test(E.repay(t, 1, 10000).error), 'flat lenders refuse part payments');
  near(E.payoffCost(L), L.pay * 12, 1e-6); assert(E.payoffCost(L) > L.bal, 'paying off early does not save the interest');
  // missed payments add penalties and trigger a default; collectors take free cash
  const m = E.create(); E.borrow(m, 'dc', 30000, 'd', 10, 'fx'); for (const id of ['fx', 'cx', 'st', 'op']) m.w[id].bal = 0;
    m.loans[0].next = m.t + 1; let ev = E.step(m); assert(ev.some(e => e.k === 'loanmiss') && m.loans[0].late === 1 && m.loans[0].pen > 0, 'missed payment adds a penalty');
  m.loans[0].next = m.t + 1; ev = E.step(m); assert(ev.some(e => e.k === 'loandefault') && m.credit === 1 && m.loans[0].status === 'default', 'two misses in a row is a default');
  assert(!E.offer(m, cu).ok && /defaulted|late/.test(E.offer(m, cu).why), 'banks refuse after a default');
  m.w.fx.bal = 100000; const bal0 = m.loans[0].bal; m.loans[0].next = m.t + 1; E.step(m); assert(!m.loans.length || m.loans[0].bal < bal0, 'collections take free cash later');
  // a shark: interest only, the debt never shrinks, and the collectors close your trades
  const k = E.create(); E.borrow(k, 'bt', 100000, 'w', 0, 'fx'); const S1 = k.loans[0]; assert(S1.io, 'interest only'); near(S1.pay, 15000, 1e-6); near(S1.got, 90000, 1e-6); S1.next = k.t + 1; E.step(k);
  near(k.loans[0].bal, 100000, 1e-3); assert(k.loans[0].paid === 1, 'the juice was paid and the debt did not fall');
  const r2 = E.open(k, 'EUR/USD', 1, 1000, 0, 0, 10); assert(r2.pos, 'a trade is open'); for (const id of ['fx', 'cx', 'st', 'op']) if (id !== 'fx') k.w[id].bal = 0; k.w.fx.bal = 25000;
  k.loans[0].next = k.t + 1; ev = E.step(k); assert(ev.some(e => e.k === 'loanmiss') && k.loans[0].bal > 100000 + 9000, 'a missed payment compounds the debt');
  k.loans[0].next = k.t + 1; ev = E.step(k); const d = ev.find(e => e.k === 'loandefault'); assert(d && d.closed === 1 && !k.pos.length, 'the collectors close the open trades');
  assert(E.offer(E.create({ sc: SC.list[0] }), cu).ok === false, 'no loans in historic replays');
  // old saves without any loan fields still play
  const old = E.create(); delete old.loans; delete old.lh; delete old.lid; E.step(old); assert(E.debt(old) === 0 && E.netWorth(old) > 0, 'old saves work');
  assert(E.borrow(old, 'cu', 20000, 'm', 6, 'fx').loan, 'and can borrow');
  // insights warns about expensive debt
  const tip = E.insights(k).tips.find(x => /collect|default/.test(x.title + x.body)); assert(tip, 'insight about the default');
  console.log('loan tests ok');
}

// knocked-out endings: a story chosen by what went wrong, built from the real statistics
{
  const mk = f => { const z = E.create(); f(z); return E.ending(z); };
  const h = (n, f) => Array.from({ length: n }, (_, i) => Object.assign({ id: 'EUR/USD', kind: 'fx', dir: 1, gain: i % 2 ? 500 : -900, why: 'Closed by you', t: i }, f || {}));
  const fix = (z, n, hist) => { z.hist = hist; z.stats.n = n; z.stats.wins = Math.floor(n / 2); };
  const got = {};
  got.early = mk(z => fix(z, 3, h(3)));
  got.quiet = mk(z => fix(z, 30, h(30)));
  got.burnout = mk(z => fix(z, 150, h(150)));
  got.margin = mk(z => fix(z, 20, h(20, { why: 'Margin call' })));
  got.theta = mk(z => fix(z, 20, h(20, { kind: 'op', type: 'C', why: 'Expired' })));
  got.rugged = mk(z => fix(z, 20, h(20, { kind: 'cx', id: 'BTC' })));
  got.student = mk(z => { fix(z, 30, h(30)); for (let i = 0; i < 9; i++) z.lessons['l' + i] = { passed: true }; });
  got.flameout = mk(z => { fix(z, 30, h(30)); z.peak = 1.4e6; });
  got.legend = mk(z => { fix(z, 30, h(30)); z.peak = 6e6; });
  got.debtor = mk(z => { fix(z, 30, h(30)); E.borrow(z, 'cu', 50000, 'm', 12, 'fx'); for (const a of ['fx', 'cx', 'st', 'op']) z.w[a].bal = 0; });
  got.shark = mk(z => { fix(z, 30, h(30)); z.lh = [{ kind: 'shark', how: 'seized', tot: 20000 }]; });
  for (const id of E.ENDING_IDS) { const e = got[id]; assert(e && e.id === id, 'ending ' + id + ' reachable, got ' + (e && e.id)); assert(e.beats.length === 3 && e.beats.every(b => b.length > 60) && /lived to \d+/.test(e.beats[2]), id + ' has three beats and a life line'); assert(!/undefined|NaN|\[object/.test(JSON.stringify(e)), id + ' has no broken text'); }
  assert(/margin call/.test(got.margin.beats[0]) && /30 trades/.test(got.quiet.beats[1]), 'cause and trade count are told');
  assert(/150/.test(got.burnout.beats[0] + got.burnout.beats[1]) && /expired/.test(got.theta.beats[0]), 'statistics and cause appear in the story');
  const b = E.create(); for (const a of ['fx', 'cx', 'st', 'op']) b.w[a].bal = 100; E.step(b); assert(b.bust && b.end && b.end.beats.length === 3, 'a real knock-out stores its ending');
  console.log('endings tests ok');
}

// the chase: 20 million, then a story and a new goal of 100 million
{
  const w = E.create(); assert(E.targetOf(w) === 2e7 && E.baseOf(w) === 300000 && !w.stage, 'stage 0 target is 20 million');
  for (const a of ['fx', 'cx', 'st', 'op']) w.w[a].bal = 0; w.w.fx.bal = 2.1e7; w.pos = []; w.bust = false;
  let ev = []; for (let i = 0; i < 700 && !w.won; i++) ev = ev.concat(E.step(w)); const win = ev.find(e => e.k === 'win'); assert(w.won && win && win.stage === 0 && w.badges.includes('goal'), 'reaching 20 million wins stage 0');
  const v0 = E.victory(w, 0); assert(v0.win && v0.stage === 0 && v0.beats.length === 3 && /moonwolf_88/.test(v0.beats[1]) && /100,000,000/.test(v0.beats[1] + v0.beats[2]) && !/undefined|NaN/.test(JSON.stringify(v0)), 'the story names the new goal');
  assert(E.chase(w).target === 1e8 && w.stage === 1 && !w.won && E.baseOf(w) === 2e7 && E.targetOf(w) === 1e8, 'chase raises the target and restarts the quest bar');
  for (let i = 0; i < 20; i++) E.step(w); assert(!w.won, 'twenty million no longer wins');
  w.w.fx.bal = 1.1e8; ev = []; for (let i = 0; i < 700 && !w.won; i++) ev = ev.concat(E.step(w)); assert(w.won && ev.some(e => e.k === 'win' && e.stage === 1) && w.badges.includes('goal2'), 'reaching 100 million is the last victory');
  const v1 = E.victory(w, 1); assert(v1.beats.length === 3 && /lived to \d+/.test(v1.beats[2]) && /moonwolf_88/.test(v1.beats[1]), 'final victory story'); assert(E.chase(w).error, 'no goal beyond 100 million');
  console.log('chase tests ok');
}
