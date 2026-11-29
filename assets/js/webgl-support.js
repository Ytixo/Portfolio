/**
 * ==============================================================================
 * UTILITAIRES PARTAGÉS — Détection WebGL unique & écoute resize régulée (rAF)
 * ==============================================================================
 */
(() => {
  'use strict';

  let webglCached = null;

  function hasWebGL() {
    if (webglCached !== null) return webglCached;
    try {
      const c = document.createElement('canvas');
      webglCached = !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      webglCached = false;
    }
    return webglCached;
  }

  const resizeListeners = new Set();
  let resizeRaf = 0;

  function handleResize() {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      resizeListeners.forEach((fn) => {
        try {
          fn();
        } catch (err) {
          console.warn('[Portfolio] Erreur lors du redimensionnement :', err);
        }
      });
    });
  }

  window.addEventListener('resize', handleResize, { passive: true });

  function onViewportResize(fn) {
    if (typeof fn !== 'function') return () => {};
    resizeListeners.add(fn);
    return () => resizeListeners.delete(fn);
  }

  function nextFrame() {
    return new Promise((resolve) => {
      if (document.hidden) {
        setTimeout(resolve, 16);
        return;
      }
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      requestAnimationFrame(() => setTimeout(finish, 0));
      setTimeout(finish, 100);
    });
  }

  window.hasWebGL = hasWebGL;
  window.onViewportResize = onViewportResize;
  window.nextFrame = nextFrame;
})();
