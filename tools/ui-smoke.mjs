// UI smoke test (manual): drives the built app in headless Chromium over the DevTools protocol,
// answers one question per generator, saves screenshots and prints console errors.
//   npm run build && npx vite preview --port 4173 &
//   chromium --headless=new --no-sandbox --remote-debugging-port=9222 about:blank &
//   node tools/ui-smoke.mjs tools/out 360      # args: <screenshot dir> <viewport width>
// Needs Node 22+ (global WebSocket/fetch). Not part of CI.
import { writeFileSync } from 'node:fs';
const out = process.argv[2] ?? 'tools/out';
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
const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${out}/${name}.png`, Buffer.from(r.result.data, 'base64')); };
const key = async (k) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, text: k.length === 1 ? k : undefined }); };
await send('Runtime.enable'); await send('Page.enable');
const width = Number(process.argv[3] ?? 900);
await send('Emulation.setDeviceMetricsOverride', { width, height: 1100, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://localhost:4173/#/practice' }); await sleep(800);
await send('Page.reload'); await sleep(800);
const results = {};
for (const gen of ['gen:light-direction', 'gen:light-pick-correct', 'gen:shading-spot-error', 'gen:tone-click', 'items:m05-shading']) {
  await ev(`(()=>{const s=document.getElementById('gen');s.value='${gen}';const d=document.getElementById('diff');d.value='3';[...document.querySelectorAll('button')].find(b=>b.textContent==='Start drill').click();})()`);
  await sleep(300);
  await shot(`${gen.replace(':', '-')}-1-question`);
  await key('h'); await sleep(100);
  await key('z'); await sleep(100); await shot(`${gen.replace(':', '-')}-2-1x-hint`); await key('z'); await sleep(100);
  if (gen === 'gen:tone-click') {
    // keyboard path: the grid is focused on mount; move the cursor and pick with Space
    await key('ArrowRight'); await key('ArrowDown'); await key('ArrowDown'); await sleep(100);
    await shot('gen-tone-click-1b-cursor');
    await key(' ');
  } else await key('2'); // answer with number key
  await sleep(200);
  await shot(`${gen.replace(':', '-')}-3-feedback`);
  results[gen] = await ev(`document.querySelector('.feedback')?.innerText?.slice(0,160)`);
  await key('Enter'); await sleep(200);
  if (gen === 'gen:tone-click') { // mouse path on the next question
    await ev(`(()=>{const c=document.querySelector('canvas.clickable');const r=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent('click',{clientX:r.left+r.width*0.5,clientY:r.top+r.height*0.4,bubbles:true}));})()`);
    await sleep(200); await shot('gen-tone-click-4-mouse');
    results['tone-click mouse'] = await ev(`document.querySelector('.feedback')?.innerText?.slice(0,200)`);
    await key('Enter'); await sleep(200);
  }
  results[gen + ':next'] = await ev(`document.querySelector('.q-meta span')?.textContent`);
}
// A whole 5-question session, answering whatever type comes up, then the summary screen.
await send('Page.navigate', { url: 'http://localhost:4173/#/session/5' }); await send('Page.reload'); await sleep(800);
const types = [];
for (let i = 0; i < 5; i++) {
  types.push(await ev(`document.querySelector('.q-meta span')?.textContent + ' | ' + (document.querySelector('canvas.clickable') ? 'click-pixel' : document.querySelector('.dir-ring') ? 'dir-ring' : document.querySelector('.pick-grid') ? 'pick-correct' : document.querySelector('.choice-btn[role=checkbox]') ? 'mcq-multi' : document.querySelector('.spot-error') ? 'spot-error' : 'mcq')`));
  const clickable = await ev(`!!document.querySelector('canvas.clickable')`);
  if (clickable) await ev(`(()=>{const c=document.querySelector('canvas.clickable');const r=c.getBoundingClientRect();c.dispatchEvent(new MouseEvent('click',{clientX:r.left+r.width*0.5,clientY:r.top+r.height*0.5,bubbles:true}));})()`);
  else { await key('1'); await sleep(100); if (!(await ev(`!!document.querySelector('.feedback .verdict')`))) await key('Enter'); }
  await sleep(150);
  if (i === 0) await shot('session-1-feedback');
  await key('Enter'); await sleep(200);
}
await shot('session-2-summary');
results.session = { types, summary: await ev(`document.querySelector('.summary')?.innerText?.slice(0,300)`) };
// Home dashboard and settings, now that the session above has left some progress behind.
await ev(`location.hash = '#/'`); await sleep(600);
await shot('home');
results.home = await ev(`document.querySelector('.stats')?.innerText`);
await ev(`location.hash = '#/settings'`); await sleep(600);
await shot('settings');
console.log(JSON.stringify(results, null, 1)); console.log('ERRORS:', errors);
ws.close(); process.exit(0);
