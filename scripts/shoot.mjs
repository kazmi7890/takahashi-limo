/* Dev-only visual capture + real-browser health check via CDP.
   Usage: node scripts/shoot.mjs   (server must be running on :4173) */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = 'http://localhost:4173/';
const PORT = 9400 + (Date.now() % 500); /* randomised to avoid zombie-port collisions */
const OUT = join(tmpdir(), 'tl-shots');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = join(tmpdir(), 'tl-chrome-profile-' + Date.now());
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--enable-unsafe-swiftshader', '--mute-audio',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--window-size=1440,900', 'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'] });
let chromeLog = '';
chrome.stderr.on('data', (d) => { chromeLog += d.toString(); });
/* Always take the browser down with us — no zombies holding the port. */
process.on('exit', () => { try { chrome.kill(); } catch { /* noop */ } });

async function target() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page;
    } catch { /* retry */ }
    await sleep(250);
  }
  console.error('Chrome stderr:\n' + chromeLog);
  throw new Error('CDP target not found on port ' + PORT);
}

const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });

let id = 0;
const pending = new Map();
const consoleErrors = [];
const badResponses = [];

ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
    return;
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push('exception: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push('console.error: ' + msg.params.args.map((a) => a.value || a.description || '').join(' '));
  }
  if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) {
    badResponses.push(msg.params.response.status + ' ' + msg.params.response.url);
  }
});

const send = (method, params = {}) => new Promise((res, rej) => {
  const i = ++id;
  pending.set(i, { res, rej });
  ws.send(JSON.stringify({ id: i, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');

async function setViewport(w, h, mobile) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: w, height: h, deviceScaleFactor: 1, mobile, screenWidth: w, screenHeight: h
  });
}

let shotNonce = 0;
async function shoot(name) {
  shotNonce += 1;
  /* Stamp the shot name + live state into the frame so any
     capture/filename mismatch is visible in the image itself. */
  await send('Runtime.evaluate', {
    expression: `(() => {
      let d = document.getElementById('__shot');
      if (!d) {
        d = document.createElement('div');
        d.id = '__shot';
        d.style.cssText = 'position:fixed;left:10px;top:10px;z-index:2147483647;background:#000;color:#0f0;font:bold 20px monospace;padding:8px 14px;border:2px solid #0f0';
        document.body.appendChild(d);
      }
      const q = document.getElementById('quoteModal');
      d.textContent = ${JSON.stringify(name)} + ' #' + ${shotNonce} +
        ' | y=' + Math.round(window.scrollY) + ' | href=' + location.host +
        ' | gl=' + (document.documentElement.dataset.gl || '-') +
        ' | t0=' + (document.documentElement.dataset.glt0 || '-') +
        ' | hp=' + ((getComputedStyle(document.documentElement).getPropertyValue('--hp') || '0').trim()) +
        ' | modalHidden=' + (q ? q.hasAttribute('hidden') : 'gone') +
        ' | modalDisp=' + (q ? getComputedStyle(q).display : 'gone') +
        ' | vid=' + (function () { var v = document.querySelector('.hero__vid'); return v ? (v.readyState + '/' + (v.paused ? 'p' : 'r') + '/' + v.currentTime.toFixed(1)) : '-'; })() +
        ' | t=' + Math.round(performance.now());
      return true;
    })()`,
    returnByValue: true
  });
  /* Wait two composited frames so the capture cannot return a stale surface. */
  await send('Runtime.evaluate', {
    expression: `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))`,
    awaitPromise: true,
    returnByValue: true
  });
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  await send('Runtime.evaluate', { expression: `document.getElementById('__shot')?.remove();`, returnByValue: true });
  await writeFile(join(OUT, name), Buffer.from(data, 'base64'));
  console.log('  📸 ' + name);
}

async function go(y, wait = 1600) {
  await send('Runtime.evaluate', { expression: `window.scrollTo(0, ${y});` });
  await sleep(wait);
}

async function offset(sel) {
  const r = await send('Runtime.evaluate', {
    expression: `document.querySelector(${JSON.stringify(sel)}) ? document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().top + window.scrollY : 0`,
    returnByValue: true
  });
  return Math.max(0, Math.round(r.result.value) - 70);
}

await mkdir(OUT, { recursive: true });

/* ── Health checks (catch invisible-overlay / layout bugs) ─────── */
async function health(label, open) {
  const r = await send('Runtime.evaluate', {
    expression: `(() => {
      const mid = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
      const disp = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).display : 'absent'; };
      const img = document.querySelector('#drawerBody .d-hero img');
      return JSON.stringify({
        mid: mid ? (mid.tagName + '.' + (mid.className || '').toString().split(' ')[0]) : 'none',
        modal: disp('#quoteModal'), lightbox: disp('#lightbox'),
        drawer: disp('#vehicleDrawer'), menu: disp('#mmenu'),
        drawerImg: img ? (img.naturalWidth + 'x' + img.naturalHeight) : 'n/a'
      });
    })()`,
    returnByValue: true
  });
  const s = JSON.parse(r.result.value);
  const closedOk = s.modal === 'none' && s.lightbox === 'none' && s.menu === 'none' &&
    (open === 'drawer' ? s.drawer === 'flex' : s.drawer === 'none');
  const topOk = !/quoteModal|lightbox|vehicleDrawer|mmenu/.test(s.mid) || (open === 'drawer' && s.mid === 'DIV.ovl');
  console.log(`  ${closedOk && topOk ? '✓' : '✗'} health[${label}] hit=${s.mid} closed={modal:${s.modal},lb:${s.lightbox},drawer:${s.drawer},menu:${s.menu}} drawerImg=${s.drawerImg}`);
  if (!(closedOk && topOk)) process.exitCode = 1;
  return s;
}

/* ── Desktop 1440 ───────────────────────────────────────────────── */
console.log('Desktop 1440×900');
await setViewport(1440, 900, false);
await send('Page.navigate', { url: BASE });
await sleep(2600); /* curtain just parted — first light pass on the car */
await shoot('00-hero-sweep.png');
await sleep(1400); /* reveal complete, sweep mid-crossing */
await shoot('00b-hero-reveal.png');
await sleep(2200); /* periodic pass — band over the left/headline area */
await shoot('00c-hero-light.png');
await sleep(1600); /* preloader + hero choreography complete */
await health('page-load');
await shoot('01-hero.png');

/* Hero depth pass — pointer parallax, then the scroll dolly */
const glState = await send('Runtime.evaluate', {
  expression: `document.documentElement.dataset.gl || '-'`, returnByValue: true
});
console.log('  WebGL: ' + glState.result.value + (glState.result.value === 'ok' ? ' ✓' : ' ✗'));
if (glState.result.value !== 'ok') process.exitCode = 1;
const vidState = await send('Runtime.evaluate', {
  expression: `(function(){var v=document.querySelector('.hero__vid');return v?(v.readyState+'|'+(v.paused?'paused':'playing')+'|'+(v.classList.contains('is-on')?'on':'off')):'absent';})()`,
  returnByValue: true
});
const vidOk = /^[2-9]\|playing\|on$/.test(vidState.result.value);
console.log('  Video: ' + vidState.result.value + (vidOk ? ' ✓' : ' ✗'));
if (!vidOk) process.exitCode = 1;
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1080, y: 300, button: 'none', buttons: 0 });
await sleep(1000);
await shoot('01b-hero-parallax.png');
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 360, y: 660, button: 'none', buttons: 0 });
await sleep(1000);
await shoot('01c-hero-parallax-b.png');
await send('Runtime.evaluate', { expression: `window.scrollTo(0, Math.round(window.innerHeight * 0.55))` });
await sleep(1200);
await shoot('01d-hero-scroll.png');
/* Scroll-scrub contract: hero scrolled → video paused at hp × duration */
const sc = await send('Runtime.evaluate', {
  expression: `(function(){var v=document.querySelector('.hero__vid');var hp=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hp'))||0;if(!v||v.readyState<2||!v.duration)return JSON.stringify({skip:true});return JSON.stringify({hp:hp,paused:v.paused,ct:v.currentTime,exp:hp*(v.duration-0.05)});})()`,
  returnByValue: true
});
const sv = JSON.parse(sc.result.value);
if (sv.skip) {
  console.log('  Scrub: ✗ video not ready');
  process.exitCode = 1;
} else {
  const scrubOk = sv.paused && sv.hp > 0.3 && Math.abs(sv.ct - sv.exp) < 0.6;
  console.log('  Scrub: ' + (scrubOk ? '✓' : '✗') + ' hp=' + sv.hp.toFixed(2) + ' t=' + sv.ct.toFixed(2) + 's (want ' + sv.exp.toFixed(2) + 's)');
  if (!scrubOk) process.exitCode = 1;
}
await send('Runtime.evaluate', { expression: `window.scrollTo(0, 0)` });
await sleep(800);

const sections = [
  ['02-fleet', '#fleet'],
  ['03-services', '#services'],
  ['04-process', '#process'],
  ['05-gallery', '#gallery'],
  ['06-faq', '#faq']
];
for (const [name, sel] of sections) {
  await go(await offset(sel));
  await shoot(name + '.png');
}
await go(999999, 1800);
await shoot('07-final-footer.png');

/* Fleet filter + drawer states */
await go(await offset('#fleet'));
await send('Runtime.evaluate', { expression: `document.querySelector('[data-fleet-filter="group"]').click();` });
await sleep(900);
await shoot('08-fleet-filter-group.png');
await send('Runtime.evaluate', { expression: `document.querySelectorAll('#fleetGrid .vcard')[0].click();` });
await sleep(1600);
await health('drawer-open', 'drawer');
await shoot('09-vehicle-drawer.png');
await send('Runtime.evaluate', { expression: `document.querySelector('#drawerCallbackBtn').click();` });
await sleep(600);
await shoot('10-drawer-callback.png');
await send('Runtime.evaluate', { expression: `document.querySelector('#drawerClose').click();` });
await sleep(900);
await health('drawer-closed');

/* Quote modal */
await send('Runtime.evaluate', { expression: `document.querySelector('[data-open-quote]').click();` });
await sleep(1000);
await shoot('11-quote-modal.png');
await send('Runtime.evaluate', { expression: `document.querySelector('#quoteClose').click();` });
await sleep(800);
await health('quote-closed');

/* FAQ open */
await go(await offset('#faq'));
await send('Runtime.evaluate', { expression: `document.querySelectorAll('.faq__q')[1].click();` });
await sleep(1000);
await shoot('12-faq-open.png');

/* Lightbox */
await go(await offset('#gallery'));
await send('Runtime.evaluate', { expression: `document.querySelectorAll('#galGrid .gitem')[7].click();` });
await sleep(1000);
await shoot('13-lightbox.png');
/* Gallery video lightbox — opens, buffers, plays (muted fallback) */
await send('Runtime.evaluate', { expression: `document.querySelector('#galGrid .gitem[data-type="video"]').click();` });
await sleep(1800);
await shoot('13b-lightbox-video.png');
const lbv = await send('Runtime.evaluate', {
  expression: `(function(){var v=document.getElementById('lbVid');return v?(v.readyState+'|'+(v.paused?'paused':'playing')+'|'+(v.hidden?'hidden':'shown')):'absent';})()`,
  returnByValue: true
});
const lbvOk = /^[2-9]\|playing\|shown$/.test(lbv.result.value);
console.log('  Lightbox video: ' + lbv.result.value + (lbvOk ? ' ✓' : ' ✗'));
if (!lbvOk) process.exitCode = 1;
await send('Runtime.evaluate', { expression: `document.querySelector('#lbClose').click();` });
await sleep(700);

/* ── Mobile 375 ─────────────────────────────────────────────────── */
console.log('Mobile 375×812');
await setViewport(375, 812, true);
await send('Page.navigate', { url: BASE });
await sleep(3600);
await shoot('m1-hero.png');
await go(await offset('#fleet'));
await shoot('m2-fleet.png');
await send('Runtime.evaluate', { expression: `window.scrollTo(0, 0); document.querySelector('#burger').click();` });
await sleep(1200);
await shoot('m3-menu.png');
await send('Runtime.evaluate', { expression: `document.querySelector('#burger').click();` });
await sleep(800);
await go(await offset('#faq'));
await shoot('m4-faq.png');
await go(999999, 1500);
await shoot('m5-footer.png');

/* ── Tablet 768 ─────────────────────────────────────────────────── */
console.log('Tablet 768×1024');
await setViewport(768, 1024, true);
await send('Page.navigate', { url: BASE });
await sleep(3600);
await shoot('t1-hero.png');
await go(await offset('#services'));
await shoot('t2-services.png');

/* ── Report ─────────────────────────────────────────────────────── */
console.log('\nConsole errors: ' + (consoleErrors.length ? '\n  ' + consoleErrors.join('\n  ') : '0'));
console.log('HTTP ≥400: ' + (badResponses.length ? '\n  ' + [...new Set(badResponses)].join('\n  ') : '0'));
console.log('Shots → ' + OUT);

ws.close();
chrome.kill();
process.exit(0);
