// Run with: node tests/stocksim.test.js
const assert = require('assert'), S = require('../stocksim.js'), D = require('../stockdata.js');
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, a + ' is not ' + b);
const mk = (path, extra) => Object.assign({ id: 't', pre: 2, days: path.length - 2, px: path, bh: 0, news: [] }, extra);
const run = (s, n) => { const all = []; for (let i = 0; i < n; i++) all.push(...S.step(s)); return all; };

// prices are indexed to 100 on the first playable day
let rep = mk([90, 95, 100, 110, 120, 100, 80, 60, 55, 50]), s = S.create(rep);
near(S.price(s), 100); near(s.p[0], 90);

// a long trade: margin 50% of cash at 2x leverage, fee 0.03% of the position each way
let r = S.open(s, { dir: 1, pct: 50, lev: 2 }); assert(r.pos, 'opens');
near(r.pos.margin, 150000); near(r.pos.notional, 300000); near(r.pos.units, 3000); near(s.cash, 300000 - 300000 * S.FEE);
run(s, 2); near(S.price(s), 120); near(S.unreal(s), 60000);
const h = S.close(s, 'Closed by you'); near(h.gain, 60000 - 300000 * S.FEE - 3000 * 120 * S.FEE); assert(!s.pos);
near(s.cash, 300000 + h.gain); assert(S.open(s, { dir: 1, pct: 100, lev: 1 }).pos, 'can trade again after closing');

// a short with a stop: gapped stops fill at the close price, not the stop price
s = S.create(rep); S.open(s, { dir: -1, pct: 100, lev: 1, sl: 5 });
assert(s.pos.sl > 100 && Math.abs(s.pos.sl - 105) < 1e-9, 'short stop is above the entry');
let ev = run(s, 1); assert(ev.some(e => e.k === 'close' && e.h.why === 'Stop loss') && Math.abs(S.price(s) - 110) < 1e-9, 'stop hit at the next close'); assert(Math.abs(s.hist[0].px1 - 110) < 1e-9, 'fills at the gapped price');

// take profit on a long
s = S.create(rep); S.open(s, { dir: 1, pct: 100, lev: 1, tp: 15 }); ev = run(s, 2); assert(s.hist[0].why === 'Take profit' && Math.abs(s.hist[0].px1 - 120) < 1e-9);

// the margin call closes the trade at the quoted liquidation price (or the next close), and cash never goes below zero
s = S.create(rep); S.open(s, { dir: 1, pct: 100, lev: 5 }); const lp = S.liqPx(s); assert(lp < 100 && lp > 80, 'liquidation price below entry: ' + lp);
ev = run(s, 4); assert(s.hist[0].why === 'Margin call' && s.cash >= 0, 'margin call fired'); assert(Math.abs(S.price(s) - 80) < 1e-9, 'at the first close below the liquidation level');
// at 1x a 50% fall does not liquidate
s = S.create(mk([100, 100, 100, 70, 60, 55, 54, 53])); S.open(s, { dir: 1, pct: 100, lev: 1 }); run(s, 4); assert(s.pos && s.pos.dir === 1, 'no margin call at 1x down 45%');

// rules: one trade at a time, leverage limited to the list
s = S.create(rep); S.open(s, { dir: 1, pct: 10, lev: 2 }); assert(S.open(s, { dir: 1, pct: 10, lev: 2 }).error, 'only one trade at a time');
s = S.create(rep); assert(S.open(s, { dir: 1, pct: 10, lev: 500 }).pos.lev === 1, 'unlisted leverage falls back to 1x');
assert(!S.LEVS.some(l => l > 5), 'max 5x');

// the replay ends on the last day and closes any open trade
s = S.create(rep); S.open(s, { dir: 1, pct: 100, lev: 1 }); ev = run(s, 20); assert(s.ended && ev.some(e => e.k === 'end') && s.hist.length === 1 && s.hist[0].why === 'Replay ended' && !s.pos);
const rp = S.report(s, rep); assert(rp.trades === 1 && typeof rp.ret === 'number' && Array.isArray(rp.tips));
// staying out is reported and explained
s = S.create(mk([100, 100, 100, 90, 80, 70], { bh: -30 })); run(s, 10); assert(/stayed out/.test(S.report(s, { bh: -30 }).tips[0]) && S.report(s, { bh: -30 }).ret === 0);

// a wiped-out account is a knockout
s = S.create(mk([100, 100, 100, 100, 100, 40, 40, 40, 40, 40, 40, 40], { bh: 0 })); S.open(s, { dir: 1, pct: 100, lev: 5 }); run(s, 6); assert(s.cash < 3000 && s.bust && s.ended, 'bust: ' + s.cash);

// real data: every replay is well formed, starts after 60 days of context and tells its story
assert(D.length >= 12, 'replays');
for (const d of D) {
  assert(d.px.length === d.pre + d.days && d.pre === 60 && d.days >= 60, d.id + ' length'); assert(d.px.every(x => x > 0 && isFinite(x)), d.id + ' prices');
  assert(d.news.every(n => n[0] >= 0 && n[0] < d.days), d.id + ' news days'); assert(d.title && d.blurb && d.name && d.lesson && d.from < d.to, d.id + ' text');
  const t = S.create(d); near(S.price(t), 100); let n = 0; while (!t.ended && n++ < 400) S.step(t); assert(t.ended && t.day === d.days - 1, d.id + ' plays to the end');
  const play = d.px.slice(d.pre), bh = (play[play.length - 1] / play[0] - 1) * 100; assert(Math.abs(bh - d.bh) < 0.2, d.id + ' buy and hold matches: ' + bh + ' vs ' + d.bh);
}
assert(new Set(D.map(d => d.id)).size === D.length, 'unique ids');
// buying and holding through the whole replay reproduces buy and hold (before fees)
for (const d of D) { const t = S.create(d); S.open(t, { dir: 1, pct: 100, lev: 1 }); let n = 0; while (!t.ended && n++ < 400) S.step(t); if (t.hist[0].why === 'Replay ended') assert(Math.abs(S.report(t, d).ret - d.bh) < Math.max(1, Math.abs(d.bh) * 0.02) + 0.3, d.id + ' hold return ' + S.report(t, d).ret + ' vs ' + d.bh); }
console.log('stock replay tests passed (' + D.length + ' replays)');
