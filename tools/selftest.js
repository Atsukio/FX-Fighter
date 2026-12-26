// Loaded only with ?selftest. Drives the real interface and writes a report into the page.
(function () {
  const out = [], errs = [], P = window.__ps, $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
  window.addEventListener('error', e => errs.push(e.message + ' @' + (e.lineno || '')));
  window.addEventListener('unhandledrejection', e => errs.push('rejection ' + e.reason));
  let cv0; const ok = (c, m) => out.push((c ? 'ok   ' : 'FAIL ') + m);
  const click = el => { if (!el) throw new Error('missing element'); el.click(); };
  const step = n => { for (let i = 0; i < n; i++) P.handle(P.E.step(P.S)); P.update(); };
  try {
    P.M.speed = 0; $('#dlg').open && $('#dlg').close();
    ok(/^¥(2|3)\d\d,\d{3}$/.test($('#nw').textContent), 'net worth shows ' + $('#nw').textContent);
    // terminal features: market watch, leverage, chart tools
    ok($$('#watch tbody tr').length === 9, 'market watch rows ' + $$('#watch tbody tr').length);
    ok($$('#sess span.on').length >= 1, 'a session is open');
    const lev = $('#lev'); ok(lev.options.length >= 4 && lev.options[lev.options.length - 1].textContent === '500x', 'leverage choices ' + [...lev.options].map(o => o.textContent).join(','));
    lev.value = '5'; lev.dispatchEvent(new Event('change')); ok(/Margin 5x/.test($('#calc').textContent) && /Margin call price/.test($('#calc .info').dataset.tip), 'ticket shows 5x margin and margin-call price');
    const h0 = $('#chart').style.height; for (const k of ['sma', 'ema', 'bb', 'piv', 'rsi', 'macd']) { const b = $('#tools [data-i=' + k + ']'); click(b); click(b); }
    for (const k of ['rsi', 'macd']) click($('#tools [data-i=' + k + ']'));
    ok(parseInt($('#chart').style.height) >= (innerWidth < 600 ? 270 : 260) + 2 * 92, 'indicator panes enlarge the chart ' + h0 + ' -> ' + $('#chart').style.height);
    for (const k of ['l', 'a', 'b', 'c']) click($('#tools [data-ct=' + k + ']'));
    const cv = $('#chart'), r = cv.getBoundingClientRect(), pev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { clientX: r.left + x, clientY: r.top + y, bubbles: true }));
    pev('pointermove', 200, 150); click($('#tools [data-d=h]')); pev('pointerdown', 200, 150); ok((P.M.draw['EUR/USD'] || []).length === 1, 'horizontal line drawn');
    click($('#tools [data-d=t]')); pev('pointerdown', 100, 120); pev('pointermove', 250, 160); pev('pointerdown', 250, 160); ok(P.M.draw['EUR/USD'].length === 2, 'trendline drawn');
    click($('#tools [data-d=x]')); ok(!P.M.draw['EUR/USD'], 'drawings cleared');
    for (const k of ['rsi', 'macd']) click($('#tools [data-i=' + k + ']')); pev('pointerleave', 0, 0);
    // forex trade through the ticket
    $('#sl').value = ''; $('#tp').value = ''; click($('#buy')); ok(P.S.pos.length === 1 && P.S.pos[0].id === 'EUR/USD' && P.S.pos[0].lev === 5, 'forex buy opened at 5x ' + (P.S.pos[0] && P.S.pos[0].units));
    ok(!!$('#lbody table.tbl') && /Symbol/.test($('#lbody').textContent), 'positions table');
    ok($('#lbody').textContent.includes('EUR/USD'), 'position listed'); step(3);
    { const lq = $('[data-liq]'), p0 = P.S.pos[0], x = P.E.exitPx(P.S, p0); ok(lq && /\d/.test(lq.textContent) && /Forced close/.test($('#lbody').textContent), 'forced-close price shown: ' + (lq && lq.textContent)); const num = +lq.querySelector('.liqv').textContent.replace(/,/g, ''); ok(p0.dir > 0 ? num < x : num > x, 'forced-close price lies against the trade'); }
    ok(/[+-]¥/.test($('[data-pl]').textContent), 'live P&L ' + $('[data-pl]').textContent);
    click($('#lbody [data-a=edit]')); ok(!!$('#lbody [data-e=sl]'), 'edit stops opens'); click($('#lbody [data-a=save]'));
    const narrowUI = innerWidth <= 700, cb = $('#lbody [data-a=close]');
    click(cb); if (narrowUI) { ok(P.S.pos.length === 1 && cb.classList.contains('arm'), 'phone: first tap on Close only arms it'); click(cb); }
    ok(P.S.pos.length === 0 && P.S.hist.length === 1, 'closed from list');
    if (innerWidth >= 820) ok($('#watch').parentElement.getBoundingClientRect().height <= 305, 'market watch list is height-limited and scrolls');
    if (innerWidth >= 1180) { ok($$('#bk-a .bkr').length === 10 && $$('#bk-b .bkr').length === 10 && /\d/.test($('#bk-m').textContent), 'order book ladder shown'); ok($$('#mt-b .bkr').length >= 1, 'market trades feed shown'); click($('#mtt [data-m=my]')); ok(/Pair/.test($('#mt-h1').textContent), 'my trades tab'); click($('#mtt [data-m=mk]')); ok($('#lists').getBoundingClientRect().top >= $('.ctr').getBoundingClientRect().bottom - 2, 'trades list spans below the chart column'); }
    // bottom bar, order sheet and bulk close
    if (innerWidth < 820) {
      ok(getComputedStyle($('#qbar')).display !== 'none' && getComputedStyle($('#ticket')).display === 'none', 'phone: bottom bar shown, ticket hidden until opened');
      click($('#qsell')); ok(document.body.classList.contains('sh-t') && getComputedStyle($('#ticket')).display !== 'none' && $('#ticket').dataset.side === 'sell', 'phone: Sell opens the order sheet on the Sell side');
      click($('#sidesw [data-sd=buy]')); ok($('#ticket').dataset.side === 'buy', 'side switch');
      click($('#buy')); ok(P.S.pos.length === 1 && !document.body.classList.contains('sh-t'), 'phone: trade from sheet closes it');
      ok(/1 open/.test($('#qpn').textContent) && /[+-]¥/.test($('#qpl').textContent), 'bar shows open count and profit: ' + $('#qpn').textContent + ' ' + $('#qpl').textContent);
      $('#onetap').checked = true; click($('#qbuy')); ok(P.S.pos.length === 2 && !document.body.classList.contains('sh-t'), 'one-tap trades at once'); $('#onetap').checked = false;
      click($('#qpos')); ok(document.body.classList.contains('sh-p') && getComputedStyle($('#lists')).display !== 'none', 'positions sheet opens');
      const tr0 = $('#lbody .tbl.pos tr[data-n]'); if (narrowUI) { click(tr0.querySelector('td')); ok(tr0.classList.contains('ex'), 'tapping a row expands its details'); }
    } else { click($('#buy')); click($('#buy')); }
    ok($('#lbody [data-b=all]') && P.S.pos.length === 2, 'bulk buttons shown with 2 trades');
    click($('#lbody [data-b=all]')); ok($('#dlg').open && /Close all 2/.test($('#dlg-b').textContent), 'close all asks first'); click($('#dlg-b [data-d=bulk]'));
    ok(P.S.pos.length === 0 && P.S.hist.length === 3, 'close all closed both'); if (document.body.classList.contains('sh-p')) click($('#sbk'));
    ok(!document.body.classList.contains('sh-p'), 'backdrop closes the sheet');
    // waiting order
    click($('#ordt [data-o=w]')); $('#at').value = (P.E.mid(P.S, 'EUR/USD') * 0.995).toFixed(5); click($('#sell')); ok(P.S.orders.length === 1, 'waiting order placed'); click($('#ordt [data-o=m]'));
    click($('#ltabs [data-l=ord]')); click($('#lbody [data-a=cancel]')); ok(P.S.orders.length === 0, 'order cancelled');
    // timeframe and markets
    for (const t of $$('#tf button')) click(t); click($('#chips [data-id="USD/JPY"]')); ok($('#ch-n').textContent === 'USD/JPY', 'switched market'); step(2);
    // crypto
    click($('#wallets [data-w=cx]')); click($('#chips [data-id=ETH]')); click($('#sell')); ok(P.S.pos.some(p => p.id === 'ETH' && p.dir < 0), 'crypto short ' + $('#size').value); step(10);
    ok($('#acct').textContent.includes('Crypto wallet'), 'crypto account card');
    // stocks wallet: an index, companies and gold
    click($('#wallets [data-w=st]')); ok($$('#wallets button').length === 4 && $$('#chips button').length === 8 && !!$('#chips [data-id=GOLD]') && !!$('#chips [data-id=NVDA]'), 'stocks wallet lists 8 markets');
    click($('#chips [data-id=NVDA]')); ok(/Nvidia/.test($('#tk-n').textContent) && /Size \(NVDA\)/.test($('#size-l').textContent), 'stock ticket is labelled in shares');
    click($('#buy')); ok(P.S.pos.some(p => p.id === 'NVDA' && p.dir > 0 && p.a === 'st'), 'stock long ' + $('#tk-err').textContent + ' size ' + $('#size').value); ok($('#acct').textContent.includes('Stocks wallet'), 'stocks account card');
    click($('#chips [data-id=GOLD]')); click($('#sell')); ok(P.S.pos.some(p => p.id === 'GOLD' && p.dir < 0), 'gold short ' + $('#tk-err').textContent); step(10);
    // loans: five lenders, an honest bank loan, a shark that needs a tick-box, repaying, and the calculator
    click($('#nav [data-v=loans]')); ok($$('#lend .lcard').length === 5, 'loans page lists 5 lenders');
    ok(/Real cost/.test($('#lend [data-l=qp] [data-prev]').textContent) && /a year/.test($('#lend [data-l=dc] [data-prev]').textContent), 'previews show the real yearly cost');
    click($('#lend [data-l=cu] [data-ln=borrow]')); ok(P.S.loans.length === 1 && P.S.loans[0].kind === 'bank' && $$('#lmine .lmine').length === 1, 'bank loan taken ' + $('#lend [data-l=cu] [data-err]').textContent);
    click($('#lend [data-l=bt] [data-ln=borrow]')); ok($('#dlg').open && !!$('#lsure') && /loan shark/.test($('#dlg-b').textContent), 'shark asks for confirmation');
    click($('#dlg-b [data-d=loanok]')); ok(P.S.loans.length === 1 && /Tick the box/.test($('#lerr').textContent), 'shark loan needs the tick-box'); $('#lsure').checked = true; click($('#dlg-b [data-d=loanok]'));
    ok(P.S.loans.length === 2 && P.S.loans.some(l => l.kind === 'shark'), 'shark loan taken after confirming'); if ($('#dlg').open) $('#dlg').close();
    click($('#lcalc [data-lp=pay]')); ok(/Predatory/.test($('#lcres').textContent) && /times/.test($('#lcres').textContent), 'calculator flags a payday loan');
    click($('#lcalc [data-lp=bank]')); ok(/Fair/.test($('#lcres').textContent), 'calculator calls the bank fair');
    { const sh = P.S.loans.find(l => l.kind === 'shark'); click($('#lmine [data-id="' + sh.id + '"] [data-ln=all]')); ok(P.S.loans.every(l => l.kind !== 'shark') && P.S.badges.includes('sharkfree'), 'shark repaid in full'); }
    { const b = P.S.loans[0]; $('#rp-' + b.id).value = '5000'; click($('#lmine [data-id="' + b.id + '"] [data-ln=part]')); ok(P.S.loans[0].bal < b.p, 'part repayment lowers the debt'); click($('#lmine [data-ln=all]')); ok(!P.S.loans.length, 'bank loan cleared'); }
    click($('#nav [data-v=trade]'));
    // the knocked-out story: typed pages (click shows all, then advances), speed-up, skip, then credits
    P.handle([{ k: 'bust', end: P.E.ending(P.S) }]); { const full = P.E.ending(P.S).beats[0]; ok($('#dlg').open && /page 1 of 4/.test($('#dlg-b').textContent) && $('#etx').textContent.length < full.length, 'ending story opens on page 1 and types out'); }
    click($('#dlg-b [data-d=endspeed]')); ok($('#dlg-b [data-d=endspeed]').getAttribute('aria-pressed') === 'true', 'speed-up toggles');
    { const nx = () => click($('#dlg-b [data-d=endnext]')), done = () => { if (!P.U.endDone) nx(); }, en = P.E.ending(P.S);
      done(); ok($('#etx').textContent === en.beats[0] && /page 1 of 4/.test($('#dlg-b').textContent), 'a click shows the whole text'); nx(); ok(/page 2 of 4/.test($('#dlg-b').textContent), 'the next click goes to page 2');
      done(); nx(); done(); ok(/page 3 of 4/.test($('#dlg-b').textContent) && /lived to \d+/.test($('#etx').textContent) && /Roll credits/.test($('#dlg-b').textContent), 'story page 3 ends with a life line and the credits button'); nx();
      ok(/page 4 of 4/.test($('#dlg-b').textContent) && $$('#dlg-b .cr').length >= 8 && /Starring: You/.test($('#dlg-b').textContent) && !!$('#dlg-b [data-d=restart]'), 'end credits roll the statistics and offer choices'); $('#dlg').close(); }
    P.handle([{ k: 'bust', end: P.E.ending(P.S) }]); click($('#dlg-b [data-d=endskip]')); ok(/page 4 of 4/.test($('#dlg-b').textContent), 'skip story jumps to the credits'); $('#dlg').close(); P.M.speed = P.M.speed || 1;
    // reaching 20 million: a typed story, then the choice to chase 100 million
    { const nx = () => click($('#dlg-b [data-d=endnext]')), done = () => { if (!P.U.endDone) nx(); };
      P.S.won = true; P.handle([{ k: 'win', stage: 0 }]); ok($('#dlg').open && /Victory/.test($('#dlg-b').textContent) && /page 1 of 3/.test($('#dlg-b').textContent), 'victory story opens');
      done(); nx(); done(); nx(); done(); ok(/page 3 of 3/.test($('#dlg-b').textContent) && /moonwolf_88|hundred/.test($('#dlg-b').textContent) === true && !!$('#dlg-b [data-d=chase]') && !!$('#dlg-b [data-d=retire]'), 'the story ends with a choice');
      click($('#dlg-b [data-d=chase]')); ok(P.S.stage === 1 && !P.S.won && /100,000,000/.test($('.nw small').textContent), 'chasing sets the 100 million goal'); P.S.stage = 0; P.update(); ok(/20,000,000/.test($('.nw small').textContent), 'goal label follows the stage'); }
    // transfer
    click($('#acct summary')); $('#tfa').value = '10000'; click($('#tfg')); ok(!$('#tfe').textContent, 'transfer ok ' + $('#tfe').textContent);
    // options
    click($('#wallets [data-w=op]')); ok(!$('#optbox').hidden && $('#ticket').hidden, 'option box shown');
    ok($$('#chain button').length === 14 && /¥/.test($('#chain button').textContent), 'chain priced ' + $('#chain button').textContent);
    click($$('#chain button')[6]); ok(!$('#optsel').hidden && $('#pay').innerHTML.includes('polyline'), 'option selected with payoff'); click($('#obuy'));
    ok(P.S.pos.some(p => p.kind === 'op'), 'option bought ' + $('#op-err').textContent);
    click($('#chips [data-id=GOLD]')); ok($$('#chain button').length === 14 && /¥/.test($('#chain button').textContent), 'option chain on gold is priced'); click($$('#chain button')[6]); click($('#obuy')); ok(P.S.pos.some(p => p.kind === 'op' && p.id === 'GOLD'), 'option on gold bought ' + $('#op-err').textContent);
    click($('#chips [data-id=NVDA]')); click($$('#chain button')[6]); click($('#obuy')); ok(P.S.pos.some(p => p.kind === 'op' && p.id === 'NVDA'), 'option on a stock bought ' + $('#op-err').textContent);
    click($('#exps button:nth-child(3)')); ok($$('#chain button').length === 14, '7 day chain'); step(50);
    // insights with data
    for (const b of $$('#nav button')) { click(b); ok(!!$('#v-' + b.dataset.v).classList.contains('on'), 'view ' + b.dataset.v); }
    click($('#nav [data-v=insights]')); ok($('#ins').textContent.includes('Right now'), 'insights render'); ok($$('#ins .tip').every(t => t.getBoundingClientRect().width > 150), 'insight tips are full width (the (i) hint style must not leak into them)');
    // academy flow
    click($('#nav [data-v=academy]')); click($('#llist [data-l=pairs]')); ok($('#lread').textContent.includes('Base and quote'), 'lesson shown'); click($('#lread [data-q=start]'));
    const l = P.E && Academy.lessons.find(x => x.id === 'pairs'); for (let i = 0; i < l.quiz.length; i++) { click($$('#lread .opt')[l.quiz[i].a]); click($('#lread [data-q=next]')); }
    ok($('#lread').textContent.includes('3 of 3') && P.S.lessons.pairs.passed, 'quiz passed ' + $('#lread h2').textContent);
    // every lesson opens with its figure and a quiz that can be passed, including the new Stocks lesson
    { let bad = []; for (const l of Academy.lessons) { click($('#llist [data-l=' + l.id + ']')); if (!($('#lread').textContent.includes(l.title) && $('#lread svg.viz'))) bad.push(l.id); click($('#lread [data-q=start]')); for (let i = 0; i < l.quiz.length; i++) { click($$('#lread .opt')[l.quiz[i].a]); click($('#lread [data-q=next]')); } if (!P.S.lessons[l.id] || !P.S.lessons[l.id].passed) bad.push(l.id + ' quiz'); }
      ok(!bad.length && Academy.lessons.some(l => l.id === 'stocks'), 'all ' + Academy.lessons.length + ' lessons open and pass: ' + bad.join()); }
    click($('#atabs [data-a=gloss]')); $('#gq').value = 'margin'; $('#gq').dispatchEvent(new Event('input')); ok($('#gl').textContent.includes('Margin call'), 'glossary search');
    // training games
    click($('#nav [data-v=train]')); ok($$('#trainv .tgrid .card').length === 8 && !!$('#trainv [data-g=sharkspot]'), 'training: eight games listed, three on borrowing');
    for (const g of ['callit', 'size', 'liq', 'news', 'loanreal', 'loancmp', 'sharkspot']) {
      click($('#trainv [data-g=' + g + ']')); ok(!!$('#trainv .tq .opts button') && $$('#trainv .opts button').length >= 2, 'training: ' + g + ' shows a question');
      const n = $$('#trainv .tbar').length; for (let k = 0; k < 12 && !$('#trainv .tres'); k++) { click($('#trainv .opts button')); ok(!!$('#trainv .fb'), 'training: ' + g + ' gives feedback'); click($('#trainv [data-t=next]')); }
      ok(!!$('#trainv .tres') && /\d+ \/ \d+/.test($('#trainv .tres').textContent), 'training: ' + g + ' ends with a score'); click($('#trainv [data-t=quit]'));
    }
    click($('#trainv [data-g=hilo]')); ok(!!$('#tc') && $('#tc').width > 0, 'training: higher or lower draws a chart');
    click($('#trainv .opts button')); ok(!!$('#trainv .fb') && !!$('#trainv [data-t=next]'), 'training: higher or lower reveals the hour'); click($('#trainv [data-t=quit]'));
    ok(P.M.train && P.M.train.size && P.M.train.size.plays === 1, 'training: results are saved');
    click($('#nav [data-v=trade]'));
    // replays
    { let n = 0; while (P.S.stories.length < 6 && n++ < 6000) P.handle(P.E.step(P.S)); click($('#nav [data-v=news]')); ok($$('#newsv .story').length >= 4, 'news page lists stories (' + $$('#newsv .story').length + ')');
      ok(/This run/.test($('#newsv').textContent), 'news shows the run world'); click($('#newsv [data-th]')); ok(!!$('#newsv .cm') || /No comments yet/.test($('#newsv').textContent), 'a discussion opens');
      click($('#newsv [data-f=scam]')); ok($$('#newsv .story').every(x => /Scam/.test(x.textContent)), 'filter works'); click($('#newsv [data-f=all]')); click($('#nav [data-v=trade]')); }
    { click($('#tourbtn')); ok(!!$('.tour') && $('.tour h3').textContent === 'Your goal', 'tour opens on the goal step');
      let n = 0; while ($('.tour') && n++ < 20) { const sp = $('.tour .spot').getBoundingClientRect(); ok(sp.width > 0 && sp.height > 0, 'tour spotlight has size: ' + $('.tour h3').textContent); click($('.tour [data-t=next]')); }
      ok(!$('.tour') && n >= 8, 'tour walked ' + n + ' steps and closed'); }
    { let n = 0; while (!P.S.alts.length && n++ < 3000) P.handle(P.E.step(P.S)); const al = P.S.alts[0]; ok(!!al, 'a made-up coin gets listed');
      click($('#wallets [data-w=cx]')); ok(!!al && !!$('#chips [data-id="' + al.id + '"]'), 'new coin appears in the crypto chips'); click($('#wallets [data-w=op]')); ok(!al || !$('#chips [data-id="' + al.id + '"]'), 'no options on new coins'); click($('#wallets [data-w=fx]')); }
    ok(getComputedStyle($('#spd')).display === 'none' && P.S.live !== false, 'no speed or pause buttons in the open market'); { P.S.live = true; const px = P.S.v.EUR, ev = P.E.micro(P.S); ok(Array.isArray(ev) && P.S.v.EUR !== px && Math.abs(P.S.v.EUR / px - 1) < 0.001, 'a live tick moves the price a little'); P.S.live = false; }
    { const t0 = P.S.t; P.catchUp(300); ok(P.S.t - t0 >= 290 && $('#dlg').open && $('#dlg-b').textContent.includes('While you were away'), 'catch-up after being away'); $('#dlg').close(); P.S.live = true; }
    { const r = P.E.open(P.S, 'EUR/USD', 1, 2000, 0, 0, 10); if (r.pos) P.E.close(P.S, r.pos.n, 1, 'Closed by you', []); click($('#nav [data-v=profile]')); ok($('#prof').textContent.includes('Total paid') && $('#prof .fbars .fb'), 'profile lists fees by wallet and day'); }
    { click($('#nav [data-v=trade]')); const n0 = P.U.n; click($('#zoomtools [data-z=in]')); const n1 = P.U.n; click($('#zoomtools [data-z=out]')); click($('#zoomtools [data-z=out]')); const n2 = P.U.n; ok(n1 < n0 && n2 > n1, 'zoom buttons change the number of candles ' + [n0, n1, n2]); cv0 = $('#chart'); cv0.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, clientX: 300, clientY: 100, cancelable: true })); ok(P.U.n < n2, 'the wheel zooms in'); P.U.pan = 20; P.draw && P.draw(); click($('#zoomtools [data-z=live]')); ok(P.U.pan === 0, 'Latest jumps back'); click($('#zoomtools [data-z=r]')); ok(!P.U.zn, 'reset clears the zoom'); }
    // stock replays: real daily closes with the name hidden until the end
    { click($('#nav [data-v=replays]')); ok($$('#stkcards .card').length >= 12, 'stock replays are listed (' + $$('#stkcards .card').length + ')');
      click($('#stkcards [data-sk=bubble]')); ok(!$('#stkplay').hidden && $('#rlist').hidden && !!$('#skc') && $('#skc').width > 0, 'a stock replay opens with a chart');
      ok(!/Nasdaq/.test($('#stkplay').textContent), 'the name stays hidden during play');
      click($('#stkplay [data-sk=buy]')); ok(/Long/.test($('#stkplay .skp').textContent) && /Margin call at/.test($('#stkplay .skp').textContent), 'a long trade opens with a margin call level');
      click($('#stkplay [data-sk=next]')); click($('#stkplay [data-sk=next]')); ok(/Day 3 of/.test($('#stkplay').textContent), 'days advance');
      click($('#stkplay [data-sk=close]')); ok(!$('#stkplay .skp') && !!$('#stkplay [data-sk=sell]'), 'the trade closes and a new one can be placed');
      click($('#stkplay [data-sk=sell]')); ok(/Short/.test($('#stkplay .skp').textContent), 'a short trade opens');
      for (let i = 0; i < 200 && !/Replay finished|Knocked out/.test($('#stkplay').textContent); i++) click($('#stkplay [data-sk=next]'));
      ok(/It was the Nasdaq/.test($('#stkplay').textContent) && /buy and hold/.test($('#stkplay').textContent), 'the end reveals what it was');
      ok(P.M.stk && P.M.stk.bubble && P.M.stk.bubble.plays === 1, 'the result is saved');
      click($('#stkplay [data-sk=back]')); ok(!$('#rlist').hidden && $('#stkplay').hidden, 'back to the list'); }
    click($('#nav [data-v=replays]')); ok($$('#rcards .card').length === 13, 'replay cards (free play + 6 real + 6 parodies)');
    click($('#rcards [data-r=snb]')); ok(P.S.sc && P.S.sc.id === 'snb' && $('#dlg').open, 'replay started with intro'); $('#dlg').close();
    ok(!$('#chips [data-id="BTC"]'), 'only replay markets shown'); P.M.speed = 0;
    click($('#buy')); P.S.t += 0; for (let i = 0; i < 700 && !P.S.sc.done; i++) P.handle(P.E.step(P.S)); P.update();
    ok(P.S.sc.done && $('#dlg').open && $('#dlg-b').textContent.includes('What really happened'), 'replay ended with report');
    $('#dlg').close();
    // colours resolved for the canvas, layout
    // story mode: pick a pixel animal, start with nothing, apply, interview, get hired, work a shift
    if ($('#dlg').open) $('#dlg').close();
    click($('#nav [data-v=story]')); ok($$('#storyv .cand').length === 3 && $$('#storyv .cand svg.ava').length === 3, 'story: three generated animals to choose');
    ok($$('#storyv .cand svg.ava rect').length > 60, 'story: animals are drawn as pixel rectangles');
    click($('#storyv .cand')); click($('#dlg-b [data-d="storygo:0"]'));
    ok(P.S.rpg && P.S.rpg.hero && P.E.netWorth(P.S) === 0 && P.E.freeCash(P.S) === 0, 'story: the run starts with no money');
    ok($('#dlg').open && !!$('#dlg-b .pt svg') && /Prologue/.test($('#dlg-b').textContent), 'story: the prologue dialog opens with a portrait');
    for (let i = 0; i < 12 && $('#dlg').open; i++) { const b = $('#dlg-b button[data-d=endnext]'); if (!b) break; click(b); }
    ok(!$('#dlg').open, 'story: the dialog can be clicked through');
    ok($$('#storyv .job').length === 6 && !!$('#storyv .scene svg') && !!$('#storyv .hero'), 'story: scene, hero card and six job listings');
    click($('#storyv [data-r^="apply"]')); const L = P.Rpg.lifeOf(P.S); ok(L.apps.length === 1 && /Waiting/.test($('#storyv .apps').textContent), 'story: an application is waiting');
    L.apps[0].end = 'rejected'; L.apps[0].why = 'We went with a cousin.'; P.Rpg.settle(P.S, Date.now() + 200000); P.renderStory();
    ok(L.rej === 1 && /Rejected/.test($('#storyv .apps').textContent) && /cousin/.test($('#storyv .apps').textContent), 'story: a rejection shows its reason');
    click($$('#storyv [data-r^="apply"]').find(b => !b.disabled)); L.apps[0].end = 'interview'; P.Rpg.settle(P.S, Date.now() + 400000); P.renderStory();
    click($('#storyv [data-r^="iv:"]')); ok($('#dlg').open && $$('#dlg-b input[type=radio]').length >= 6, 'story: the interview asks questions');
    click($('#dlg-b [data-d^="ivgo"]')); ok(/An offer|Not this time/.test($('#dlg-b').textContent), 'story: the interview gives a result');
    if ($('#dlg').open) $('#dlg').close();
    { const a = L.apps[0]; a.st = 'offer'; a.exp = Date.now() + 9e5; P.renderStory(); click($('#storyv [data-r^="ivoffer"]')); click($('#dlg-b [data-d^="acc"]')); }
    ok(!!L.job && L.hired === 1, 'story: accepting the offer gives you a job'); P.renderStory();
    click($('#workbtn')); ok(!!L.shift, 'story: a shift starts'); P.Rpg.settle(P.S, Date.now() + 60000); P.renderStory();
    ok(L.shifts === 1 && P.E.freeCash(P.S) > 0 && L.wages > 0, 'story: the shift pays wages into free cash (' + P.E.freeCash(P.S) + ')');
    for (const e of P.Rpg.check(P.S, P.E.netWorth(P.S))) P.handle([]); if ($('#dlg').open) $('#dlg').close();
    {
      const m = $('#mus'); ok(!!m && m.getAttribute('aria-pressed') === 'false' && !(P.M.snd && P.M.snd.on), 'sound button present and muted by default');
      click(m); ok(!$('#audp').hidden && !!$('#aud-m') && !!$('#aud-e') && !$('#aud-on').checked && $('#aud-m').disabled, 'sound panel opens with two volume sliders, off and locked');
      $('#aud-on').checked = true; $('#aud-on').dispatchEvent(new Event('change')); ok(P.M.snd.on && !$('#aud-m').disabled, 'sound can be turned on');
      $('#aud-m').value = 20; $('#aud-m').dispatchEvent(new Event('input')); $('#aud-m').dispatchEvent(new Event('change')); ok(Math.abs(P.M.snd.mv - 0.2) < 0.01, 'music volume is adjustable');
      $('#aud-e').value = 90; $('#aud-e').dispatchEvent(new Event('input')); ok(Math.abs(P.M.snd.sv - 0.9) < 0.01, 'effects volume is adjustable');
      $('#aud-on').checked = false; $('#aud-on').dispatchEvent(new Event('change')); ok(!P.M.snd.on, 'sound can be muted again'); click(m);
    }
    ok(document.documentElement.scrollWidth <= innerWidth + 1, 'story: no sideways scroll at ' + innerWidth + ' ' + [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('#fx')).slice(0, 4).map(e => e.tagName + '.' + e.className + ':' + Math.round(e.getBoundingClientRect().right)).join(' | '));
    ok(document.documentElement.scrollWidth <= innerWidth + 1, 'no sideways scroll at ' + innerWidth);
  } catch (e) { out.push('FAIL exception ' + e.message + '\n' + e.stack); }
  const pre = document.createElement('pre'); pre.id = 'selftest-out'; pre.textContent = out.join('\n') + '\nERRORS: ' + JSON.stringify(errs) + '\nDONE'; document.body.append(pre);
})();
