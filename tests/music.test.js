// Music tests: the note generator is pure. Run with: node tests/music.test.js
const assert = require('assert'), Mu = require('../music.js');
const ok = m => console.log('ok  ' + m);
for (const t of Object.keys(Mu.THEMES)) {
  const a = Mu.bar(t, 3), b = Mu.bar(t, 3); assert.deepStrictEqual(a, b); assert.strictEqual(a.steps.length, 16);
  let lead = 0, bass = 0, drums = 0;
  for (let n = 0; n < 32; n++) for (const s of Mu.bar(t, n).steps) {
    for (const v of [s.lead, s.bass, s.arp]) if (v != null) assert(v >= 20 && v <= 100 && Number.isFinite(v), t + ' note range ' + v);
    if (s.lead != null) lead++; if (s.bass != null) bass++; if (s.kick || s.snare || s.hat) drums++;
  }
  assert(lead > 8 && bass > 8, t + ' has a melody and a bass line'); if (Mu.THEMES[t].drums === 'none') assert.strictEqual(drums, 0);
  ok(t + ': ' + Mu.THEMES[t].name + ' (' + lead + ' lead notes, ' + bass + ' bass notes in 32 bars)');
}
assert.notDeepStrictEqual(Mu.bar('story', 0).steps, Mu.bar('story', 1).steps); ok('bars differ along the loop');
assert.notDeepStrictEqual(Mu.bar('story', 0).steps.map(s => s.lead), Mu.bar('market', 0).steps.map(s => s.lead)); ok('themes sound different');
assert.strictEqual(Mu.themeFor('story'), 'story'); assert.strictEqual(Mu.themeFor('loans'), 'loans'); assert.strictEqual(Mu.themeFor('academy'), 'learn'); assert.strictEqual(Mu.themeFor('zzz'), 'market'); ok('each screen maps to a theme');
assert.strictEqual(Mu.on, false); Mu.setTheme('fall'); assert.strictEqual(Mu.theme, 'fall'); ok('theme can be set before playing');
assert.strictEqual(Mu.muted, true); assert(Mu.SFX_NAMES.includes('coin') && Mu.SFX_NAMES.length >= 6); Mu.sfx('coin'); Mu.setSfxVolume(2); assert.strictEqual(Mu.sfxVol, 1); Mu.setSfxVolume(0.4); ok('sound starts muted, has effects and a separate effects volume');
console.log('music tests passed');
