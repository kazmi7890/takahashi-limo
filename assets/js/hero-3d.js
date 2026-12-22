/* ═══════════════════════════════════════════════════════════════════
   TAKAHASHI LIMOUSINE — hero "Studio Light"
   Pure light over the Escalade photograph — no wireframes, no mesh:
   · bronze studio sweep gliding across the paint (fast pass on reveal,
     then every ~8s)
   · cursor-following glow that flares the paint under the pointer
   · scroll fade + entry choreography synced to the preloader curtain
   Guards: prefers-reduced-motion · WebGL failure · offscreen pause
   ═══════════════════════════════════════════════════════════════════ */
import * as THREE from '../vendor/three.module.min.js';

(() => {
  'use strict';

  const root = document.documentElement;
  const canvas = document.getElementById('heroGl');
  const hero = document.querySelector('.hero');
  const REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* Mirrors the preloader choreography in styles.css: curtain panels
     (plPartL/R) part at 1.5s — the first light pass crosses the car
     as the page is revealed. */
  const ENTRY_START = 1.35;
  const ENTRY_DUR = 1.9;
  const SWEEP_START = 1.7;
  const SWEEP_RISE = 2.6;   /* first pass duration */
  const SWEEP_CYCLE = 8.4;  /* seconds between later passes */

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const easeOutCubic = (v) => 1 - Math.pow(1 - v, 3);

  if (REDUCE || !canvas || !hero) {
    root.dataset.gl = REDUCE ? 'off' : 'none';
  } else {
    try {
      start();
      root.dataset.gl = 'ok';
    } catch (err) {
      root.dataset.gl = 'fail';
      if (window.console && console.warn) console.warn('[hero-3d] WebGL unavailable —', err && err.message);
    }
  }

  function start() {
    const small = window.matchMedia('(max-width: 860px)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const DPR_CAP = small ? 1.5 : 1.75;

    const renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: false, premultipliedAlpha: false
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uRes: { value: new THREE.Vector2(1, 1) },
        uMouse: { value: new THREE.Vector2(0.62, 0.42) }, /* y-down, 0..1 */
        uHp: { value: 0 },
        uFine: { value: fine ? 1 : 0 },
        uSmall: { value: small ? 1 : 0 }
      },
      vertexShader: [
        'void main() {',
        '  gl_Position = vec4(position.xy, 0.0, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'uniform float uTime;',
        'uniform vec2 uRes;',
        'uniform vec2 uMouse;',
        'uniform float uHp;',
        'uniform float uFine;',
        'uniform float uSmall;',
        '',
        'void main() {',
        '  /* y-down screen space, matches CSS layout */',
        '  vec2 st = vec2(gl_FragCoord.x / uRes.x, 1.0 - gl_FragCoord.y / uRes.y);',
        '  float aspect = uRes.x / max(1.0, uRes.y);',
        '  vec3 col = vec3(0.0);',
        '  float a = 0.0;',
        '  float fade = 1.0 - uHp;',
        '',
        '  /* ── Studio sweep: diagonal bronze light across the paint ── */',
        '  float t = uTime - ' + SWEEP_START.toFixed(2) + ';',
        '  float p;',
        '  float boost;',
        '  if (t < ' + SWEEP_RISE.toFixed(2) + ') {',
        '    float k = clamp(t / ' + SWEEP_RISE.toFixed(2) + ', 0.0, 1.0);',
        '    k = k * k * (3.0 - 2.0 * k);',
        '    p = -0.25 + 1.5 * k;',
        '    boost = 1.0;',
        '  } else {',
        '    float k = fract((t - ' + SWEEP_RISE.toFixed(2) + ') / ' + SWEEP_CYCLE.toFixed(2) + ');',
        '    p = -0.25 + 1.5 * k;',
        '    boost = 0.72;',
        '  }',
        '  float s = st.x * 0.66 + st.y * 0.34;',
        '  float d = s - p;',
        '  float halo = exp(-d * d * 26.0);',
        '  float core = exp(-d * d * 300.0);',
        '  float sw = (halo * 0.45 + core * 0.70) * boost * fade;',
        '  /* keep the gleam off the copy: soft behind the headline column,',
        '     halved on narrow screens where text spans the full width */',
        '  sw *= mix(1.0, 0.5, uSmall) * mix(0.38, 1.0, smoothstep(0.08, 0.5, st.x));',
        '  col += mix(vec3(0.79, 0.65, 0.46), vec3(1.0, 0.95, 0.86), core) * sw;',
        '  a += sw;',
        '',
        '  /* ── Cursor light: warm flare that follows the pointer ────── */',
        '  vec2 dv = (st - uMouse) * vec2(aspect, 1.0);',
        '  float dm = length(dv);',
        '  float glow = exp(-dm * dm * 26.0) * 0.42;',
        '  float hot = exp(-dm * dm * 260.0) * 0.62;',
        '  float cm = (glow + hot) * uFine * fade;',
        '  col += vec3(0.82, 0.68, 0.49) * cm;',
        '  a += cm;',
        '',
        '  if (a < 0.004) discard;',
        '  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));',
        '}'
      ].join('\n')
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    scene.add(quad);

    /* ── Sizing ─────────────────────────────────────────────────── */
    let rTimer = 0;
    function resize() {
      const w = hero.clientWidth;
      const h = hero.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      mat.uniforms.uRes.value.set(w * dpr, h * dpr);
    }
    function queueResize() { clearTimeout(rTimer); rTimer = setTimeout(resize, 120); }
    window.addEventListener('resize', queueResize, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(queueResize).observe(hero);

    /* ── Pointer light (fine pointers only) ─────────────────────── */
    let tx = 0.62, ty = 0.42, mx = 0.62, my = 0.42;
    if (fine) {
      window.addEventListener('pointermove', (e) => {
        tx = e.clientX / Math.max(1, window.innerWidth);
        ty = e.clientY / Math.max(1, window.innerHeight);
      }, { passive: true });
    }

    /* ── Pause when the hero leaves the viewport ────────────────── */
    let onScreen = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; }, { threshold: 0 })
        .observe(hero);
    }

    let running = true;
    let rafId = 0;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      root.dataset.gl = 'lost';
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
    });

    /* ── Frame loop ─────────────────────────────────────────────── */
    const t0 = performance.now();
    let lastVis = -1;

    function frame(now) {
      rafId = requestAnimationFrame(frame);
      if (!running || !onScreen) return;
      const t = (now - t0) / 1000;

      const heroH = hero.offsetHeight || window.innerHeight || 800;
      const hp = clamp01((window.scrollY || window.pageYOffset || 0) / (heroH * 0.85));
      const entry = easeOutCubic(clamp01((t - ENTRY_START) / ENTRY_DUR));
      const vis = entry * (1 - hp);

      const visR = Math.round(vis * 1000) / 1000;
      if (visR !== lastVis) { lastVis = visR; canvas.style.opacity = String(visR); }
      if (visR <= 0.004) return;

      mx += (tx - mx) * 0.08;
      my += (ty - my) * 0.08;

      mat.uniforms.uTime.value = t;
      mat.uniforms.uMouse.value.set(mx, my);
      mat.uniforms.uHp.value = hp;

      renderer.render(scene, camera);
    }

    resize();
    root.dataset.glt0 = Math.round(t0); /* telemetry: module clock vs navigation */
    rafId = requestAnimationFrame(frame);
  }
})();
