// Exercise-flow smoke test (manual). Same setup as ui-smoke.mjs (vite preview on 4173, headless chromium on 9222).
//   node tools/ui-smoke-exercise.mjs tools/out 900
// Opens #/exercise/shade-one-sphere, drops a generated 24x24 PNG, prints the check results and saves screenshots.
import { writeFileSync } from 'node:fs';
const out = process.argv[2] ?? 'tools/out';
const width = Number(process.argv[3] ?? 900);
const tabs = await (await fetch('http://localhost:9222/json')).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errors = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') errors.push(JSON.stringify(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text));
  if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) errors.push(d.params.type + ': ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }); writeFileSync(`${out}/${name}.png`, Buffer.from(r.result.data, 'base64')); };
await send('Runtime.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'about:blank' }); await sleep(300);
await send('Page.navigate', { url: 'http://localhost:4173/#/exercise/shade-one-sphere' });
await sleep(800);
await ev(`(async () => {
  const ramp = ['#2b0f1e', '#5a1a2e', '#8a2b3a', '#c9473f', '#f0874a', '#ffd98a'];
  const c = document.createElement('canvas'); c.width = 24; c.height = 24;
  const g = c.getContext('2d');
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const dx = x - 11.5, dy = y - 11.5, r = Math.hypot(dx, dy);
    if (r > 8) continue;
    const lit = (-dx - dy) / (r || 1) * (r / 8) ; // lamp top-left
    g.fillStyle = r > 7 ? ramp[0] : ramp[Math.max(1, Math.min(5, Math.round(3 + lit * 2.2)))];
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = '#12ab34'; g.fillRect(2, 2, 1, 1); // one stray off-palette orphan
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  const dt = new DataTransfer(); dt.items.add(new File([blob], 'sphere.png', { type: 'image/png' }));
  const input = document.getElementById('ex-file'); input.files = dt.files; input.dispatchEvent(new Event('change'));
})()`);
await sleep(800);
console.log(await ev(`document.querySelector('.ex-results').innerText`));
await shot('exercise-results');
await ev(`[...document.querySelectorAll('button')].find((b) => b.textContent.startsWith('Save attempt')).click()`);
await sleep(500);
console.log('history:', await ev(`document.querySelector('.ex-history').innerText`));
await shot('exercise-saved');
console.log('console errors:', errors.length ? errors : 'none');
ws.close();
