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
