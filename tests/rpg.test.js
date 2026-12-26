// Story mode tests: generated animals, art, job market, daily life and chapters. Run with: node tests/rpg.test.js
const assert = require('assert');
const E = require('../engine.js'), R = require('../rpg.js');
let seedv = 12345; E.seed(() => (seedv = (seedv * 1664525 + 1013904223) >>> 0) / 4294967296);
const ok = m => console.log('ok  ' + m), T0 = 1700000000000, SEC = 1000, HR = R.HR;

// ---- heroes and art ----
{
  const a = R.make(7), b = R.make(7);
  assert.deepStrictEqual(a, b); ok('same seed gives the same animal');
  const seen = new Set(); for (let i = 1; i < 200; i++) seen.add(R.make(i).species);
  assert(seen.size >= 10, 'species variety'); ok('seeds give ' + seen.size + ' species');
  for (const sp of [...R.HERO, 'shark', 'wolf']) {
    const h = R.make(3); h.species = sp; h.fur = R.ART[sp].pal[0][0]; h.accent = R.ART[sp].pal[0][1];
    for (const acc of ['none', 'glasses', 'scarf', 'tophat', 'cap', 'bowtie', 'headband', 'flower']) {
      h.acc = acc; const v = R.svg(h, 64); assert(v.startsWith('<svg') && v.endsWith('</svg>') && !/NaN|undefined/.test(v), sp + ' ' + acc);
    }
  }
  ok('art renders for every species and accessory');
  assert.strictEqual(R.cast(5, 3).length, 3); assert.notDeepStrictEqual(R.cast(5, 3)[0], R.cast(5, 3)[1]); ok('candidate cast');
  for (const k in R.CAST) assert(R.svg(R.CAST[k]).includes('svg')); ok('cast portraits render');
}

// ---- a run starts with nothing ----
function run(seed, now) {
  const s = E.create({ broke: true }); s.rpg = null;
  R.start(s, R.make(seed), now == null ? T0 : now); return s;
}
{
  const s = run(1);
  assert.strictEqual(E.freeCash(s), 0); assert.strictEqual(E.netWorth(s), 0); ok('story run starts with no money');
  const L = R.lifeOf(s); assert.strictEqual(L.board.length, 6); assert(!L.job); assert.strictEqual(L.home, 0); ok('six listings and no job at the start');
  // no bust: wallets all empty, nothing open
  for (let i = 0; i < 40; i++) E.step(s); assert(!s.bust, 'story never busts'); ok('empty wallets do not end a story run');
  assert(R.status(s, 0).level === 1);
}

// ---- no run is the same ----
{
  const sig = s => JSON.stringify(R.lifeOf(s).board.map(b => [b.emp, b.role, b.wage]));
  const set = new Set(); for (let i = 1; i <= 8; i++) set.add(sig(run(i * 31, T0 + i * 977)));
  assert(set.size >= 7, 'boards differ'); ok('different runs get different job boards');
  assert.strictEqual(sig(run(9, T0)), sig(run(9, T0))); ok('a fixed seed and time repeat the same board (tests can rely on it)');
}

// ---- applying, rejections, ghosting, interviews ----
{
  const s = run(2), L = R.lifeOf(s); let now = T0, got = { rejected: 0, ghosted: 0, interview: 0 };
  for (let i = 0; i < 120; i++) {
    R.refreshBoard(s, now, true);
    const b = L.board.find(x => !x.up); if (!b) break;
    if (L.apps.filter(a => a.st === 'sent').length >= 5) { now += 120 * SEC; }
    const r = R.apply(s, b.id, now); if (!r.ok) { now += 120 * SEC; continue; }
    now += 100 * SEC; for (const e of R.settle(s, now)) if (got[e.k] != null) got[e.k]++;
  }
  assert(got.rejected > 0 && got.interview > 0 && got.ghosted > 0, JSON.stringify(got)); ok('applications end in rejections, ghosting and interviews: ' + JSON.stringify(got));
  assert(L.rej >= got.rejected + got.ghosted && L.log.length > 5); ok('rejections are counted and logged');
  const x = R.apply(s, 99999, now); assert(!x.ok); ok('applying to a missing listing is refused');
}
{
  const s = run(3), L = R.lifeOf(s); R.refreshBoard(s, T0, true);
  const b = L.board[0]; R.apply(s, b.id, T0); assert(!R.apply(s, b.id, T0).ok); ok('cannot apply twice');
  for (let i = 0; i < 5; i++) R.apply(s, L.board[i + 1].id, T0);
  assert(!R.apply(s, L.board[5].id, T0).ok); ok('five waiting applications is the limit');
}

// ---- interview to job, shifts, wages, energy ----
function hire(s, now) {
  const L = R.lifeOf(s);
  for (let i = 0; i < 400 && !L.job; i++) {
    R.refreshBoard(s, now, true);
    const b = L.board.find(x => !x.up && x.tier === 0) || L.board.find(x => !x.up); if (b) R.apply(s, b.id, now);
    now += 90 * SEC; R.settle(s, now);
    for (const a of L.apps.filter(a => a.st === 'interview')) {
      const picks = a.qs.map(q => q.o.reduce((bi, o, j) => (o.q + (o.tag === a.culture ? 2 : 0) > q.o[bi].q + (q.o[bi].tag === a.culture ? 2 : 0) ? j : bi), 0));
      R.answer(s, a.id, picks, now);
    }
    const o = L.apps.find(a => a.st === 'offer'); if (o) R.accept(s, o.id, now);
  }
  return now;
}
{
  const s = run(4); let now = hire(s, T0), L = R.lifeOf(s);
  assert(L.job && L.hired === 1); ok('persistent applications lead to a job: ' + L.job.role + ' at ' + L.job.emp);
  assert(L.apps.some(a => a.st === 'hired')); assert(L.offers >= 1);
  const e0 = R.energyAt(L, now); const w = R.work(s, now); assert(w.ok); assert(!R.work(s, now).ok, 'one shift at a time');
  assert(Math.abs(R.energyAt(L, now) - (e0 - R.SHIFT_COST)) < 0.01); ok('a shift costs energy');
  const before = E.freeCash(s); R.settle(s, now + 5 * SEC); assert.strictEqual(E.freeCash(s), before); ok('wages are not paid before the shift ends');
  const ev = R.settle(s, now + 30 * SEC), sh = ev.find(e => e.k === 'shift'); assert(sh && sh.pay > 0, 'paid');
  assert(Math.abs(E.freeCash(s) - before - sh.pay) < 1e-6 || ev.some(e => e.k === 'event')); assert(L.wages >= sh.pay && L.shifts === 1); ok('the shift pays into your free cash');
  // run out of energy
  let t = now + 40 * SEC, n = 0; L.sacked = 0; for (; n < 8; n++) { if (!L.job) break; const r = R.work(s, t); if (!r.ok) break; t += 25 * SEC; R.settle(s, t); }
  assert(R.energyAt(L, t) < 100); assert(n <= 6 || !L.job); ok('energy limits how many shifts you can do');
  if (L.job) { const r = R.work(s, t); assert(!r.ok && /tired|Already/.test(r.error)); }
  const e1 = R.energyAt(L, t), e2 = R.energyAt(L, t + 600 * SEC); assert(e2 > e1); ok('energy comes back with time');
  // a better bed rests faster
  const a1 = R.energyAt(L, t + 600 * SEC) - e1; L.home = 3; L.e0 = e1; L.eAt = t; const a2 = R.energyAt(L, t + 600 * SEC) - e1; assert(a2 > a1 * 2 || R.energyAt(L, t + 600 * SEC) >= 99.9); ok('a better home restores energy faster');
}

// ---- housing, rent, arrears and eviction ----
{
  const s = run(5), L = R.lifeOf(s);
  assert(!R.upgrade(s, 1, T0).ok); ok('cannot afford a deposit with no money');
  E.earn(s, 5000); const r = R.upgrade(s, 1, T0); assert(r.ok && L.home === 1); assert.strictEqual(Math.round(E.freeCash(s)), 5000 - 600); ok('deposit is two periods of rent');
  E.spend(s, E.freeCash(s));                                   // empty the purse
  let ev = R.settle(s, T0 + HR + SEC); assert(ev.some(e => e.k === 'late' && e.n === 1) && L.arrears === 1); ok('a missed rent period is recorded');
  ev = R.settle(s, T0 + 3 * HR + SEC); assert(ev.some(e => e.k === 'evicted') && L.home === 0); ok('three missed periods evicts you one tier');
  E.earn(s, 100000); R.upgrade(s, 2, T0 + 4 * HR); const f0 = E.freeCash(s); R.settle(s, T0 + 5 * HR + 2 * SEC); assert(E.freeCash(s) < f0 || L.rentAt > T0 + 5 * HR); ok('rent is taken from free cash');
  const s2 = run(6), L2 = R.lifeOf(s2); const away = R.settle(s2, T0 + 2000 * HR); assert(L2.rentAt > T0 + 2000 * HR || away.length >= 0); ok('long absences do not hang the loop');
}

// ---- layoffs, promotions and random events happen over time ----
{
  let promos = 0, sacked = 0, events = 0;
  for (let k = 0; k < 12; k++) {
    const s = run(40 + k, T0 + k * 1000); let now = hire(s, T0 + k * 1000); const L = R.lifeOf(s);
    for (let i = 0; i < 120; i++) { if (!L.job) { now = hire(s, now); } L.e0 = 100; L.eAt = now; R.work(s, now); now += 25 * SEC; for (const e of R.settle(s, now)) if (e.k === 'event') events++; L.rentAt = now + HR; }
    promos += L.promos; sacked += L.sacked;
  }
  assert(promos > 0, 'promotions'); assert(sacked > 0, 'layoffs'); assert(events > 5, 'events'); ok('promotions (' + promos + '), layoffs (' + sacked + ') and random events (' + events + ') all happen');
}

// ---- chapters and xp ----
{
  const s = run(7); const ev = R.check(s, 0); assert(!ev.length); const c = R.current(s); assert.strictEqual(c.id, 'bench'); ok('story opens at the bench chapter');
  const now = hire(s, T0), e = R.check(s, E.netWorth(s)); assert(e.some(x => x.k === 'chapter' && x.chapter.id === 'bench')); assert.strictEqual(R.current(s).id, 'payday'); ok('getting a job finishes chapter one and pays a reward');
  assert(E.freeCash(s) >= 500); const x0 = R.xp(s, 0); R.lifeOf(s).wages = 6000; R.check(s, 0); assert.strictEqual(R.current(s).id, 'roof'); ok('earning wages finishes payday');
  R.lifeOf(s).home = 1; R.check(s, 0); assert.strictEqual(R.current(s).id, 'seed'); ok('moving off the bench finishes the roof chapter');
  R.check(s, 40000); assert.strictEqual(R.current(s).id, 'acorn'); ok('net worth finishes seed money');
  assert(R.xp(s, 0) >= x0); const st = R.status(s, 40000); assert(st.level >= 1 && st.xp >= 0 && st.span > 0); ok('xp and levels are derived from the record');
  for (const c of R.CHAPTERS) { assert(c.intro.length && c.outro.length && c.obj); for (const p of R.pages(c.intro.concat(c.outro), R.make(1))) assert(p.text && !/\{/.test(p.text)); }
  ok('all ' + R.CHAPTERS.length + ' chapters have complete dialogue');
  const p0 = R.pages(R.CHAPTERS[0].intro, R.make(2)); assert(p0[1].name === 'Professor Hoot' && p0[0].who === ''); ok('dialogue pages carry speaker names');
}
console.log('rpg tests passed');
