// Loaded only with ?shot. Sets up a lively state so the page can be screenshotted.
(function () {
  const P = window.__ps, $ = q => document.querySelector(q);
  if ($('#dlg').open) $('#dlg').close();
  P.M.speed = 0;
  for (const k of ['sma', 'bb', 'rsi', 'macd']) { const b = $('#tools [data-i=' + k + ']'); if (b.getAttribute('aria-pressed') !== 'true') b.click(); }
  for (let i = 0; i < 120; i++) P.handle(P.E.step(P.S));
  $('#buy').click(); for (let i = 0; i < 30; i++) P.handle(P.E.step(P.S)); P.update();
})();
// ?shot&sheet opens the order sheet; ?shot&pos opens the trades sheet (phone layout)
(function () {
  const $ = q => document.querySelector(q), s = location.search;
  if (/sheet/.test(s) && $('#qbuy')) $('#qbuy').click();
  if (/pos/.test(s) && $('#qpos')) { $('#buy').click(); $('#qpos').click(); const r = $('#lbody .tbl.pos tr[data-n]'); if (r && /exp/.test(s)) r.classList.add('ex'); }
})();
// ?shot&train opens the Train page; &train&q starts the first game and answers once
(function () {
  const $ = q => document.querySelector(q), s = location.search; if (!/train/.test(s)) return;
  $('#nav [data-v=train]').click(); if (/call/.test(s)) { $('#trainv [data-g=callit]').click(); if (/ans/.test(s)) $('#trainv .opts button').click(); }
})();
// ?shot&train&px starts Call it and moves on until a round with a price chart shows; &px&ans answers it to show the reveal
(function () {
  const $ = q => document.querySelector(q), s = location.search; if (!/train/.test(s) || !/px/.test(s)) return;
  $('#nav [data-v=train]').click(); $('#trainv [data-g=callit]').click();
  setTimeout(function go(n) { n = n || 0; if ($('#tpx') || n > 6) { if ($('#tpx') && /ans/.test(s)) $('#trainv .opts button').click(); return; } const o = $('#trainv .opts button'); if (o) { o.click(); const nx = $('#trainv [data-t=next]'); if (nx) nx.click(); } setTimeout(() => go(n + 1), 80); }, 700);
})();
// ?shot&stk opens the "bubble" stock replay, buys and plays 30 days; &stk&end plays to the end; &stk&gap picks the gap-down replay
(function () {
  const $ = q => document.querySelector(q), s = location.search; if (!/stk/.test(s)) return;
  $('#nav [data-v=replays]').click(); $('#stkcards [data-sk=' + (/gap/.test(s) ? 'chip' : 'bubble') + ']').click(); $('#stkplay [data-sk=buy]').click();
  const n = /end/.test(s) ? 300 : 30; for (let i = 0; i < n && !/Replay finished|Knocked out/.test($('#stkplay').textContent); i++) $('#stkplay [data-sk=next]').click();
})();
// ?shot&stocks opens the Stocks wallet with NVDA selected and a long open
(function () {
  const $ = q => document.querySelector(q), s = location.search; if (!/stocks/.test(s)) return;
  $('#wallets [data-w=st]').click(); $('#chips [data-id=NVDA]').click(); $('#buy').click();
})();
// ?shot&lesson opens the Stocks lesson in the Academy
(function () {
  const $ = q => document.querySelector(q), s = location.search; if (!/lesson/.test(s)) return;
  $('#nav [data-v=academy]').click(); $('#llist [data-l=' + (/pairs/.test(s) ? 'pairs' : 'stocks') + ']').click(); setTimeout(() => { document.documentElement.scrollTop = 0; document.body.scrollTop = 0; $('#lread').scrollIntoView(); }, 300);
})();
// ?shot&loans opens the Loans page with a bank loan and a payday loan taken; &loans&shark adds a shark; &loans&calc fills the calculator with the payday preset (use a tall window to see it)
(function () {
  const $ = q => document.querySelector(q), s = location.search; if (!/loans/.test(s)) return;
  const P = window.__ps; P.E.borrow(P.S, 'cu', 60000, 'm', 12, 'fx'); P.E.borrow(P.S, 'qp', 20000, 'w', 8, 'fx'); if (/shark/.test(s)) P.E.borrow(P.S, 'bt', 50000, 'w', 0, 'fx');
  $('#nav [data-v=loans]').click(); if (/calc/.test(s)) { $('#lcalc [data-lp=pay]').click(); }
})();
// ?shot&end shows the knocked-out story; &end&p2 jumps to the last page
(function () {
  const s = location.search; if (!/[?&]end/.test(s)) return;
  const P = window.__ps; P.S.hist = [{ id: 'GBP/JPY', kind: 'fx', dir: -1, gain: -41200, why: 'Margin call', t: 1 }]; P.S.stats.n = 23; P.S.stats.wins = 9; P.S.peak = 1380000; P.S.fees = 5200;
  P.handle([{ k: 'bust', end: P.E.ending(P.S) }]); if (/p2/.test(s)) { for (let i = 0; i < 6; i++) document.querySelector('#dlg-b [data-d=endnext]').click(); }
})();
// ?shot&win shows the 20 million victory story; &win&p2 jumps to the last page with the choice to chase 100 million
(function () {
  const s = location.search; if (!/[?&]win/.test(s)) return;
  const P = window.__ps; P.S.hist = [{ id: 'USD/JPY', kind: 'fx', dir: 1, gain: 2300000, why: 'Take profit', t: 1 }]; P.S.stats.n = 212; P.S.stats.wins = 118; P.S.peak = 20400000; P.S.won = true;
  P.handle([{ k: 'win', stage: 0 }]); if (/p2/.test(s)) { for (let i = 0; i < 5; i++) document.querySelector('#dlg-b [data-d=endnext]').click(); }
})();

// ?shot&story shows the Story page (a hired animal mid-run); &story&pick shows the choose-your-animal screen; &story&dlg shows a typed dialog
(function () {
  const s = location.search; if (!/[?&]story/.test(s)) return;
  const P = window.__ps, $ = q => document.querySelector(q);
  if (!/pick/.test(s)) {
    P.newStory(P.Rpg.make(/dlg/.test(s) ? 6 : 3)); if (!/dlg/.test(s)) {
      $('#dlg').close(); const L = P.Rpg.lifeOf(P.S); P.S.rpg.lv = 4; L.job = { emp: "Mochi's Bakery", role: 'Barista', tier: 1, wage: 3100, culture: 'team', since: 0, shifts: 5 }; L.hired = 1; L.wages = 5400; L.rej = 7; L.home = 1; L.e0 = 62; L.eAt = Date.now();
      L.apps = [{ id: 901, emp: "Pebble's Print Shop", role: 'Stock Clerk', st: 'interview', wage: 3000 }, { id: 902, emp: "Willow's Cafe", role: 'Cashier', st: 'rejected', why: 'We went with a fox who had more experience.' }, { id: 903, emp: "Burrow's Laundromat", role: 'Sweeper', st: 'ghosted', why: 'No reply. Not even a sad email.' }];
      P.E.earn(P.S, 4200); P.S.rpg.ch = 1; P.renderStory();
    } else { for (let i = 0; i < 3; i++) $('#dlg-b button[data-d=endnext]').click(); }
  } else P.go('story');
})();

// ?shot&aud opens the sound panel
(function () { if (!/[?&]aud/.test(location.search)) return; document.querySelector('#mus').click(); })();
