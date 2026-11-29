/**
 * ==============================================================================
 * UTILITAIRES PARTAGÉS DES PAGES — Email, CV, hauteur d'en-tête & menu mobile
 * Chargé par index.html, systeme.html et mentions-legales.html.
 * ==============================================================================
 */
(() => {
  'use strict';

  function getHeaderHeight() {
    return Math.round(document.getElementById('site-header')?.getBoundingClientRect().height || 76);
  }

  function syncHeaderHeightVar() {
    document.documentElement.style.setProperty('--header-h', `${getHeaderHeight()}px`);
  }

  function bindHeaderHeightSync() {
    syncHeaderHeightVar();
    if (typeof window.onViewportResize === 'function') {
      window.onViewportResize(syncHeaderHeightVar);
    } else {
      window.addEventListener('resize', syncHeaderHeightVar, { passive: true });
    }
  }

  function getProfileEmail() {
    if (typeof PROFILE_DATA === 'undefined') return '';
    if (Array.isArray(PROFILE_DATA.emailParts) && PROFILE_DATA.emailParts.length === 2) {
      return `${PROFILE_DATA.emailParts[0]}@${PROFILE_DATA.emailParts[1]}`;
    }
    return PROFILE_DATA.email || '';
  }

  function hydrateEmailLinks() {
    const email = getProfileEmail();
    if (!email) return '';
    document.querySelectorAll('[data-email-link]').forEach((a) => {
      a.setAttribute('href', `mailto:${email}`);
      if (a.hasAttribute('data-email-display')) a.textContent = email;
    });
    return email;
  }

  function hydrateCvLinks() {
    if (typeof PROFILE_DATA === 'undefined' || !PROFILE_DATA.cvPath) return;
    document.querySelectorAll('[data-cv-link]').forEach((a) => {
      a.setAttribute('href', PROFILE_DATA.cvPath);
    });
  }

  function initMobileMenu({
    manageInert = true,
    bindKeyboard = true,
    closeOnHashLinks = false,
    onToggle = null
  } = {}) {
    const menu = document.getElementById('mobile-menu');
    const toggle = document.getElementById('menu-toggle');
    const mainEl = document.getElementById('main');
    const footerEl = document.getElementById('site-footer');
    if (menu) menu.inert = true;

    const setMenu = (open, { restoreFocus = false } = {}) => {
      if (!menu || !toggle) return;
      if (menu.classList.contains('is-open') === open) return;
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Fermer' : 'Menu';
      if (manageInert) {
        menu.inert = !open;
        document.documentElement.classList.toggle('is-locked', open);
        if (mainEl) mainEl.inert = open;
        if (footerEl) footerEl.inert = open;
      }
      if (typeof onToggle === 'function') onToggle(open);
      if (open) {
        menu.querySelector('a')?.focus({ preventScroll: true });
      } else if (restoreFocus) {
        toggle.focus({ preventScroll: true });
      }
    };

    const closeMenu = (opts) => setMenu(false, opts);

    toggle?.addEventListener('click', () => {
      const willOpen = !menu.classList.contains('is-open');
      setMenu(willOpen, { restoreFocus: !willOpen });
    });

    const linkSelector = closeOnHashLinks ? 'a' : 'a:not([href^="#"])';
    menu?.querySelectorAll(linkSelector).forEach((a) => {
      a.addEventListener('click', () => setMenu(false));
    });

    if (bindKeyboard) {
      document.addEventListener('keydown', (e) => {
        if (!menu?.classList.contains('is-open')) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          setMenu(false, { restoreFocus: true });
        } else if (e.key === 'Tab') {
          const focusables = [toggle, ...Array.from(menu.querySelectorAll('a[href]'))]
            .filter((el) => el && el.offsetParent !== null);
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });
    }

    return {
      setMenu,
      closeMenu,
      isOpen: () => Boolean(menu?.classList.contains('is-open'))
    };
  }

  window.SiteCommon = {
    getHeaderHeight,
    syncHeaderHeightVar,
    bindHeaderHeightSync,
    getProfileEmail,
    hydrateEmailLinks,
    hydrateCvLinks,
    initMobileMenu
  };
})();
