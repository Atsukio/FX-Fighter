// FX Fighter Story mode: a small RPG layer on top of the open market. DOM-free logic plus a generated-art function.
// Animal heroes are generated from a seed and drawn as simple SVG shapes (no artwork or assets are used).
// Progress (XP and level) is derived from your trading record, so it can never get out of step; only the chapter you are on is stored in s.rpg.
(function (root) {
  const HERO = ['fox', 'cat', 'bear', 'rabbit', 'otter', 'frog', 'raccoon', 'tanuki', 'penguin', 'badger', 'owl', 'redpanda'];
  const ART = {
    fox: { pal: [['#e8873a', '#fff3e0'], ['#d9622b', '#fde6cf'], ['#f0a04b', '#ffffff']], ears: 'point' },
    cat: { pal: [['#b0b0b8', '#f2f2f6'], ['#e0a96d', '#fff1dc'], ['#4a4a55', '#cfcfd8']], ears: 'point' },
    bear: { pal: [['#8a5a3b', '#d9b48f'], ['#5b4636', '#cdb59b']], ears: 'round' },
    rabbit: { pal: [['#e9e4dc', '#f7c6cf'], ['#c9b79c', '#f1dfd0']], ears: 'long' },
    otter: { pal: [['#8d6b4e', '#e8d3b9'], ['#6f5a48', '#d8c5ae']], ears: 'small' },
    frog: { pal: [['#5fb36b', '#d8f0c8'], ['#7cc04f', '#eaf7c9']], ears: 'none' },
    raccoon: { pal: [['#9a9aa5', '#f1f1f4'], ['#7c7c88', '#e4e4ea']], ears: 'round' },
    tanuki: { pal: [['#b98a58', '#f3e1c4'], ['#a07446', '#ead7b8']], ears: 'round' },
    penguin: { pal: [['#2f3a4f', '#ffffff'], ['#3b3f5c', '#f5f5ff']], ears: 'none' },
    badger: { pal: [['#4a4a52', '#f4f4f4'], ['#5a5560', '#fafafa']], ears: 'round' },
    owl: { pal: [['#9b7653', '#f3e6cf'], ['#7d6a56', '#efe3d1']], ears: 'tuft' },
    redpanda: { pal: [['#c9582f', '#fff3e8'], ['#b64b2a', '#fdebd9']], ears: 'round' },
    shark: { pal: [['#6f8fb3', '#e8f1f8']], ears: 'fin' },          // NPCs only
    wolf: { pal: [['#7d8794', '#e4e8ee']], ears: 'point' },
  };
  const NAMES = ['Momo', 'Kiri', 'Pip', 'Haru', 'Juno', 'Bram', 'Tilly', 'Rook', 'Sora', 'Nori', 'Fenn', 'Mochi', 'Ziggy', 'Olive', 'Tofu', 'Maple', 'Clover', 'Pebble', 'Sprout', 'Biscuit', 'Hazel', 'Kuro', 'Yuzu', 'Bean'];
  const TRAITS = {
    Cautious: ['Checks the stop loss twice.', 'Your instinct is to protect. Make sure the plan also lets winners run.'],
    Bold: ['Loves a big move and needs a seatbelt.', 'Size is where bold animals get hurt. Risk a small, fixed share per trade.'],
    Patient: ['Waits for the right setup.', 'Waiting is a skill. Just do not wait so long you stop acting on the plan.'],
    Curious: ['Reads every headline.', 'News is useful but often late or wrong. Check who says so before you trade it.'],
    Stubborn: ['Never admits a trade is wrong.', 'Let a stop loss make the decision for you, because you will not.'],
    Lucky: ['Always finds a coin on the road.', 'Luck evens out. Judge yourself on the process, not the last win.'],
  };
  const ACC = ['none', 'glasses', 'scarf', 'tophat', 'cap', 'bowtie', 'headband', 'flower'], ACOL = ['#d94f4f', '#3b82c4', '#e0a800', '#5aa469', '#8d5bd1', '#2a2a33'], BG = ['#fde9d0', '#dff0e4', '#dde8f7', '#f5e0ef', '#fff3c4', '#e6e2f5'];
  const TITLES = ['Sprout', 'Acorn Trader', 'Meadow Scout', 'Burrow Banker', 'Hill Strategist', 'Valley Veteran', 'Mountain Mind', 'Sage of the Exchange', 'Legend of the Meadow', 'Mythic Mascot'];

  function lcg(seed) { let q = (seed >>> 0) || 1; return () => { q = (q + 0x6D2B79F5) >>> 0; let x = Math.imul(q ^ (q >>> 15), q | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function make(seed) {                                         // the same seed always gives the same animal
    const r = lcg(seed), sp = pick(r, HERO), pal = pick(r, ART[sp].pal), trait = pick(r, Object.keys(TRAITS));
    return { seed, species: sp, name: pick(r, NAMES), trait, fur: pal[0], accent: pal[1], acc: pick(r, ACC), accCol: pick(r, ACOL), bg: pick(r, BG) };
  }
  function cast(seed, n) {                                         // n different species, so the choice is a real one
    const out = [], used = new Set(); for (let i = 0; out.length < n && i < 200; i++) { const c = make(seed * 7919 + i * 104729 + 1); if (!used.has(c.species)) { used.add(c.species); out.push(c); } } return out;
  }
  const SPECIES_NAME = { redpanda: 'red panda' };
  const speciesName = sp => SPECIES_NAME[sp] || sp;

  // ---------- art (8-bit pixel sprites) ----------
  // Each animal is described with a few simple shapes on a 100x100 canvas, then rasterised onto a 32x32 grid with no smoothing,
  // given a dark pixel outline and written out as SVG rectangles. Pure maths, so it runs in Node and renders identically everywhere.
  const GN = 32, K = GN / 100, OUTLINE = '#1d1b26';
  const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v * t + y[i] * (1 - t)).toString(16).padStart(2, '0')).join(''); };
  function flatten(d) {                                              // M L Q Z (and relative l) to a list of point lists
    const tk = d.match(/[MLQZmlqz]|-?\d*\.?\d+/g) || [], subs = []; let cur = null, x = 0, y = 0, i = 0, cmd = '';
    const num = () => parseFloat(tk[i++]);
    while (i < tk.length) {
      if (/[A-Za-z]/.test(tk[i])) cmd = tk[i++];
      if (cmd === 'Z' || cmd === 'z') { cur = null; continue; }
      if (cmd === 'M') { x = num(); y = num(); cur = [[x, y]]; subs.push(cur); cmd = 'L'; }
      else if (cmd === 'L') { x = num(); y = num(); if (!cur) { cur = [[x, y]]; subs.push(cur); } else cur.push([x, y]); }
      else if (cmd === 'l') { x += num(); y += num(); cur.push([x, y]); }
      else if (cmd === 'Q') { const cx = num(), cy = num(), ex = num(), ey = num(); for (let k = 1; k <= 8; k++) { const t = k / 8; cur.push([(1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx + t * t * ex, (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * ey]); } x = ex; y = ey; }
      else break;
    }
    return subs;
  }
  const inPoly = (p, px, py) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > py) !== (p[j][1] > py) && px < (p[j][0] - p[i][0]) * (py - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const segDist = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l)) : 0; return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy); };
  function raster(shapes, bg) {
    const g = Array.from({ length: GN }, () => new Array(GN).fill(null));
    for (const sh of shapes) {
      for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) {
        const px = (c + 0.5) / K, py = (r + 0.5) / K; let on = false;
        if (sh.k === 'ell') { let dx = px - sh.cx, dy = py - sh.cy; if (sh.rot) { const a = -sh.rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); [dx, dy] = [dx * ca - dy * sa, dx * sa + dy * ca]; } on = (dx * dx) / (sh.rx * sh.rx) + (dy * dy) / (sh.ry * sh.ry) <= 1; }
        else if (sh.k === 'rect') on = px >= sh.x && px <= sh.x + sh.w && py >= sh.y && py <= sh.y + sh.h;
        else if (sh.k === 'poly') on = sh.polys.some(p => p.length > 2 && inPoly(p, px, py));
        else if (sh.k === 'line') { const hw = Math.max(0.55, sh.w * K / 2) / K; on = sh.polys.some(p => { for (let i = 1; i < p.length; i++) if (segDist(px, py, p[i - 1], p[i]) <= hw) return true; return false; }); }
        else if (sh.k === 'ring') { const d = Math.hypot(px - sh.cx, py - sh.cy), hw = Math.max(0.55, sh.w * K / 2) / K; on = Math.abs(d - sh.r) <= hw; }
        if (on) g[r][c] = sh.a < 1 ? mix(sh.f, g[r][c] || bg, sh.a) : sh.f;
      }
    }
    return g;
  }
  function svg(ch, size) {
    const a = ART[ch.species] || ART.fox, fur = ch.fur, ac = ch.accent, dk = '#262932', sh = [], sp = ch.species;
    const al = x => { const m = /opacity="([\d.]+)"/.exec(x || ''); return m ? +m[1] : 1; };
    const P = (d, f, x) => sh.push({ k: 'poly', polys: flatten(d), f, a: al(x) }),
      E = (cx, cy, rx, ry, f, x) => { const m = /rotate\((-?\d+)/.exec(x || ''); sh.push({ k: 'ell', cx, cy, rx, ry, f, a: al(x), rot: m ? +m[1] : 0 }); },
      C = (cx, cy, r, f) => sh.push({ k: 'ell', cx, cy, rx: r, ry: r, f, a: 1 }),
      R = (x, y, w, h, f) => sh.push({ k: 'rect', x, y, w, h, f, a: 1 }),
      Ln = (d, f, w, o) => sh.push({ k: 'line', polys: flatten(d), f, w, a: o || 1 }),
      Rg = (cx, cy, r, f, w) => sh.push({ k: 'ring', cx, cy, r, f, w, a: 1 });
    const eye = (x, y, r) => { C(x, y, r, dk); C(x + r * 0.3, y - r * 0.3, Math.max(2, r * 0.35), '#fff'); };
    E(50, 98, 36, 20, fur);                                           // shoulders
    ({ point: () => { P('M22 44 L28 8 L48 30Z', fur); P('M78 44 L72 8 L52 30Z', fur); P('M28 36 L31 18 L42 31Z', ac); P('M72 36 L69 18 L58 31Z', ac); },
      round: () => { C(24, 30, 12, fur); C(76, 30, 12, fur); C(24, 30, 6, ac); C(76, 30, 6, ac); },
      long: () => { E(36, 16, 9, 23, fur); E(64, 16, 9, 23, fur); E(36, 17, 4, 15, ac); E(64, 17, 4, 15, ac); },
      small: () => { C(21, 38, 8, fur); C(79, 38, 8, fur); },
      tuft: () => { P('M24 44 L22 10 L46 32Z', fur); P('M76 44 L78 10 L54 32Z', fur); },
      fin: () => P('M50 0 L36 30 L64 30Z', fur), none: () => 0 })[a.ears]();
    E(50, 58, 34, 30, fur);                                           // head
    let eyes = () => { eye(37, 54, 4.2); eye(63, 54, 4.2); }, nose = () => { E(50, 66, 5, 3.5, dk); Ln('M44 72 Q50 77 56 72', dk, 2); };
    if (sp === 'fox') P('M16 60 Q34 78 50 70 Q66 78 84 60 Q70 88 50 86 Q30 88 16 60Z', ac);
    else if (sp === 'cat') { E(50, 68, 13, 9, ac); Ln('M18 64 L34 66 M18 72 L34 70 M82 64 L66 66 M82 72 L66 70', dk, 1, 0.5); }
    else if (sp === 'bear' || sp === 'otter') E(50, 68, sp === 'bear' ? 14 : 17, 11, ac);
    else if (sp === 'rabbit') { E(34, 68, 9, 7, ac, ' opacity=".6"'); E(66, 68, 9, 7, ac, ' opacity=".6"'); nose = () => { E(50, 65, 4, 3, '#e58a9b'); Ln('M50 68 L50 72 M44 73 Q50 77 56 73', dk, 1.6); }; }
    else if (sp === 'frog') { C(32, 34, 11, fur); C(68, 34, 11, fur); C(32, 34, 7, '#fff'); C(68, 34, 7, '#fff'); eyes = () => { C(32, 35, 4, dk); C(68, 35, 4, dk); }; nose = () => { Ln('M30 68 Q50 82 70 68', dk, 2.4); C(46, 62, 1.4, dk); C(54, 62, 1.4, dk); }; }
    else if (sp === 'raccoon') { P('M17 50 Q50 34 83 50 L81 63 Q50 52 19 63Z', '#3a3a44'); E(50, 70, 14, 10, ac); }
    else if (sp === 'tanuki') { E(34, 56, 9, 13, '#4a3a2c', ' transform="rotate(18 34 56)"'); E(66, 56, 9, 13, '#4a3a2c', ' transform="rotate(-18 66 56)"'); E(50, 69, 15, 11, ac); }
    else if (sp === 'penguin') { E(50, 64, 25, 24, ac); nose = () => P('M44 64 L56 64 L50 74Z', '#f0a030'); }
    else if (sp === 'badger') { P('M44 28 L56 28 L61 86 L39 86Z', ac); P('M18 60 Q22 84 40 84 L40 66Z', '#2e2e34'); P('M82 60 Q78 84 60 84 L60 66Z', '#2e2e34'); }
    else if (sp === 'owl') { C(36, 54, 16, ac); C(64, 54, 16, ac); eyes = () => { C(36, 54, 8, '#f3c33b'); C(64, 54, 8, '#f3c33b'); C(36, 54, 4.5, dk); C(64, 54, 4.5, dk); }; nose = () => P('M45 62 L55 62 L50 74Z', '#e08a2a'); }
    else if (sp === 'redpanda') { E(29, 66, 13, 10, ac); E(71, 66, 13, 10, ac); P('M38 30 L42 44 L34 42Z', ac); P('M62 30 L58 44 L66 42Z', ac); }
    else if (sp === 'shark') { P('M16 70 Q50 100 84 70 Q50 82 16 70Z', ac); nose = () => { Ln('M26 74 Q50 90 74 74', dk, 2.2); P('M32 75 l4 6 l4 -5 l4 6 l4 -5 l4 6 l4 -5 l4 6 l4 -6', '#fff'); }; eyes = () => { eye(37, 52, 3.6); eye(63, 52, 3.6); }; }
    else if (sp === 'wolf') E(50, 70, 16, 12, ac);
    eyes(); nose();
    const k = ch.acc, cc = ch.accCol || '#d94f4f';
    if (k === 'glasses') { Rg(37, 54, 10, dk, 2); Rg(63, 54, 10, dk, 2); Ln('M47 54 L53 54', dk, 2); }
    else if (k === 'scarf') { R(22, 82, 56, 12, cc); R(60, 86, 9, 18, cc); }
    else if (k === 'tophat') { R(30, 0, 40, 18, '#23232b'); R(22, 16, 56, 6, '#23232b'); R(30, 12, 40, 5, cc); }
    else if (k === 'cap') { P('M24 36 Q50 6 76 36Z', cc); R(50, 32, 34, 5, cc); }
    else if (k === 'bowtie') { P('M50 90 L36 82 L36 98Z', cc); P('M50 90 L64 82 L64 98Z', cc); C(50, 90, 4, '#23232b'); }
    else if (k === 'headband') { R(18, 28, 64, 7, cc); Ln('M80 31 L92 24 M80 33 L93 38', cc, 4); }
    else if (k === 'flower') { C(72, 24, 4, '#fff'); C(77, 28, 4, '#fff'); C(72, 32, 4, '#fff'); C(67, 28, 4, '#fff'); C(72, 28, 3, '#f0b020'); }
    const bg = ch.bg || '#eee', g = raster(sh, bg), out = [];
    for (let r = 0; r < GN; r++) {
      let run = null;
      const flush = () => { if (run) out.push('<rect x="' + run.x + '" y="' + r + '" width="' + run.w + '" height="1" fill="' + run.f + '"/>'); run = null; };
      for (let c = 0; c < GN; c++) {
        let f = g[r][c];
        if (!f) { const n = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([y, x]) => y >= 0 && y < GN && x >= 0 && x < GN && g[y][x]); f = n ? OUTLINE : (Math.hypot(c + 0.5 - GN / 2, r + 0.5 - GN / 2) <= GN / 2 - 0.3 ? bg : null); }
        if (run && run.f === f) run.w++; else { flush(); if (f) run = { x: c, w: 1, f }; }
      }
      flush();
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + GN + ' ' + GN + '" width="' + (size || 96) + '" height="' + (size || 96) + '" shape-rendering="crispEdges" role="img" aria-label="' + (ch.name || 'Animal') + ' the ' + speciesName(ch.species) + '" class="ava">' + out.join('') + '</svg>';
  }

  // ---------- the cast ----------
  const CAST = {
    hoot: { name: 'Professor Hoot', species: 'owl', fur: '#8d6e4f', accent: '#f3e6cf', acc: 'glasses', accCol: '#2a2a33', bg: '#e6e2f5' },
    foxworth: { name: 'Foxworth', species: 'fox', fur: '#d9622b', accent: '#fde6cf', acc: 'scarf', accCol: '#3b82c4', bg: '#fde9d0' },
    badger: { name: 'Madam Badger', species: 'badger', fur: '#4a4a52', accent: '#f4f4f4', acc: 'bowtie', accCol: '#8d5bd1', bg: '#dff0e4' },
    tomo: { name: 'Big Tomo', species: 'shark', fur: '#6f8fb3', accent: '#e8f1f8', acc: 'tophat', accCol: '#d94f4f', bg: '#dde8f7' },
    moon: { name: 'moonwolf_88', species: 'wolf', fur: '#7d8794', accent: '#e4e8ee', acc: 'headband', accCol: '#3b82c4', bg: '#e6e2f5' },
  };

  // ---------- the job market and daily life (Story mode starts with no money) ----------
  // Everything is driven by a seeded generator stored in the run (life.rs), so no run is the same. Time is injected (`now`, in ms) so it can be tested.
  const eng = () => root.Engine || (typeof require === 'function' ? require('./engine.js') : null);
  const SEC = 1000, HR = 3600 * SEC;
  const HOUSING = [
    { id: 'bench', name: 'Park bench', rent: 0, regen: 0.6, blurb: 'Free, cold and a little public.' },
    { id: 'hostel', name: 'Hostel bunk', rent: 300, regen: 1, blurb: 'A bed, a locker and a loud neighbour.' },
    { id: 'studio', name: 'Tiny studio', rent: 900, regen: 1.2, blurb: 'Your own door. The kettle works.' },
    { id: 'flat', name: 'Garden flat', rent: 2200, regen: 1.5, blurb: 'A window box and a proper desk.' },
    { id: 'penthouse', name: 'Treetop penthouse', rent: 6000, regen: 2, blurb: 'You can see the whole Meadow from the bath.' },
  ];
  const WAGE = [1500, 3000, 6000, 12000, 25000], SHIFT_COST = 20, SHIFT_MS = 20 * SEC, REGEN = 100 / (30 * 60 * SEC);   // energy per ms at the baseline
  const EMP_A = ['Mochi', 'Burrow', 'Acorn', 'Moss', 'Pebble', 'Lantern', 'Willow', 'Teapot', 'Copper', 'Maple', 'Sunny', 'Harbor', 'Clover', 'Bramble', 'Kettle', 'Thistle'];
  const EMP_B = [['Noodle Bar', 'Laundromat', 'Bakery', 'Car Wash', 'Flyer Co.', 'Corner Shop'], ['Delivery Co.', 'Cafe', 'Warehouse', 'Print Shop', 'Garden Centre'], ['Logistics', 'Studio', 'Repairs', 'Travel', 'Books & Co.'], ['Analytics', 'Design Works', 'Bank Branch', 'Engineering'], ['Capital', 'Ventures', 'Holdings', 'Labs']];
  const ROLES = [['Dishwasher', 'Flyer Handler', 'Sweeper', 'Bag Packer', 'Window Cleaner'], ['Courier', 'Barista', 'Stock Clerk', 'Cashier', 'Kitchen Hand'], ['Shift Lead', 'Mechanic\'s Mate', 'Bookkeeping Aide', 'Tour Guide', 'Line Cook'], ['Analyst', 'Designer', 'Branch Lead', 'Project Coordinator'], ['Portfolio Assistant', 'Operations Manager', 'Risk Officer', 'Head of Logistics']];
  const CULT = { work: ['hardworking', 'Values people who show up and finish the job.'], team: ['friendly', 'Values people who get on with the team.'], detail: ['precise', 'Values people who check the details.'], idea: ['creative', 'Values people who bring ideas.'] };
  const PERKS = ['Free lunch on Fridays', 'Staff discount', 'Flexible shifts', 'Tips shared fairly', 'Quiet corner for naps', 'Bus pass included', 'Friendly boss, they say', 'Fast-paced', 'Mostly standing', 'Weekend shifts'];
  const REJECT = ['We went with a {sp} who had more experience.', 'The role was filled by a cousin of the owner. We did not say that.', 'You seemed a great fit, but the budget was cut this morning.', 'Another applicant had a better trial shift.', 'We need someone who can start right now.', 'Your application arrived after the pile was already too tall.', 'We are looking for a few more months on the clock.', 'Thank you for applying. We have decided to move forward with other candidates.', 'The manager read your note, then spilled tea on it. We took that as a sign.', 'Overqualified, they said, for a role you do not have yet.'];
  const GHOST = ['No reply. Not even a sad email.', 'The listing quietly disappeared.', 'Read at 9:02. No answer since.'];
  const LEVEL_NO = 'They wanted a bit more experience. Pass lessons and win trades to level up.';
  const QS = [
    { q: 'Why do you want this job?', o: [['I need the money and I always turn up on time.', 'work', 2], ['I love working with great people.', 'team', 2], ['Honestly, any job will do.', '', 0]] },
    { q: 'Tell us about a mistake you made.', o: [['I miscounted once. Now I check twice.', 'detail', 2], ['I once blamed the weather. Never again.', '', 0], ['I asked for help too late, so I ask early now.', 'team', 2]] },
    { q: 'It is a busy shift and a customer is upset. What do you do?', o: [['Listen, apologise and fix it.', 'team', 2], ['Hand them to someone else.', '', 0], ['Stay calm and sort it out quietly and carefully.', 'detail', 1]] },
    { q: 'How do you handle a boring task?', o: [['I put my head down and get it done.', 'work', 2], ['I find a smarter way to do it.', 'idea', 2], ['I save it for later. Forever.', '', 0]] },
    { q: 'Where do you see yourself in a year?', o: [['Running my own little project.', 'idea', 1], ['Here, doing this even better.', 'work', 2], ['Somewhere with a nicer hat.', '', 0]] },
    { q: 'Can you start today?', o: [['Yes. Point me at the broom.', 'work', 2], ['I can, but I would like a quick tour first.', 'detail', 1], ['I will think about it for a week.', '', 0]] },
    { q: 'What is your biggest strength?', o: [['I notice small things others miss.', 'detail', 2], ['I get people smiling.', 'team', 2], ['I come up with odd but useful ideas.', 'idea', 2]] },
    { q: 'Describe your ideal team.', o: [['Everyone helps everyone.', 'team', 2], ['Clear jobs, done well.', 'detail', 1], ['Whoever does not talk much.', '', 0]] },
    { q: 'What would you change about how we work?', o: [['Nothing yet. I would learn first.', 'work', 1], ['I have three ideas, and a sketch.', 'idea', 2], ['The tea.', '', 0]] },
  ];
  const EVENTS = [
    ['good', 'You found a coin under the bus seat.', 200, 0, 1200], ['good', 'A customer left a generous tip.', 400, 0, 2500], ['good', 'A friend bought you lunch.', 0, 25, 0], ['good', 'You won a tiny raffle at the laundromat.', 800, 0, 3000],
    ['good', 'Sunshine and a long nap. You feel brand new.', 0, 35, 0], ['bad', 'The bus fare went up. Again.', -150, 0, 0], ['bad', 'Your phone screen cracked. It still works, mostly.', -700, 0, 0], ['bad', 'A cold is going around. You caught it.', 0, -30, 0],
    ['bad', 'It rained all night and the umbrella had opinions.', 0, -15, 0], ['bad', 'You lost a glove and had to buy a new pair.', -300, 0, 0],
  ];

  function rng(L) { let t = (L.rs = (L.rs + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const rpick = (L, a) => a[Math.floor(rng(L) * a.length)], rint = (L, a, b) => a + Math.floor(rng(L) * (b - a + 1));
  const lifeOf = s => s.rpg && s.rpg.life;
  const energyAt = (L, now) => Math.max(0, Math.min(100, L.e0 + Math.max(0, now - L.eAt) * REGEN * HOUSING[L.home].regen));
  const setEnergy = (L, v, now) => { L.e0 = Math.max(0, Math.min(100, v)); L.eAt = now; };
  const note = (L, text, tone) => { L.log.unshift({ t: L.tn, text, tone: tone || '' }); if (L.log.length > 40) L.log.length = 40; };

  function newLife(seed, now) {
    return { rs: ((seed >>> 0) ^ 0x9E3779B9 ^ (now >>> 0)) >>> 0, tn: now, board: [], boardAt: 0, apps: [], job: null, e0: 100, eAt: now, shift: null, home: 0, arrears: 0, rentAt: now + HR, evAt: now + 90 * SEC, id: 0, wages: 0, shifts: 0, rej: 0, ghost: 0, offers: 0, hired: 0, int: 0, sacked: 0, promos: 0, log: [] };
  }
  const start = (s, hero, now) => { now = now == null ? Date.now() : now; s.rpg = { hero, ch: 0, done: [], lv: 1, seen: [], life: newLife(hero.seed, now) }; refreshBoard(s, now, true); note(s.rpg.life, hero.name + ' wakes up on a park bench with nothing but a hopeful look.', 'info'); return s.rpg; };

  function makeListing(s, L) {
    const lv = s.rpg.lv || 1, top = Math.min(4, Math.floor((lv - 1) / 3) + 1), tier = Math.min(top, Math.max(0, rint(L, 0, top + (rng(L) < 0.35 ? 1 : 0)) - (rng(L) < 0.3 ? 1 : 0)));
    const culture = rpick(L, Object.keys(CULT)), wage = Math.round(WAGE[tier] * (0.85 + rng(L) * 0.35) / 10) * 10;
    return { id: ++L.id, emp: rpick(L, EMP_A) + "'s " + rpick(L, EMP_B[tier]), role: rpick(L, ROLES[tier]), tier, wage, culture, comp: rint(L, 3, 20 + tier * 15), req: [1, 1, 3, 6, 10][tier], perk: rpick(L, PERKS), up: 0 };
  }
  function refreshBoard(s, now, force) {
    const L = lifeOf(s); if (!L) return false;
    if (!force && now < L.boardAt) return false;
    const keep = L.board.filter(b => b.up && L.apps.some(a => a.id === b.id && a.st === 'sent'));                         // listings you applied to stay until they resolve
    L.board = keep; while (L.board.length < 6) L.board.push(makeListing(s, L));
    L.boardAt = now + 5 * 60 * SEC; return true;
  }
  const careerMsg = (s, a) => a.emp + ' (' + a.role + ')';

  // Odds of an application getting an interview. All inputs are shown to the player in the UI so it never feels random for no reason.
  function odds(s, b) {
    const L = lifeOf(s), r = s.rpg, lv = r.lv || 1, h = r.hero;
    let p = 0.55 - b.tier * 0.08 - b.comp / 220 + (lv - b.req) * 0.04 + Math.min(0.15, L.rej * 0.012);
    if (h.trait === 'Lucky') p += 0.05; if (h.trait === 'Patient') p += 0.02; if (h.trait === 'Bold') p -= 0.02;
    if (lv < b.req) p -= 0.2;
    return Math.max(0.06, Math.min(0.85, p));
  }
  function apply(s, id, now) {
    const L = lifeOf(s); if (!L) return { ok: false, error: 'No story run.' };
    const b = L.board.find(x => x.id === id); if (!b) return { ok: false, error: 'That listing has gone.' };
    if (b.up) return { ok: false, error: 'You already applied there.' };
    if (L.apps.filter(a => a.st === 'sent').length >= 5) return { ok: false, error: 'You have five applications waiting. Give them time.' };
    const p = odds(s, b), r = rng(L); let st = 'interview', why = '', gh = false;
    if (r > p) { gh = rng(L) < 0.25; st = gh ? 'ghosted' : 'rejected'; why = gh ? rpick(L, GHOST) : (s.rpg.lv < b.req && rng(L) < 0.6 ? LEVEL_NO : rpick(L, REJECT).replace('{sp}', speciesName(s.rpg.hero.species))); }
    b.up = 1;
    const a = { id: b.id, emp: b.emp, role: b.role, tier: b.tier, wage: b.wage, culture: b.culture, st: 'sent', end: st, why, at: now, due: now + rint(L, 12, 75) * SEC };
    L.apps.unshift(a); if (L.apps.length > 30) L.apps.length = 30;
    note(L, 'Applied to ' + careerMsg(s, a) + '.');
    return { ok: true, app: a };
  }
  function prepInterview(s, a) {
    const L = lifeOf(s), qs = QS.slice().sort(() => rng(L) - 0.5).slice(0, a.tier >= 3 ? 3 : 2);
    a.qs = qs.map(q => ({ q: q.q, o: q.o.map(o => ({ t: o[0], tag: o[1], q: o[2] })).sort(() => rng(L) - 0.5) }));
  }
  function answer(s, id, picks, now) {
    const L = lifeOf(s), a = L && L.apps.find(x => x.id === id);
    if (!a || a.st !== 'interview') return { ok: false, error: 'No interview to answer.' };
    let sc = 0, match = 0; a.qs.forEach((q, i) => { const o = q.o[picks[i]] || q.o[0]; sc += o.q; if (o.tag && o.tag === a.culture) match++; });
    const p = 0.3 + sc * 0.11 + match * 0.1 + (s.rpg.hero.trait === 'Lucky' ? 0.04 : 0) - a.tier * 0.03, got = rng(L) < Math.max(0.1, Math.min(0.92, p));
    L.int++;
    if (got) { a.st = 'offer'; a.exp = now + 15 * 60 * SEC; L.offers++; note(L, 'Offer from ' + careerMsg(s, a) + '!', 'good'); return { ok: true, offer: true, text: 'The interviewer smiles. "Can you start on the next shift?"' }; }
    a.st = 'rejected'; a.why = match ? 'It was close. Another candidate edged you out.' : sc < 3 ? 'The answers felt flat. Think about what they value: ' + CULT[a.culture][1].toLowerCase() : 'Good answers, but not the ones this team was listening for. ' + CULT[a.culture][1]; L.rej++;
    note(L, 'Rejected after the interview at ' + a.emp + '.', 'bad'); return { ok: true, offer: false, text: a.why };
  }
  function accept(s, id, now) {
    const L = lifeOf(s), a = L && L.apps.find(x => x.id === id);
    if (!a || a.st !== 'offer') return { ok: false, error: 'That offer is gone.' };
    if (L.shift) return { ok: false, error: 'Finish your shift first.' };
    L.job = { emp: a.emp, role: a.role, tier: a.tier, wage: a.wage, culture: a.culture, since: now, shifts: 0, strikes: 0 }; a.st = 'hired'; L.hired++;
    L.apps.forEach(o => { if (o !== a && (o.st === 'offer' || o.st === 'sent')) o.st = 'withdrawn'; });
    note(L, 'Started as ' + a.role + ' at ' + a.emp + '.', 'good'); return { ok: true };
  }
  const decline = (s, id) => { const L = lifeOf(s), a = L && L.apps.find(x => x.id === id); if (a && a.st === 'offer') { a.st = 'declined'; return { ok: true }; } return { ok: false }; };
  function quit(s, now) { const L = lifeOf(s); if (!L || !L.job || L.shift) return { ok: false }; note(L, 'Handed in notice at ' + L.job.emp + '.'); L.job = null; return { ok: true }; }

  function work(s, now) {
    const L = lifeOf(s); if (!L) return { ok: false, error: 'No story run.' };
    if (!L.job) return { ok: false, error: 'You need a job first. Apply on the board.' };
    if (L.shift) return { ok: false, error: 'Already on shift.' };
    const e = energyAt(L, now); if (e < SHIFT_COST) return { ok: false, error: 'Too tired. Rest for about ' + Math.ceil((SHIFT_COST - e) / (REGEN * HOUSING[L.home].regen) / 60000) + ' min, or upgrade your bed.' };
    setEnergy(L, e - SHIFT_COST, now); L.shift = { start: now, end: now + SHIFT_MS }; return { ok: true, until: L.shift.end };
  }
  function upgrade(s, tier, now) {
    const L = lifeOf(s), h = HOUSING[tier]; if (!L || !h) return { ok: false, error: 'No such home.' };
    if (tier === L.home) return { ok: false, error: 'You already live there.' };
    if (tier > L.home && eng().spend(s, h.rent * 2) < h.rent * 2 - 1e-6) { return { ok: false, error: 'You need a deposit of two periods (¥' + (h.rent * 2).toLocaleString('en-US') + ') in free cash.' }; }
    L.home = tier; L.arrears = 0; L.rentAt = now + HR; note(L, (tier ? 'Moved into the ' + h.name.toLowerCase() + '.' : 'Back to the bench.'), tier ? 'good' : 'bad'); return { ok: true };
  }

  // Call about once a second. Returns events {k, ...} for the UI. Handles away time too (loops are capped).
  function settle(s, now) {
    const L = lifeOf(s), ev = []; if (!L) return ev;
    L.tn = now; refreshBoard(s, now, false) && ev.push({ k: 'board' });
    for (const a of L.apps) {                                    // applications get answers
      if (a.st === 'sent' && now >= a.due) {
        a.st = a.end; if (a.end === 'interview') { prepInterview(s, a); note(L, a.emp + ' invites you to an interview.', 'good'); ev.push({ k: 'interview', app: a }); }
        else if (a.end === 'ghosted') { L.ghost++; L.rej++; note(L, a.emp + ' never replied.', 'bad'); ev.push({ k: 'ghosted', app: a }); }
        else { L.rej++; note(L, 'Rejected by ' + a.emp + '.', 'bad'); ev.push({ k: 'rejected', app: a }); }
      }
      if (a.st === 'offer' && a.exp && now > a.exp) { a.st = 'expired'; ev.push({ k: 'expired', app: a }); }
    }
    if (L.shift && now >= L.shift.end) {                          // a shift pays out
      const j = L.job, tip = rng(L) < 0.15 ? Math.round(j.wage * (0.1 + rng(L) * 0.3)) : 0, pay = Math.round(j.wage * (0.92 + rng(L) * 0.16)) + tip;
      eng().earn(s, pay); L.wages += pay; L.shifts++; L.shift = null; j.shifts++;
      ev.push({ k: 'shift', pay, tip }); note(L, 'Shift done at ' + j.emp + ': +¥' + pay.toLocaleString('en-US') + (tip ? ' (tip ¥' + tip + ')' : '') + '.', 'good');
      if (j.shifts % 8 === 0 && j.tier < 4 && rng(L) < 0.7) { j.tier++; j.role = rpick(L, ROLES[j.tier]); j.wage = Math.round(WAGE[j.tier] * (0.9 + rng(L) * 0.3) / 10) * 10; L.promos++; note(L, 'Promoted to ' + j.role + '!', 'good'); ev.push({ k: 'promo', job: j }); }
      else if (rng(L) < 0.04 + (j.strikes || 0) * 0.02) { L.sacked++; note(L, 'The ' + j.emp + ' team restructured. The role is gone.', 'bad'); ev.push({ k: 'layoff', job: j }); L.job = null; }
    }
    let n = 0; while (now >= L.rentAt && n++ < 72) {              // rent comes out of free cash, hourly
      const h = HOUSING[L.home]; L.rentAt += HR; if (!h.rent) continue;
      if (eng().spend(s, h.rent) >= h.rent - 1e-6) { L.arrears = 0; ev.push({ k: 'rent', amt: h.rent }); note(L, 'Rent paid: ¥' + h.rent.toLocaleString('en-US') + '.'); }
      else { L.arrears++; note(L, 'Rent missed (' + L.arrears + '/3).', 'bad'); ev.push({ k: 'late', n: L.arrears });
        if (L.arrears >= 3) { L.home = Math.max(0, L.home - 1); L.arrears = 0; note(L, 'Evicted! Back down to the ' + HOUSING[L.home].name.toLowerCase() + '.', 'bad'); ev.push({ k: 'evicted', home: L.home }); } }
    }
    if (now >= L.evAt) {                                          // small random events
      L.evAt = now + rint(L, 120, 420) * SEC;
      const e = rpick(L, EVENTS), mon = e[2] || 0, en = e[3] || 0, gain = e[0] === 'good' && !en ? rint(L, Math.round(e[2] / 2), e[4] || e[2]) : mon;
      if (gain > 0) eng().earn(s, gain); else if (gain < 0) eng().spend(s, -gain);
      if (en) setEnergy(L, energyAt(L, now) + en, now);
      note(L, e[1] + (gain ? ' (' + (gain > 0 ? '+' : '-') + '¥' + Math.abs(gain).toLocaleString('en-US') + ')' : en ? ' (energy ' + (en > 0 ? '+' : '') + en + ')' : ''), e[0]); ev.push({ k: 'event', tone: e[0], text: e[1], gain, en });
    }
    return ev;
  }
  const lifeStats = (s, now) => { const L = lifeOf(s); if (!L) return null; return { energy: energyAt(L, now), home: HOUSING[L.home], job: L.job, shift: L.shift, wages: L.wages, shifts: L.shifts, rej: L.rej, offers: L.offers, apps: L.apps, board: L.board, log: L.log }; };

  // ---------- chapters ----------
  // prog(s, nw) -> { n, of } where n >= of means done. Text uses {hero}, {species}; who is a CAST key, 'hero' or '' for narration.
  const nWins = s => (s.stats ? s.stats.wins : 0), nTrades = s => (s.stats ? s.stats.n : 0), lessons = s => Object.values(s.lessons || {}).filter(l => l.passed).length;
  const worth = at => (s, nw) => ({ n: Math.min(at, Math.max(0, Math.round(nw))), of: at, money: true });
  const CHAPTERS = [
    { id: 'bench', title: 'A Bench and a Dream', obj: 'Get your first job.', reward: 500, prog: s => ({ n: Math.min(1, (lifeOf(s) || {}).hired || 0), of: 1 }),
      intro: [{ who: '', text: 'It is early. A {species} named {hero} sits on a park bench with an empty pocket, a full stomach of nerves and absolutely no savings.' }, { who: 'hoot', text: 'Hoo there, {hero}! I am Professor Hoot. Everyone in the Meadow starts somewhere, and for you it is here. The market is no place for an animal with no money.' }, { who: 'hoot', text: 'First, find work. Open the job board, apply, and be ready for some "no thank you"s. Every rejection is practice, and the odds get better the more you try.' }],
      outro: [{ who: 'hoot', text: 'A job! Hoo-ray. Do not be fooled, though: rent, tiredness and bad luck all come for you next. Do your shifts and keep a little aside.' }] },
    { id: 'payday', title: 'Payday', obj: 'Earn ¥5,000 in wages.', reward: 1000, prog: s => ({ n: Math.min(5000, (lifeOf(s) || {}).wages || 0), of: 5000, money: true }),
      intro: [{ who: 'hoot', text: 'Work a few shifts. Each one pays at the end, and you are limited by your energy, so rest between them. A better bed means faster rest.' }],
      outro: [{ who: 'hoot', text: 'Your first real wages. Now you can see why people say "money in, money out".' }] },
    { id: 'roof', title: 'A Roof Over Your Head', obj: 'Rent a hostel bunk or better.', reward: 2000, prog: s => ({ n: (lifeOf(s) || {}).home > 0 ? 1 : 0, of: 1 }),
      intro: [{ who: 'badger', text: 'Madam Badger, landlady, retired banker, and your future neighbour. A bench is free, dear, but it is hard on the back and the energy.' }, { who: 'badger', text: 'Rent comes out every real hour. If you miss it three times in a row, you are out. Better sleep means faster rest, so it pays for itself.' }],
      outro: [{ who: 'badger', text: 'A door that locks! Remember: pay the rent first, and everything else second.' }] },
    { id: 'seed', title: 'Seed Money', obj: 'Reach a net worth of ¥30,000.', reward: 3000, prog: worth(30000),
      intro: [{ who: 'hoot', text: 'Wages are only half the story. Money that stays idle is just money. Let us put a small amount to work in the Meadow Exchange.' }, { who: 'hoot', text: 'Grow your net worth to ¥30,000. Keep enough aside for rent, because a margin call does not care about your landlord.' }],
      outro: [{ who: 'hoot', text: 'Thirty thousand. That is a real stake. Now we can talk about learning to trade properly.' }] },
    { id: 'acorn', title: 'The First Acorn', obj: 'Close one trade in profit.', reward: 3000, prog: s => ({ n: Math.min(1, nWins(s)), of: 1 }),
      intro: [{ who: 'hoot', text: 'Your first task at the Exchange is small: close one trade in profit. A {species} who wins a little and keeps the loss small lasts longer than a hero who gambles it all.' }],
      outro: [{ who: 'hoot', text: 'Your first acorn. Some wins are skill and some are luck, and at the start you cannot tell which. Keep a record and the difference shows up.' }] },
    { id: 'reading', title: 'Reading Lessons', obj: 'Pass two Academy lessons.', reward: 3000, prog: s => ({ n: Math.min(2, lessons(s)), of: 2 }),
      intro: [{ who: 'hoot', text: 'A trader who does not read is a trader who guesses. Each Academy lesson you pass earns a little bonus too. Pass two.' }],
      outro: [{ who: 'hoot', text: 'Two lessons down. Knowing the rules and following them are different skills, mind.' }] },
    { id: 'net', title: 'The Safety Net', obj: 'Close three trades that had a stop loss.', reward: 4000, prog: s => ({ n: Math.min(3, (s.hist || []).filter(h => h.sl).length), of: 3 }),
      intro: [{ who: 'hoot', text: 'See that rope under the acrobat? A stop loss is your rope. It does not stop you from falling, it stops you from falling forever. Use one on three trades.' }],
      outro: [{ who: 'hoot', text: 'Three trades with a net underneath. Whenever you feel brave, ask first: where is my stop?' }] },
    { id: 'dare', title: "Foxworth's Dare", obj: 'Reach a net worth of ¥100,000.', reward: 5000, prog: worth(100000),
      intro: [{ who: 'foxworth', text: 'Well, well. A new {species}. I am Foxworth, the fastest paws in the Meadow Exchange. I turned a tiny stake into millions in a week. Or so I tell everyone.' }, { who: 'foxworth', text: 'I dare you, {hero}: reach ¥100,000. Most animals blow up trying. Prove you are not most animals.' }],
      outro: [{ who: 'foxworth', text: 'Hm. You did it. Fine. I may have exaggerated the "millions in a week". Do not tell the others.' }] },
    { id: 'shark', title: 'Shark in the Water', obj: 'Reach ¥300,000 with a clean credit record.', reward: 6000, prog: (s, nw) => ({ n: s.credit ? 0 : Math.min(300000, Math.max(0, Math.round(nw))), of: 300000, money: true }),
      intro: [{ who: 'badger', text: 'Dear {hero}, a word of warning. As your balance grows, lenders will smile at you. Some are honest. Some are not.' }, { who: 'tomo', text: 'Cash now! No questions! No paperwork! Big Tomo is your friend, little {species}. Only fifteen percent a week. What could go wrong?' }, { who: 'badger', text: 'Everything, Tomo. Fifteen percent a week is over seven hundred percent a year. {hero}: reach ¥300,000 without ever defaulting on a loan. Read the Loans tab before you borrow a single yen.' }],
      outro: [{ who: 'badger', text: 'Clean record and a fat purse. That is what patience buys. Big Tomo is still lurking at the end of the pier, so keep walking.' }] },
    { id: 'steady', title: 'Steady Paws', obj: 'Close 10 trades with at least half of them winners.', reward: 6000, prog: s => ({ n: nTrades(s) >= 10 && nWins(s) / Math.max(1, nTrades(s)) >= 0.5 ? 10 : Math.min(9, nTrades(s)), of: 10 }),
      intro: [{ who: 'hoot', text: 'Anyone can win once. A trader is measured over many trades. Close ten, {hero}, and keep at least half of them winners.' }],
      outro: [{ who: 'hoot', text: 'Ten trades, and more wins than losses. Win rate is only half the story: how big your wins are against your losses matters as much.' }] },
    { id: 'cave', title: 'The Crypto Cave', obj: 'Close a profitable crypto trade.', reward: 5000, prog: s => ({ n: (s.badges || []).includes('coin') ? 1 : 0, of: 1 }),
      intro: [{ who: 'moon', text: 'yo {hero}. moonwolf_88 here. the cave never closes. 24/7. coins go to the moon. or to zero. lol.' }, { who: 'hoot', text: 'Crypto moves fast and never sleeps. Use small size and a stop. Make one profitable crypto trade and learn how a coin behaves.' }],
      outro: [{ who: 'moon', text: 'not bad for a {species}. just remember, anything that can double in a day can also halve.' }] },
    { id: 'long', title: 'The Long Game', obj: 'Reach a net worth of ¥1,500,000.', reward: 10000, prog: worth(1500000),
      intro: [{ who: 'foxworth', text: 'Hey, {hero}. Truce? I have been watching you. Slow and steady, one trade at a time. I used to laugh. Now I am taking notes.' }, { who: 'hoot', text: 'The long game is the one that counts, {hero}. Reach ¥1,500,000, and keep your risk small enough that a bad week cannot end the story.' }],
      outro: [{ who: 'foxworth', text: 'A million and a half! Fine, fine, you are better than me. Show me how you size your trades and I will buy you a very large acorn.' }] },
    { id: 'summit', title: 'The Summit', obj: 'Reach ¥20,000,000.', reward: 20000, prog: (s, nw) => ({ n: (s.won || (s.stage || 0) >= 1) ? 20000000 : Math.min(20000000, Math.max(0, Math.round(nw))), of: 20000000, money: true }),
      intro: [{ who: 'hoot', text: 'There it is, {hero}: the peak of the Meadow. ¥20,000,000. Few reach it, and fewer keep it.' }, { who: 'badger', text: 'Keep your debts small, your stops set and your head cool. The mountain is steeper near the top.' }],
      outro: [{ who: 'moon', text: 'wow. twenty million. cute. come back when its a hundred.' }, { who: 'hoot', text: 'Do not let a forum wolf set your goals, {hero}. But if you want one more climb, the Meadow has a taller peak.' }] },
    { id: 'legend', title: 'Beyond the Meadow', obj: 'Reach ¥100,000,000.', reward: 50000, prog: (s, nw) => ({ n: (s.won && (s.stage || 0) >= 1) ? 100000000 : Math.min(100000000, Math.max(0, Math.round(nw))), of: 100000000, money: true }),
      intro: [{ who: 'moon', text: 'ok {hero}. i said a hundred. i meant it as a joke. nobody does that.' }, { who: 'hoot', text: 'Then do it, and do it carefully. This chapter ends the story, but never the learning.' }],
      outro: [{ who: 'moon', text: 'ok. respect.' }, { who: 'hoot', text: 'And so the {species} of the Meadow became a legend. Real markets are far crueler than this one, so carry the lessons, not the confidence. The end... or the start of a new run.' }] },
  ];

  const fill = (t, hero) => t.replace(/\{hero\}/g, hero.name).replace(/\{species\}/g, speciesName(hero.species));
  const pages = (list, hero) => list.map(p => ({ who: p.who, text: fill(p.text, hero), name: p.who === 'hero' ? hero.name : p.who && CAST[p.who] ? CAST[p.who].name : '' }));

  // ---------- progress ----------
  const current = s => (s.rpg && s.rpg.hero ? CHAPTERS[s.rpg.ch] || null : null);
  function xp(s, nw) {                                                // derived from the record, never stored
    const n = nTrades(s), w = nWins(s), done = s.rpg ? s.rpg.done.length : 0, L = lifeOf(s) || {};
    return Math.max(0, Math.round(n * 8 + w * 12 + lessons(s) * 60 + (s.badges || []).length * 50 + done * 150 + (L.shifts || 0) * 3 + (L.rej || 0) * 5 + (L.offers || 0) * 40 + (L.promos || 0) * 60 + Math.max(0, Math.log2(Math.max(1, nw) / 20000)) * 80));
  }
  const levelOf = x => Math.min(30, Math.floor(Math.sqrt(x / 60)) + 1), levelAt = l => 60 * (l - 1) * (l - 1);
  const title = l => TITLES[Math.min(TITLES.length - 1, Math.floor((l - 1) / 3))];
  function status(s, nw) {
    const x = xp(s, nw), lv = levelOf(x), next = lv >= 30 ? null : levelAt(lv + 1);
    return { xp: x, level: lv, title: title(lv), into: x - levelAt(lv), span: next ? next - levelAt(lv) : 1, next };
  }
  // Call every so often (and after trades). Returns events for the UI and pays chapter rewards into the forex wallet.
  function check(s, nw) {
    const r = s.rpg; if (!r || !r.hero) return [];
    const ev = [], c = CHAPTERS[r.ch];
    if (c) { const p = c.prog(s, nw); if (p.n >= p.of) { r.done.push(c.id); r.ch++; eng().earn(s, c.reward); ev.push({ k: 'chapter', chapter: c, reward: c.reward, next: CHAPTERS[r.ch] || null, finale: !CHAPTERS[r.ch] }); } }
    const lv = levelOf(xp(s, nw)); if (lv > (r.lv || 1)) { ev.push({ k: 'level', level: lv, title: title(lv) }); r.lv = lv; }
    return ev;
  }
  const api = { HERO, ART, TRAITS, TITLES, CAST, CHAPTERS, HOUSING, WAGE, CULT, SHIFT_COST, SHIFT_MS, make, cast, svg, speciesName, pages, fill, start, current, xp, levelOf, levelAt, status, check, title, lifeOf, energyAt, odds, refreshBoard, apply, answer, accept, decline, quit, work, upgrade, settle, lifeStats, HR, SEC };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rpg = api;
})(typeof self !== 'undefined' ? self : this);
