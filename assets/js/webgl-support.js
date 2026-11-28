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

  window.hasWebGL = hasWebGL;
  window.onViewportResize = onViewportResize;
})();
