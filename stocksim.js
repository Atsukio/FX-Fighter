// Stock replays: trade the real daily closes of a famous stock, index or gold, with the name and dates hidden until the end.
// DOM-free (runs in Node). Money is in yen, prices are indexed to 100 on the first playable day. One trade at a time, long or short,
// leverage up to 5x, a small fee each way, and a margin call at 50%, like the rest of the game. Stops are checked on each daily close.
// This is practice with real history, not advice. Past results do not predict future prices.
(function (root) {
  const FEE = 0.0003, STOP_OUT = 0.5, LEVS = [1, 2, 3, 5], START = 300000;

  function create(rep) {
    const base = rep.px[rep.pre], p = rep.px.map(x => x / base * 100);
    const s = { id: rep.id, pre: rep.pre, n: rep.days, p, day: 0, cash: START, pos: null, hist: [], fees: 0, ended: false, bust: false, curve: [START] };
    return s;
  }
  const price = s => s.p[s.pre + s.day];
  const unreal = s => s.pos ? s.pos.dir * (price(s) - s.pos.px) * s.pos.units : 0;
  const equity = s => s.cash + unreal(s);
  const level = s => s.pos ? equity(s) / s.pos.margin : Infinity;
  // the price at which the margin call would close the trade
  const liqPx = s => s.pos ? s.pos.px + s.pos.dir * (STOP_OUT * s.pos.margin - s.cash) / s.pos.units : null;

  function open(s, o) {
    if (s.ended) return { error: 'This replay has finished.' };
    if (s.pos) return { error: 'Close your current trade first.' };
    const dir = o.dir > 0 ? 1 : -1, lev = LEVS.includes(o.lev) ? o.lev : 1, pct = Math.max(1, Math.min(100, o.pct || 100));
    const margin = Math.min(s.cash * pct / 100, s.cash / (1 + lev * FEE));
    if (margin < 1000) return { error: 'Not enough cash for a trade.' };
    const px = price(s), notional = margin * lev, units = notional / px, fee = notional * FEE;
    const sl = o.sl > 0 ? px * (1 - dir * o.sl / 100) : 0, tp = o.tp > 0 ? px * (1 + dir * o.tp / 100) : 0;
    s.cash -= fee; s.fees += fee;
    s.pos = { dir, lev, units, px, margin, notional, sl, tp, fee0: fee, day: s.day };
    return { pos: s.pos };
  }
  function close(s, why) {
    const p = s.pos; if (!p) return null;
    const px = price(s), gross = p.dir * (px - p.px) * p.units, fee = p.units * px * FEE;
    s.cash = Math.max(0, s.cash + gross - fee); s.fees += fee;
    const h = { dir: p.dir, lev: p.lev, px0: p.px, px1: px, day0: p.day, day1: s.day, gain: gross - fee - p.fee0, fee: fee + p.fee0, margin: p.margin, why: why || 'Closed by you', hadSL: !!p.sl };
    s.hist.push(h); s.pos = null; return h;
  }
  function step(s) {
    const ev = []; if (s.ended) return ev;
    s.day++; const px = price(s), p = s.pos;
    if (p) {
      if (level(s) < STOP_OUT) ev.push({ k: 'close', h: close(s, 'Margin call') });
      else if (p.sl && p.dir * (px - p.sl) <= 0) ev.push({ k: 'close', h: close(s, 'Stop loss') });
      else if (p.tp && p.dir * (px - p.tp) >= 0) ev.push({ k: 'close', h: close(s, 'Take profit') });
    }
    s.curve.push(Math.round(equity(s)));
    if (s.day >= s.n - 1) { if (s.pos) ev.push({ k: 'close', h: close(s, 'Replay ended') }); s.ended = true; ev.push({ k: 'end' }); }
    else if (!s.pos && s.cash < 3000) { s.bust = true; s.ended = true; ev.push({ k: 'bust' }); }
    return ev;
  }
  function report(s, rep) {
    const eq = equity(s), ret = (eq / START - 1) * 100, wins = s.hist.filter(h => h.gain > 0).length;
    let peak = START, dd = 0; for (const v of s.curve) { peak = Math.max(peak, v); dd = Math.max(dd, (peak - v) / peak); }
    const tips = [], bh = rep.bh;
    if (!s.hist.length) tips.push('You stayed out. Staying out is a call too: buying and holding would have returned ' + (bh >= 0 ? '+' : '') + bh + '%' + (bh < 0 ? ', so you avoided a loss.' : '.'));
    if (s.hist.some(h => h.why === 'Margin call')) tips.push('A margin call closed one of your trades. Lower leverage or a smaller size would have kept you in the game.');
    if (s.hist.some(h => h.lev >= 5) && ret < 0) tips.push('You used 5x leverage and lost money. High leverage turns ordinary moves into account-sized ones.');
    if (s.fees > START * 0.02) tips.push('Fees cost you about ¥' + Math.round(s.fees).toLocaleString('en-US') + '. Many small trades add up.');
    if (s.hist.length && s.hist.some(h => !h.hadSL) && ret < -10) tips.push('A stop loss on each trade would have capped the damage from the big down days.');
    if (ret > bh + 5 && s.hist.length) tips.push('You beat buy and hold by ' + (ret - bh).toFixed(0) + ' points. Check whether that was skill or one lucky call.');
    if (s.hist.length && ret < bh - 5 && bh > 0) tips.push('Buy and hold would have done better here. Being in and out costs fees and can miss the big days.');
    if (dd > 0.3) tips.push('Your account fell as much as ' + Math.round(dd * 100) + '% from its peak. The size of the dip you can tolerate should set the size of your trades.');
    return { ret: +ret.toFixed(1), eq: Math.round(eq), bh, beat: +(ret - bh).toFixed(1), trades: s.hist.length, wins, fees: Math.round(s.fees), maxdd: Math.round(dd * 100), tips };
  }
  const api = { FEE, STOP_OUT, LEVS, START, create, price, unreal, equity, level, liqPx, open, close, step, report };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.StockSim = api;
})(typeof self !== 'undefined' ? self : this);
