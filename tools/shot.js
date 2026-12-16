// Loaded only with ?shot. Sets up a lively state so the page can be screenshotted.
(function () {
  const P = window.__ps, $ = q => document.querySelector(q);
  if ($('#dlg').open) $('#dlg').close();
  P.M.speed = 0;
  for (const k of ['sma', 'bb', 'rsi', 'macd']) { const b = $('#tools [data-i=' + k + ']'); if (b.getAttribute('aria-pressed') !== 'true') b.click(); }
  for (let i = 0; i < 120; i++) P.handle(P.E.step(P.S));
  $('#buy').click(); for (let i = 0; i < 30; i++) P.handle(P.E.step(P.S)); P.update();
})();
