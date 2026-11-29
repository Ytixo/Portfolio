/**
 * ==============================================================================
 * HERO 3D — Cumulus WebGL (Three.js)
 * - Textures calculées une seule fois au démarrage (aucun coût pendant l'animation)
 * - Aucun contour : couleur RGB définie sur toute la texture (pas de liseré sombre
 *   dû aux pixels transparents noirs) + ombrage atténué près des bords
 * - Flou léger et réglable par couche (BLUR)
 * - Ordre d'affichage figé (renderOrder) : plus de "saut" quand la souris bouge
 * ==============================================================================
 */
import * as THREE from 'three';

const canvas = document.getElementById('hero-canvas');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NB = (window.NB = window.NB || {});

function signalReady(ok) {
  if (typeof NB.hero3dReady === 'boolean') return;
  NB.hero3dReady = ok;
  window.dispatchEvent(new Event('hero:3d-ready'));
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

/* ------------------------------------------------------------------------------
 * RÉGLAGES
 * ---------------------------------------------------------------------------- */

// Flou par couche, en pixels de texture (0 = net). Valeurs volontairement faibles.
const BLUR = {
  cumulus: 0,     // cumulus principal : net
  far: 2.4,       // nuages lointains en haut
  pinkBack: 1.2,  // mer rose (rangées arrière / milieu)
  pinkFront: 2.0  // rangée rose au premier plan
};

// Amplitude du parallaxe à la souris
const PARALLAX = { x: 0.3, y: 0.15 };

// Couleurs (RVB) : sommet, cœur, dessous, ombre, reflet
const PALETTES = {
  cumulus: {
    top: [255, 253, 247], mid: [236, 245, 255], bottom: [246, 200, 224],
    shadow: [218, 200, 232], light: [255, 255, 255]
  },
  wisp: {
    top: [255, 255, 255], mid: [234, 244, 255], bottom: [212, 231, 250],
    shadow: [200, 218, 240], light: [255, 255, 255]
  },
  pink: {
    top: [255, 241, 248], mid: [250, 206, 228], bottom: [238, 164, 202],
    shadow: [222, 150, 192], light: [255, 246, 251]
  }
};

// Formes : lobes [x, y, rayon] normalisés (x sur la largeur, y et rayon sur la hauteur)
const SHAPES = {
  cumulus: {
    top: 0.12, base: 0.80, baseSoft: 0.05, extra: 7,
    lobes: [
      [0.50, 0.56, 0.30], [0.32, 0.62, 0.22], [0.68, 0.60, 0.24],
      [0.19, 0.70, 0.15], [0.82, 0.69, 0.15], [0.42, 0.38, 0.24],
      [0.58, 0.36, 0.22], [0.50, 0.25, 0.18], [0.66, 0.48, 0.20],
      [0.30, 0.48, 0.18]
    ]
  },
  wisp: {
    top: 0.25, base: 0.72, baseSoft: 0.07, extra: 5,
    lobes: [
      [0.50, 0.55, 0.20], [0.35, 0.58, 0.17], [0.65, 0.57, 0.18],
      [0.22, 0.62, 0.12], [0.78, 0.61, 0.13], [0.44, 0.43, 0.17],
      [0.58, 0.45, 0.15], [0.13, 0.65, 0.08], [0.87, 0.64, 0.09]
    ]
  },
  pink: {
    top: 0.14, base: 0.86, baseSoft: 0.06, extra: 8,
    lobes: [
      [0.50, 0.55, 0.30], [0.29, 0.60, 0.26], [0.71, 0.58, 0.27],
      [0.14, 0.68, 0.18], [0.86, 0.66, 0.18], [0.38, 0.40, 0.20],
      [0.62, 0.42, 0.22], [0.50, 0.32, 0.17]
    ]
  }
};

const TEX_W = 512;
const TEX_H = 320;

/* ------------------------------------------------------------------------------
 * OUTILS
 * ---------------------------------------------------------------------------- */

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

// Flou boîte séparable (3 passes ≈ gaussien)
function boxBlurH(src, dst, w, h, r) {
  const inv = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let acc = 0;
    for (let k = -r; k <= r; k++) acc += src[row + Math.min(w - 1, Math.max(0, k))];
    for (let x = 0; x < w; x++) {
      dst[row + x] = acc * inv;
      acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
}

function boxBlurV(src, dst, w, h, r) {
  const inv = 1 / (2 * r + 1);
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let k = -r; k <= r; k++) acc += src[Math.min(h - 1, Math.max(0, k)) * w + x];
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = acc * inv;
      acc += src[Math.min(h - 1, y + r + 1) * w + x] - src[Math.max(0, y - r) * w + x];
    }
  }
}

function gaussianBlur(src, w, h, sigma) {
  if (!sigma || sigma <= 0) return src;
  const ideal = Math.sqrt((12 * sigma * sigma) / 3 + 1);
  const r = Math.round((ideal - 1) / 2);
  if (r < 1) return src;
  const a = Float32Array.from(src);
  const b = new Float32Array(src.length);
  for (let p = 0; p < 3; p++) {
    boxBlurH(a, b, w, h, r);
    boxBlurV(b, a, w, h, r);
  }
  return a;
}

function buildLobes(shape, seed) {
  const rand = mulberry32(seed);
  const lobes = shape.lobes.map(([x, y, r]) => ({ x, y, r }));
  const primary = lobes.slice();
  let tries = 0;
  // Petites bosses supplémentaires, uniquement accrochées au corps du nuage
  while (lobes.length < primary.length + shape.extra && tries < 200) {
    tries++;
    const l = {
      x: 0.25 + rand() * 0.5,
      y: shape.top + 0.12 + rand() * (shape.base - shape.top) * 0.45,
      r: 0.07 + rand() * 0.07
    };
    const attached = primary.some((p) => {
      const dx = (l.x - p.x) * (TEX_W / TEX_H);
      const dy = l.y - p.y;
      return Math.hypot(dx, dy) < p.r * 0.85;
    });
    if (attached) lobes.push(l);
  }
  return lobes;
}

/* ------------------------------------------------------------------------------
 * TEXTURE DE NUAGE (calculée une fois)
 * ---------------------------------------------------------------------------- */

function makeCloudTexture({ shape, palette, blur, seed }) {
  const W = TEX_W;
  const H = TEX_H;
  const N = W * H;

  const lobes = buildLobes(shape, seed).map((l) => ({ cx: l.x * W, cy: l.y * H, r: l.r * H }));
  const baseY = shape.base * H;
  const topY = shape.top * H;
  const softBase = shape.baseSoft * H;

  let alpha = new Float32Array(N);
  const height = new Float32Array(N);
  const inner = new Float32Array(N);

  // 1. Silhouette + champ de hauteur (union de sphères)
  for (let y = 0; y < H; y++) {
    const baseF = clamp01((baseY - y) / softBase);
    for (let x = 0; x < W; x++) {
      let h = 0;
      let e = -1e9;
      for (let k = 0; k < lobes.length; k++) {
        const l = lobes[k];
        const dx = x - l.cx;
        const dy = y - l.cy;
        const d2 = dx * dx + dy * dy;
        const rr = l.r * l.r;
        if (d2 < rr) {
          const s = Math.sqrt(rr - d2);
          if (s > h) h = s;
        }
        const ed = l.r - Math.sqrt(d2);
        if (ed > e) e = ed;
      }
      const i = y * W + x;
      alpha[i] = clamp01(e / 1.5 + 0.5) * baseF;
      height[i] = h * baseF;
      inner[i] = e;
    }
  }

  // 2. Lissage du relief : supprime les plis entre lobes (source des "contours")
  const hs = gaussianBlur(height, W, H, 9);

  // 3. Flou de la silhouette (léger)
  alpha = gaussianBlur(alpha, W, H, blur);

  // 4. Couleur : dégradé vertical + éclairage doux venant du haut-gauche
  let lx = -0.42, ly = -0.78, lz = 0.62;
  const ll = Math.hypot(lx, ly, lz);
  lx /= ll; ly /= ll; lz /= ll;

  const { top, mid, bottom, shadow, light } = palette;
  const data = new Uint8Array(N * 4);
  const BORDER = 4;

  for (let y = 0; y < H; y++) {
    const t = clamp01((y - topY) / (baseY - topY));
    let gr, gg, gb;
    if (t < 0.55) {
      const u = t / 0.55;
      gr = mix(top[0], mid[0], u); gg = mix(top[1], mid[1], u); gb = mix(top[2], mid[2], u);
    } else {
      const u = (t - 0.55) / 0.45;
      gr = mix(mid[0], bottom[0], u); gg = mix(mid[1], bottom[1], u); gb = mix(mid[2], bottom[2], u);
    }

    const ym = y > 0 ? y - 1 : y;
    const yp = y < H - 1 ? y + 1 : y;
    const outRow = (H - 1 - y) * W; // retournement vertical pour WebGL

    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const xm = x > 0 ? x - 1 : x;
      const xp = x < W - 1 ? x + 1 : x;

      let nx = -(hs[y * W + xp] - hs[y * W + xm]) * 0.5;
      let ny = -(hs[yp * W + x] - hs[ym * W + x]) * 0.5;
      let nz = 1;
      const nl = Math.hypot(nx, ny, nz);
      nx /= nl; ny /= nl; nz /= nl;

      const diff = Math.max(0, nx * lx + ny * ly + nz * lz);
      // Ombrage coupé près de la silhouette : aucun liseré au bord
      const edgeFade = smoothstep(0, 16, inner[i]);
      const sh = (1 - diff) * 0.45 * edgeFade;
      const hi = Math.pow(diff, 6) * 0.3 * edgeFade;

      let r = mix(gr, shadow[0], sh);
      let g = mix(gg, shadow[1], sh);
      let b = mix(gb, shadow[2], sh);
      r = mix(r, light[0], hi);
      g = mix(g, light[1], hi);
      b = mix(b, light[2], hi);

      // Alpha nul sur les bords de la texture (pas de bord coupé net)
      const border = Math.min(x, y, W - 1 - x, H - 1 - y);
      const a = alpha[i] * clamp01(border / BORDER);

      const o = (outRow + x) * 4;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
      data[o + 3] = Math.round(a * 255);
    }
  }

  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/* ------------------------------------------------------------------------------
 * SCÈNE
 * ---------------------------------------------------------------------------- */

async function init() {
  const small = window.matchMedia('(max-width: 900px)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.0 : 1.3));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
  camera.position.set(0, 0.05, 8.2);

  const TEX = {
    cumulus: makeCloudTexture({ shape: SHAPES.cumulus, palette: PALETTES.cumulus, blur: BLUR.cumulus, seed: 17 }),
    wisp: makeCloudTexture({ shape: SHAPES.wisp, palette: PALETTES.wisp, blur: BLUR.far, seed: 43 }),
    pinkBack: makeCloudTexture({ shape: SHAPES.pink, palette: PALETTES.pink, blur: BLUR.pinkBack, seed: 89 }),
    pinkFront: makeCloudTexture({ shape: SHAPES.pink, palette: PALETTES.pink, blur: BLUR.pinkFront, seed: 131 })
  };

  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const layers = [];
  let order = 0;

  const skyGroup = new THREE.Group();
  scene.add(skyGroup);

  // Les nuages sont ajoutés du plus loin au plus proche : l'ordre de rendu est figé
  function addPuff(tex, x, y, z, sx, sy, opacity, speed, phase, opts = {}) {
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(opts.flip ? -sx : sx, sy, 1);
    mesh.renderOrder = order++;
    (opts.group || scene).add(mesh);
    layers.push({ mesh, bx: x, by: y, baseOp: opacity, speed, phase });
  }

  // 1. Nuages lointains (haut du ciel)
  addPuff(TEX.wisp, -1.45, 1.98, -3.1, 2.7, 1.6, 0.78, 0.16, 4.0, { flip: true });
  addPuff(TEX.wisp, 3.55, 1.82, -2.7, 3.6, 2.0, 0.92, 0.18, 2.1);
  addPuff(TEX.wisp, -3.85, 1.55, -2.5, 3.2, 1.85, 0.90, 0.22, 0.4, { flip: true });

  // 2. Cumulus principal
  const g = { group: skyGroup };
  addPuff(TEX.cumulus, -0.72, -0.08, -0.45, 2.45, 1.8, 0.94, 0.26, 0.2, { ...g, flip: true });
  addPuff(TEX.cumulus, 0.78, -0.02, -0.4, 2.55, 1.85, 0.95, 0.24, 1.5, g);
  addPuff(TEX.cumulus, 0.02, 0.34, -0.2, 3.05, 2.25, 0.99, 0.22, 2.7, g);
  addPuff(TEX.cumulus, -0.35, 0.16, 0.08, 2.3, 1.75, 0.96, 0.28, 3.8, { ...g, flip: true });
  addPuff(TEX.cumulus, 0.48, 0.12, 0.14, 2.35, 1.7, 0.95, 0.25, 5.1, g);

  // 3. Mer de nuages rose — rangée arrière
  [
    [-3.4, -1.62, -0.2, 3.5, 2.0, 0.86, 0.20, 0.9],
    [-1.05, -1.68, 0.1, 3.6, 2.1, 0.88, 0.21, 2.2],
    [1.35, -1.64, 0.05, 3.6, 2.1, 0.88, 0.23, 3.6],
    [3.7, -1.58, -0.15, 3.5, 2.0, 0.86, 0.19, 4.9]
  ].forEach((p, i) => addPuff(TEX.pinkBack, ...p, { flip: i % 2 === 1 }));

  // Rangée du milieu
  [
    [-4.5, -2.0, 0.35, 3.8, 2.3, 0.96, 0.24, 0.3],
    [-2.3, -2.08, 0.65, 4.0, 2.4, 0.98, 0.26, 1.6],
    [0.0, -2.14, 0.85, 4.3, 2.5, 0.98, 0.22, 2.8],
    [2.4, -2.05, 0.7, 4.0, 2.4, 0.98, 0.25, 4.1],
    [4.6, -1.96, 0.45, 3.8, 2.3, 0.96, 0.23, 5.4]
  ].forEach((p, i) => addPuff(TEX.pinkBack, ...p, { flip: i % 2 === 0 }));

  // Premier plan
  [
    [-1.7, -2.48, 1.3, 3.9, 2.2, 0.95, 0.29, 1.1],
    [1.75, -2.48, 1.35, 3.9, 2.2, 0.95, 0.28, 3.3]
  ].forEach((p, i) => addPuff(TEX.pinkFront, ...p, { flip: i === 1 }));

  const layout = { cx: 1.75, cy: 0.42, scale: 1.02 };
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const portrait = w / h < 0.95;
    layout.cx = portrait ? 0.0 : 1.75;
    layout.cy = portrait ? 0.52 : 0.42;
    layout.scale = portrait ? 0.72 : 1.02;
    skyGroup.position.set(layout.cx, layout.cy, 0);
    skyGroup.scale.setScalar(layout.scale);
  }
  resize();
  window.addEventListener('resize', resize);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduceMotion) {
    window.addEventListener('pointermove', (e) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = -((e.clientY / window.innerHeight) * 2 - 1);
    }, { passive: true });
  }

  const intro = { v: reduceMotion ? 1 : 0, target: reduceMotion ? 1 : 0 };
  let introEnded = Boolean(NB.appReadyFired || reduceMotion);
  let firstFrameDone = false;
  let visible = true;
  let rafId = 0;
  const clock = new THREE.Clock();
  let time = 0;

  const revealCanvasIfReady = () => {
    if (firstFrameDone && introEnded) {
      canvas.classList.add('is-ready');
    }
  };

  const startIntro = () => {
    intro.target = 1;
    introEnded = true;
    revealCanvasIfReady();
    if (!reduceMotion) startLoop();
  };
  if (NB.appReadyFired) startIntro();
  else window.addEventListener('app:ready', startIntro, { once: true });
  setTimeout(startIntro, 9500);

  function renderFrame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!reduceMotion) time += dt;

    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    intro.v += (intro.target - intro.v) * 0.055;

    const ease = 1 - Math.pow(1 - intro.v, 3);
    const scroll = reduceMotion ? 0 : Math.min(1, window.scrollY / Math.max(1, window.innerHeight));

    camera.position.x = mouse.x * PARALLAX.x;
    camera.position.y = 0.05 + mouse.y * PARALLAX.y - scroll * 0.75;
    camera.lookAt(0, 0.05 - scroll * 0.25, 0);

    skyGroup.position.set(
      layout.cx + Math.cos(time * 0.28) * 0.14,
      layout.cy + Math.sin(time * 0.42) * 0.1,
      0
    );

    for (let i = 0; i < layers.length; i++) {
      const l = layers[i];
      if (!reduceMotion) {
        l.mesh.position.x = l.bx + Math.sin(time * l.speed + l.phase) * 0.16;
        l.mesh.position.y = l.by + Math.cos(time * l.speed * 0.8 + l.phase) * 0.05;
      }
      l.mesh.material.opacity = l.baseOp * ease;
    }

    renderer.render(scene, camera);
    if (!firstFrameDone) {
      firstFrameDone = true;
      revealCanvasIfReady();
    }
    if (!reduceMotion && introEnded && visible && !document.hidden) {
      rafId = requestAnimationFrame(renderFrame);
    } else {
      rafId = 0;
    }
  }

  function startLoop() {
    if (reduceMotion) {
      renderFrame();
      return;
    }
    if (!introEnded) return;
    if (!rafId && visible && !document.hidden) {
      clock.getDelta();
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  if (reduceMotion) {
    resize();
    renderFrame();
    window.addEventListener('resize', renderFrame);
    signalReady(true);
    return;
  }

  // Laisser une image avant le premier rendu invisible (compilation shaders/textures à taille réelle)
  await nextFrame();
  resize();
  const gl = renderer.getContext();
  const hasParallelCompile = Boolean(gl && gl.getExtension('KHR_parallel_shader_compile'));
  if (hasParallelCompile && typeof renderer.compileAsync === 'function') {
    await renderer.compileAsync(scene, camera);
  }
  renderFrame();
  signalReady(true);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) startLoop();
    else stopLoop();
  }, { rootMargin: '80px 0px' }).observe(canvas);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  if (introEnded) startLoop();
}

if (canvas && webglAvailable()) {
  init().catch((err) => {
    console.warn('[hero-3d] WebGL indisponible, repli CSS.', err);
    document.documentElement.classList.add('no-webgl');
    signalReady(false);
  });
} else {
  document.documentElement.classList.add('no-webgl');
  signalReady(false);
}
