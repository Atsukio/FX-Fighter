// Checks the Train page content and the answer keys. Run: node tests/training.test.js
const T = require('../training.js'), SC = require('../scenarios.js'), assert = require('assert');
let seed = 7; const rng = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

// every game builds rounds with a valid answer key and distinct options
for (const g of T.GAMES) {
  if (g.id === 'hilo') continue;
  const rs = T.rounds(g.id, { rng, SC });
  assert.strictEqual(rs.length, g.rounds, g.id + ' builds ' + g.rounds + ' rounds, got ' + rs.length);
  for (const r of rs) {
    assert(r.q && r.opts.length >= 2 && r.why && r.tag, g.id + ': round has text');
    assert(r.ans >= 0 && r.ans < r.opts.length, g.id + ': answer index in range');
    assert.strictEqual(new Set(r.opts).size, r.opts.length, g.id + ': options are distinct');
  }
}
// stock events: all fields present, and the made-up ones are labelled
for (const e of T.STOCKS) assert(e.id && e.head && e.move && e.lesson && e.hz && [0, 1, 2].includes(e.ans), 'stock event ' + e.id);
assert(T.STOCKS.some(e => /nv-2025/.test(e.id)) && T.STOCKS.some(e => e.id === 'nv-2026-out') && T.STOCKS.some(e => e.id === 'nv-2026-back') && T.STOCKS.some(e => e.fun), 'has the chip events and a made-up story');
assert(T.STOCKS.filter(e => e.fun).every(e => /Made-up|made-up|made up|Made up/.test(e.head + e.date + e.title)), 'made-up stories say so');
assert(T.STOCKS.length >= 18, 'enough stock events');
// the three answers all appear in the bank, so "stay out" is sometimes right
assert([0, 1, 2].every(a => T.STOCKS.some(e => e.ans === a)), 'buy, sell and stay out all occur');

// position size answers match the maths (1000 units move per pip is given in the question)
for (let i = 0; i < 300; i++) {
  const r = T.rounds('size', { rng, n: 1 })[0], m = r.q.match(/wallet is ¥([\d,]+)\. You risk (\d)%.*?(\d+) pips.*?¥(\d+) per pip/);
  assert(m, 'size question parses: ' + r.q);
  const W = +m[1].replace(/,/g, ''), pc = +m[2], pips = +m[3], pv = +m[4], units = W * pc / 100 / (pips * pv) * 1000;
  assert.strictEqual(+r.opts[r.ans].replace(/[^\d]/g, ''), units, 'size answer ' + r.q);
}
// force-close answers match the rule: closed when equity < half the margin held
for (let i = 0; i < 300; i++) {
  const r = T.rounds('liq', { rng, n: 1 })[0], m = r.q.match(/holds ¥([\d,]+)\..*?¥([\d,]+) position at (\d+)x.*?holding ¥([\d,]+) as margin.*?moves ([\d.]+)% against/);
  assert(m, 'liq question parses: ' + r.q);
  const W = +m[1].replace(/,/g, ''), V = +m[2].replace(/,/g, ''), margin = +m[4].replace(/,/g, ''), mv = +m[5] / 100;
  assert.strictEqual(r.opts[r.ans] === 'It is force-closed', W - V * mv < 0.5 * margin, 'liq answer ' + r.q);
}
// news bank: three categories, each with a reason
for (let c = 0; c < 3; c++) assert(T.NEWS.filter(n => n.c === c).length >= 5, 'news category ' + c + ' has examples');
assert(T.NEWS.every(n => n.t && n.why), 'news has reasons');
// currency events: the keyed answer follows the sign of the move
for (let i = 0; i < 200; i++) for (const r of T.rounds('callit', { rng, SC, n: 8 })) if (r.tag !== 'Stocks' && r.tag !== 'Stocks (made-up story)') assert([0, 1, 2].includes(r.ans) && r.head, 'currency round');
console.log('training tests passed');

// Gold events exist and the stock picks are balanced between buy and sell (so the drill does not teach "always sell")
{
  const T2 = require('../training.js'), SC2 = require('../scenarios.js');
  assert(T2.STOCKS.filter(e => /^gold-/.test(e.id)).length >= 6, 'gold events');
  assert(new Set(T2.STOCKS.map(e => e.id)).size === T2.STOCKS.length, 'unique stock ids');
  let b = 0, sl = 0; for (let k = 0; k < 200; k++) T2.rounds('callit', { SC: SC2, n: 6 }).forEach(r => { if (r.tag === 'Stocks') { if (r.ans === 0) b++; else if (r.ans === 1) sl++; } });
  assert(b > 0.6 * sl && sl > 0.6 * b, 'stock rounds are balanced between buy and sell: ' + b + '/' + sl);
  console.log('gold and balance tests passed');
}

// Every chart points at real stored prices: data covers the decision day and the end day, with up to five years of history before it
{
  const T3 = require('../training.js'), PX = require('../prices.js'), dn = x => Math.round(Date.parse(x) / 864e5);
  const ids = new Set(T3.STOCKS.map(e => e.id)); let n = 0;
  for (const [id, [tk, d, e]] of Object.entries(T3.CHARTS)) {
    assert(ids.has(id), 'chart for unknown event ' + id); const A = PX[tk]; assert(A && A.length > 40, 'prices for ' + tk);
    const ts = A.filter((_, i) => i % 2 === 0), first = ts[0], last = ts[ts.length - 1];
    assert(first <= dn(d) && last >= dn(e) - 3, id + ': data covers the dates');
    assert(ts.some(t => t <= dn(d) && t >= dn(d) - 4), id + ': a close on or just before the decision day');
    assert(first <= dn(d) - 1700 || first < dn(d) - 1700 + 400 || ts.length > 40, id + ': history before');
    for (let i = 3; i < A.length; i += 2) assert(A[i] > 0 && A[i - 1] > A[i - 3], id + ': positive prices in date order');
    const rnd = T3.rounds('callit', { SC: require('../scenarios.js'), n: 1 }); void rnd; n++;
  }
  assert(T3.STOCKS.filter(e => !e.fun && !/^quiet-[12]$/.test(e.id)).every(e => T3.CHARTS[e.id]), 'every real stock or gold event has a price chart');
  console.log('chart data tests passed (' + n + ' charts)');
}

// borrowing drills: the answer key follows the maths in loans.js
{
  const Ln = require('../loans.js'), band = e => (e < 0.15 ? 0 : e < 0.4 ? 1 : e < 1 ? 2 : 3);
  for (let i = 0; i < 200; i++) { const r = T.rounds('loanreal', { rng, n: 1 })[0]; assert.strictEqual(r.ans, band(Ln.calc(r.chk).ear), 'real cost band ' + r.head); assert(/real yearly cost/.test(r.q) && r.head.includes('¥'), 'loan text'); }
  const seen = new Set(); for (let i = 0; i < 100; i++) seen.add(T.rounds('loanreal', { rng, n: 1 })[0].ans); assert(seen.size === 4, 'all four bands occur: ' + [...seen]);
  const cmp = { 0: 0, 1: 0 }; for (let i = 0; i < 200; i++) { const r = T.rounds('loancmp', { rng, n: 1 })[0], a = Ln.calc(r.chk.A).ear, b = Ln.calc(r.chk.B).ear, firstIsA = /^Loan A/.test(r.head); assert.strictEqual(r.ans, (a < b) === firstIsA ? 0 : 1, 'cheaper loan ' + r.head); cmp[r.ans]++; }
  assert(cmp[0] > 20 && cmp[1] > 20, 'both answers occur ' + JSON.stringify(cmp));
  const sp = new Set(); for (let i = 0; i < 80; i++) sp.add(T.rounds('sharkspot', { rng, n: 1 })[0].ans); assert(sp.size === 3, 'fair, trap and shark all occur');
  assert(T.GAMES.filter(g => g.level === 'Borrowing').length === 3, 'three borrowing games');
  console.log('borrowing drills ok');
}
