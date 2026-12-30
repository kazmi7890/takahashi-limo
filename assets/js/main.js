/* ═══════════════════════════════════════════════════════════════════
   TAKAHASHI LIMOUSINE — interaction engine
   Preloader · header · mobile menu · reveals · parallax · magnetic
   fleet filter + slide-over drawer · gallery + lightbox · FAQ ·
   quote modal · callback form · mobile concierge bar
   Zero-dependency, guarded, reduced-motion aware.
   ═══════════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.prototype.slice.call((c || document).querySelectorAll(s));
  const mq = (q) => (window.matchMedia ? window.matchMedia(q) : { matches: false });
  const REDUCE = mq('(prefers-reduced-motion: reduce)').matches;
  const FINE = mq('(hover: hover) and (pointer: fine)').matches;
  const raf = (fn) => (window.requestAnimationFrame ? requestAnimationFrame(fn) : setTimeout(fn, 16));

  const FLEET = window.TL_FLEET || [];
  const GALLERY = window.TL_GALLERY || [];
  const PHONE_DISPLAY = '(619) 839-7765';

  /* ── Layer manager (drawer / modal / lightbox / menu) ─────────── */
  const layers = [];
  let lockCount = 0;

  function lockScroll() {
    lockCount += 1;
    document.body.classList.add('is-locked');
  }
  function unlockScroll() {
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) document.body.classList.remove('is-locked');
  }

  function openLayer(el, opts) {
    if (!el || layers.indexOf(el) !== -1) return;
    opts = opts || {};
    el.hidden = false;
    layers.push(el);
    lockScroll();
    raf(() => { el.classList.add(opts.openClass || 'is-on'); });
    const target = opts.focus ? $(opts.focus, el) : null;
    setTimeout(() => {
      try { (target || el).focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }, REDUCE ? 0 : 160);
  }

  function closeLayer(el, opts) {
    if (!el) return;
    opts = opts || {};
    const i = layers.indexOf(el);
    if (i !== -1) layers.splice(i, 1);
    el.classList.remove(opts.openClass || 'is-on');
    if (opts.closeClass) el.classList.remove(opts.closeClass);
    unlockScroll();
    const done = () => { el.hidden = true; };
    setTimeout(done, REDUCE ? 10 : opts.exit || 600);
    if (opts.restore !== false && document.activeElement && el.contains(document.activeElement)) {
      try { opts.returnFocus ? opts.returnFocus.focus({ preventScroll: true }) : document.activeElement.blur(); } catch (e) { /* noop */ }
    }
  }

  function topLayer() { return layers[layers.length - 1]; }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && layers.length) {
      const top = topLayer();
      if (top === quoteModal) closeQuote();
      else if (top === lightbox) closeLightbox();
      else if (top === drawer) closeDrawer();
      else if (top === mmenu) closeMenu();
      e.preventDefault();
      return;
    }
    if (e.key === 'Tab' && layers.length) {
      const top = topLayer();
      const nodes = $$('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', top)
        .filter((n) => n.offsetParent !== null || n === document.activeElement || top.contains(n));
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    }
  });

  /* ── Preloader cleanup ────────────────────────────────────────── */
  const preloader = $('#preloader');
  if (preloader) {
    setTimeout(() => { preloader.remove(); }, REDUCE ? 50 : 2600);
  }

  /* ── Header scroll state ──────────────────────────────────────── */
  const hdr = $('#hdr');
  const cbar = $('.cbar');
  let lastY = -1;
  let ticking = false;

  function onScroll() {
    const y = window.scrollY || window.pageYOffset || 0;
    if (y === lastY) { ticking = false; return; }
    lastY = y;
    if (hdr) hdr.classList.toggle('is-scrolled', y > 24);
    if (cbar) cbar.classList.toggle('is-up', y > 420);
    heroProgress(y);
    parallax(y);
    ticking = false;
  }
  function requestScroll() {
    if (!ticking) { ticking = true; raf(onScroll); }
  }
  window.addEventListener('scroll', requestScroll, { passive: true });

  /* ── Hero parallax + scroll progress ──────────────────────────── */
  const heroMedia = $('.hero__media');
  const heroEl = $('.hero');
  let lastHp = -1;

  function parallax(y) {
    if (!heroMedia || REDUCE) return;
    const h = window.innerHeight || 800;
    if (y > h * 1.2) return;
    /* `translate` property — kept separate from `transform`, which
       carries the pointer tilt below. */
    heroMedia.style.translate = '0 ' + (y * 0.22).toFixed(2) + 'px';
  }

  /* Drives the hero content drift + WebGL dolly (styles.css --hp). */
  function heroProgress(y) {
    if (!heroEl || REDUCE) return;
    const h = heroEl.offsetHeight || window.innerHeight || 800;
    const hp = Math.min(1, Math.max(0, y / (h * 0.85)));
    if (hp === lastHp) return;
    lastHp = hp;
    document.documentElement.style.setProperty('--hp', hp.toFixed(3));
    syncHeroVideo(hp);
  }

  /* ── Hero video (Google Flow party bus) ────────────────────────
     Fades in once buffered and loops on its own at the top of the
     page. The moment you scroll, it pauses and is scrubbed frame by
     frame with scroll progress — back at the top it resumes. */
  const heroVid = $('.hero__vid');
  let vidOwned = false;
  let vidTarget = null;   /* last seek we asked for (don't trust read-back) */

  if (heroVid) {
    if (REDUCE) {
      heroVid.removeAttribute('autoplay');
      heroVid.style.display = 'none';
      try { heroVid.pause(); } catch (e) { /* noop */ }
    } else {
      const vidReady = () => heroVid.classList.add('is-on');
      if (heroVid.readyState >= 2) vidReady();
      heroVid.addEventListener('canplay', vidReady, { once: true });
      heroVid.addEventListener('playing', vidReady);
    }
  }

  function syncHeroVideo(hp) {
    /* jsdom: duration is NaN/0 → bail before touching media APIs at all.
       The seek itself is safe to issue while buffering (the browser queues
       it); only play()/pause() need real data behind them. */
    if (!heroVid || REDUCE || !heroVid.duration) return;
    if (hp > 0.02) {
      if (!vidOwned) {
        vidOwned = true;
        if (heroVid.readyState >= 2) {
          try { heroVid.pause(); } catch (e) { /* noop */ }
        }
      }
      const t = hp * (heroVid.duration - 0.05);
      if (vidTarget === null || Math.abs(vidTarget - t) > 0.05) {
        vidTarget = t;
        try { heroVid.currentTime = t; } catch (e) { /* noop */ }
      }
    } else if (vidOwned) {
      vidOwned = false;
      vidTarget = null;
      if (heroVid.readyState >= 2) {
        const p = heroVid.play();
        if (p && p.catch) p.catch(() => {});
      }
    }
  }

  /* ── Pointer 3D tilt — the Escalade leans with the cursor ────── */
  if (FINE && !REDUCE && heroMedia) {
    window.addEventListener('pointermove', (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      heroMedia.style.transform =
        'perspective(1500px) rotateX(' + (-ny * 1.5).toFixed(3) +
        'deg) rotateY(' + (nx * 2.1).toFixed(3) + 'deg)';
    }, { passive: true });
  }

  /* ── Reveal choreography ──────────────────────────────────────── */
  function forceReveal() {
    $$('[data-reveal]').forEach((el) => el.classList.add('is-in'));
  }
  function initReveal() {
    const items = $$('[data-reveal]');
    if (REDUCE || !('IntersectionObserver' in window)) { forceReveal(); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  }

  /* ── Mobile menu ──────────────────────────────────────────────── */
  const burger = $('#burger');
  const mmenu = $('#mmenu');

  function openMenu() {
    if (!mmenu) return;
    mmenu.hidden = false;
    raf(() => mmenu.classList.add('is-open'));
    if (burger) burger.setAttribute('aria-expanded', 'true');
    lockScroll();
    layers.push(mmenu);
  }
  function closeMenu() {
    if (!mmenu) return;
    mmenu.classList.remove('is-open');
    if (burger) burger.setAttribute('aria-expanded', 'false');
    unlockScroll();
    const i = layers.indexOf(mmenu);
    if (i !== -1) layers.splice(i, 1);
    setTimeout(() => { mmenu.hidden = true; }, REDUCE ? 10 : 500);
  }
  if (burger && mmenu) {
    burger.addEventListener('click', () => {
      if (burger.getAttribute('aria-expanded') === 'true') closeMenu();
      else openMenu();
    });
    $$('.mmenu__link', mmenu).forEach((a) => a.addEventListener('click', closeMenu));
  }

  /* ── Magnetic buttons ─────────────────────────────────────────── */
  function initMagnetic() {
    if (!FINE || REDUCE) return;
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) * 0.18;
        const dy = (e.clientY - r.top - r.height / 2) * 0.3 - 2;
        el.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ── Glass cursor spotlight ───────────────────────────────────── */
  function initSpotlight() {
    if (!FINE) return;
    document.addEventListener('pointermove', (e) => {
      const g = e.target && e.target.closest ? e.target.closest('.glass') : null;
      if (!g) return;
      const r = g.getBoundingClientRect();
      g.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      g.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }, { passive: true });
  }

  /* ── Fleet ────────────────────────────────────────────────────── */
  const fleetGrid = $('#fleetGrid');
  let fleetFilter = 'all';

  function fleetCard(v, i) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'vcard glass';
    b.dataset.cat = v.cat;
    b.dataset.id = v.id;
    b.setAttribute('data-reveal', '');
    b.style.setProperty('--d', (i % 3) * 0.08 + 's');
    b.setAttribute('aria-label', 'View vehicle details: ' + v.name);
    b.innerHTML =
      '<span class="vcard__media">' +
        '<img class="vcard__img" src="' + v.img + '" alt="' + v.alt + '" loading="lazy" decoding="async">' +
        '<span class="vcard__idx">' + v.idx + '</span>' +
      '</span>' +
      '<span class="vcard__body">' +
        '<span class="vcard__cat">' + v.catLabel + '</span>' +
        '<span class="vcard__name">' + v.name + '</span>' +
        '<span class="vcard__tag">' + v.tag + '</span>' +
        '<span class="vcard__meta">' +
          '<span class="vcard__pax">' + v.pax + '</span>' +
          '<span class="vcard__view">View vehicle <span aria-hidden="true">→</span></span>' +
        '</span>' +
      '</span>';
    b.addEventListener('click', () => openDrawer(v));
    return b;
  }

  function renderFleet() {
    if (!fleetGrid) return;
    FLEET.forEach((v, i) => fleetGrid.appendChild(fleetCard(v, i)));
  }

  function applyFleetFilter(cat) {
    if (!fleetGrid) return;
    fleetFilter = cat;
    let visible = 0;
    $$('.vcard', fleetGrid).forEach((card) => {
      const show = cat === 'all' || card.dataset.cat === cat;
      card.hidden = !show;
      if (show) visible += 1;
    });
    fleetGrid.classList.toggle('is-duo', visible <= 2);
  }

  $$('[data-fleet-filter]').forEach((pill) => {
    pill.addEventListener('click', () => {
      $$('[data-fleet-filter]').forEach((p) => {
        p.classList.toggle('is-on', p === pill);
        p.setAttribute('aria-pressed', p === pill ? 'true' : 'false');
      });
      applyFleetFilter(pill.dataset.fleetFilter);
    });
  });

  /* ── Vehicle drawer ───────────────────────────────────────────── */
  const drawer = $('#vehicleDrawer');
  const drawerOvl = $('#drawerOvl');
  const drawerBody = $('#drawerBody');
  const drawerClose = $('#drawerClose');
  const callbackBtn = $('#drawerCallbackBtn');
  const callbackForm = $('#callbackForm');
  const callbackDone = $('#callbackDone');
  const cbVehicle = $('#cbVehicle');
  let returnTo = null;

  function drawerMarkup(v) {
    const specs = v.specs.map((s) =>
      '<div class="d-spec"><span class="d-spec__k">' + s[0] + '</span><span class="d-spec__v">' + s[1] + '</span></div>'
    ).join('');
    const chips = v.ideal.map((t) => '<span class="d-chip">' + t + '</span>').join('');
    return '' +
      '<div class="d-hero"><img src="' + v.img + '" alt="' + v.alt + '" decoding="async"></div>' +
      '<div><p class="d-tag">' + v.tag + '</p><h3 class="d-name" id="drawerTitle">' + v.name + '</h3></div>' +
      '<p class="d-copy">' + v.copy + '</p>' +
      '<div class="d-specs">' + specs + '</div>' +
      '<div><p class="d-sub">Ideal for</p><div class="d-chips">' + chips + '</div></div>' +
      '<p class="d-trust">Confirmed by phone · Transparent all-in quote · 24/7 dispatch</p>';
  }

  function openDrawer(v) {
    if (!drawer || !drawerBody) return;
    returnTo = document.activeElement;
    drawerBody.innerHTML = drawerMarkup(v);
    if (cbVehicle) cbVehicle.value = v.name;
    if (callbackForm) { callbackForm.hidden = true; }
    if (callbackDone) { callbackDone.hidden = true; }
    if (callbackBtn) {
      callbackBtn.hidden = false;
      callbackBtn.setAttribute('aria-expanded', 'false');
    }
    drawer.setAttribute('aria-labelledby', 'drawerTitle');
    openLayer(drawer, { openClass: 'is-open', focus: '#drawerClose' });
    if (drawerOvl) {
      drawerOvl.hidden = false;
      raf(() => drawerOvl.classList.add('is-on'));
    }
  }

  function closeDrawer() {
    if (!drawer) return;
    closeLayer(drawer, {
      openClass: 'is-open',
      exit: 650,
      returnFocus: returnTo && returnTo.focus ? returnTo : null
    });
    if (drawerOvl) {
      drawerOvl.classList.remove('is-on');
      setTimeout(() => { drawerOvl.hidden = true; }, REDUCE ? 10 : 500);
    }
  }

  if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
  if (drawerOvl) drawerOvl.addEventListener('click', closeDrawer);

  if (callbackBtn && callbackForm) {
    callbackBtn.addEventListener('click', () => {
      const open = callbackForm.hidden;
      callbackForm.hidden = !open;
      if (callbackDone) callbackDone.hidden = true;
      callbackBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        const first = $('input', callbackForm);
        if (first) setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (e) { /* noop */ } }, 60);
      }
    });
  }

  function validate(form, fields) {
    let ok = true;
    fields.forEach((name) => {
      const input = form.elements[name];
      if (!input) return;
      const val = (input.value || '').trim();
      const good = val.length > 0 && (name !== 'qemail' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val));
      input.classList.toggle('is-bad', !good);
      if (!good) ok = false;
    });
    return ok;
  }

  if (callbackForm) {
    callbackForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validate(callbackForm, ['cname', 'cphone'])) return;
      callbackForm.hidden = true;
      if (callbackBtn) callbackBtn.hidden = true;
      if (callbackDone) {
        callbackDone.hidden = false;
        callbackDone.setAttribute('role', 'status');
      }
    });
  }

  /* ── Gallery + lightbox ───────────────────────────────────────── */
  const galGrid = $('#galGrid');
  let galFilter = 'all';
  let lbList = [];
  let lbIndex = 0;

  function galItem(g, i) {
    const isVid = !!g.video;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gitem';
    b.dataset.cat = g.cat;
    b.dataset.type = isVid ? 'video' : 'photo';
    if (isVid) {
      b.dataset.src = g.video;
      b.dataset.poster = g.img;
    }
    b.setAttribute('data-reveal', '');
    b.style.setProperty('--d', (i % 3) * 0.07 + 's');
    b.setAttribute('aria-label', (isVid ? 'Play video: ' : 'Open photo: ') + g.cap);
    b.innerHTML =
      '<img src="' + g.img + '" alt="' + g.alt + '" loading="lazy" decoding="async">' +
      (isVid
        ? '<span class="gitem__play" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5.4v13.2L19 12z"/></svg></span>'
        : '') +
      '<span class="gitem__cap">' + g.cap + '</span>';
    b.addEventListener('click', () => openLightbox(b));
    return b;
  }

  function renderGallery() {
    if (!galGrid) return;
    GALLERY.forEach((g, i) => galGrid.appendChild(galItem(g, i)));
  }

  function applyGalFilter(cat) {
    if (!galGrid) return;
    galFilter = cat;
    $$('.gitem', galGrid).forEach((it) => {
      it.hidden = !(cat === 'all' || it.dataset.cat === cat);
    });
  }

  $$('[data-gal-filter]').forEach((pill) => {
    pill.addEventListener('click', () => {
      $$('[data-gal-filter]').forEach((p) => {
        p.classList.toggle('is-on', p === pill);
        p.setAttribute('aria-pressed', p === pill ? 'true' : 'false');
      });
      applyGalFilter(pill.dataset.galFilter);
    });
  });

  const lightbox = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbVid = $('#lbVid');
  const lbCap = $('#lbCap');
  let lbReturn = null;

  function lbSync() {
    const g = lbList[lbIndex];
    if (!g || !lbImg) return;
    const cap = (g.querySelector('.gitem__cap') || {}).textContent || '';
    if (g.dataset.type === 'video' && lbVid) {
      lbImg.hidden = true;
      lbVid.hidden = false;
      const src = g.dataset.src;
      if (src && lbVid.getAttribute('src') !== src) {
        lbVid.setAttribute('src', src);
        lbVid.poster = g.dataset.poster || '';
      }
      if (!REDUCE) {
        const tryPlay = () => {
          if (lbVid.hidden) return; /* stepped away while it was loading */
          lbVid.muted = false;
          const p = lbVid.play();
          if (p && p.catch) p.catch(() => {
            lbVid.muted = true;     /* autoplay-policy fallback (synthetic clicks) */
            const q = lbVid.play();
            if (q && q.catch) q.catch(() => {});
          });
        };
        if (lbVid.readyState >= 2) tryPlay();
        else lbVid.addEventListener('loadeddata', tryPlay, { once: true });
      }
    } else {
      if (lbVid) {
        lbVid.hidden = true;
        if (lbVid.readyState >= 2) { try { lbVid.pause(); } catch (e) { /* noop */ } }
        if (lbVid.getAttribute('src')) {
          lbVid.removeAttribute('src');
          if (lbVid.readyState > 0) { try { lbVid.load(); } catch (e) { /* noop */ } }
        }
      }
      const img = $('img', g);
      lbImg.hidden = false;
      lbImg.src = img ? img.getAttribute('src') : '';
      lbImg.alt = img ? img.getAttribute('alt') : '';
    }
    if (lbCap) lbCap.textContent = cap;
  }

  function openLightbox(btn) {
    if (!lightbox) return;
    lbReturn = btn;
    lbList = $$('.gitem', galGrid).filter((i) => !i.hidden);
    lbIndex = Math.max(0, lbList.indexOf(btn));
    lbSync();
    openLayer(lightbox, { focus: '#lbClose' });
  }
  function closeLightbox() {
    if (!lightbox) return;
    if (lbVid && lbVid.readyState >= 2) { try { lbVid.pause(); } catch (e) { /* noop */ } }
    closeLayer(lightbox, { exit: 400, returnFocus: lbReturn });
  }
  function lbStep(d) {
    if (!lbList.length) return;
    lbIndex = (lbIndex + d + lbList.length) % lbList.length;
    lbSync();
  }

  const lbClose = $('#lbClose');
  const lbPrev = $('#lbPrev');
  const lbNext = $('#lbNext');
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => lbStep(-1));
  if (lbNext) lbNext.addEventListener('click', () => lbStep(1));
  if (lightbox) {
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
    document.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;
      if (e.key === 'ArrowLeft') lbStep(-1);
      if (e.key === 'ArrowRight') lbStep(1);
    });
  }

  /* ── FAQ accordion ────────────────────────────────────────────── */
  $$('.faq__q').forEach((q) => {
    q.addEventListener('click', () => {
      const item = q.closest('.faq__item');
      const open = q.getAttribute('aria-expanded') === 'true';
      $$('.faq__item').forEach((other) => {
        const oq = $('.faq__q', other);
        other.classList.remove('is-open');
        if (oq) oq.setAttribute('aria-expanded', 'false');
      });
      if (!open && item) {
        item.classList.add('is-open');
        q.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ── Quote modal ──────────────────────────────────────────────── */
  const quoteModal = $('#quoteModal');
  const quoteForm = $('#quoteForm');
  const quoteDone = $('#quoteDone');
  const qErr = $('#qErr');
  let quoteReturn = null;

  function fillVehicles() {
    const sel = $('#qVehicle');
    if (!sel) return;
    FLEET.forEach((v) => {
      const o = document.createElement('option');
      o.value = v.name;
      o.textContent = v.name;
      sel.appendChild(o);
    });
  }

  function openQuote() {
    if (!quoteModal) return;
    quoteReturn = document.activeElement;
    if (quoteForm) quoteForm.hidden = false;
    if (quoteDone) quoteDone.hidden = true;
    if (qErr) qErr.hidden = true;
    $$('.is-bad', quoteModal).forEach((i) => i.classList.remove('is-bad'));
    openLayer(quoteModal, { focus: '#quoteClose' });
  }
  function closeQuote() {
    if (!quoteModal) return;
    closeLayer(quoteModal, { exit: 450, returnFocus: quoteReturn && quoteReturn.focus ? quoteReturn : null });
  }

  $$('[data-open-quote]').forEach((b) => b.addEventListener('click', openQuote));
  const quoteClose = $('#quoteClose');
  const qDoneClose = $('#qDoneClose');
  if (quoteClose) quoteClose.addEventListener('click', closeQuote);
  if (qDoneClose) qDoneClose.addEventListener('click', closeQuote);
  if (quoteModal) quoteModal.addEventListener('click', (e) => { if (e.target === quoteModal) closeQuote(); });

  if (quoteForm) {
    const dateInput = quoteForm.elements['qdate'];
    if (dateInput && !dateInput.min) {
      const t = new Date();
      dateInput.min = t.toISOString().slice(0, 10);
    }
    quoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = validate(quoteForm, ['qdate', 'qgroup', 'qpickup', 'qdrop', 'qphone']);
      if (!ok) {
        if (qErr) qErr.hidden = false;
        return;
      }
      if (qErr) qErr.hidden = true;
      /* Hook: POST to your CRM / form endpoint here before showing success. */
      quoteForm.hidden = true;
      if (quoteDone) {
        quoteDone.hidden = false;
        quoteDone.setAttribute('role', 'status');
      }
    });
    quoteForm.addEventListener('input', (e) => {
      if (e.target && e.target.classList && e.target.classList.contains('is-bad')) {
        e.target.classList.remove('is-bad');
      }
    });
  }

  /* ── Startup sound — Escalade ignition cue ──────────────────────
     Browsers block audio before a user gesture, so the cue attempts
     to play as the preloader curtain parts (styles.css plPartL @1.5s)
     and falls back to the first pointer/key gesture within 12s.
     The mute choice persists in localStorage. */
  const sndBtn = $('#sndBtn');
  const SND_SRC = 'assets/audio/escalade-start.mp3';
  const AC = window.AudioContext || window.webkitAudioContext || null;
  let soundOn = true;
  try { soundOn = localStorage.getItem('tl-sound') !== 'off'; } catch (e) { /* private mode */ }

  let actx = null;
  let sndBuf = null;
  let sndFailed = false;
  let bufPromise = null;
  let cueState = 'idle';   /* idle → playing → done (one cue per load) */
  let cueSrc = null;
  let cueArmed = false;
  let cueExpired = false;
  let gestureOff = null;
  let gestureTimer = 0;

  function sndSync() {
    if (!sndBtn) return;
    sndBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    sndBtn.setAttribute('aria-label', soundOn ? 'Mute the engine startup sound' : 'Play the engine startup sound');
  }

  function sndCtx() {
    if (!AC) return null;
    if (!actx) { try { actx = new AC(); } catch (e) { return null; } }
    return actx;
  }

  function sndLoad() {
    const ctx = sndCtx();
    if (!ctx || sndBuf || sndFailed || bufPromise) return;
    bufPromise = fetch(SND_SRC)
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then((ab) => ctx.decodeAudioData(ab))
      .then((b) => { sndBuf = b; if (cueArmed && soundOn) sndAttempt(); })
      .catch(() => { sndFailed = true; if (sndBtn) sndBtn.hidden = true; });
  }

  function sndStop() {
    if (cueSrc) {
      cueSrc.onended = null;
      try { cueSrc.stop(); } catch (e) { /* noop */ }
      cueSrc = null;
    }
    cueState = 'idle';
  }

  function sndStart() {
    const ctx = sndCtx();
    if (!ctx || !sndBuf || !soundOn || cueState !== 'idle') return false;
    try {
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      const src = ctx.createBufferSource();
      src.buffer = sndBuf;
      const g = ctx.createGain();
      const t = ctx.currentTime;
      const d = sndBuf.duration;
      /* Gentle ramp in, gentle tail — the cue never clips in. */
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.5, t + 0.3);
      g.gain.setValueAtTime(0.5, t + Math.max(0.4, d - 0.35));
      g.gain.linearRampToValueAtTime(0.0001, t + d);
      src.connect(g);
      g.connect(ctx.destination);
      src.onended = () => { if (cueSrc === src) cueSrc = null; cueState = 'done'; };
      src.start();
      cueSrc = src;
      cueState = 'playing';
      return true;
    } catch (e) { return false; }
  }

  function sndAttempt() {
    if (!soundOn || cueExpired || cueState !== 'idle') return;
    const ctx = sndCtx();
    if (!ctx || !sndBuf) return;
    if (ctx.state === 'running') { sndStart(); return; }
    /* Autoplay-blocked: unlock on the first real gesture (≤12s). */
    ctx.resume()
      .then(() => { if (!cueExpired && soundOn && cueState === 'idle') sndStart(); })
      .catch(() => {});
    if (!gestureOff) {
      const kick = () => {
        if (gestureOff) gestureOff();
        const c = sndCtx();
        if (c) c.resume().catch(() => {});
      };
      const events = ['pointerdown', 'keydown', 'touchstart'];
      const off = () => {
        events.forEach((ev) => window.removeEventListener(ev, kick));
        clearTimeout(gestureTimer);
        gestureOff = null;
      };
      gestureOff = off;
      events.forEach((ev) => window.addEventListener(ev, kick, { passive: true }));
      gestureTimer = setTimeout(() => { cueExpired = true; if (gestureOff) gestureOff(); }, 12000);
    }
  }

  if (sndBtn) {
    sndSync();
    sndBtn.addEventListener('click', () => {
      soundOn = !soundOn;
      try { localStorage.setItem('tl-sound', soundOn ? 'on' : 'off'); } catch (e) { /* noop */ }
      sndSync();
      if (!soundOn) {
        sndStop();
        cueExpired = true;
        if (gestureOff) gestureOff();
      } else {
        cueExpired = false;
        cueState = 'idle';
        sndAttempt();
      }
    });
  }

  /* ── Boot ─────────────────────────────────────────────────────── */
  function boot() {
    renderFleet();
    renderGallery();
    fillVehicles();
    initReveal();
    initMagnetic();
    initSpotlight();
    sndLoad();
    /* Fire the ignition cue as the preloader curtain parts (CSS @1.5s). */
    setTimeout(() => {
      cueArmed = true;
      if (soundOn) sndAttempt();
    }, REDUCE ? 250 : 1450);
    onScroll();
    window.__tlReady = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
