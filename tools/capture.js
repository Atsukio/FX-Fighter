// Records docs/gameplay.gif and the README screenshots by driving the real game in headless Edge or Chrome
// over the DevTools protocol. Needs Node 22+ (built-in WebSocket and fetch), a Chromium browser and ffmpeg on PATH.
//   npm run capture            (set BROWSER=/path/to/chrome if it is not found)
// The demo is staged: it peeks ahead on a copy of the game and picks the trade direction that wins, so the
// preview shows a clean example. It is a preview, not a result you should expect when playing.
const { spawn, execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.resolve(__dirname, '..'), frames = path.join(__dirname, '.frames'), docs = path.join(root, 'docs');
const BROWSERS = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const exe = BROWSERS.find(p => fs.existsSync(p)); if (!exe) throw new Error('No Chrome or Edge found. Set BROWSER=/path/to/browser.');
  fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true }); fs.mkdirSync(docs, { recursive: true });
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'fxf-')), port = 9300 + Math.floor(Math.random() * 500);
  const args = ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--window-size=1200,800', 'about:blank'];
  if (typeof process.getuid === 'function' && process.getuid() === 0) args.unshift('--no-sandbox');
  const br = spawn(exe, args, { stdio: 'ignore' });
  try {
    let target; for (let i = 0; i < 60 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} if (!target) await sleep(250); }
    if (!target) throw new Error('Browser did not start');
    const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let id = 0; const wait = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
    const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; wait.set(i, d => d.error ? rej(new Error(JSON.stringify(d.error))) : res(d.result)); ws.send(JSON.stringify({ id: i, method, params })); });
    const run = async js => { const r = await send('Runtime.evaluate', { expression: js, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || 'page error'); return r.result.value; };
    const shot = async file => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); };
    let n = 0; const frame = async (k = 1) => { for (let i = 0; i < k; i++) await shot(path.join(frames, 'f' + String(++n).padStart(3, '0') + '.png')); };

    await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 860, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: 'file:///' + path.join(root, 'index.html').replace(/\\/g, '/') });
    for (let i = 0; i < 80 && !(await run('!!window.__ps').catch(() => false)); i++) await sleep(150);
    await sleep(1200);   // web fonts
    await run(`(() => { const d = document.getElementById('dlg'); if (d.open) d.close(); document.documentElement.dataset.theme = 'dark';
      window.__rs = { a: 20260101 }; __ps.E.seed(() => { let t = (__rs.a = (__rs.a + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; });
      window.D = { tick(n) { for (let i = 0; i < n; i++) __ps.handle(__ps.E.step(__ps.S)); __ps.update(); }, click(q) { document.querySelector(q).click(); },
        peek(n) { const a0 = __rs.a, c = structuredClone(__ps.S), m0 = __ps.E.mid(c, 'EUR/USD'); for (let i = 0; i < n; i++) __ps.E.step(c); const d = __ps.E.mid(c, 'EUR/USD') / m0 - 1; __rs.a = a0; return d; } };
      document.querySelector('#spd [data-s="0"]').click(); })()`);
    await sleep(300);

    // 1. a lively chart, then add indicators
    await run('D.tick(30)'); await frame(2);
    await run("D.click('#tools [data-i=bb]')"); await frame();
    await run("D.click('#tools [data-i=rsi]')"); await frame(2);
    // 2. wait for a clean setup, open a 10x trade, ride it, close it
    let dir = 0; for (let i = 0; i < 60 && !dir; i++) { const d = await run('D.peek(16)'); if (Math.abs(d) > 0.0016 && Math.abs(d) < 0.0032) dir = d > 0 ? 1 : -1; else { await run('D.tick(2)'); if (i % 4 === 0) await frame(); } }
    await run("document.getElementById('sl').value = '60'; document.getElementById('tp').value = ''; document.getElementById('size').dispatchEvent(new Event('input'))"); await frame(2);
    await run(dir > 0 ? "D.click('#buy')" : "D.click('#sell')"); await frame(2);
    for (let i = 0; i < 9; i++) { await run('D.tick(2)'); await frame(); }
    await shot(path.join(docs, 'screenshot-dark.png'));
    await run("D.click('#lbody [data-a=close]')"); await frame(3);
    // 3. options
    await run("D.click('#wallets [data-w=op]')"); await run('D.tick(2)'); await frame(2);
    await run("document.querySelectorAll('#chain button')[6].click()"); await frame(2);
    await run("D.click('#obuy')"); await frame(2); await run('D.tick(6)'); await frame();
    // 4. a historic replay: Brexit night
    await run("D.click('#nav [data-v=replays]')"); await frame(2);
    await run("D.click('#rcards [data-r=brexit]')"); await sleep(300); await frame(2);
    await run("document.getElementById('dlg').close(); D.click('#chips [data-id=\"GBP/USD\"]'); D.click('#spd [data-s=\"0\"]')"); await run('D.tick(330)'); await frame(2);
    for (let i = 0; i < 22; i++) { await run('D.tick(12)'); await frame(i === 8 || i === 9 ? 2 : 1); }
    // 5. the Academy
    await run("D.click('#nav [data-v=academy]')"); await run("document.querySelector('#llist [data-l=leverage]').click()"); await sleep(200); await frame(3);

    // stills for the README
    await run("D.click('#nav [data-v=trade]'); document.documentElement.dataset.theme = 'light'"); await sleep(400); await shot(path.join(docs, 'screenshot-light.png'));
    await send('Emulation.setDeviceMetricsOverride', { width: 400, height: 880, deviceScaleFactor: 2, mobile: true }); await sleep(500);
    await shot(path.join(docs, 'screenshot-mobile.png'));
    ws.close();

    execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', '5', '-i', path.join(frames, 'f%03d.png'), '-vf',
      'scale=820:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle', '-loop', '0', path.join(docs, 'gameplay.gif')]);
    console.log('Wrote', n, 'frames ->', path.join(docs, 'gameplay.gif'), (fs.statSync(path.join(docs, 'gameplay.gif')).size / 1048576).toFixed(2) + ' MB');
  } finally { br.kill(); fs.rmSync(frames, { recursive: true, force: true }); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }
}
main().catch(e => { console.error(e); process.exit(1); });
