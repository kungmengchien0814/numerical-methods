/* 用背景執行的 Chrome 開這個網站（獨立的暫存設定檔，不碰使用者的 Chrome）。給 test-browser.js 和截圖用。 */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { spawn } = require('child_process');
const root = path.join(__dirname, '..'), TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', py: 'text/plain; charset=utf-8' };
const wait = ms => new Promise(r => setTimeout(r, ms));
exports.wait = wait;
exports.start = async function () {
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': TYPE[path.extname(f).slice(1)] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nm-chrome-')), exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(fs.existsSync);
  const ch = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  const pf = path.join(dir, 'DevToolsActivePort'); for (let i = 0; i < 100 && !fs.existsSync(pf); i++) await wait(100);
  await wait(200);
  const port = fs.readFileSync(pf, 'utf8').split('\n')[0], tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let id = 0; const pend = {}, errors = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const p = pend[d.id]; delete pend[d.id]; d.error ? p[1](new Error(d.error.message)) : p[0](d.result); } else if (d.method === 'Runtime.exceptionThrown') errors.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push('console: ' + d.params.args.map(a => a.value).join(' ')); else if (d.method === 'Network.responseReceived' && d.params.response.status >= 400) errors.push('HTTP ' + d.params.response.status + ' ' + d.params.response.url); };
  const send = (method, params) => new Promise((a, b) => { const n = ++id, tm = setTimeout(() => { delete pend[n]; b(new Error('等了 60 秒沒有回應：' + JSON.stringify(params || {}).slice(0, 160))); }, 60000); pend[n] = [v => { clearTimeout(tm); a(v); }, e => { clearTimeout(tm); b(e); }]; ws.send(JSON.stringify({ id: n, method, params: params || {} })); });
  for (const m of ['Runtime', 'Page', 'Network']) await send(m + '.enable');
  const b = { errors, send, url: `http://127.0.0.1:${srv.address().port}/` };
  b.size = (w, h, mobile) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!mobile });
  b.dark = on => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: on ? 'dark' : 'light' }] });
  b.go = async (h, ms) => { await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: b.url + (h || '') }); for (let i = 0; i < 100; i++) { await wait(50); if (await b.ev('document.readyState==="complete"&&!!document.querySelector("#app h1")').catch(() => false)) break; } await b.ev('document.fonts.ready.then(()=>1)'); await wait(ms == null ? 200 : ms); };
  b.ev = async s => { const r = await send('Runtime.evaluate', { expression: s, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description || r.exceptionDetails.text); return r.result.value; };
  b.shot = async (f, full) => { const o = { format: 'png' }; if (full) { const m = await send('Page.getLayoutMetrics'); o.captureBeyondViewport = true; o.clip = { x: 0, y: 0, width: m.cssContentSize.width, height: Math.min(full === true ? 12000 : full, m.cssContentSize.height), scale: 1 }; } fs.writeFileSync(f, Buffer.from((await send('Page.captureScreenshot', o)).data, 'base64')); };
  b.stop = async () => { try { await send('Browser.close'); } catch (e) { /* 已關 */ } srv.close(); srv.closeAllConnections(); await wait(400); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch (e) { /* 暫存夾之後由系統清 */ } };
  return b;
};
