// FX Fighter music: a tiny procedural 8-bit lofi player (Web Audio, no audio files). Each part of the game has its own theme.
// `bar(theme, n)` is pure (same input, same notes) so it can be tested in Node; the player only runs in a browser, after the first click.
(function (root) {
  const MAJ = [0, 4, 7], MIN = [0, 3, 7];
  const THEMES = {
    story: { name: 'Meadow lofi', bpm: 74, root: 60, scale: [0, 2, 4, 7, 9], prog: [0, 9, 5, 7], ch: [[0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 10]], swing: 0.16, dens: 0.34, lead: 'square', drums: 'lofi', lp: 2600 },
    market: { name: 'Trading floor', bpm: 104, root: 57, scale: [0, 3, 5, 7, 10], prog: [0, 0, 5, 7], ch: [MIN, MIN, MAJ, MAJ], swing: 0.06, dens: 0.5, lead: 'square', drums: 'drive', lp: 4200 },
    learn: { name: 'Library hours', bpm: 66, root: 65, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 5, 2, 7], ch: [MAJ, MAJ, MIN, MAJ], swing: 0.1, dens: 0.26, lead: 'tri', drums: 'soft', lp: 2200 },
    loans: { name: 'Back-alley bank', bpm: 84, root: 62, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 8, 5, 7], ch: [MIN, MAJ, MAJ, MAJ], swing: 0, dens: 0.2, lead: 'square', drums: 'sparse', lp: 1800 },
    victory: { name: 'Summit fanfare', bpm: 122, root: 67, scale: [0, 2, 4, 7, 9], prog: [0, 5, 7, 0], ch: [MAJ, MAJ, MAJ, MAJ], swing: 0, dens: 0.62, lead: 'square', drums: 'drive', lp: 5200 },
    fall: { name: 'Last train home', bpm: 58, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 8, 3, 7], ch: [MIN, MAJ, MAJ, MAJ], swing: 0.05, dens: 0.18, lead: 'tri', drums: 'none', lp: 1500 },
  };
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const prng = seed => { let q = seed >>> 0; return () => { q = (q + 0x6D2B79F5) >>> 0; let x = Math.imul(q ^ (q >>> 15), q | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
  // one bar = 16 sixteenth-note steps. Each step may hold a lead note, a bass note and drum hits (all MIDI numbers or flags).
  function bar(theme, n) {
    const T = THEMES[theme] || THEMES.story, r = prng(hash(theme) + (n % 16) * 7919), i = n % T.prog.length, rootNote = T.root + T.prog[i], chord = T.ch[i].map(x => rootNote + x);
    const steps = Array.from({ length: 16 }, () => ({ lead: null, len: 1, bass: null, arp: null, kick: 0, snare: 0, hat: 0 }));
    let deg = Math.floor(r() * T.scale.length);
    for (let s = 0; s < 16; s++) {
      const st = steps[s], strong = s % 4 === 0 ? 1.5 : s % 2 === 0 ? 1 : 0.55;
      if (r() < T.dens * strong) { deg = Math.max(0, Math.min(T.scale.length * 2 - 1, deg + Math.floor(r() * 5) - 2)); const o = deg >= T.scale.length ? 12 : 0; st.lead = T.root + 12 + T.scale[deg % T.scale.length] + o + (T.prog[i] > 6 ? 0 : 0); st.len = 1 + Math.floor(r() * 3); }
      if (s === 0 || s === 8 || (s === 6 && r() < 0.5) || (s === 12 && r() < 0.4)) st.bass = chord[0] - 12;
      if (s % 2 === 0 && T.drums !== 'none') st.arp = chord[(s / 2) % chord.length] + 12;
      const d = T.drums;
      if (d === 'lofi') { if (s === 0 || s === 10) st.kick = 1; if (s === 4 || s === 12) st.snare = 1; if (s % 2 === 0) st.hat = r() < 0.7 ? 1 : 0; }
      else if (d === 'drive') { if (s % 4 === 0) st.kick = 1; if (s === 4 || s === 12) st.snare = 1; st.hat = 1; }
      else if (d === 'soft') { if (s === 0) st.kick = 1; if (s % 4 === 2) st.hat = 1; }
      else if (d === 'sparse') { if (s === 0 || s === 8) st.kick = 1; if (s === 12) st.snare = 1; }
    }
    return { chord, steps, bpm: T.bpm };
  }
  const THEME_FOR = { story: 'story', trade: 'market', news: 'market', replays: 'market', insights: 'learn', profile: 'story', academy: 'learn', train: 'learn', loans: 'loans' };
  const themeFor = view => THEME_FOR[view] || 'market';

  // ---------- player (browser only) ----------
  let ctx, master, sfxBus, filt, wob, noiseBuf, timer, on = false, muted = true, sv = 0.7, vol = 0.5, theme = 'story', pending = null, step = 0, barN = 0, cur = null, tNext = 0;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function ensure() {
    if (ctx) return true; const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.18 * vol; sfxBus = ctx.createGain(); sfxBus.gain.value = 0.3 * sv; sfxBus.connect(ctx.destination); filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = THEMES[theme].lp;
    const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(); dl.delayTime.value = 0.28; fb.gain.value = 0.28; wet.gain.value = 0.22;
    master.connect(filt); filt.connect(ctx.destination); filt.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(ctx.destination);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.35; lg.gain.value = 9; lfo.connect(lg); lfo.start(); wob = lg;   // slow tape wobble
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function tone(f, t, dur, type, v) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; wob.connect(o.detune);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.05, dur));
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t, dur, type, freq, v) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
  }
  function kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.2); }
  function play(st, t, sd, T) {
    if (st.lead != null) tone(mtof(st.lead), t, st.len * sd * 0.9, T.lead === 'tri' ? 'triangle' : 'square', T.lead === 'tri' ? 0.32 : 0.16);
    if (st.arp != null) tone(mtof(st.arp), t, sd * 1.6, 'square', 0.045);
    if (st.bass != null) tone(mtof(st.bass), t, sd * 3, 'triangle', 0.5);
    if (st.kick) kick(t); if (st.snare) { noise(t, 0.12, 'bandpass', 1800, 0.35); tone(190, t, 0.07, 'triangle', 0.25); } if (st.hat) noise(t, 0.04, 'highpass', 7500, 0.12);
  }
  // sound effects: short chiptune blips on their own volume. Each is a list of [semitones from A4, start s, length s, wave, loudness].
  const SFX = {
    coin: [[19, 0, 0.07, 'square', 0.5], [26, 0.07, 0.22, 'square', 0.5]],
    click: [[24, 0, 0.03, 'square', 0.35]],
    good: [[7, 0, 0.1, 'square', 0.5], [12, 0.1, 0.1, 'square', 0.5], [16, 0.2, 0.22, 'square', 0.5]],
    bad: [[0, 0, 0.14, 'square', 0.5], [-4, 0.14, 0.14, 'square', 0.5], [-9, 0.28, 0.3, 'triangle', 0.7]],
    level: [[3, 0, 0.07, 'square', 0.45], [7, 0.07, 0.07, 'square', 0.45], [10, 0.14, 0.07, 'square', 0.45], [15, 0.21, 0.07, 'square', 0.45], [19, 0.28, 0.3, 'square', 0.5]],
    stamp: [[-24, 0, 0.18, 'triangle', 0.9]],
    error: [[-12, 0, 0.18, 'square', 0.4], [-13, 0.04, 0.18, 'square', 0.4]],
    shift: [[12, 0, 0.06, 'square', 0.4], [16, 0.07, 0.06, 'square', 0.4], [19, 0.14, 0.16, 'square', 0.4]],
  };
  function sfx(name) {
    if (muted || !SFX[name] || !ensure()) return; if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + 0.01;
    for (const [n, dt, len, type, v] of SFX[name]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + dt; o.type = type; o.frequency.value = mtof(69 + n);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + len + 0.03);
    }
    if (name === 'stamp') { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = noiseBuf; g.gain.setValueAtTime(0.5, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12); s.connect(g); g.connect(sfxBus); s.start(t0); s.stop(t0 + 0.15); }
  }
  function pump() {
    if (!on || !ctx) return;
    while (tNext < ctx.currentTime + 0.3) {
      if (!cur || step === 0) { if (pending) { theme = pending; pending = null; filt.frequency.setTargetAtTime(THEMES[theme].lp, tNext, 0.3); } cur = bar(theme, barN); }
      const T = THEMES[theme], sd = 60 / T.bpm / 4, off = step % 2 ? T.swing * sd : 0;
      play(cur.steps[step], Math.max(tNext + off, ctx.currentTime), sd, T);
      tNext += sd; step++; if (step >= 16) { step = 0; barN++; }
    }
  }
  const api = {
    THEMES, bar, themeFor, hash, SFX_NAMES: Object.keys(SFX), sfx,
    get muted() { return muted; }, get sfxVol() { return sv; },
    setMuted(m) { muted = !!m; if (muted) api.stop(); else { api.start(); } },
    setSfxVolume(v) { sv = Math.max(0, Math.min(1, v)); if (sfxBus) sfxBus.gain.value = 0.3 * sv; },
    get on() { return on; }, get theme() { return pending || theme; }, get vol() { return vol; },
    setTheme(name) { if (!THEMES[name] || name === (pending || theme)) return; pending = name; if (!on) { theme = name; pending = null; step = 0; cur = null; } },
    setVolume(v) { vol = Math.max(0, Math.min(1, v)); if (master) master.gain.value = 0.18 * vol; },
    start() { if (!ensure()) return false; on = true; if (ctx.state === 'suspended') ctx.resume(); if (!timer) { tNext = ctx.currentTime + 0.1; step = 0; cur = null; timer = setInterval(pump, 90); } return true; },
    stop() { on = false; if (timer) { clearInterval(timer); timer = null; } if (ctx && ctx.state === 'running') ctx.suspend(); },
    hush(h) { if (ctx && on) { if (h) ctx.suspend(); else ctx.resume(); } },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Music = api;
})(typeof self !== 'undefined' ? self : this);
