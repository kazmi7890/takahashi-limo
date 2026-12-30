/* ═══════════════════════════════════════════════════════════════════
   TAKAHASHI LIMOUSINE — build verification
   1. Brand migration audit (no legacy TK copy, single phone number)
   2. Content completeness (6 services · 9 vehicles · 3 steps · 4 FAQs)
   3. Asset integrity (zero broken images / links)
   4. Local HTTP smoke test (all routes 200)
   5. jsdom runtime: zero console errors + interactive states
   ═══════════════════════════════════════════════════════════════════ */
import { readFile, access } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
let failures = 0;
let checks = 0;

const ok = (label) => { checks += 1; console.log(`  ✓ ${label}`); };
const fail = (label, detail) => {
  checks += 1;
  failures += 1;
  console.error(`  ✗ ${label}${detail ? `\n      → ${detail}` : ''}`);
};
const head = (t) => console.log(`\n${t}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exists = (p) => access(join(ROOT, p)).then(() => true, () => false);

const html = await readFile(join(ROOT, 'index.html'), 'utf8');
const dataJs = await readFile(join(ROOT, 'assets/js/data.js'), 'utf8');
const css = await readFile(join(ROOT, 'assets/css/styles.css'), 'utf8');

/* ── 1 · Brand migration audit ──────────────────────────────────── */
head('1 · Brand migration audit');

const allowedMail = 'booking@tkrides.com';
const scrubbed = html.split(allowedMail).join('').toLowerCase();

if (/tk\s*rides|tkrides/.test(scrubbed)) {
  fail('No legacy TK Rides brand copy in index.html');
} else {
  ok('No legacy TK Rides brand copy in index.html');
}

const externalTkl = (html.match(/(?:href|src)\s*=\s*["'][^"']*tkrides\.com[^"']*["']/gi) || [])
  .filter((m) => !m.includes('mailto:booking@tkrides.com'));
externalTkl.length === 0
  ? ok('No links to the legacy tkrides.com domain (email only)')
  : fail('Stray tkrides.com links', externalTkl.join(', '));

for (const file of ['privacy.html', 'terms.html']) {
  const t = (await readFile(join(ROOT, file), 'utf8')).split(allowedMail).join('').toLowerCase();
  /tk\s*rides|tkrides/.test(t)
    ? fail(`No legacy brand copy in ${file}`)
    : ok(`No legacy brand copy in ${file}`);
}

const tels = [...new Set((html.match(/href\s*=\s*["']tel:[^"']*["']/g) || []).map((m) => m.replace(/.*["']tel:|["']/g, '')))];
tels.length === 1 && tels[0] === '+16198397765'
  ? ok('Every tel: link is +16198397765')
  : fail('Single standardized phone number', JSON.stringify(tels));

const shownPhones = [...new Set((html.match(/\(\d{3}\)\s?\d{3}-\d{4}/g) || []))];
shownPhones.length === 1 && shownPhones[0] === '(619) 839-7765'
  ? ok('Only displayed number is (619) 839-7765')
  : fail('No conflicting displayed phone numbers', JSON.stringify(shownPhones));

for (const token of ['Takahashi Auto Group INC', 'US DOT 4404375', 'Takahashi Limousine', 'Call to arrange', '24/7']) {
  html.includes(token) ? ok(`Contains “${token}”`) : fail(`Missing “${token}”`);
}

/* ── 2 · Content completeness ───────────────────────────────────── */
head('2 · Content completeness');

const SERVICES = ['Airport Transfers', 'Corporate &amp; Hourly', 'Wedding Transportation', 'Birthdays &amp; Events', 'Point-to-Point', 'City Tours'];
SERVICES.forEach((s) => (html.includes(s) ? ok(`Service: ${s}`) : fail(`Service missing: ${s}`)));

const STEPS = ['Call our team', 'Choose your ride', 'Confirm the details'];
STEPS.forEach((s) => (html.includes(s) ? ok(`Step: ${s}`) : fail(`Step missing: ${s}`)));

const FAQS = ['Which vehicle is right for my group?', 'Can I arrange an airport transfer?', 'How is my ride priced?', 'What should I have ready when I call?'];
FAQS.forEach((s) => (html.includes(s) ? ok(`FAQ: ${s}`) : fail(`FAQ missing: ${s}`)));

if (html.includes('Every Journey.') && html.includes('An Occasion.')) ok('Hero headline “Every Journey. An Occasion.”');
else fail('Hero headline missing');

const fleetNames = [...dataJs.matchAll(/name:\s*'([^']+)'/g)].map((m) => m[1]);
fleetNames.length === 9
  ? ok('9 fleet vehicles in data.js')
  : fail('9 fleet vehicles in data.js', `found ${fleetNames.length}`);
['Cadillac Escalade', 'Mercedes-Benz Sedan', 'Lincoln Continental', 'Lincoln Navigator', 'Cadillac XTS', 'Stretch Limousines', 'Mercedes Sprinter Van', 'Party Buses', 'Charter Bus']
  .forEach((n) => (fleetNames.includes(n) ? ok(`Fleet: ${n}`) : fail(`Fleet missing: ${n}`)));
fleetNames[0] === 'Stretch Limousines' && fleetNames[1] === 'Party Buses'
  ? ok('Fleet leads with Stretch Limousines → Party Buses')
  : fail('Fleet lead order', fleetNames.slice(0, 2).join(' → '));

const cats = [...new Set([...dataJs.matchAll(/cat:\s*'(\w+)'/g)].map((m) => m[1]))];
['exec', 'group', 'stretch'].every((c) => cats.includes(c))
  ? ok('All three fleet filter categories present')
  : fail('Fleet filter categories', JSON.stringify(cats));

const galCats = [...new Set([...dataJs.matchAll(/cat:\s*'(\w+)'/g)].map((m) => m[1]))];
['exterior', 'interior', 'celebration'].every((c) => galCats.includes(c))
  ? ok('Gallery categories: exterior / interior / celebration')
  : fail('Gallery categories', JSON.stringify(galCats));

/* ── 3 · Asset integrity ────────────────────────────────────────── */
head('3 · Asset integrity');

const pages = ['index.html', 'privacy.html', 'terms.html'];
let localRefs = new Set();
for (const p of pages) {
  const t = await readFile(join(ROOT, p), 'utf8');
  for (const m of t.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/g)) {
    const ref = m[1];
    if (/^(https?:|tel:|mailto:|#|data:)/i.test(ref)) continue;
    localRefs.add(ref.split('#')[0]);
  }
}
let broken = [];
for (const ref of localRefs) {
  if (!(await exists(ref))) broken.push(ref);
}
broken.length === 0
  ? ok(`All ${localRefs.size} local links/assets resolve`)
  : fail('Broken local references', broken.join(', '));

for (const m of html.matchAll(/<img\b[^>]*>/g)) {
  if (!/\balt\s*=/.test(m[0])) { fail('Every <img> has alt text', m[0].slice(0, 90)); break; }
}
ok('All index.html <img> tags carry alt text');

const imgsInData = [...dataJs.matchAll(/img:\s*'([^']+)'/g)].map((m) => m[1]);
let missingImgs = [];
for (const i of imgsInData) if (!(await exists(i))) missingImgs.push(i);
missingImgs.length === 0
  ? ok(`All ${imgsInData.length} fleet/gallery images exist`)
  : fail('Missing images referenced by data.js', missingImgs.join(', '));

const braceBalance = (css.match(/\{/g) || []).length - (css.match(/\}/g) || []).length;
braceBalance === 0 ? ok('styles.css braces balanced') : fail('styles.css braces unbalanced', String(braceBalance));

const defined = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
const used = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]));
const runtime = new Set(['--mx', '--my', '--d', '--cd']);
const missingVars = [...used].filter((v) => !defined.has(v) && !runtime.has(v));
missingVars.length === 0
  ? ok('All CSS custom properties are defined')
  : fail('Undefined CSS custom properties', missingVars.join(', '));

/* Hero WebGL constellation + startup sound wiring */
const heroJs = await readFile(join(ROOT, 'assets/js/hero-3d.js'), 'utf8');
html.includes('id="heroGl"') && html.includes('type="module" src="assets/js/hero-3d.js"')
  ? ok('Hero canvas + Three.js module script wired')
  : fail('Hero WebGL wiring missing in index.html');
(await exists('assets/js/hero-3d.js')) ? ok('hero-3d.js present') : fail('hero-3d.js missing');
(await exists('assets/vendor/three.module.min.js')) ? ok('Three.js vendored locally (no CDN)') : fail('assets/vendor/three.module.min.js missing');
(await exists('assets/vendor/three.core.js')) ? ok('Three.js core companion vendored') : fail('assets/vendor/three.core.js missing');
heroJs.includes("from '../vendor/three.module.min.js'")
  ? ok('hero-3d.js imports the vendored Three.js')
  : fail('hero-3d.js import path wrong');
const threeSrc = await readFile(join(ROOT, 'assets/vendor/three.module.min.js'), 'utf8');
const threeCore = await readFile(join(ROOT, 'assets/vendor/three.core.js'), 'utf8');
threeSrc.includes('from"./three.core.js"')
  ? ok('Three.js module resolves the local core file (./three.core.js)')
  : fail('three.module.min.js does not import ./three.core.js');
threeCore.includes('export{') && threeCore.includes('WebGLRenderTarget')
  ? ok('three.core.js is a real ES module with exports')
  : fail('three.core.js looks invalid');
heroJs.includes('prefers-reduced-motion') ? ok('3D honours prefers-reduced-motion') : fail('3D reduced-motion guard missing');
heroJs.includes('IntersectionObserver') ? ok('3D pauses when the hero is offscreen') : fail('3D offscreen pause missing');
heroJs.includes('webglcontextlost') ? ok('3D handles WebGL context loss') : fail('3D context-loss guard missing');
!heroJs.includes('LineSegments') && !heroJs.includes('IcosahedronGeometry') && !heroJs.includes('Points(')
  ? ok('Hero effects are light-only — no wireframe/particle overlay')
  : fail('Removed line/particle overlay still present in hero-3d.js');
heroJs.includes('uMouse') ? ok('Cursor-reactive studio light present') : fail('Cursor light shader missing');
heroJs.includes('SWEEP_CYCLE') ? ok('Bronze studio sweep present') : fail('Light sweep missing');
css.includes('.hero__gl') ? ok('Hero canvas styled (.hero__gl)') : fail('.hero__gl rule missing');
html.includes('hero__slide--lead') && html.includes('assets/img/party-bus-exterior-night-1920.webp')
  ? ok('Hero leads with the party bus photograph')
  : fail('Party-bus hero slide missing');
css.includes('heroFade') ? ok('Hero crossfade slideshow styled') : fail('Hero crossfade keyframes missing');
html.includes('class="hero__vid"') && html.includes('assets/video/party-bus-hero.mp4')
  ? ok('Hero party-bus video wired')
  : fail('Hero video element/source missing');
css.includes('.hero__vid') ? ok('Hero video styled (.hero__vid)') : fail('.hero__vid rule missing');
css.includes('--hp: 0') && css.includes('var(--hp')
  ? ok('Scroll progress var --hp wired in CSS')
  : fail('--hp not wired in styles.css');

/* Startup sound */
html.includes('id="sndBtn"') ? ok('Sound toggle present in header') : fail('Sound toggle (#sndBtn) missing');
html.includes('as="audio"') ? ok('Startup sound preloaded') : fail('Audio preload link missing');
const mp3 = await readFile(join(ROOT, 'assets/audio/escalade-start.mp3'));
const mp3Ok = (mp3[0] === 0x49 && mp3[1] === 0x44 && mp3[2] === 0x33) ||
              (mp3[0] === 0xff && (mp3[1] & 0xe0) === 0xe0);
mp3Ok && mp3.length > 20000
  ? ok(`Escalade startup sound is a real MP3 (${Math.round(mp3.length / 1024)} KB)`)
  : fail('Startup sound file missing or not audio', `${mp3.length} bytes`);
const mp4 = await readFile(join(ROOT, 'assets/video/party-bus-hero.mp4'));
mp4.length > 500000 && mp4.length < 8 * 1024 * 1024 && mp4.slice(4, 8).toString('latin1') === 'ftyp'
  ? ok(`Hero party-bus video is a real MP4 (${(mp4.length / 1048576).toFixed(1)} MB)`)
  : fail('Hero video missing or over size budget', `${mp4.length} bytes`);

const ids = [...html.matchAll(/\sid\s*=\s*"([^"]+)"/g)].map((m) => m[1]);
const dupes = ids.filter((v, i) => ids.indexOf(v) !== i);
dupes.length === 0 ? ok('No duplicate id attributes') : fail('Duplicate ids', [...new Set(dupes)].join(', '));

/* ── 4 · Local HTTP smoke test ──────────────────────────────────── */
head('4 · Local HTTP smoke test');

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent((req.url || '/').split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(ROOT, p));
    if (!file.startsWith(normalize(ROOT))) return res.writeHead(403).end();
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('nf');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

for (const route of ['/', '/privacy.html', '/terms.html', '/assets/css/styles.css', '/assets/js/data.js', '/assets/js/main.js', '/assets/js/hero-3d.js', '/assets/vendor/three.module.min.js', '/assets/vendor/three.core.js', '/assets/audio/escalade-start.mp3', '/assets/video/party-bus-hero.mp4', '/assets/video/limo-neon-tour.mp4', '/assets/img/logo.svg', '/assets/img/favicon.svg']) {
  const r = await fetch(base + route);
  r.status === 200 ? ok(`200 ${route}`) : fail(`HTTP ${r.status} ${route}`);
}

/* ── 5 · jsdom runtime + interactive states ─────────────────────── */
head('5 · Runtime & interactive states (jsdom)');

const raw = await readFile(join(ROOT, 'index.html'), 'utf8');
const mainJs = await readFile(join(ROOT, 'assets/js/main.js'), 'utf8');
/* Inline external scripts so jsdom executes the real app bundle offline. */
const inlined = raw
  .replace(/<script src="assets\/js\/data\.js"[^>]*><\/script>/, () => '<script>' + dataJs + '</script>')
  .replace(/<script src="assets\/js\/main\.js"[^>]*><\/script>/, () => '<script>' + mainJs + '</script>');

const problems = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (e) => problems.push('jsdomError: ' + (e && e.message ? e.message : e)));
vc.on('error', (...a) => problems.push('console.error: ' + a.join(' ')));
vc.on('warn', (...a) => problems.push('console.warn: ' + a.join(' ')));

const dom = new JSDOM(inlined, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: base + '/',
  virtualConsole: vc
});
const win = dom.window;
const doc = win.document;
win.scrollTo = () => {};
await new Promise((r) => win.addEventListener('load', r));
await sleep(60);

const $ = (s) => doc.querySelector(s);
const $$ = (s) => Array.from(doc.querySelectorAll(s));
const visible = (el) => el && !el.hidden;

win.__tlReady === true ? ok('App booted (window.__tlReady)') : fail('App never signalled readiness');
win.TL_FLEET && win.TL_FLEET.length === 9 ? ok('Fleet data loaded at runtime') : fail('Fleet data missing at runtime');

/* Fleet grid + filter */
const cards = $$('#fleetGrid .vcard');
cards.length === 9 ? ok('Fleet grid renders 9 vehicle cards') : fail('Fleet grid card count', String(cards.length));

const grpPill = $$('[data-fleet-filter]').find((p) => p.dataset.fleetFilter === 'group');
grpPill.click();
await sleep(30);
let shown = $$('#fleetGrid .vcard').filter((c) => !c.hidden);
shown.length === 2 ? ok('Filter “Group & Sprinters” → 2 cards') : fail('Fleet filter group count', String(shown.length));
$('#fleetGrid').classList.contains('is-duo') ? ok('Duo (span-6) layout engaged for 2 cards') : fail('Duo layout not applied');

$$('[data-fleet-filter]')[0].click();
await sleep(30);
shown = $$('#fleetGrid .vcard').filter((c) => !c.hidden);
shown.length === 9 ? ok('Filter “All” → 9 cards restored') : fail('Fleet filter all count', String(shown.length));

/* Vehicle drawer */
$$('#fleetGrid .vcard')[0].click();
await sleep(60);
const drawer = $('#vehicleDrawer');
visible(drawer) ? ok('Vehicle drawer opens') : fail('Vehicle drawer did not open');
$('#drawerTitle') && $('#drawerTitle').textContent.includes('Stretch Limousines')
  ? ok('Drawer opens on first card (Stretch Limousines)')
  : fail('Drawer content missing');
drawer.querySelector('a[href^="tel:"]') ? ok('Drawer has one-tap Call (619) 839-7765') : fail('Drawer call CTA missing');
const dSpecs = $$('#drawerBody .d-spec').length;
dSpecs === 4 ? ok('Drawer shows 4 spec tiles') : fail('Drawer spec tiles', String(dSpecs));
$$('#drawerBody .d-chip').length >= 3 ? ok('Drawer shows ideal-use chips') : fail('Ideal-use chips missing');

/* Callback form */
const cbBtn = $('#drawerCallbackBtn');
cbBtn.click();
await sleep(30);
visible($('#callbackForm')) ? ok('Quick callback form expands') : fail('Callback form did not open');
$('#callbackForm').requestSubmit ? $('#callbackForm').requestSubmit() : $('#callbackForm').dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
await sleep(30);
visible($('#callbackForm')) ? ok('Callback validation blocks empty submit') : fail('Callback validation blocks empty submit');
$('#callbackForm').elements['cname'].value = 'Alex Morgan';
$('#callbackForm').elements['cphone'].value = '(619) 555-0100';
$('#callbackForm').requestSubmit ? $('#callbackForm').requestSubmit() : $('#callbackForm').dispatchEvent(new win.Event('submit', { bubbles: true, cancelable: true }));
await sleep(30);
visible($('#callbackDone')) ? ok('Callback confirmation state shows') : fail('Callback confirmation missing');

$('#drawerClose').click();
await sleep(750);
!visible(drawer) ? ok('Drawer closes (hidden after exit)') : fail('Drawer did not close');

/* FAQ accordion */
const faqs = $$('.faq__q');
faqs.length === 4 ? ok('FAQ has 4 questions') : fail('FAQ count', String(faqs.length));
faqs[0].click();
await sleep(20);
faqs[0].getAttribute('aria-expanded') === 'true' ? ok('FAQ expands (aria-expanded=true)') : fail('FAQ aria-expanded not set');
faqs[1].click();
await sleep(20);
faqs[0].getAttribute('aria-expanded') === 'false' && faqs[1].getAttribute('aria-expanded') === 'true'
  ? ok('FAQ single-open behaviour')
  : fail('FAQ accordion state wrong');

/* Quote modal */
$$('[data-open-quote]')[0].click();
await sleep(60);
const modal = $('#quoteModal');
visible(modal) ? ok('Quote modal opens') : fail('Quote modal did not open');
$('#quoteForm').requestSubmit();
await sleep(30);
visible($('#qErr')) && visible($('#quoteForm')) ? ok('Quote validation blocks empty submit') : fail('Quote validation missing');
const f = $('#quoteForm').elements;
f['qdate'].value = '2026-08-14';
f['qgroup'].value = '6';
f['qpickup'].value = 'SAN Terminal 2';
f['qdrop'].value = 'La Jolla';
f['qphone'].value = '(619) 839-7765';
$('#quoteForm').requestSubmit();
await sleep(30);
visible($('#quoteDone')) && !visible($('#quoteForm')) ? ok('Quote confirmation state shows') : fail('Quote confirmation missing');
const vehicleOptions = $$('#qVehicle option').length;
vehicleOptions === 10 ? ok('Vehicle select prefilled (9 + recommend)') : fail('Vehicle select options', String(vehicleOptions));
$('#qDoneClose').click();
await sleep(550);
!visible(modal) ? ok('Quote modal closes') : fail('Quote modal did not close');

/* Gallery + lightbox */
const gitems = $$('#galGrid .gitem');
gitems.length === 21 ? ok('Gallery renders 21 real photos & videos') : fail('Gallery item count', String(gitems.length));
const galSection = dataJs.slice(dataJs.indexOf('TL_GALLERY'));
const fleetLeak = ['cadillac-escalade-exterior', 'mercedes-sprinter-exterior', 'stretch-limousine-dusk', 'party-bus-exterior-night', 'mercedes-benz-sedan-exterior', 'charter-bus-exterior', 'stretch-suv-daylight', 'purple-cyan-lounge-cabin', 'green-lit-rear-seats'].filter((n) => galSection.includes(n));
fleetLeak.length === 0 ? ok('Gallery free of fleet images & CGI cabins') : fail('Fleet/CGI images still in gallery', fleetLeak.join(', '));
$$('[data-gal-filter]')[2].click();
await sleep(30);
const gShown = gitems.filter((i) => !i.hidden);
gShown.length === 5 ? ok('Gallery “Interiors” → 5 items') : fail('Gallery interior filter', String(gShown.length));
$$('[data-gal-filter]')[0].click();
await sleep(30);
gitems.filter((i) => !i.hidden).length === 21 ? ok('Gallery “All” → 21 items') : fail('Gallery all filter');
const gVids = gitems.filter((i) => i.dataset.type === 'video');
gVids.length === 1 ? ok('Gallery includes 1 video item') : fail('Gallery video items', String(gVids.length));
html.includes('id="lbVid"') ? ok('Lightbox video element present') : fail('#lbVid missing from lightbox');
dataJs.includes("video: 'assets/video/limo-neon-tour.mp4'") ? ok('Gallery video wired in data.js') : fail('Gallery video entry missing');
const gmp4 = await readFile(join(ROOT, 'assets/video/limo-neon-tour.mp4'));
gmp4.length > 300000 && gmp4.length < 8 * 1024 * 1024 && gmp4.slice(4, 8).toString('latin1') === 'ftyp'
  ? ok(`Gallery video is a real MP4 (${(gmp4.length / 1048576).toFixed(1)} MB)`)
  : fail('Gallery video missing or over size budget', `${gmp4.length} bytes`);

gitems[0].click();
await sleep(60);
const lb = $('#lightbox');
visible(lb) ? ok('Lightbox opens') : fail('Lightbox did not open');
const src1 = $('#lbImg').getAttribute('src');
$('#lbNext').click();
await sleep(20);
$('#lbImg').getAttribute('src') !== src1 ? ok('Lightbox next navigation') : fail('Lightbox next did not change image');
$('#lbClose').click();
await sleep(450);
!visible(lb) ? ok('Lightbox closes') : fail('Lightbox did not close');

/* Chrome: header, menu, mobile bar, logo, grain */
$('#hdr') ? ok('Sticky header present') : fail('Sticky header missing');
$('#burger') ? ok('Mobile menu toggle present') : fail('Burger missing');
$('#burger').click();
await sleep(60);
$('#mmenu').classList.contains('is-open') ? ok('Mobile glass menu opens') : fail('Mobile menu did not open');
$('#burger').click();
await sleep(550);
!$('#mmenu').classList.contains('is-open') ? ok('Mobile glass menu closes') : fail('Mobile menu did not close');

$('.cbar') ? ok('Mobile sticky concierge bar present') : fail('Concierge bar missing');
$$('.cbar a[href^="tel:"]').length === 1 ? ok('Bar CTA is tel:+16198397765') : fail('Bar tel link wrong');

/* Startup sound toggle */
const sndBtn = $('#sndBtn');
if (sndBtn) {
  ok('Sound toggle present in header');
  sndBtn.getAttribute('aria-pressed') === 'true' ? ok('Sound enabled by default') : fail('Sound default state wrong');
  sndBtn.click();
  await sleep(20);
  sndBtn.getAttribute('aria-pressed') === 'false' ? ok('Sound toggle mutes (aria-pressed=false)') : fail('Sound mute state wrong');
  sndBtn.click();
  await sleep(20);
  sndBtn.getAttribute('aria-pressed') === 'true' ? ok('Sound toggle unmutes (aria-pressed=true)') : fail('Sound unmute state wrong');
} else {
  fail('Sound toggle (#sndBtn) missing');
}
mainJs.includes('assets/audio/escalade-start.mp3')
  ? ok('Startup cue wired in main.js')
  : fail('Startup cue source missing from main.js');
mainJs.includes('rotateY(') ? ok('3D pointer tilt wired on hero photo') : fail('Hero pointer tilt missing');
mainJs.includes('syncHeroVideo') && mainJs.includes('currentTime')
  ? ok('Scroll-scrub wiring present in main.js')
  : fail('Video scroll-scrub wiring missing');
mainJs.includes("heroVid.style.display = 'none'")
  ? ok('Hero video hidden under reduced-motion')
  : fail('Reduced-motion video guard missing');
$$('.hdr__logo-img, .ftr__logo').length === 2 ? ok('SVG logo used in header + footer') : fail('Logo usage count', String($$('.hdr__logo-img, .ftr__logo').length));
$('.grain') ? ok('Film-grain overlay present') : fail('Grain overlay missing');
$$('link[rel="icon"]').length === 1 && $('link[rel="icon"]').href.includes('favicon.svg') ? ok('SVG favicon wired') : fail('Favicon missing');

/* Reduced-motion + keyboard */
const esc = new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
gitems[0].click();
await sleep(40);
doc.dispatchEvent(esc);
await sleep(450);
!visible($('#lightbox')) ? ok('Escape key closes lightbox') : fail('Escape handling broken');

/* Console cleanliness */
if (problems.length === 0) ok('Zero console errors / page errors');
else problems.forEach((p) => fail('Console cleanliness', p));

/* ── Summary ────────────────────────────────────────────────────── */
server.close();
console.log(`\n${'─'.repeat(56)}`);
if (failures === 0) {
  console.log(`BUILD VERIFIED — ${checks} checks passed, 0 failures.`);
  process.exit(0);
} else {
  console.log(`BUILD FAILED — ${failures} of ${checks} checks failed.`);
  process.exit(1);
}
