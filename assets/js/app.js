/**
 * ==============================================================================
 * PORTFOLIO — NOAH BERTRAND : rendu des données, interactions et animations
 * Dépendances (CDN, optionnelles) : GSAP + ScrollTrigger, Lenis.
 * Le site reste entièrement utilisable si elles ne se chargent pas.
 * ==============================================================================
 */
(() => {
  'use strict';

  /* ---------- Utilitaires ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);
  const pad = (n) => String(n).padStart(2, '0');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const hasData = typeof PROJECTS_DATA !== 'undefined' && typeof SKILLS_DATA !== 'undefined';

  let lenis = null;

  /* ==========================================================================
     RENDU DES DONNÉES
     ========================================================================== */
  function renderStats() {
    const el = $('#stats');
    if (!el) return;
    const stats = [
      { value: PROJECTS_DATA.length, label: 'Projets sélectionnés' },
      { value: SKILLS_DATA.languages.length + SKILLS_DATA.tools.length, label: 'Langages & outils' },
      { value: EXPERIENCES_DATA.length, label: 'Expériences terrain' }
    ];
    el.innerHTML = stats.map((s) => `
      <div class="stat">
        <span class="stat-value" data-count="${s.value}">${pad(s.value)}</span>
        <span class="stat-label mono">${esc(s.label)}</span>
      </div>`).join('');
  }

  const IMAGE_DIMENSIONS = {
    'assets/img/Mocapia1.png': [2521, 1348],
    'assets/img/Mocapia2.png': [2519, 1350],
    'assets/img/Mocapia3.png': [2510, 1332],
    'assets/img/Mocapia4.png': [2501, 1334],
    'assets/img/Mocapia5.png': [2504, 1330],
    'assets/img/idia_tech.webp': [224, 224],
    'assets/img/homelab.webp': [1536, 1024],
    'assets/img/infra_schema.svg': [800, 450],
    'assets/img/particule_1.png': [798, 596],
    'assets/img/particule_2.png': [792, 602],
    'assets/img/particule_3.png': [797, 601],
    'assets/img/f7_1.png': [1178, 960],
    'assets/img/f7_2.png': [1182, 970],
    'assets/img/f7_3.png': [1182, 965],
    'assets/img/f7_4.png': [1172, 965],
    'assets/img/chess_1.png': [1277, 1012],
    'assets/img/chess_2.png': [1282, 1032],
    'assets/img/facturation_1.png': [1918, 1078]
  };

  function imgDimsAttrs(src) {
    const d = IMAGE_DIMENSIONS[src];
    return d ? ` width="${d[0]}" height="${d[1]}"` : '';
  }

  function applyImgDims(img, src) {
    const d = IMAGE_DIMENSIONS[src];
    if (d) {
      img.setAttribute('width', String(d[0]));
      img.setAttribute('height', String(d[1]));
    } else {
      img.removeAttribute('width');
      img.removeAttribute('height');
    }
  }

  function clearImgFallback(img) {
    if (!img) return;
    img.classList.remove('is-broken');
    const fb = img.parentElement?.querySelector('.img-fallback');
    if (fb) fb.remove();
  }

  function initImageFallbacks() {
    document.addEventListener('error', (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement)) return;
      const rawSrc = img.getAttribute('src') || '';
      if (!rawSrc || rawSrc === 'data:,') return;

      console.warn('[Portfolio] Image introuvable :', rawSrc);
      img.classList.add('is-broken');

      const host = img.parentElement;
      if (!host || host.querySelector('.img-fallback')) return;

      const title = img.dataset.fallbackTitle || img.alt || 'Aperçu indisponible';
      const compact = Boolean(host.closest('.gallery-thumbs, .lightbox-thumbs'));
      const fb = document.createElement('span');
      fb.className = compact ? 'img-fallback img-fallback--compact' : 'img-fallback';
      fb.setAttribute('role', 'img');
      fb.setAttribute('aria-label', title);
      fb.innerHTML = compact
        ? `<span class="img-fallback-title mono">${esc(title)}</span>`
        : `<span class="img-fallback-title">${esc(title)}</span><span class="img-fallback-sub mono">Aperçu indisponible</span>`;
      host.appendChild(fb);
    }, true);
  }

  function initCvLinks() {
    if (typeof PROFILE_DATA === 'undefined' || !PROFILE_DATA.cvPath) return;
    $$('[data-cv-link]').forEach((a) => {
      a.setAttribute('href', PROFILE_DATA.cvPath);
    });
  }

  const PROJECT_PRESENTATION = {
    'mocapia-idia-tech': { tone: 'sky', theme: 'light', windowLabel: 'Mocapia — Desktop Studio' },
    'homelab-system': { tone: 'horizon', theme: 'dark', windowLabel: 'Homelab — Raspberry Pi 5' },
    'particles': { tone: 'mist', theme: 'dark', windowLabel: 'Go-Particles — Simulation 2D' },
    'f7': { tone: 'cloud-pink', theme: 'dark', windowLabel: 'Flip7 — Kotlin Desktop' },
    'chess': { tone: 'dawn', theme: 'light', windowLabel: 'Échecs TCP — Client Pygame' },
    'facturation': { tone: 'glacier', theme: 'dark', windowLabel: 'Facturation — Boulangerie' }
  };

  function renderProjects() {
    const grid = $('#projects-grid');
    if (!grid) return;
    $$('[data-projects-total]').forEach((e) => { e.textContent = pad(PROJECTS_DATA.length); });

    grid.innerHTML = PROJECTS_DATA.map((p, i) => {
      const cover = (p.images && p.images[0]) || '';
      const count = (p.images && p.images.length) || 0;
      const tags = (p.tags || []).slice(0, 4).map((t) => `<li class="tag">${esc(t)}</li>`).join('');
      const pres = PROJECT_PRESENTATION[p.id] || { tone: 'sky', theme: 'light', windowLabel: p.categoryLabel };
      const featuredClass = i < 2 && p.featured ? ' project-card--featured' : '';

      return `
      <article class="project-card${featuredClass}" data-index="${i}" data-category="${esc(p.category)}" data-featured="${p.featured ? '1' : '0'}">
        <button class="project-stage" type="button" data-open="${esc(p.id)}" data-tone="${esc(pres.tone)}" aria-label="Voir le projet ${esc(p.title)}">
          <span class="project-window" data-theme="${esc(pres.theme)}">
            <span class="project-window-bar" aria-hidden="true">
              <span class="window-dots"><i></i><i></i><i></i></span>
              <span class="window-title mono">${esc(pres.windowLabel)}</span>
            </span>
            <span class="project-window-screen">
              <img src="${esc(cover)}" alt="Aperçu du projet ${esc(p.title)}"${imgDimsAttrs(cover)} data-fallback-title="${esc(p.title)}" loading="lazy" decoding="async">
            </span>
          </span>
          ${p.badge ? `<span class="project-badge mono">${esc(p.badge)}</span>` : ''}
          ${count > 1 ? `<span class="project-count mono">${count} captures</span>` : ''}
        </button>
        <div class="project-body">
          <div class="project-meta mono">
            <span class="project-num">${pad(i + 1)}</span>
            <span>${esc(p.categoryLabel)}</span>
            <span>${esc(p.year)}</span>
          </div>
          <h3 class="project-title">${esc(p.title)}</h3>
          <p class="project-sub mono">${esc(p.subtitle)}</p>
          <p class="project-summary">${esc(p.summary)}</p>
          <ul class="tags">${tags}</ul>
          <button class="project-cta" type="button" data-open="${esc(p.id)}">Ouvrir la fiche <span aria-hidden="true">↗</span></button>
        </div>
      </article>`;
    }).join('');
  }

  function initProjectFilters() {
    const bar = $('#projects-filters');
    const grid = $('#projects-grid');
    if (!bar || !grid) return;

    const groups = [
      { id: 'all', label: 'Tous', match: () => true },
      { id: 'logiciel', label: 'Logiciel & IA', match: (c) => c === 'logiciel' },
      { id: 'infra', label: 'Système & réseau', match: (c) => c === 'systeme' || c === 'reseau' },
      { id: 'academique', label: 'Académique', match: (c) => c === 'academique' }
    ];

    bar.innerHTML = groups.map((g, idx) => {
      const n = PROJECTS_DATA.filter((p) => g.match(p.category)).length;
      return `<button class="filter-pill${idx === 0 ? ' is-active' : ''}" type="button" role="tab" aria-selected="${idx === 0}" data-filter="${g.id}">${esc(g.label)} <span class="filter-count">${pad(n)}</span></button>`;
    }).join('');

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      const id = btn.dataset.filter;
      const group = groups.find((g) => g.id === id) || groups[0];

      $$('.filter-pill', bar).forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      const cards = $$('.project-card', grid);
      const shown = [];
      cards.forEach((card) => {
        const visible = group.match(card.dataset.category);
        card.hidden = !visible;
        const idx = Number(card.dataset.index);
        card.classList.toggle('project-card--featured', visible && id === 'all' && idx < 2 && card.dataset.featured === '1');
        if (visible) shown.push(card);
      });

      if (hasGSAP && !reduceMotion && shown.length) {
        gsap.fromTo(shown, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.06, ease: 'expo.out', overwrite: true });
      }
      if (hasGSAP) ScrollTrigger.refresh();
    });
  }

  function renderSkills() {
    const marquee = $('#marquee-track');
    if (marquee) {
      const names = [...SKILLS_DATA.languages, ...SKILLS_DATA.tools].map((s) => s.name);
      const seq = names.map((n) => `<span>${esc(n)}</span><span class="sep">✶</span>`).join('');
      marquee.innerHTML = reduceMotion ? seq : seq + seq;
    }

    const groups = $('#skills-groups');
    if (!groups) return;
    const defs = [
      { title: 'Langages', items: SKILLS_DATA.languages.map((s) => ({ name: s.name, desc: s.desc, meta: s.level })) },
      { title: 'Outils', items: SKILLS_DATA.tools.map((s) => ({ name: s.name, desc: s.desc, meta: '' })) },
      { title: 'Méthodes', items: SKILLS_DATA.methodologies.map((s) => ({ name: s.title, desc: s.desc, meta: '' })) }
    ];
    groups.innerHTML = defs.map((g, i) => `
      <div class="skill-group">
        <h3 class="skill-group-title mono">(${pad(i + 1)}) ${esc(g.title)}</h3>
        <ul>
          ${g.items.map((it) => `
            <li class="skill-row">
              <span class="skill-name">${esc(it.name)}</span>
              <span class="skill-desc">${esc(it.desc)}</span>
              <span class="skill-level mono">${esc(it.meta)}</span>
            </li>`).join('')}
        </ul>
      </div>`).join('');
  }

  function renderTimeline() {
    const item = ({ period, title, org, desc, tag }) => `
      <li class="tl-item">
        <p class="tl-period mono">${esc(period)}</p>
        <h4 class="tl-title">${esc(title)}</h4>
        <p class="tl-org">${esc(org)}</p>
        ${desc ? `<p class="tl-desc">${esc(desc)}</p>` : ''}
        ${tag ? `<span class="tag">${esc(tag)}</span>` : ''}
      </li>`;

    const exp = $('#experiences-list');
    if (exp) {
      exp.innerHTML = EXPERIENCES_DATA.map((e) => item({
        period: e.period, title: e.role, org: e.company, desc: e.desc, tag: e.type
      })).join('');
    }
    const form = $('#formation-list');
    if (form) {
      form.innerHTML = TIMELINE_DATA.map((t) => item({
        period: t.period, title: t.title, org: [t.institution, t.subtitle].filter(Boolean).join(' — '), desc: t.desc, tag: t.badge
      })).join('');
    }
  }

  /* ==========================================================================
     DÉFILEMENT FLUIDE & VERROUILLAGE
     ========================================================================== */
  function initLenis() {
    if (reduceMotion || typeof window.Lenis === 'undefined') return;
    lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });
    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  let locks = 0;
  function lockScroll(on) {
    locks = Math.max(0, locks + (on ? 1 : -1));
    const locked = locks > 0;
    document.documentElement.classList.toggle('is-locked', locked);
    if (lenis) { if (locked) lenis.stop(); else lenis.start(); }
  }

  let jumpTimer = null;
  function scrollToTarget(target) {
    const skippingManifesto = target && target.id !== 'apropos';
    const finishJump = () => {
      clearTimeout(jumpTimer);
      jumpTimer = null;
      if (!window.__anchorJumping) return;
      window.__anchorJumping = false;
      document.documentElement.classList.remove('is-jumping');
      window.dispatchEvent(new Event('anchor:done'));
    };

    if (skippingManifesto) {
      clearTimeout(jumpTimer);
      window.__anchorJumping = true;
      document.documentElement.classList.add('is-jumping');
    }

    if (lenis) {
      lenis.scrollTo(target, {
        duration: 1.35,
        onComplete: finishJump
      });
      if (skippingManifesto) jumpTimer = setTimeout(finishJump, 1500);
    } else {
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      if (skippingManifesto) jumpTimer = setTimeout(finishJump, reduceMotion ? 60 : 800);
    }
  }

  /* ==========================================================================
     NAVIGATION
     ========================================================================== */
  function initNav() {
    const menu = $('#mobile-menu');
    const toggle = $('#menu-toggle');

    const setMenu = (open) => {
      if (!menu || !toggle) return;
      if (menu.classList.contains('is-open') === open) return;
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Fermer' : 'Menu';
      lockScroll(open);
    };

    toggle?.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    menu?.querySelectorAll('a:not([href^="#"])').forEach((a) => {
      a.addEventListener('click', () => setMenu(false));
    });

    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (!id || id.length < 2) return;
        const target = document.getElementById(id.slice(1));
        if (!target) return;
        e.preventDefault();
        setMenu(false);
        scrollToTarget(target);
      });
    });
  }

  /* ==========================================================================
     PANNEAU DE DÉTAIL PROJET
     ========================================================================== */
  const drawer = { el: null, project: null, index: 0, lastFocus: null };

  function initDrawer() {
    drawer.el = $('#project-drawer');
    if (!drawer.el) return;

    document.addEventListener('click', (e) => {
      const opener = e.target.closest('[data-open]');
      if (opener) {
        e.preventDefault();
        openDrawer(opener.dataset.open, opener);
        return;
      }
      if (e.target.closest('[data-close]')) closeDrawer();
    });

    $('#gallery-main').addEventListener('click', () => {
      if (drawer.project) openLightbox(drawer.project.images, drawer.index, drawer.project.title);
    });
    $('#gallery-thumbs').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]');
      if (b) setGallery(Number(b.dataset.i));
    });
  }

  function openDrawer(id, trigger) {
    const i = PROJECTS_DATA.findIndex((x) => x.id === id);
    if (i < 0) return;
    const p = PROJECTS_DATA[i];
    drawer.project = p;
    drawer.lastFocus = trigger || document.activeElement;

    $('#drawer-index').textContent = `(${pad(i + 1)} / ${pad(PROJECTS_DATA.length)})`;
    $('#drawer-category').textContent = p.categoryLabel || '';
    $('#drawer-title').textContent = p.title;
    $('#drawer-subtitle').textContent = p.subtitle || '';

    const meta = [['Année', p.year], ['Contexte', p.badge], ['Catégorie', p.categoryLabel]].filter((m) => m[1]);
    $('#drawer-meta').innerHTML = meta.map(([k, v]) => `<div><dt class="mono">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('#drawer-desc').textContent = p.description || p.summary || '';
    $('#drawer-features').innerHTML = (p.features || []).map((f) => `<li>${esc(f)}</li>`).join('');
    $('#drawer-challenges').innerHTML = (p.technicalChallenges || []).map((f) => `<li>${esc(f)}</li>`).join('');
    $('#drawer-tags').innerHTML = (p.tags || []).map((t) => `<li class="tag">${esc(t)}</li>`).join('');

    const note = $('#drawer-note');
    note.hidden = !p.confidentialNote;
    note.textContent = p.confidentialNote || '';

    const actions = [];
    if (p.dedicatedPage) {
      actions.push(`<a class="btn btn--fill" href="${esc(p.dedicatedPage)}">Page dédiée <span aria-hidden="true">→</span></a>`);
    } else if (p.demo) {
      actions.push(`<a class="btn btn--fill" href="${esc(p.demo)}" target="_blank" rel="noopener noreferrer">Voir la démo <span aria-hidden="true">↗</span></a>`);
    }
    if (p.github) {
      actions.push(`<a class="btn" href="${esc(p.github)}" target="_blank" rel="noopener noreferrer">Code source <span aria-hidden="true">↗</span></a>`);
    }
    const actionsEl = $('#drawer-actions');
    actionsEl.innerHTML = actions.join('');
    actionsEl.hidden = actions.length === 0;

    const imgs = p.images || [];
    $('.gallery', drawer.el).hidden = imgs.length === 0;
    $('#gallery-thumbs').innerHTML = imgs.length > 1
      ? imgs.map((src, k) => `<button type="button" data-i="${k}" aria-label="Capture ${k + 1}"><img src="${esc(src)}" alt=""${imgDimsAttrs(src)} data-fallback-title="${esc(p.title)}" loading="lazy" decoding="async"></button>`).join('')
      : '';
    setGallery(0);

    $('.drawer-scroll', drawer.el).scrollTop = 0;
    drawer.el.classList.add('is-open');
    drawer.el.setAttribute('aria-hidden', 'false');
    lockScroll(true);
    setTimeout(() => $('.drawer-close', drawer.el).focus({ preventScroll: true }), 60);
  }

  function setGallery(k) {
    const imgs = drawer.project?.images || [];
    if (!imgs.length) return;
    drawer.index = (k + imgs.length) % imgs.length;
    const img = $('#gallery-img');
    const src = imgs[drawer.index];
    clearImgFallback(img);
    img.dataset.fallbackTitle = drawer.project.title || '';
    applyImgDims(img, src);
    img.style.opacity = '0';
    img.onload = () => { img.style.opacity = '1'; };
    img.src = src;
    img.alt = `${drawer.project.title} — capture ${drawer.index + 1}`;
    $('#gallery-count').textContent = `${pad(drawer.index + 1)} / ${pad(imgs.length)}`;
    $$('#gallery-thumbs button').forEach((b, j) => b.classList.toggle('is-active', j === drawer.index));
  }

  function closeDrawer() {
    if (!drawer.el?.classList.contains('is-open')) return;
    drawer.el.classList.remove('is-open');
    drawer.el.setAttribute('aria-hidden', 'true');
    lockScroll(false);
    drawer.lastFocus?.focus?.({ preventScroll: true });
  }

  /* ==========================================================================
     VISIONNEUSE PLEIN ÉCRAN
     ========================================================================== */
  const lb = { el: null, images: [], index: 0, title: '', lastFocus: null, touchX: 0 };

  function initLightbox() {
    lb.el = $('#lightbox');
    if (!lb.el) return;
    $('#lightbox-close').addEventListener('click', closeLightbox);
    $('#lightbox-prev').addEventListener('click', () => lbGo(lb.index - 1));
    $('#lightbox-next').addEventListener('click', () => lbGo(lb.index + 1));
    $('#lightbox-fs').addEventListener('click', toggleFullscreen);
    $('#lightbox-stage').addEventListener('click', (e) => { if (e.target.id === 'lightbox-stage') closeLightbox(); });
    $('#lightbox-thumbs').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]');
      if (b) lbGo(Number(b.dataset.i));
    });

    const stage = $('#lightbox-stage');
    stage.addEventListener('touchstart', (e) => { lb.touchX = e.changedTouches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - lb.touchX;
      if (Math.abs(dx) > 50) lbGo(lb.index + (dx < 0 ? 1 : -1));
    }, { passive: true });

    document.addEventListener('fullscreenchange', () => {
      $('#lightbox-fs').textContent = document.fullscreenElement ? '⤡' : '⤢';
    });
  }

  function openLightbox(images, start = 0, title = '') {
    if (!images || !images.length || !lb.el) return;
    lb.images = images;
    lb.title = title;
    lb.lastFocus = document.activeElement;
    $('#lightbox-title').textContent = title;
    $('#lightbox-thumbs').innerHTML = images.length > 1
      ? images.map((src, k) => `<button type="button" data-i="${k}" aria-label="Capture ${k + 1}"><img src="${esc(src)}" alt=""${imgDimsAttrs(src)} data-fallback-title="${esc(title)}" loading="lazy" decoding="async"></button>`).join('')
      : '';
    const single = images.length < 2;
    $('#lightbox-prev').hidden = single;
    $('#lightbox-next').hidden = single;
    lbGo(start);
    lb.el.classList.add('is-open');
    lb.el.setAttribute('aria-hidden', 'false');
    lockScroll(true);
    setTimeout(() => $('#lightbox-close').focus({ preventScroll: true }), 60);
  }

  function lbGo(k) {
    const n = lb.images.length;
    if (!n) return;
    lb.index = (k + n) % n;
    const img = $('#lightbox-img');
    const src = lb.images[lb.index];
    clearImgFallback(img);
    img.dataset.fallbackTitle = lb.title || '';
    applyImgDims(img, src);
    img.style.opacity = '0';
    img.onload = () => { img.style.opacity = '1'; };
    img.src = src;
    img.alt = `${lb.title} — capture ${lb.index + 1}`;
    $('#lightbox-counter').textContent = `${pad(lb.index + 1)} / ${pad(n)}`;
    $$('#lightbox-thumbs button').forEach((b, j) => {
      const active = j === lb.index;
      b.classList.toggle('is-active', active);
      if (active) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
  }

  function closeLightbox() {
    if (!lb.el?.classList.contains('is-open')) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    lb.el.classList.remove('is-open');
    lb.el.setAttribute('aria-hidden', 'true');
    lockScroll(false);
    if (drawer.project && drawer.el.classList.contains('is-open')) setGallery(lb.index);
    lb.lastFocus?.focus?.({ preventScroll: true });
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) lb.el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  }

  /* ==========================================================================
     CLAVIER (Échap, flèches, F, piège du focus)
     ========================================================================== */
  function trapFocus(e, container) {
    const focusables = $$('a[href], button:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"])', container)
      .filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function initKeyboard() {
    document.addEventListener('keydown', (e) => {
      const lbOpen = lb.el?.classList.contains('is-open');
      const drOpen = drawer.el?.classList.contains('is-open');

      if (lbOpen) {
        if (e.key === 'Escape') closeLightbox();
        else if (e.key === 'ArrowLeft') lbGo(lb.index - 1);
        else if (e.key === 'ArrowRight') lbGo(lb.index + 1);
        else if (e.key.toLowerCase() === 'f') toggleFullscreen();
        else if (e.key === 'Tab') trapFocus(e, lb.el);
      } else if (drOpen) {
        if (e.key === 'Escape') closeDrawer();
        else if (e.key === 'ArrowLeft') setGallery(drawer.index - 1);
        else if (e.key === 'ArrowRight') setGallery(drawer.index + 1);
        else if (e.key === 'Tab') trapFocus(e, drawer.el);
      } else if (e.key === 'Escape' && $('#mobile-menu')?.classList.contains('is-open')) {
        $('#menu-toggle')?.click();
      }
    });
  }

  /* ==========================================================================
     CONTACT
     ========================================================================== */
  let toastTimer = null;
  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2600);
  }

  function getProfileEmail() {
    if (typeof PROFILE_DATA === 'undefined') return '';
    if (Array.isArray(PROFILE_DATA.emailParts) && PROFILE_DATA.emailParts.length === 2) {
      return `${PROFILE_DATA.emailParts[0]}@${PROFILE_DATA.emailParts[1]}`;
    }
    return PROFILE_DATA.email || '';
  }

  function initContact() {
    const email = getProfileEmail();
    if (!email) return;

    $$('[data-email-link]').forEach((a) => {
      a.setAttribute('href', `mailto:${email}`);
      if (a.hasAttribute('data-email-display')) a.textContent = email;
    });

    const btn = $('#copy-email');
    if (!btn) return;
    const textEl = btn.querySelector('[data-email-text]') || btn.querySelector('span');
    if (textEl) textEl.textContent = email;
    btn.setAttribute('aria-label', `Copier l'adresse email ${email}`);

    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(email);
        toast('Adresse copiée — à bientôt !');
      } catch {
        window.location.href = `mailto:${email}`;
      }
    });
  }

  /* ==========================================================================
     EFFET MAGNÉTIQUE
     ========================================================================== */
  function initMagnetic() {
    if (!finePointer || reduceMotion || !hasGSAP) return;
    $$('[data-magnetic]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.2);
        yTo((e.clientY - r.top - r.height / 2) * 0.3);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ==========================================================================
     DÉCOUPAGE DE TEXTE
     ========================================================================== */
  function splitWords(el) {
    if (!el.dataset.splitDone) {
      const walk = (node) => {
        Array.from(node.childNodes).forEach((child) => {
          if (child.nodeType === Node.TEXT_NODE) {
            const frag = document.createDocumentFragment();
            child.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) {
                frag.appendChild(document.createTextNode(' '));
              } else {
                const w = document.createElement('span');
                const inner = document.createElement('span');
                w.className = 'w';
                inner.textContent = part;
                w.appendChild(inner);
                frag.appendChild(w);
              }
            });
            child.replaceWith(frag);
          } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
            walk(child);
          }
        });
      };
      walk(el);
      el.dataset.splitDone = '1';
    }
    return $$('.w > span', el);
  }

  function splitChars(el) {
    const target = el.querySelector('em') || el;
    const text = target.textContent;
    target.textContent = '';
    Array.from(text).forEach((ch) => {
      const s = document.createElement('span');
      s.className = 'char';
      s.textContent = ch;
      target.appendChild(s);
    });
    return $$('.char', target);
  }

  /* ==========================================================================
     ANIMATIONS (GSAP + ScrollTrigger)
     ========================================================================== */
  function initAnimations() {
    if (!hasGSAP) return;

    gsap.registerPlugin(ScrollTrigger);

    // --- Hero : apparition après le préchargement + sortie au scroll ---
    if (!reduceMotion) {
      const chars = $$('[data-chars]').flatMap(splitChars);
      const fades = $$('.hero [data-fade]');
      gsap.set(chars, { yPercent: 115 });
      gsap.set(fades, { autoAlpha: 0, y: 24 });
      window.addEventListener('app:ready', () => {
        gsap.timeline({ defaults: { ease: 'expo.out' } })
          .to(chars, { yPercent: 0, duration: 1.5, stagger: 0.05 })
          .to(fades, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08 }, 0.45);
      }, { once: true });

      gsap.to('.hero-title', {
        yPercent: -18,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    if (reduceMotion) {
      $$('[data-split], [data-words]').forEach(splitWords);
      return;
    }

    // --- Titres : révélation mot par mot ---
    $$('[data-split]').forEach((el) => {
      const words = splitWords(el);
      gsap.from(words, {
        yPercent: 115,
        duration: 1.3,
        stagger: 0.05,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 84%' }
      });
    });

    // --- Projets : apparition en cascade ---
    if ($('.project-card')) {
      gsap.set('.project-card', { y: 40, autoAlpha: 0 });
      ScrollTrigger.batch('.project-card', {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { y: 0, autoAlpha: 1, duration: 1.0, stagger: 0.08, ease: 'expo.out', overwrite: true })
      });
    }

    // --- Manifeste : mots qui s'allument du rose doux vers l'encre + suivi du lotus ---
    const manifesto = $('[data-words]');
    const manifestoSection = $('#apropos');
    const progressBar = $('#manifesto-progress-bar');
    if (manifestoSection) {
      window.__manifestoProgress = 0;
      ScrollTrigger.create({
        trigger: manifestoSection,
        start: 'top 85%',
        end: 'bottom 25%',
        scrub: true,
        onUpdate: (self) => {
          window.__manifestoProgress = self.progress;
          if (progressBar) progressBar.style.transform = `scaleX(${self.progress})`;
        }
      });
    }
    if (manifesto) {
      gsap.fromTo(splitWords(manifesto), { opacity: 0.42, color: '#8f6078' }, {
        opacity: 1,
        color: '#0c1220',
        stagger: 0.1,
        ease: 'none',
        scrollTrigger: {
          trigger: manifesto,
          start: 'top 80%',
          end: 'bottom 45%',
          scrub: true
        }
      });
    }

    // --- Compteurs ---
    $$('[data-count]').forEach((el) => {
      const end = Number(el.dataset.count) || 0;
      const o = { v: 0 };
      gsap.to(o, {
        v: end,
        duration: 1.8,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        onUpdate: () => { el.textContent = pad(Math.round(o.v)); }
      });
    });

    // --- Apparitions en cascade ---
    ['.stat', '.skill-row', '.tl-item', '.contact-links li'].forEach((sel) => {
      if (!$(sel)) return;
      gsap.set(sel, { y: 36, autoAlpha: 0 });
      ScrollTrigger.batch(sel, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { y: 0, autoAlpha: 1, duration: 1.1, stagger: 0.07, ease: 'expo.out', overwrite: true })
      });
    });

    // --- Ligne de la timeline (suivi fluide + jalons illuminés) ---
    $$('.timeline-wrap').forEach((wrap) => {
      const bar = $('.timeline-progress', wrap);
      const items = $$('.tl-item', wrap);
      if (!bar) return;

      gsap.fromTo(bar, { scaleY: 0 }, {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: wrap,
          start: 'top 62%',
          end: 'bottom 24%',
          scrub: 0.75,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const h = Math.max(1, wrap.offsetHeight);
            const reachedPx = self.progress * h;
            items.forEach((item) => {
              const reached = self.progress > 0.01 && item.offsetTop <= reachedPx + 6;
              item.classList.toggle('is-reached', reached);
            });
          }
        }
      });
    });

    // --- Email & grand nom du pied de page ---
    gsap.from('.email-btn', {
      y: 50, autoAlpha: 0, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: '.email-btn', start: 'top 90%' }
    });
    gsap.from('.footer-big span', {
      yPercent: 100,
      ease: 'none',
      scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true }
    });
  }

  /* ==========================================================================
     PRÉCHARGEMENT
     ========================================================================== */
  function revealPage() {
    if (window.__appReadyFired) return;
    window.__appReadyFired = true;
    window.dispatchEvent(new Event('app:ready'));
  }

  function unlockScroll() {
    document.body.classList.remove('is-loading');
    if (hasGSAP) {
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }
  }

  function announceReady() {
    revealPage();
    unlockScroll();
  }

  function runPreloader() {
    const pre = $('#preloader');
    if (!pre || reduceMotion || !hasGSAP) {
      pre?.remove();
      announceReady();
      return;
    }

    const countEl = $('#preloader-count');
    const barEl = $('#preloader-bar');
    const fontsReady = Promise.race([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((r) => setTimeout(r, 2500))
    ]);
    const counter = { v: 0 };
    // État partagé avec preloader-3d.js (traversée des nuages pilotée par GSAP)
    const flight = (window.__preloaderFlight = { v: 0, started: false });
    window.__preloaderProgress = 0;
    const hasWebGL = (() => {
      try {
        const c = document.createElement('canvas');
        return !!(c.getContext('webgl2') || c.getContext('webgl'));
      } catch {
        return false;
      }
    })();
    if (!hasWebGL) pre.classList.add('preloader--fallback');

    const glReady = !hasWebGL
      ? Promise.resolve()
      : new Promise((resolve) => {
          if (typeof window.__preloader3dReady === 'boolean') return resolve();
          window.addEventListener('preloader:3d', () => resolve(), { once: true });
          setTimeout(resolve, 2400);
        });

    gsap.to(counter, {
      v: 100,
      duration: 1.45,
      ease: 'power2.inOut',
      onUpdate: () => {
        window.__preloaderProgress = counter.v / 100;
        if (countEl) countEl.textContent = `${pad(Math.round(counter.v))}%`;
        if (barEl) barEl.style.width = `${counter.v}%`;
      },
      onComplete: () => {
        Promise.all([fontsReady, glReady]).then(() => {
          flight.started = true;
          const tl = gsap.timeline({
            onComplete: () => {
              pre.remove();
              unlockScroll();
            }
          })
            .to('.preloader-center', { y: -14, scale: 1.04, autoAlpha: 0, duration: 0.6, ease: 'power3.out' }, 0);

          if (pre.classList.contains('preloader--3d')) {
            gsap.set('#preloader-canvas', { transition: 'none' });
            tl.to(flight, { v: 1, duration: 1.9, ease: 'power2.inOut' }, 0.05)
              .to('.preloader-sky', { opacity: 0, duration: 0.9, ease: 'sine.inOut' }, 1.05)
              .add(() => {
                pre.style.pointerEvents = 'none';
                revealPage();
              }, 1.25)
              .to('#preloader-canvas', { opacity: 0, duration: 1.0, ease: 'sine.inOut' }, 1.25);
          } else {
            if (pre.classList.contains('preloader--fallback')) {
              gsap.set('.preloader-cloud', { transition: 'none' });
              tl.to('.preloader-cloud--left', { xPercent: -65, scale: 1.24, opacity: 0, duration: 1.35, ease: 'power2.inOut' }, 0.05)
                .to('.preloader-cloud--right', { xPercent: 65, scale: 1.24, opacity: 0, duration: 1.35, ease: 'power2.inOut' }, 0.05)
                .to('.preloader-cloud--bottom', { yPercent: 55, scale: 1.16, opacity: 0, duration: 1.3, ease: 'power2.inOut' }, 0.08);
            }
            tl.to('.preloader-sky', { opacity: 0, duration: 1.1, ease: 'sine.inOut' }, 0.3)
              .add(() => {
                pre.style.pointerEvents = 'none';
                revealPage();
              }, 0.45);
          }
        });
      }
    });
  }

  /* ==========================================================================
     INITIALISATION
     ========================================================================== */
  function init() {
    initImageFallbacks();
    initCvLinks();
    if (hasData) {
      renderStats();
      renderProjects();
      initProjectFilters();
      renderSkills();
      renderTimeline();
    }
    initLenis();
    initNav();
    initDrawer();
    initLightbox();
    initKeyboard();
    initContact();
    initMagnetic();
    initAnimations();
    runPreloader();
    window.__appReady = true;

    if (hasGSAP) {
      const refresh = () => ScrollTrigger.refresh();
      document.fonts?.ready.then(refresh);
      window.addEventListener('load', refresh, { once: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
