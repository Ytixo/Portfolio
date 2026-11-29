/**
 * ==============================================================================
 * PORTFOLIO — NOAH BERTRAND : rendu des données, interactions et animations
 * Dépendances locales (optionnelles) : GSAP + ScrollTrigger, Lenis.
 * Le site reste entièrement utilisable si elles ne se chargent pas.
 * ==============================================================================
 */
(() => {
  'use strict';

  const NB = (window.NB = window.NB || {});

  /* ---------- Utilitaires ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);
  const pad = (n) => String(n).padStart(2, '0');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isTouchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const hasData = typeof PROJECTS_DATA !== 'undefined' && Array.isArray(PROJECTS_DATA);
  const ORIGINAL_TITLE = document.title;

  let lenis = null;

  /* ==========================================================================
     HYDRATATION DU CONTENU STATIQUE (index.html)
     ========================================================================== */
  function hydrateContent() {
    const cards = $$('.project-card[data-project]');
    $$('[data-projects-total]').forEach((e) => { e.textContent = pad(cards.length); });

    if (hasData) {
      const dataById = new Map(PROJECTS_DATA.map((p) => [p.id, p]));
      const domIds = new Set(cards.map((c) => c.dataset.project));
      domIds.forEach((id) => {
        if (!dataById.has(id)) {
          console.warn('[Portfolio] Carte HTML sans fiche dans projects-data.js :', id);
        }
      });
      dataById.forEach((_, id) => {
        if (!domIds.has(id)) {
          console.warn('[Portfolio] Fiche dans projects-data.js sans carte HTML :', id);
        }
      });

      cards.forEach((card) => {
        const id = card.dataset.project;
        const p = dataById.get(id);
        if (!p) return;
        const imgs = Array.isArray(p.images) ? p.images : [];
        const countEl = card.querySelector('.project-count');
        if (countEl) {
          if (imgs.length > 1) {
            countEl.textContent = `${imgs.length} captures`;
            countEl.hidden = false;
          } else {
            countEl.hidden = true;
          }
        } else if (imgs.length > 1) {
          const stage = card.querySelector('.project-stage');
          if (stage) {
            const badge = document.createElement('span');
            badge.className = 'project-count mono';
            badge.textContent = `${imgs.length} captures`;
            stage.appendChild(badge);
          }
        }

        const coverImg = card.querySelector('.project-window-screen img');
        const coverSrc = coverImg?.getAttribute('src') || '';
        if (imgs[0] && coverSrc && coverSrc !== imgs[0]) {
          console.warn('[Portfolio] Couverture de carte différente de images[0] :', id, coverSrc, '!=', imgs[0]);
        }
      });
    }

    const marquee = $('#marquee-track');
    if (marquee && !reduceMotion && marquee.children.length > 0 && !marquee.dataset.duped) {
      marquee.innerHTML += marquee.innerHTML;
      marquee.dataset.duped = '1';
    }
  }

  function getImageDims(src) {
    return typeof IMAGE_DIMENSIONS !== 'undefined' ? IMAGE_DIMENSIONS[src] : null;
  }

  function imgDimsAttrs(src) {
    const d = getImageDims(src);
    return d ? ` width="${d[0]}" height="${d[1]}"` : '';
  }

  function applyImgDims(img, src) {
    const d = getImageDims(src);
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
    window.SiteCommon?.hydrateCvLinks();
  }

  function initProjectFilters() {
    const bar = $('#projects-filters');
    const grid = $('#projects-grid');
    if (!bar || !grid) return;

    const cards = $$('.project-card', grid);
    const groups = [
      { id: 'all', label: 'Tous', match: () => true },
      { id: 'logiciel', label: 'Logiciel & IA', match: (c) => c === 'logiciel' },
      { id: 'infra', label: 'Système & réseau', match: (c) => c === 'systeme' || c === 'reseau' },
      { id: 'academique', label: 'Académique', match: (c) => c === 'academique' }
    ];

    const statusEl = $('#projects-filter-status');

    bar.innerHTML = groups.map((g, idx) => {
      const n = cards.filter((card) => g.match(card.dataset.category)).length;
      return `<button class="filter-pill${idx === 0 ? ' is-active' : ''}" type="button" aria-pressed="${idx === 0}" data-filter="${g.id}">${esc(g.label)} <span class="filter-count">${pad(n)}</span></button>`;
    }).join('');

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      const id = btn.dataset.filter;
      const group = groups.find((g) => g.id === id) || groups[0];

      $$('.filter-pill', bar).forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      const shown = [];
      cards.forEach((card) => {
        const visible = group.match(card.dataset.category);
        card.hidden = !visible;
        const idx = Number(card.dataset.index);
        card.classList.toggle('project-card--featured', visible && id === 'all' && idx < 2 && card.dataset.featured === '1');
        if (visible) shown.push(card);
      });

      if (statusEl) {
        statusEl.textContent = `${shown.length} projet${shown.length > 1 ? 's' : ''} affiché${shown.length > 1 ? 's' : ''} (${group.label}).`;
      }

      if (hasGSAP && !reduceMotion && shown.length) {
        gsap.fromTo(shown, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.06, ease: 'expo.out', overwrite: true });
      }
      if (hasGSAP) ScrollTrigger.refresh();
    });
  }

  /* ==========================================================================
     DÉFILEMENT FLUIDE & VERROUILLAGE
     ========================================================================== */
  function initLenis() {
    if (reduceMotion || isTouchOnly || typeof window.Lenis === 'undefined') return;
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

  function getHeaderHeight() {
    return window.SiteCommon ? window.SiteCommon.getHeaderHeight() : Math.round($('#site-header')?.getBoundingClientRect().height || 76);
  }

  function getScrollAnchor(target) {
    if (!target || target.id === 'accueil') return target;
    return target.querySelector('.projects-head, .section-head, .container') || target;
  }

  let jumpTimer = null;
  function scrollToTarget(target) {
    const anchor = getScrollAnchor(target);
    const offsetPx = target.id === 'accueil' ? 0 : getHeaderHeight() + 16;
    const skippingManifesto = target && target.id !== 'apropos';
    const finishJump = () => {
      clearTimeout(jumpTimer);
      jumpTimer = null;
      if (!NB.anchorJumping) return;
      NB.anchorJumping = false;
      document.documentElement.classList.remove('is-jumping');
      window.dispatchEvent(new Event('anchor:done'));
    };

    if (skippingManifesto) {
      clearTimeout(jumpTimer);
      NB.anchorJumping = true;
      document.documentElement.classList.add('is-jumping');
    }

    if (lenis) {
      lenis.scrollTo(anchor, {
        offset: -offsetPx,
        duration: 1.35,
        onComplete: finishJump
      });
      if (skippingManifesto) jumpTimer = setTimeout(finishJump, 1500);
    } else {
      const top = Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - offsetPx);
      window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
      if (skippingManifesto) jumpTimer = setTimeout(finishJump, reduceMotion ? 60 : 800);
    }
  }

  /* ==========================================================================
     ÉTAT INERT CENTRALISÉ (menu mobile, panneau projet, visionneuse)
     ========================================================================== */
  function syncInertState() {
    const header = $('#site-header');
    const mainEl = $('#main');
    const footerEl = $('#site-footer');
    const menu = $('#mobile-menu');
    const lbOpen = Boolean(lb.el?.classList.contains('is-open'));
    const drOpen = Boolean(drawer.el?.classList.contains('is-open'));
    const menuOpen = Boolean(menu?.classList.contains('is-open'));

    if (lbOpen) {
      if (lb.el) lb.el.inert = false;
      if (drawer.el) drawer.el.inert = true;
      if (header) header.inert = true;
      if (mainEl) mainEl.inert = true;
      if (footerEl) footerEl.inert = true;
      if (menu) menu.inert = true;
    } else if (drOpen) {
      if (lb.el) lb.el.inert = true;
      if (drawer.el) drawer.el.inert = false;
      if (header) header.inert = true;
      if (mainEl) mainEl.inert = true;
      if (footerEl) footerEl.inert = true;
      if (menu) menu.inert = true;
    } else if (menuOpen) {
      if (lb.el) lb.el.inert = true;
      if (drawer.el) drawer.el.inert = true;
      if (header) header.inert = false;
      if (mainEl) mainEl.inert = true;
      if (footerEl) footerEl.inert = true;
      if (menu) menu.inert = false;
    } else {
      if (lb.el) lb.el.inert = true;
      if (drawer.el) drawer.el.inert = true;
      if (header) header.inert = false;
      if (mainEl) mainEl.inert = false;
      if (footerEl) footerEl.inert = false;
      if (menu) menu.inert = true;
    }
  }

  /* ==========================================================================
     NAVIGATION
     ========================================================================== */
  let closeMobileMenu = () => {};

  function initNav() {
    window.SiteCommon?.bindHeaderHeightSync();
    const menuCtrl = window.SiteCommon?.initMobileMenu({
      manageInert: false,
      bindKeyboard: false,
      onToggle: (open) => {
        lockScroll(open);
        syncInertState();
      }
    });
    if (menuCtrl) closeMobileMenu = menuCtrl.closeMenu;

    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (!id || id.length < 2 || id.startsWith('#projet-')) return;
        const target = document.getElementById(id.slice(1));
        if (!target) return;
        e.preventDefault();
        closeMobileMenu();
        scrollToTarget(target);
      });
    });
  }

  /* ==========================================================================
     PANNEAU DE DÉTAIL PROJET & LIENS DIRECTS (#projet-<id>)
     ========================================================================== */
  const drawer = { el: null, project: null, index: 0, lastFocus: null, pushedHistory: false };

  function getProjectSlugFromHash() {
    const h = window.location.hash || '';
    return h.startsWith('#projet-') ? h.slice('#projet-'.length) : null;
  }

  function findCardTrigger(id) {
    if (!id) return null;
    const card = document.getElementById(`projet-${id}`);
    return card?.querySelector('a.project-cta[data-project]') || null;
  }

  function cleanProjectHash() {
    if (window.location.hash.startsWith('#projet-')) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  function initDrawer() {
    drawer.el = $('#project-drawer');
    if (!drawer.el) return;
    drawer.el.inert = true;

    document.addEventListener('click', (e) => {
      const opener = e.target.closest('a[data-project]');
      if (opener) {
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        const id = opener.dataset.project;
        const trigger = opener.matches('.project-cta') ? opener : (findCardTrigger(id) || opener);
        openDrawer(id, { trigger, pushHistory: true });
        return;
      }
      if (e.target.closest('[data-close]')) closeDrawer();
    });

    $('#gallery-main').addEventListener('click', () => {
      if (drawer.project) openLightbox(drawer.project.images, drawer.index, drawer.project.title, $('#gallery-main'));
    });
    $('#gallery-thumbs').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]');
      if (b) setGallery(Number(b.dataset.i));
    });

    window.addEventListener('popstate', () => {
      const slug = getProjectSlugFromHash();
      if (slug) {
        const found = hasData && PROJECTS_DATA.some((x) => x.id === slug);
        if (found) {
          drawer.pushedHistory = Boolean(window.history.state?.projectId);
          openDrawer(slug, { pushHistory: false });
        } else {
          closeDrawerInternal();
          cleanProjectHash();
        }
      } else {
        drawer.pushedHistory = false;
        closeDrawerInternal();
      }
    });
  }

  function initProjectHash() {
    const slug = getProjectSlugFromHash();
    if (!slug) return;
    const exists = hasData && PROJECTS_DATA.some((x) => x.id === slug);
    if (!exists) {
      cleanProjectHash();
      return;
    }
    const openNow = () => openDrawer(slug, { trigger: findCardTrigger(slug), pushHistory: false });
    if (NB.appReadyFired) openNow();
    else window.addEventListener('app:ready', openNow, { once: true });
  }

  function openDrawer(id, { trigger = null, pushHistory = false } = {}) {
    if (!hasData || !drawer.el) return false;
    const i = PROJECTS_DATA.findIndex((x) => x.id === id);
    if (i < 0) return false;
    const p = PROJECTS_DATA[i];
    const wasOpen = drawer.el.classList.contains('is-open');
    drawer.project = p;
    if (!wasOpen) {
      drawer.lastFocus = trigger || findCardTrigger(id) || document.activeElement;
    } else if (trigger) {
      drawer.lastFocus = trigger;
    }

    const cards = $$('.project-card[data-project]');
    const cardPos = cards.findIndex((c) => c.dataset.project === id);
    const displayIndex = cardPos >= 0 ? cardPos + 1 : i + 1;
    const displayTotal = cards.length > 0 ? cards.length : PROJECTS_DATA.length;

    $('#drawer-index').textContent = `(${pad(displayIndex)} / ${pad(displayTotal)})`;
    $('#drawer-category').textContent = p.categoryLabel || '';
    $('#drawer-title').textContent = p.title;
    $('#drawer-subtitle').textContent = p.subtitle || '';

    const meta = [['Année', p.year], ['Contexte', p.badge], ['Catégorie', p.categoryLabel]].filter((m) => m[1]);
    $('#drawer-meta').innerHTML = meta.map(([k, v]) => `<div><dt class="mono">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('#drawer-desc').textContent = p.description || '';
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

    document.title = `${p.title} — ${ORIGINAL_TITLE}`;

    if (pushHistory) {
      const nextHash = `#projet-${id}`;
      if (window.location.hash !== nextHash) {
        history.pushState({ projectId: id }, '', nextHash);
        drawer.pushedHistory = true;
      }
    }

    $('.drawer-scroll', drawer.el).scrollTop = 0;
    if (!wasOpen) {
      drawer.el.classList.add('is-open');
      lockScroll(true);
      syncInertState();
    }
    setTimeout(() => $('.drawer-close', drawer.el).focus({ preventScroll: true }), 60);
    return true;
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

  function closeDrawerInternal() {
    if (!drawer.el?.classList.contains('is-open')) return;
    const prevId = drawer.project?.id;
    drawer.el.classList.remove('is-open');
    document.title = ORIGINAL_TITLE;
    lockScroll(false);
    syncInertState();
    const focusTarget = (drawer.lastFocus && document.contains(drawer.lastFocus) && drawer.lastFocus.tabIndex >= 0 && drawer.lastFocus.getAttribute('aria-hidden') !== 'true')
      ? drawer.lastFocus
      : findCardTrigger(prevId);
    focusTarget?.focus?.({ preventScroll: true });
    drawer.lastFocus = null;
  }

  function closeDrawer() {
    if (!drawer.el?.classList.contains('is-open')) return;
    if (drawer.pushedHistory && window.location.hash.startsWith('#projet-')) {
      drawer.pushedHistory = false;
      history.back();
      return;
    }
    cleanProjectHash();
    closeDrawerInternal();
  }

  /* ==========================================================================
     VISIONNEUSE PLEIN ÉCRAN
     ========================================================================== */
  const lb = { el: null, images: [], index: 0, title: '', lastFocus: null, touchX: 0 };

  function initLightbox() {
    lb.el = $('#lightbox');
    if (!lb.el) return;
    lb.el.inert = true;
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
      const icon = $('#lightbox-fs span[aria-hidden="true"]');
      if (icon) icon.textContent = document.fullscreenElement ? '⤡' : '⤢';
    });
  }

  function openLightbox(images, start = 0, title = '', trigger = null) {
    if (!images || !images.length || !lb.el) return;
    lb.images = images;
    lb.title = title;
    lb.lastFocus = trigger || document.activeElement;
    $('#lightbox-title').textContent = title;
    $('#lightbox-thumbs').innerHTML = images.length > 1
      ? images.map((src, k) => `<button type="button" data-i="${k}" aria-label="Capture ${k + 1}"><img src="${esc(src)}" alt=""${imgDimsAttrs(src)} data-fallback-title="${esc(title)}" loading="lazy" decoding="async"></button>`).join('')
      : '';
    const single = images.length < 2;
    $('#lightbox-prev').hidden = single;
    $('#lightbox-next').hidden = single;
    lbGo(start);
    lb.el.classList.add('is-open');
    lockScroll(true);
    syncInertState();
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
    lockScroll(false);
    syncInertState();
    if (drawer.project && drawer.el.classList.contains('is-open')) setGallery(lb.index);
    const target = (lb.lastFocus && document.contains(lb.lastFocus))
      ? lb.lastFocus
      : $('#gallery-main');
    target?.focus?.({ preventScroll: true });
    lb.lastFocus = null;
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) lb.el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  }

  /* ==========================================================================
     CLAVIER (Échap, flèches, F, piège du focus)
     ========================================================================== */
  function trapFocus(e, container) {
    const roots = Array.isArray(container) ? container : [container];
    const sel = 'a[href], button:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"])';
    const focusables = [];
    roots.forEach((root) => {
      if (!root) return;
      if (root.matches?.(sel) && root.offsetParent !== null) {
        focusables.push(root);
      }
      $$(sel, root).forEach((el) => {
        if (el.offsetParent !== null) focusables.push(el);
      });
    });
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
      const menu = $('#mobile-menu');
      const menuOpen = menu?.classList.contains('is-open');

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
      } else if (menuOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeMobileMenu({ restoreFocus: true });
        } else if (e.key === 'Tab') {
          trapFocus(e, [$('#menu-toggle'), menu]);
        }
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

  function initContact() {
    const email = window.SiteCommon ? window.SiteCommon.hydrateEmailLinks() : '';
    if (!email) return;

    const btn = $('#copy-email');
    if (!btn) return;
    const textEl = btn.querySelector('[data-email-text]') || btn.querySelector('span');
    if (textEl) textEl.textContent = email;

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
      const fullText = el.textContent.replace(/\s+/g, ' ').trim();
      const visual = document.createElement('span');
      visual.setAttribute('aria-hidden', 'true');
      while (el.firstChild) visual.appendChild(el.firstChild);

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
      walk(visual);

      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = fullText;
      el.appendChild(sr);
      el.appendChild(visual);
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
      const skipIntro = shouldSkipPreloader() || !$('#preloader');
      const heroTitle = $('.hero-title');
      if (heroTitle && !heroTitle.dataset.charsPrepared) {
        const fullText = heroTitle.textContent.replace(/\s+/g, ' ').trim();
        $$('.line', heroTitle).forEach((line) => line.setAttribute('aria-hidden', 'true'));
        const sr = document.createElement('span');
        sr.className = 'sr-only';
        sr.textContent = fullText;
        heroTitle.prepend(sr);
        heroTitle.dataset.charsPrepared = '1';
      }
      if (!skipIntro) {
        const chars = $$('[data-chars]').flatMap(splitChars);
        const fades = $$('.hero [data-fade]');
        let heroTl = null;
        const snapHeroFinal = () => {
          if (heroTl) {
            heroTl.kill();
            heroTl = null;
          }
          gsap.killTweensOf([chars, fades]);
          gsap.set(chars, { yPercent: 0 });
          gsap.set(fades, { autoAlpha: 1, y: 0 });
        };
        gsap.set(chars, { yPercent: 115 });
        gsap.set(fades, { autoAlpha: 0, y: 24 });
        window.addEventListener('app:ready', (ev) => {
          if (ev.detail && ev.detail.instant) {
            snapHeroFinal();
            return;
          }
          heroTl = gsap.timeline({ defaults: { ease: 'expo.out' } })
            .to(chars, { yPercent: 0, duration: 1.5, stagger: 0.05 })
            .to(fades, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08 }, 0.45);
        }, { once: true });
        window.addEventListener('preloader:skip', snapHeroFinal, { once: true });
      }

      gsap.to('.hero-title', {
        yPercent: -18,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    if (reduceMotion) {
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
      NB.manifestoProgress = 0;
      ScrollTrigger.create({
        trigger: manifestoSection,
        start: 'top 85%',
        end: 'bottom 25%',
        scrub: true,
        onUpdate: (self) => {
          NB.manifestoProgress = self.progress;
          if (progressBar) progressBar.style.transform = `scaleX(${self.progress})`;
          window.dispatchEvent(new CustomEvent('manifesto:progress', { detail: self.progress }));
        }
      });
    }
    if (manifesto) {
      gsap.fromTo(splitWords(manifesto), { opacity: 0.82, color: '#73445e' }, {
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
     PRÉCHARGEMENT & SCÈNES 3D DYNAMIQUES
     ========================================================================== */
  const INTRO_SEEN_KEY = 'portfolio_intro_seen';

  function hasSeenIntro() {
    try {
      return window.sessionStorage.getItem(INTRO_SEEN_KEY) === '1';
    } catch {
      return false;
    }
  }

  function markIntroSeen() {
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      /* sessionStorage indisponible */
    }
  }

  function shouldSkipPreloader() {
    const docEl = document.documentElement;
    return Boolean(
      docEl.classList.contains('skip-preloader') ||
      docEl.classList.contains('reveal-all') ||
      (window.location.hash && window.location.hash.length > 1) ||
      hasSeenIntro() ||
      reduceMotion ||
      !hasGSAP
    );
  }

  function revealPage(instant = false, fromSkip = false) {
    if (NB.appReadyFired) return;
    NB.appReadyFired = true;
    window.dispatchEvent(new CustomEvent('app:ready', { detail: { instant, fromSkip } }));
  }

  function unlockScroll() {
    document.body.classList.remove('is-loading');
    if (lenis && locks === 0) lenis.start();
    if (hasGSAP) {
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }
  }

  function notifyPreloaderDone(instant = false) {
    if (NB.preloaderDone) return;
    NB.preloaderDone = true;
    window.dispatchEvent(new CustomEvent('preloader:done', { detail: { instant } }));
  }

  function announceReady(instant = false, fromSkip = false) {
    revealPage(instant, fromSkip);
    unlockScroll();
    notifyPreloaderDone(instant);
  }

  const nextFrame = () =>
    typeof window.nextFrame === 'function'
      ? window.nextFrame()
      : new Promise((resolve) => setTimeout(resolve, 16));

  function runPreloader() {
    const pre = $('#preloader');
    if (!pre || shouldSkipPreloader()) {
      NB.introSkippedAuto = true;
      NB.introSkippedByUser = false;
      pre?.remove();
      announceReady(true, false);
      return;
    }
    NB.introSkippedAuto = false;
    NB.introSkippedByUser = false;

    const countEl = $('#preloader-count');
    const barEl = $('#preloader-bar');
    const counter = { v: 0 };
    // État partagé avec preloader-3d.js (traversée des nuages pilotée par GSAP)
    const flight = (NB.preloaderFlight = { v: 0, started: false });
    NB.preloaderProgress = 0;

    const useWebGL = typeof window.hasWebGL === 'function' ? window.hasWebGL() : false;
    const use3DPreloader = useWebGL;
    const hasHero = useWebGL && Boolean($('#hero-canvas'));
    const hasLotus = useWebGL && Boolean($('#apropos') && $('#lotus-canvas'));

    if (!use3DPreloader) {
      pre.classList.add('preloader--fallback');
    } else {
      import('./preloader-3d.js').catch((err) => {
        console.error('[Portfolio] Échec du chargement de preloader-3d.js (Three.js / importmap) :', err);
        pre.classList.add('preloader--fallback');
        NB.preloader3dReady = false;
        window.dispatchEvent(new Event('preloader:3d'));
      });
    }

    const state = {
      fonts: false,
      pre3d: !use3DPreloader,
      hero: !hasHero,
      lotus: !hasLotus
    };
    const isAllReady = () => state.fonts && state.pre3d && state.hero && state.lotus;

    Promise.race([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise((r) => setTimeout(r, 2500))
    ]).then(() => {
      state.fonts = true;
    });

    const onPreloader3d = () => { state.pre3d = true; };
    const onHeroReady = () => { state.hero = true; };
    const onLotusReady = () => { state.lotus = true; };

    let glFallbackTimer = null;
    if (use3DPreloader) {
      if (typeof NB.preloader3dReady === 'boolean') state.pre3d = true;
      else {
        window.addEventListener('preloader:3d', onPreloader3d, { once: true });
        glFallbackTimer = setTimeout(onPreloader3d, 2400);
      }
    }
    if (hasHero) {
      if (typeof NB.hero3dReady === 'boolean') state.hero = true;
      else window.addEventListener('hero:3d-ready', onHeroReady, { once: true });
    }
    if (hasLotus) {
      if (typeof NB.lotus3dReady === 'boolean') state.lotus = true;
      else window.addEventListener('lotus:3d-ready', onLotusReady, { once: true });
    }

    let finished = false;
    let exitStarted = false;
    let timedOut = false;
    let exitTl = null;
    let extraWaitTimer = null;
    let safetyTimer = null;
    let swallowTimer = null;

    const swallowNextClick = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      ev.stopImmediatePropagation();
      clearTimeout(swallowTimer);
      window.removeEventListener('click', swallowNextClick, true);
    };

    const cleanupSkip = () => {
      pre.removeEventListener('pointerdown', onPointerSkip);
      document.removeEventListener('keydown', onKeySkip, true);
      window.removeEventListener('preloader:3d', onPreloader3d);
      window.removeEventListener('hero:3d-ready', onHeroReady);
      window.removeEventListener('lotus:3d-ready', onLotusReady);
      clearTimeout(glFallbackTimer);
      clearTimeout(extraWaitTimer);
      clearTimeout(safetyTimer);
    };

    const finishPreloader = ({ instant = false, fromSkip = false } = {}) => {
      if (finished) return;
      finished = true;
      if (fromSkip) NB.introSkippedByUser = true;
      gsap.ticker.remove(tickCounter);
      cleanupSkip();
      markIntroSeen();
      flight.started = true;
      if (exitTl) { exitTl.kill(); exitTl = null; }
      pre.remove();
      window.dispatchEvent(new Event('preloader:stop'));
      window.dispatchEvent(new Event('preloader:dispose'));
      if (instant) window.dispatchEvent(new Event('preloader:skip'));
      revealPage(instant, fromSkip);
      unlockScroll();
      notifyPreloaderDone(instant);
    };

    const startExitFlight = () => {
      if (finished || exitStarted) return;
      exitStarted = true;
      gsap.ticker.remove(tickCounter);
      clearTimeout(extraWaitTimer);
      extraWaitTimer = null;
      clearTimeout(safetyTimer);
      safetyTimer = setTimeout(() => finishPreloader({ instant: true }), 4000);
      flight.started = true;
      window.dispatchEvent(new Event('preloader:exit'));
      exitTl = gsap.timeline({
        onComplete: () => finishPreloader({ instant: false })
      })
        .to('.preloader-center', { y: -14, scale: 1.04, autoAlpha: 0, duration: 0.6, ease: 'power3.out' }, 0);

      if (pre.classList.contains('preloader--3d')) {
        gsap.set('#preloader-canvas', { transition: 'none' });
        exitTl.to(flight, { v: 1, duration: 1.75, ease: 'power2.inOut' }, 0.05)
          .to('.preloader-sky', { opacity: 0, duration: 0.95, ease: 'sine.inOut' }, 1.0)
          .to('#preloader-canvas', { opacity: 0, duration: 1.35, ease: 'sine.inOut' }, 1.2)
          .add(() => {
            if (finished) return;
            // Couper la boucle WebGL d'intro avant de lancer le ciel du hero (zéro chevauchement GPU)
            window.dispatchEvent(new Event('preloader:stop'));
            revealPage(false);
          }, 1.65);
      } else {
        if (pre.classList.contains('preloader--fallback')) {
          gsap.set('.preloader-cloud', { transition: 'none' });
          exitTl.to('.preloader-cloud--left', { xPercent: -65, scale: 1.24, opacity: 0, duration: 1.35, ease: 'power2.inOut' }, 0.05)
            .to('.preloader-cloud--right', { xPercent: 65, scale: 1.24, opacity: 0, duration: 1.35, ease: 'power2.inOut' }, 0.05)
            .to('.preloader-cloud--bottom', { yPercent: 55, scale: 1.16, opacity: 0, duration: 1.3, ease: 'power2.inOut' }, 0.08);
        }
        exitTl.to('.preloader-sky', { opacity: 0, duration: 1.1, ease: 'sine.inOut' }, 0.3)
          .add(() => {
            if (!finished) revealPage(false);
          }, 0.45);
      }
    };

    const onPointerSkip = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      window.addEventListener('click', swallowNextClick, true);
      swallowTimer = setTimeout(() => window.removeEventListener('click', swallowNextClick, true), 500);
      finishPreloader({ instant: true, fromSkip: true });
    };

    const onKeySkip = (e) => {
      if (e.key !== 'Escape' && e.key !== 'Enter') return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      finishPreloader({ instant: true, fromSkip: true });
    };

    pre.addEventListener('pointerdown', onPointerSkip);
    document.addEventListener('keydown', onKeySkip, true);
    safetyTimer = setTimeout(() => finishPreloader({ instant: true }), 9500);

    const MIN_COUNTER_MS = 1450;
    const MAX_EXTRA_WAIT_MS = 3000;
    const startTime = performance.now();
    let lastTick = startTime;

    function tickCounter() {
      if (finished || exitStarted) return;
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTick) / 1000, 0), 0.05);
      lastTick = now;
      const elapsed = now - startTime;
      const ready = isAllReady();

      if (!ready && !timedOut && elapsed >= MIN_COUNTER_MS && !extraWaitTimer) {
        extraWaitTimer = setTimeout(() => {
          timedOut = true;
        }, MAX_EXTRA_WAIT_MS);
      }

      const canComplete = ready || timedOut;
      let targetPct;
      if (canComplete && elapsed >= MIN_COUNTER_MS) {
        targetPct = 100;
      } else if (canComplete) {
        targetPct = Math.min(99, (elapsed / MIN_COUNTER_MS) * 100);
      } else {
        const milestoneCap =
          15 +
          (state.pre3d ? 20 : 0) +
          (state.fonts ? 15 : 0) +
          (state.hero ? 20 : 0) +
          (state.lotus ? 20 : 0);
        const ceiling = Math.min(90, milestoneCap + 20);
        targetPct = Math.min(ceiling, (elapsed / MIN_COUNTER_MS) * 90);
      }

      const k = canComplete && elapsed >= MIN_COUNTER_MS ? 20 : 8;
      const nextVal = counter.v + (targetPct - counter.v) * (1 - Math.exp(-k * dt));
      counter.v = Math.max(counter.v, canComplete ? nextVal : Math.min(90, nextVal));

      NB.preloaderProgress = counter.v / 100;
      if (countEl) countEl.textContent = `${pad(Math.round(counter.v))}%`;
      if (barEl) barEl.style.width = `${counter.v}%`;

      if (canComplete && elapsed >= MIN_COUNTER_MS && counter.v >= 99.0) {
        counter.v = 100;
        NB.preloaderProgress = 1;
        if (countEl) countEl.textContent = '100%';
        if (barEl) barEl.style.width = '100%';
        startExitFlight();
      }
    }

    gsap.ticker.add(tickCounter);
  }

  function init3DScenes({ introWillPlay = false } = {}) {
    const useWebGL = typeof window.hasWebGL === 'function' ? window.hasWebGL() : false;
    const heroCanvas = $('#hero-canvas');
    const apropos = $('#apropos');
    const lotusCanvas = $('#lotus-canvas');

    if (!useWebGL) {
      document.documentElement.classList.add('no-webgl');
      if (heroCanvas) heroCanvas.style.display = 'none';
      if (lotusCanvas) lotusCanvas.style.display = 'none';
      NB.hero3dReady = false;
      NB.lotus3dReady = false;
      window.dispatchEvent(new Event('hero:3d-ready'));
      window.dispatchEvent(new Event('lotus:3d-ready'));
      return;
    }

    const waitUntilNotFlying = () => {
      if (!(NB.preloaderFlight && NB.preloaderFlight.started && !NB.preloaderDone)) {
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        window.addEventListener('preloader:done', () => resolve(), { once: true });
      });
    };

    const waitForHeroReady = () => {
      if (typeof NB.hero3dReady === 'boolean') return Promise.resolve();
      return new Promise((resolve) => {
        const done = () => {
          clearTimeout(t);
          window.removeEventListener('hero:3d-ready', done);
          resolve();
        };
        const t = setTimeout(done, 4000);
        window.addEventListener('hero:3d-ready', done, { once: true });
      });
    };

    const loadHero = async () => {
      if (!heroCanvas) return;
      await waitUntilNotFlying();
      try {
        await import('./hero-3d.js');
      } catch (err) {
        console.error('[Portfolio] Échec du chargement de hero-3d.js (Three.js / importmap) :', err);
        document.documentElement.classList.add('no-webgl');
        heroCanvas.style.display = 'none';
        NB.hero3dReady = false;
        window.dispatchEvent(new Event('hero:3d-ready'));
        return;
      }
      await waitForHeroReady();
    };

    const loadLotus = async () => {
      if (!apropos || !lotusCanvas) return;
      await waitUntilNotFlying();
      try {
        await import('./lotus-3d.js');
      } catch (err) {
        console.error('[Portfolio] Échec du chargement de lotus-3d.js (Three.js / importmap) :', err);
        lotusCanvas.style.display = 'none';
        NB.lotus3dReady = false;
        window.dispatchEvent(new Event('lotus:3d-ready'));
      }
    };

    const runStages = async () => {
      if (introWillPlay) {
        // Étape 0 : attendre le 1er rendu de l'intro (ou un passage immédiat au clic/clavier)
        if (typeof NB.preloader3dReady !== 'boolean' && !NB.preloaderDone) {
          await new Promise((resolve) => {
            const done = () => {
              clearTimeout(t);
              window.removeEventListener('preloader:3d', done);
              window.removeEventListener('preloader:skip', done);
              window.removeEventListener('preloader:done', done);
              resolve();
            };
            const t = setTimeout(done, 1200);
            window.addEventListener('preloader:3d', done, { once: true });
            window.addEventListener('preloader:skip', done, { once: true });
            window.addEventListener('preloader:done', done, { once: true });
          });
        }
        await nextFrame();
      }
      await loadHero();
      await nextFrame();
      await loadLotus();
    };

    if (introWillPlay) {
      runStages();
    } else if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => runStages(), { timeout: 120 });
    } else {
      setTimeout(() => runStages(), 0);
    }
  }

  /* ==========================================================================
     INITIALISATION
     ========================================================================== */
  function init() {
    try {
      initImageFallbacks();
      initCvLinks();
      hydrateContent();
      initProjectFilters();
      initLenis();
      initNav();
      initDrawer();
      initLightbox();
      initKeyboard();
      initContact();
      initMagnetic();
      try {
        initAnimations();
      } catch (err) {
        document.documentElement.classList.add('reveal-all');
        document.body.classList.remove('is-loading');
        console.warn('[Portfolio] Erreur lors des animations :', err);
      }
      initProjectHash();
      const introWillPlay = Boolean($('#preloader') && !shouldSkipPreloader());
      runPreloader();
      init3DScenes({ introWillPlay });
      NB.appReady = true;
      document.documentElement.classList.add('app-ready');

      if (hasGSAP) {
        const refresh = () => ScrollTrigger.refresh();
        document.fonts?.ready.then(refresh);
        window.addEventListener('load', refresh, { once: true });
      }
    } catch (err) {
      document.documentElement.classList.add('reveal-all');
      document.body.classList.remove('is-loading');
      console.warn('[Portfolio] Erreur lors de l\'initialisation :', err);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
