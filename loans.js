// Loan maths and lender table. DOM-free and shared by the engine, the Loans page calculator, the Train drills and the tests.
// Everything here is play money. Lenders are made up; the tricks they use are real ones.
(function (root) {
  const PPY = { d: 365, w: 52, m: 12, y: 1 };                     // periods per year
  const PN = { d: 'day', w: 'week', m: 'month', y: 'year' }, PW = { d: 'Daily', w: 'Weekly', m: 'Monthly' };

  const annuity = (r, n) => (Math.abs(r) < 1e-12 ? n : (1 - Math.pow(1 + r, -n)) / r);
  const pvOf = (r, pay, n, balloon) => pay * annuity(r, n) + balloon * Math.pow(1 + r, -n);
  // the per-period rate that makes what you PAY equal what you GOT (this is what an honest APR measures)
  function irr(net, pay, n, balloon) {
    balloon = balloon || 0;
    if (!(net > 0) || pay * n + balloon <= net) return 0;
    let lo = 0, hi = 1;
    while (pvOf(hi, pay, n, balloon) > net && hi < 1e6) hi *= 2;
    for (let i = 0; i < 120; i++) { const m = (lo + hi) / 2; if (pvOf(m, pay, n, balloon) > net) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  // o: { amount, freq: d|w|m, n: number of payments, mode: amort|flat|io, q: quoted rate (0.03 = 3%), qu: unit it is quoted per (d|w|m|y), fee: upfront fee as a fraction }
  //   amort = interest on what you still owe (banks), flat = interest on the original amount for the whole time, io = interest only, the amount comes back at the end
  function calc(o) {
    const P = +o.amount, n = Math.max(1, Math.round(o.n)), ppy = PPY[o.freq], q = +o.q || 0, ppyU = PPY[o.qu || 'y'], fee = +o.fee || 0, mode = o.mode || 'amort';
    const annual = q * ppyU;                                        // the number on the poster, scaled to a year
    let pay, balloon = 0, r;
    if (mode === 'flat') { const interest = P * annual * (n / ppy); pay = (P + interest) / n; r = irr(P, pay, n, 0); }
    else if (mode === 'io') { r = annual / ppy; pay = P * r; balloon = P; }
    else { r = annual / ppy; pay = Math.abs(r) < 1e-12 ? P / n : P * r / (1 - Math.pow(1 + r, -n)); }
    const feeAmt = P * fee, got = P - feeAmt, total = pay * n + balloon, rT = irr(got, pay, n, balloon);
    const apr = rT * ppy, ear = Math.pow(1 + rT, ppy) - 1;
    return { pay, balloon, got, feeAmt, total, cost: total - got, r, rT, apr, ear, annual, years: n / ppy, mode, freq: o.freq, n, amount: P,
      mult: annual > 0 ? ear / annual : 0 };                        // how many times bigger the real yearly cost is than the headline
  }
  // pay for a reducing-balance loan with `left` payments still to go
  const amortPay = (bal, r, left) => (left <= 0 ? bal : Math.abs(r) < 1e-12 ? bal / left : bal * r / (1 - Math.pow(1 + r, -left)));

  const fmtPct = x => !isFinite(x) || x >= 1e7 ? 'more than 1,000,000%' : x >= 100 ? Math.round(x * 100).toLocaleString('en-US') + '%' : x >= 1 ? (Math.round(x * 1000) / 10).toLocaleString('en-US') + '%' : (Math.round(x * 1000) / 10) + '%';

  // fixed offers. q = headline rate, qu = what it is "per". ns = choices for the number of payments. cap = most you may owe in total as a share of your net worth.
  const LENDERS = [
    { id: 'cu', name: 'Maple Credit Union', kind: 'bank', mode: 'amort', freqs: ['m'], ns: { m: [6, 12, 24] }, q: 0.11, qu: 'y', fee: 0, cap: 0.5, min: 100000, late: 0.05, miss: 3, pre: 'free',
      tag: '11% a year. No fees.', headline: 'Interest is charged only on what you still owe, so each payment shrinks the debt. Pay off early any time for free.',
      fine: 'Needs a net worth of ¥100,000 or more and a clean record. Lends up to half your net worth in total. A late payment costs 5% of the instalment, and three missed in a row is a default.' },
    { id: 'ef', name: 'Everyday Finance', kind: 'flat', mode: 'flat', freqs: ['m'], ns: { m: [6, 12, 18] }, q: 0.009, qu: 'm', fee: 0.02, cap: 0.3, min: 20000, late: 0.10, miss: 3, pre: 'full',
      tag: 'Only 0.9% a month!', headline: 'Sounds tiny. But the 0.9% is charged on the whole amount for the whole time, even while you are paying it back, and there is a 2% set-up fee.',
      fine: 'Flat rate: interest on the original amount for every month, not on what is left. Paying off early still costs all the remaining interest. Late payments cost 10% of the instalment.' },
    { id: 'qp', name: 'QuickPay Advance', kind: 'payday', mode: 'flat', freqs: ['w'], ns: { w: [4, 8, 12] }, q: 0.03, qu: 'w', fee: 0.05, cap: 0.2, min: 10000, late: 0.15, miss: 2, pre: 'full',
      tag: 'Just 3% a week. Cash in minutes!', headline: 'Three percent sounds like nothing, until you remember there are 52 weeks in a year. A 5% fee comes off the cash you receive.',
      fine: 'Weekly flat rate on the full amount. Paying early still costs all the interest. A late payment costs 15% of the instalment, and two missed in a row goes to collections.' },
    { id: 'dc', name: 'DailyCash', kind: 'payday', mode: 'flat', freqs: ['d'], ns: { d: [10, 20, 30] }, q: 0.005, qu: 'd', fee: 0.03, cap: 0.1, min: 10000, late: 0.15, miss: 2, pre: 'full',
      tag: 'Only 0.5% a day. No credit check.', headline: 'Half a percent a day feels like pocket change. Over a year it is 182%, before the fee and before the flat-rate trick makes it worse.',
      fine: 'Daily flat rate on the full amount, 3% fee off the top. Paying early still costs all the interest. Two missed payments in a row goes to collections.' },
    { id: 'bt', name: 'Big Tomo\'s Quick Cash', kind: 'shark', mode: 'io', freqs: ['d', 'w', 'm'], ns: { d: [0], w: [0], m: [0] }, rates: { d: 0.03, w: 0.15, m: 0.4 }, fee: 0.1, cap: 1, min: 0, late: 0.1, miss: 2, pre: 'free',
      tag: 'Cash now. No questions. No paperwork.', headline: 'A loan shark. You only ever pay the "juice" (interest). The amount you borrowed never goes down, and nobody asks if you can afford it.',
      fine: 'No end date: you owe the full amount until you pay it back. A 10% "handling fee" comes off the cash you get. Miss a payment and the penalty is added to your debt. Miss two and the collectors empty your wallets and close your trades.' },
  ];
  const rateOf = (L, f) => (L.rates ? L.rates[f] : L.q), unitOf = (L, f) => (L.rates ? f : L.qu);
  const SHARK_HORIZON = 8;                                          // the calculator shows an interest-only loan over this many payments

  // what a lender's poster says, in one line
  function posted(L, f) { const q = rateOf(L, f), u = unitOf(L, f); return (Math.round(q * 1000) / 10) + '% a ' + PN[u]; }

  // the next two helpers build quick quiz questions for the Train page and are also tested
  function offerCalc(L, freq, n, amount) { return calc({ amount, freq, n: n || SHARK_HORIZON, mode: L.mode, q: rateOf(L, freq), qu: unitOf(L, freq), fee: L.fee }); }

  const api = { PPY, PN, PW, calc, irr, pvOf, amortPay, fmtPct, LENDERS, rateOf, unitOf, posted, offerCalc, SHARK_HORIZON };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Loans = api;
})(typeof self !== 'undefined' ? self : this);
