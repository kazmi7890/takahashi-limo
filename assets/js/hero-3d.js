/* ═══════════════════════════════════════════════════════════════════
   TAKAHASHI LIMOUSINE — hero "Smoked Bronze Constellation"
   Three.js · bronze particle plexus + wireframe crest
   Mouse parallax · scroll-driven camera dolly · cinematic entry
   Guards: prefers-reduced-motion · WebGL failure · offscreen pause
   ═══════════════════════════════════════════════════════════════════ */
import * as THREE from '../vendor/three.module.min.js';

(() => {
  'use strict';

  const root = document.documentElement;
  const canvas = document.getElementById('heroGl');
  const hero = document.querySelector('.hero');
  const REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* Mirrors the preloader choreography in styles.css: the curtain
     panels (plPartL/R) part at 1.5s — the constellation blooms
     through the opening. */
  const ENTRY_START = 1.4;
  const ENTRY_DUR = 1.9;
  const FOV = 48;
  const CAM_Z = 9;
  const TAN_HALF = Math.tan((FOV * 0.5) * Math.PI / 180);

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const easeOutCubic = (v) => 1 - Math.pow(1 - v, 3);

  if (REDUCE || !canvas || !hero) {
    /* Reduced motion / no canvas: the hero photograph stands alone. */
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
    const DPR_CAP = small ? 1.5 : 1.75;
    const COUNT = small ? 140 : 300;
    const BASE_SIZE = small ? 2.2 : 2.5;

    const renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: true, powerPreference: 'high-performance'
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
    camera.position.set(0, 0, CAM_Z);

    const world = new THREE.Group();
    scene.add(world);

    /* ── Per-point data (rebuilt when the aspect shifts heavily) ─── */
    const base = new Float32Array(COUNT * 3);
    const drift = new Float32Array(COUNT * 3);
    const rand = new Float32Array(COUNT);
    const tint = new Float32Array(COUNT);
    let pairs = new Uint32Array(0);
    let buildAspect = 0;

    const posAttr = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', posAttr);
    pGeo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
    pGeo.setAttribute('aTint', new THREE.BufferAttribute(tint, 1));

    /* ── Points — soft bronze embers, additive, twinkling ───────── */
    const pMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: BASE_SIZE },
        uDpr: { value: renderer.getPixelRatio() },
        uBrz: { value: new THREE.Color(0xa98761) },
        uHot: { value: new THREE.Color(0xf2e7d6) }
      },
      vertexShader: [
        'attribute float aRand;',
        'attribute float aTint;',
        'uniform float uTime;',
        'uniform float uSize;',
        'uniform float uDpr;',
        'uniform vec3 uBrz;',
        'uniform vec3 uHot;',
        'varying float vTw;',
        'varying vec3 vCol;',
        'void main() {',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '  float tw = 0.55 + 0.45 * sin(uTime * (0.55 + aRand * 1.7) + aRand * 41.0);',
        '  vTw = tw * (0.5 + 0.5 * aRand);',
        '  vCol = mix(uBrz, uHot, aTint);',
        '  float dist = max(0.001, -mv.z);',
        '  gl_PointSize = uSize * (0.6 + aRand * 0.95) * (9.0 / dist) * uDpr;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying float vTw;',
        'varying vec3 vCol;',
        'void main() {',
        '  vec2 p = gl_PointCoord - vec2(0.5);',
        '  float a = smoothstep(0.5, 0.04, length(p));',
        '  a *= a;',
        '  gl_FragColor = vec4(vCol, a * vTw);',
        '}'
      ].join('\n')
    });
    const points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    world.add(points);

    /* ── Plexus — razor-thin bronze connections ─────────────────── */
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.26,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
    });
    let lineMesh = null;
    let linePosAttr = null;

    function buildField() {
      const aspect = camera.aspect;
      const hw = TAN_HALF * CAM_Z * aspect;
      const hh = TAN_HALF * CAM_Z;
      buildAspect = aspect;

      const spanX = hw * 1.18;
      const spanY = hh * 1.18;
      const zFront = 2.5;
      const zBack = -6.5;

      for (let i = 0; i < COUNT; i++) {
        const i3 = i * 3;
        base[i3] = (Math.random() * 2 - 1) * spanX;
        base[i3 + 1] = (Math.random() * 2 - 1) * spanY;
        base[i3 + 2] = zFront + Math.random() * (zBack - zFront);
        drift[i3] = Math.random() * Math.PI * 2;
        drift[i3 + 1] = 0.7 + Math.random() * 0.6;
        drift[i3 + 2] = 0.65 + Math.random() * 0.75;
        rand[i] = Math.random();
        tint[i] = Math.random() < 0.14 ? 0.3 + Math.random() * 0.7 : 0;
      }

      /* Hairline connections: nearest neighbours only, ≤3 per node.
         Pairs are unique by construction (j > i) — no dedupe needed. */
      const maxDist = Math.min(2.7, Math.max(1.15, Math.min(hw, hh) * 0.62));
      const md2 = maxDist * maxDist;
      const list = [];
      for (let i = 0; i < COUNT; i++) {
        const i3 = i * 3;
        const cand = [];
        for (let j = i + 1; j < COUNT; j++) {
          const j3 = j * 3;
          const dx = base[i3] - base[j3];
          const dy = base[i3 + 1] - base[j3 + 1];
          const dz = base[i3 + 2] - base[j3 + 2];
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < md2) cand.push({ d2: d2, j: j });
        }
        cand.sort((a, b) => a.d2 - b.d2);
        for (let k = 0; k < cand.length && k < 3; k++) list.push(i, cand[k].j);
      }
      pairs = new Uint32Array(list);

      pGeo.attributes.aRand.needsUpdate = true;
      pGeo.attributes.aTint.needsUpdate = true;
      posAttr.needsUpdate = true;

      if (lineMesh) { world.remove(lineMesh); lineMesh.geometry.dispose(); }
      const lGeo = new THREE.BufferGeometry();
      linePosAttr = new THREE.BufferAttribute(new Float32Array(pairs.length * 3), 3);
      linePosAttr.setUsage(THREE.DynamicDrawUsage);
      const cols = new Float32Array(pairs.length * 3);
      const brz = new THREE.Color(0xa98761);
      for (let k = 0; k < pairs.length; k++) {
        const b = 0.35 + 0.65 * rand[pairs[k]];
        cols[k * 3] = brz.r * b;
        cols[k * 3 + 1] = brz.g * b;
        cols[k * 3 + 2] = brz.b * b;
      }
      lGeo.setAttribute('position', linePosAttr);
      lGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      lineMesh = new THREE.LineSegments(lGeo, lineMat);
      lineMesh.frustumCulled = false;
      world.add(lineMesh);
    }

    /* ── Crest — geodesic wireframe echoing the TL monogram ─────── */
    const wireMat = (color, opacity) => new THREE.MeshBasicMaterial({
      color: color, wireframe: true, transparent: true, opacity: opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
    });
    const crest = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3, 1), wireMat(0xa98761, 0.16));
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), wireMat(0xc4a279, 0.14));
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.018, 3, 180),
      new THREE.MeshBasicMaterial({
        color: 0xa98761, transparent: true, opacity: 0.55,
        blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
      })
    );
    ring.rotation.set(1.18, 0.4, 0);
    crest.add(shell, core, ring);
    world.add(crest);

    const CREST_Z = -3.4;
    function placeCrest() {
      const dz = CAM_Z - CREST_Z;
      crest.position.set(
        TAN_HALF * camera.aspect * dz * 0.46,
        TAN_HALF * dz * 0.4,
        CREST_Z
      );
      const hw0 = TAN_HALF * CAM_Z * camera.aspect;
      crest.scale.setScalar(Math.min(1, Math.max(0.55, hw0 / 5)));
    }

    /* ── Sizing ─────────────────────────────────────────────────── */
    let rTimer = 0;
    function resize() {
      const w = hero.clientWidth;
      const h = hero.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      pMat.uniforms.uDpr.value = dpr;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (!buildAspect || Math.abs(camera.aspect - buildAspect) / buildAspect > 0.2) buildField();
      placeCrest();
    }
    function queueResize() { clearTimeout(rTimer); rTimer = setTimeout(resize, 120); }
    window.addEventListener('resize', queueResize, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(queueResize).observe(hero);

    /* ── Pointer parallax (fine pointers only) ──────────────────── */
    let tx = 0, ty = 0, mx = 0, my = 0;
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      window.addEventListener('pointermove', (e) => {
        tx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        ty = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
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
    let last = t0;
    let lastVis = -1;

    function frame(now) {
      rafId = requestAnimationFrame(frame);
      if (!running || !onScreen) return;
      const t = (now - t0) / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const heroH = hero.offsetHeight || window.innerHeight || 800;
      const hp = clamp01((window.scrollY || window.pageYOffset || 0) / (heroH * 0.85));
      const entry = easeOutCubic(clamp01((t - ENTRY_START) / ENTRY_DUR));
      const vis = entry * (1 - hp);

      const visR = Math.round(vis * 1000) / 1000;
      if (visR !== lastVis) { lastVis = visR; canvas.style.opacity = String(visR); }
      if (visR <= 0.004) return;

      /* Drift the field — CPU-side so the lines stay glued. */
      const pa = posAttr.array;
      for (let i = 0; i < COUNT; i++) {
        const i3 = i * 3;
        const ph = drift[i3], am = drift[i3 + 1], sp = drift[i3 + 2];
        pa[i3] = base[i3] + Math.sin(t * 0.21 * sp + ph) * 0.34 * am;
        pa[i3 + 1] = base[i3 + 1] + Math.cos(t * 0.165 * sp + ph * 1.7) * 0.30 * am;
        pa[i3 + 2] = base[i3 + 2] + Math.sin(t * 0.135 * sp + ph * 0.6) * 0.38 * am;
      }
      posAttr.needsUpdate = true;
      if (linePosAttr) {
        const la = linePosAttr.array;
        for (let k = 0; k < pairs.length; k++) {
          const n3 = pairs[k] * 3, o3 = k * 3;
          la[o3] = pa[n3];
          la[o3 + 1] = pa[n3 + 1];
          la[o3 + 2] = pa[n3 + 2];
        }
        linePosAttr.needsUpdate = true;
      }

      /* Parallax + scroll dolly through the constellation. */
      mx += (tx - mx) * 0.05;
      my += (ty - my) * 0.05;
      world.rotation.y = mx * 0.085;
      world.rotation.x = -my * 0.055;
      world.rotation.z = hp * 0.1;
      world.scale.setScalar(0.965 + 0.035 * entry);

      camera.position.set(mx * 0.5, hp * 1.5 - my * 0.25, CAM_Z - hp * 4.4);
      camera.lookAt(0, 0, 0);

      pMat.uniforms.uTime.value = t;
      pMat.uniforms.uSize.value = BASE_SIZE * (1.35 - 0.35 * entry);

      shell.rotation.y += dt * 0.11;
      shell.rotation.x += dt * 0.045;
      core.rotation.y -= dt * 0.17;
      core.rotation.z += dt * 0.06;

      renderer.render(scene, camera);
    }

    resize();
    rafId = requestAnimationFrame(frame);
  }
})();
