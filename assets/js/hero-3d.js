/**
 * ==============================================================================
 * HERO 3D — Ciel & nuages vaporeux en fragment shader plein écran (Three.js)
 * - Quad plein écran (2 triangles, alpha: false), fBm + domain warping sur 2 ou 3 couches
 * - Réglages « Final » (couverture 0.25, douceur 0.62, dérive 0.95)
 * - Palette ciel, soleil (position 0.80, 0.85), nuages et voile alignés sur preloader-3d.js
 * - Entrée « paradis » (3 s, voile lumineux indépendant de la couverture), passable en 300 ms
 * - Dérive décroissante (17 s) puis coupure complète de la boucle RAF (redessin au resize)
 * - Mode mobile fixé au chargement (3 octaves, 2 couches, échelle 0.5, DPR <= 1.0)
 * - prefers-reduced-motion : image finale fixe ; sans WebGL : dégradé CSS pur
 * ==============================================================================
 */
import * as THREE from 'three';

const canvas = document.getElementById('hero-canvas');
const stage = canvas ? canvas.closest('.hero-stage') : null;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(max-width: 900px), (hover: none) and (pointer: coarse)').matches;
const NB = (window.NB = window.NB || {});

function signalReady(ok) {
  if (typeof NB.hero3dReady === 'boolean') return;
  NB.hero3dReady = ok;
  window.dispatchEvent(new Event('hero:3d-ready'));
}

const nextFrame = () =>
  typeof window.nextFrame === 'function'
    ? window.nextFrame()
    : new Promise((resolve) => setTimeout(resolve, 16));

function webglAvailable() {
  if (typeof window.hasWebGL === 'function') return window.hasWebGL();
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function srgbColor(r, g, b) {
  return new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
}

/* ------------------------------------------------------------------------------
 * RÉGLAGES « FINAL » + PALETTE IDENTIQUE À L'INTRO (preloader-3d.js / .preloader-sky)
 * ---------------------------------------------------------------------------- */
const CONFIG = {
  coverage: 0.46,
  softness: 0.60,
  drift: 0.95,
  layers: isMobile ? 2 : 3,
  rayStrength: 0.48
};

/* ------------------------------------------------------------------------------
 * SHADERS (quad plein écran, fBm + domain warping, éclairage par gradient)
 * ---------------------------------------------------------------------------- */
const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

function buildFragmentShader(mobileMode) {
  const octaves = mobileMode ? 3 : 4;
  const lightOctaves = 2;
  return `
    precision highp float;

    #define OCTAVES ${octaves}
    #define LIGHT_OCTAVES ${lightOctaves}
    #define IS_MOBILE ${mobileMode ? 1 : 0}

    varying vec2 vUv;

    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uEntrance;     // 0 = voile blanc lumineux, 1 = ciel final stable
    uniform float uCoverage;
    uniform float uSoftness;
    uniform float uLayers;
    uniform float uRayStrength;

    // Palette exacte de l'intro (.preloader-sky + preloader-3d.js)
    uniform vec3 uSkyTop;        // #0d68b6
    uniform vec3 uSkyUpper;      // #319ae0
    uniform vec3 uSkyLower;      // #9ad5f5
    uniform vec3 uSkyBottom;     // #f9d1e4
    uniform vec3 uSunColor;      // vec3(1.0, 0.975, 0.93) sRGB
    uniform vec3 uSunRim;        // vec3(1.0, 0.95, 0.86) sRGB
    uniform vec3 uCloudTop;      // vec3(1.0, 0.996, 0.982) sRGB
    uniform vec3 uCloudMid;      // vec3(0.925, 0.955, 1.0) sRGB
    uniform vec3 uCloudPink;     // vec3(0.975, 0.78, 0.885) sRGB
    uniform vec3 uCloudPinkDeep; // vec3(0.93, 0.6, 0.77) sRGB
    uniform vec3 uCloudHaze;     // vec3(0.82, 0.91, 0.985) sRGB
    uniform vec3 uVeilBottom;    // vec3(0.99, 0.9, 0.95) sRGB
    uniform vec3 uVeilTop;       // vec3(1.0, 0.985, 0.975) sRGB

    const mat2 ROT = mat2(0.80, 0.60, -0.60, 0.80);

    float hash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
      float a = hash(i);
      float b = hash(i + vec2(1.0, 0.0));
      float c = hash(i + vec2(0.0, 1.0));
      float d = hash(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    float fbm(vec2 p) {
      float val = 0.0;
      float amp = 0.52;
      for (int i = 0; i < OCTAVES; i++) {
        val += amp * vnoise(p);
        p = ROT * p * 2.02 + vec2(17.1, 31.7);
        amp *= 0.5;
      }
      return val;
    }

    float fbmLight(vec2 p) {
      float val = 0.0;
      float amp = 0.55;
      for (int i = 0; i < LIGHT_OCTAVES; i++) {
        val += amp * vnoise(p);
        p = ROT * p * 2.04 + vec2(13.3, 27.9);
        amp *= 0.5;
      }
      return val;
    }

    vec3 warpedSample(vec2 p, float driftT) {
      vec2 q = vec2(
        fbmLight(p + vec2(driftT * 0.08, 0.0)),
        fbmLight(p + vec2(5.2, 1.3 - driftT * 0.04))
      );
      #if IS_MOBILE
        vec2 wp = p + (1.10 + 0.40 * uSoftness) * q;
        return vec3(wp, fbm(wp));
      #else
        vec2 r = vec2(
          fbmLight(p + 1.30 * q + vec2(1.7 + driftT * 0.06, 9.2 - driftT * 0.02)),
          fbmLight(p + 1.30 * q + vec2(8.3 - driftT * 0.04, 2.8 + driftT * 0.03))
        );
        vec2 wp = p + (1.05 + 0.45 * uSoftness) * r;
        return vec3(wp, fbm(wp));
      #endif
    }

    float shapeDensity(float n, vec2 uv, vec2 aspectUv, float bankBias, float covBoost, float enter) {
      float rightMass = smoothstep(-0.75, 0.85, aspectUv.x + 0.18) * 0.14 * smoothstep(0.80, 0.28, uv.y);
      float lowerBank = smoothstep(0.66, -0.10, uv.y) * (bankBias + 0.14);
      // Les nuages restent dans le bas de page dès le début de la transition (haut du ciel toujours dégagé)
      float upperClear = smoothstep(0.68 + enter * 0.05, 0.28, uv.y + (n - 0.5) * 0.16);
      float bottomSoft = 0.84 + 0.16 * smoothstep(-0.08, 0.24, uv.y + (n - 0.5) * 0.22);

      float effectiveCov = uCoverage + enter * 0.08;
      float shaped = n + rightMass + lowerBank + covBoost;
      float threshold = mix(0.90, 0.32, clamp(effectiveCov, 0.0, 1.0));
      float feather = mix(0.14, 0.38, uSoftness);

      float d = smoothstep(threshold - feather * 0.60, threshold + feather, shaped);
      d *= upperClear * bottomSoft;
      return pow(clamp(d, 0.0, 1.0), mix(0.86, 1.10, uSoftness));
    }

    vec4 shadeLayer(
      vec2 uv,
      vec2 aspectUv,
      vec2 sunAspect,
      float scale,
      vec2 driftOffset,
      float bankBias,
      float covBoost,
      float partScale,
      float pinkAmount,
      float hazeAmount,
      float maxAlpha
    ) {
      float enter = 1.0 - uEntrance;
      vec2 fromCenter = aspectUv - vec2(0.05, 0.04);
      vec2 parted = aspectUv - fromCenter * (enter * 0.24 * partScale);
      parted *= mix(1.0, 0.80, enter * 0.75 * partScale);
      parted.y -= enter * 0.16 * partScale;

      vec2 p = parted * scale + driftOffset;
      vec3 ws = warpedSample(p, uTime * 0.45);
      float d = shapeDensity(ws.z, uv, aspectUv, bankBias, covBoost, enter);
      if (d < 0.004) return vec4(0.0);

      // Éclairage simulé vers le soleil de l'intro (haut-droite)
      vec2 sunDir = normalize(sunAspect - aspectUv + vec2(0.0, 0.35));
      float nUp = fbmLight(ws.xy + sunDir * 0.12);
      float dUp = shapeDensity(nUp, uv + sunDir * 0.02, aspectUv + sunDir * 0.03, bankBias, covBoost, enter);

      float selfLit = clamp((d - dUp) * 2.5 + 0.56, 0.0, 1.0);
      float h = smoothstep(0.05, 0.88, uv.y);
      float lightFactor = mix(selfLit, clamp(0.45 + 0.55 * h, 0.0, 1.0), 0.28);

      // Liseré lumineux doré-crème côté soleil (comme preloader-3d.js)
      float sunProx = exp(-length(aspectUv - sunAspect) * 1.15);
      float edgeMask = smoothstep(0.01, 0.38, d) * pow(1.0 - d, 1.6);
      float rim = edgeMask * (0.36 + 0.74 * sunProx);

      float core = smoothstep(0.32, 0.92, d);

      // Nuages : uCloudTop en sommet, uCloudMid / uCloudPink / uCloudPinkDeep en cœur et dessous
      float pinkness = clamp(pinkAmount * 0.68 + (1.0 - h) * 0.42 * pinkAmount, 0.0, 1.0);
      vec3 roseShade = mix(uCloudPink, uCloudPinkDeep, (1.0 - h) * 0.65);
      vec3 shadowCol = mix(uCloudMid, roseShade, pinkness);

      vec3 col = mix(shadowCol, uCloudTop, clamp(lightFactor * 0.80 + 0.10, 0.0, 1.0));
      col = mix(col, shadowCol * 0.93 + vec3(0.015, 0.01, 0.015), core * 0.30);
      col += uSunRim * rim * 0.24;
      col = mix(col, uCloudHaze, hazeAmount);

      return vec4(col, clamp(d * maxAlpha, 0.0, 0.95));
    }

    void main() {
      vec2 uv = vUv;
      float aspect = uResolution.x / max(1.0, uResolution.y);
      vec2 aspectUv = (uv - 0.5) * vec2(aspect, 1.0);

      // Position exacte du soleil de l'intro : uPos = (0.80, 0.85)
      vec2 sunUv = vec2(0.80, 0.85);
      vec2 sunAspect = (sunUv - 0.5) * vec2(aspect, 1.0);

      // 1. Dégradé du ciel identique à .preloader-sky (0% #0d68b6, 42% #319ae0, 74% #9ad5f5, 100% #f9d1e4)
      vec3 sky = mix(uSkyBottom, uSkyLower, smoothstep(0.0, 0.26, uv.y));
      sky = mix(sky, uSkyUpper, smoothstep(0.26, 0.58, uv.y));
      sky = mix(sky, uSkyTop, smoothstep(0.58, 1.0, uv.y));

      // Halo & rayons du soleil de l'intro (createSun dans preloader-3d.js)
      vec2 dSun = uv - sunUv;
      dSun.x *= aspect;
      float r = length(dSun);
      vec2 sunRayDir = dSun / max(r, 1e-4);
      float rays = vnoise(sunRayDir * 5.0 + vec2(uTime * 0.10, 0.0)) * 0.6
                 + vnoise(sunRayDir * 11.0 - vec2(0.0, uTime * 0.07)) * 0.4;
      rays = pow(clamp(rays, 0.0, 1.0), 2.8) * (1.0 - smoothstep(0.0, 1.25, r));

      float sunGlow = exp(-r * 5.0) * 0.68 + exp(-r * 1.5) * 0.16;
      float enterPulse = sin(clamp(uEntrance, 0.0, 1.0) * 3.14159265);
      float rayPresence = uRayStrength * (0.28 + enterPulse * 0.34 + (1.0 - uEntrance) * 0.12);
      float sunAlpha = clamp(sunGlow * 0.62 + rays * 0.34 * rayPresence, 0.0, 0.66);
      sky = mix(sky, uSunColor, sunAlpha);

      vec3 col = sky;
      float t = uTime;

      // 2. Couche lointaine (brume uCloudHaze légère, concentrée sur le bas/milieu)
      vec4 lFar = shadeLayer(
        uv, aspectUv, sunAspect,
        1.55,
        vec2(t * 0.032, t * 0.006),
        0.14,
        -0.02,
        0.55,
        0.38,
        0.16,
        0.74
      );
      col = mix(col, lFar.rgb, lFar.a);

      // 3. Couche intermédiaire
      float wMid = smoothstep(1.0, 2.0, uLayers);
      if (wMid > 0.001) {
        vec4 lMid = shadeLayer(
          uv, aspectUv, sunAspect,
          2.25,
          vec2(t * 0.068 + 4.1, -t * 0.008 + 1.8),
          0.22,
          0.04,
          0.95,
          0.74,
          0.06,
          0.94 * wMid
        );
        col = mix(col, lMid.rgb, lMid.a);
      }

      // 4. Couche proche (desktop 3 couches)
      float wNear = smoothstep(2.0, 3.0, uLayers);
      if (wNear > 0.001) {
        vec4 lNear = shadeLayer(
          uv, aspectUv, sunAspect,
          2.95,
          vec2(t * 0.115 + 11.4, -t * 0.014 + 6.3),
          0.34,
          0.02,
          1.35,
          0.96,
          0.0,
          0.96 * wNear
        );
        col = mix(col, lNear.rgb, lNear.a);
      }

      // 5. Légers rayons solaires par-dessus les nuages pendant l'ouverture
      col += uSunColor * rays * enterPulse * uRayStrength * 0.14;

      // 6. Légère brume nacrée concentrée sur le bas de page pendant l'ouverture (luminosité douce)
      float veilFactor = pow(clamp(1.0 - uEntrance, 0.0, 1.0), 1.45);
      if (veilFactor > 0.001) {
        float veilTex = fbmLight(aspectUv * 2.2 + vec2(t * 0.09, -t * 0.04));
        float lowerMist = smoothstep(0.72, 0.05, uv.y);
        vec3 baseVeil = mix(uVeilBottom, uVeilTop, uv.y);
        vec3 veilCol = mix(baseVeil, uCloudTop, 0.20 + 0.20 * veilTex);
        float veilAlpha = clamp(veilFactor * lowerMist * (0.24 + 0.14 * veilTex), 0.0, 0.34);
        col = mix(col, veilCol, veilAlpha);
      }

      // Conversion linéaire -> sRGB + micro-dither anti-banding
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      #include <colorspace_fragment>
      float dither = (hash(gl_FragCoord.xy) - 0.5) / 255.0;
      gl_FragColor.rgb = clamp(gl_FragColor.rgb + dither, 0.0, 1.0);
    }
  `;
}

/* ------------------------------------------------------------------------------
 * INITIALISATION & CYCLE DE VIE
 * ---------------------------------------------------------------------------- */
async function init() {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'default'
  });

  const renderScale = isMobile ? 0.45 : 0.55;
  const maxDpr = 1.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr) * renderScale);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const skipDirectlyToFinal = reduceMotion || Boolean(NB.introSkippedAuto || NB.appReadyFired);

  const uniforms = {
    uResolution: { value: new THREE.Vector2(1, 1) },
    uTime: { value: skipDirectlyToFinal ? 4.2 : 0.0 },
    uEntrance: { value: skipDirectlyToFinal ? 1.0 : 0.0 },
    uCoverage: { value: CONFIG.coverage },
    uSoftness: { value: CONFIG.softness },
    uLayers: { value: CONFIG.layers },
    uRayStrength: { value: CONFIG.rayStrength },
    uSkyTop: { value: new THREE.Color('#0d68b6') },
    uSkyUpper: { value: new THREE.Color('#319ae0') },
    uSkyLower: { value: new THREE.Color('#9ad5f5') },
    uSkyBottom: { value: new THREE.Color('#f9d1e4') },
    uSunColor: { value: srgbColor(0.98, 0.955, 0.915) },
    uSunRim: { value: srgbColor(0.98, 0.935, 0.855) },
    uCloudTop: { value: srgbColor(0.96, 0.96, 0.975) },
    uCloudMid: { value: srgbColor(0.90, 0.935, 0.98) },
    uCloudPink: { value: srgbColor(0.975, 0.78, 0.885) },
    uCloudPinkDeep: { value: srgbColor(0.93, 0.6, 0.77) },
    uCloudHaze: { value: srgbColor(0.82, 0.91, 0.985) },
    uVeilBottom: { value: srgbColor(0.99, 0.9, 0.95) },
    uVeilTop: { value: srgbColor(1.0, 0.985, 0.975) }
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: buildFragmentShader(isMobile),
    uniforms,
    depthTest: false,
    depthWrite: false
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  const ENTRANCE_DURATION_S = 3.0;
  const SKIP_DURATION_S = 0.30;
  const DRIFT_DECAY_S = 17.0;

  let phase = 'idle'; // 'waiting' | 'entrance' | 'skipping' | 'drifting' | 'idle'
  let phaseElapsed = 0;
  let entranceStartedAt = 0;
  let skipStartEntrance = 0;
  let skyTime = uniforms.uTime.value;

  let firstFrameDone = false;
  let revealed = false;
  let visible = true;
  let rafId = 0;
  let lastFrameMs = 0;

  function renderOnce() {
    renderer.render(scene, camera);
    firstFrameDone = true;
  }

  function resize(redraw = false) {
    const w = canvas.clientWidth || (stage && stage.clientWidth) || window.innerWidth;
    const h = canvas.clientHeight || (stage && stage.clientHeight) || window.innerHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    uniforms.uResolution.value.set(canvas.width, canvas.height);
    if (redraw && firstFrameDone) renderOnce();
  }

  function revealCanvas(instant = false) {
    if (revealed || !firstFrameDone) return;
    revealed = true;
    if (instant) {
      canvas.style.transition = 'none';
      canvas.classList.add('is-ready');
      void canvas.offsetWidth;
      canvas.style.transition = '';
    } else {
      canvas.classList.add('is-ready');
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function startLoop() {
    if (reduceMotion || phase === 'idle' || phase === 'waiting') return;
    if (!visible || document.hidden) return;
    if (!rafId) {
      lastFrameMs = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    rafId = 0;
    if (!visible || document.hidden) return;

    const dt = Math.min(Math.max((now - lastFrameMs) / 1000, 0), 0.05);
    lastFrameMs = now;

    if (phase === 'entrance') {
      phaseElapsed += dt;
      const t = Math.min(1, phaseElapsed / ENTRANCE_DURATION_S);
      uniforms.uEntrance.value = 1 - Math.pow(1 - t, 3.2);
      skyTime += dt * CONFIG.drift;
      if (t >= 1) {
        uniforms.uEntrance.value = 1.0;
        phase = 'drifting';
        phaseElapsed = 0;
      }
    } else if (phase === 'skipping') {
      phaseElapsed += dt;
      const t = Math.min(1, phaseElapsed / SKIP_DURATION_S);
      const eased = 1 - Math.pow(1 - t, 2.4);
      uniforms.uEntrance.value = skipStartEntrance + (1 - skipStartEntrance) * eased;
      skyTime += dt * CONFIG.drift;
      if (t >= 1) {
        uniforms.uEntrance.value = 1.0;
        phase = 'drifting';
        phaseElapsed = 0;
      }
    } else if (phase === 'drifting') {
      phaseElapsed += dt;
      const u = Math.min(1, phaseElapsed / DRIFT_DECAY_S);
      const decay = Math.pow(1 - u, 2.2);
      skyTime += dt * CONFIG.drift * decay;
      if (u >= 1) {
        phase = 'idle';
      }
    }

    uniforms.uTime.value = skyTime;
    renderOnce();

    if (phase !== 'idle') {
      rafId = requestAnimationFrame(tick);
    }
  }

  function skipEntrance() {
    if (reduceMotion || phase !== 'entrance') return;
    if (performance.now() - entranceStartedAt < 120) return;
    phase = 'skipping';
    phaseElapsed = 0;
    skipStartEntrance = uniforms.uEntrance.value;
    startLoop();
  }

  let activated = false;
  function activateHero({ directFinal = false } = {}) {
    if (activated) return;
    activated = true;
    revealCanvas(false);
    if (reduceMotion) return;

    if (directFinal || NB.introSkippedAuto) {
      // Intro déjà sortie avant que le hero soit prêt, retour session ou arrivée par ancre :
      // fondu 400 ms directement à l'état final (uEntrance = 1) + dérive décroissante normale
      uniforms.uEntrance.value = 1.0;
      phase = 'drifting';
      phaseElapsed = 0;
      renderOnce();
      startLoop();
      return;
    }

    // Hero prêt avant la sortie du preloader (fin normale ou skip après préparation) : lancer l'entrée
    uniforms.uEntrance.value = 0.0;
    phase = 'entrance';
    phaseElapsed = 0;
    entranceStartedAt = performance.now();
    renderOnce();
    startLoop();
  }

  // Laisser une image avant le premier rendu invisible à taille réelle (compilation shaders hors transition)
  await nextFrame();
  resize(false);

  const gl = renderer.getContext();
  const hasParallelCompile = Boolean(gl && gl.getExtension('KHR_parallel_shader_compile'));
  if (hasParallelCompile && typeof renderer.compileAsync === 'function') {
    await renderer.compileAsync(scene, camera);
  }

  const onResize = typeof window.onViewportResize === 'function'
    ? window.onViewportResize
    : (fn) => window.addEventListener('resize', fn, { passive: true });

  if (reduceMotion) {
    uniforms.uEntrance.value = 1.0;
    renderOnce();
    signalReady(true);
    revealCanvas(false);
    onResize(() => resize(true));
    return;
  }

  // Chauffe complète pendant le compteur (si la sortie du preloader n'a pas encore eu lieu)
  phase = 'waiting';
  const alreadyExitedBeforeWarmup = Boolean(skipDirectlyToFinal || NB.appReadyFired);
  if (!alreadyExitedBeforeWarmup) {
    uniforms.uEntrance.value = 0.45;
    renderOnce();
    await nextFrame();
    if (!NB.appReadyFired) {
      uniforms.uEntrance.value = 0.0;
    } else {
      uniforms.uEntrance.value = 1.0;
    }
  } else {
    uniforms.uEntrance.value = 1.0;
  }
  renderOnce();
  const readyBeforePreloaderExit = !NB.appReadyFired && !NB.introSkippedAuto;
  signalReady(true);

  onResize(() => resize(true));

  // Révéler le canvas déjà prêt sous le preloader opaque avant son fondu de sortie (zéro saut d'opacité)
  if (readyBeforePreloaderExit) {
    window.addEventListener('preloader:exit', () => revealCanvas(true), { once: true });
  }

  // Passage de l'entrée (fondu 300 ms, défilement jamais bloqué)
  const interactiveSelector = 'a, button, input, select, textarea, summary, [role="button"]';
  if (stage) {
    stage.addEventListener('pointerdown', (e) => {
      if (phase !== 'entrance') return;
      if (e.target && e.target.closest && e.target.closest(interactiveSelector)) return;
      skipEntrance();
    }, { passive: true });
    stage.addEventListener('touchmove', () => skipEntrance(), { passive: true });
  }
  window.addEventListener('wheel', () => skipEntrance(), { passive: true });
  document.addEventListener('keydown', (e) => {
    if (phase !== 'entrance') return;
    if (e.key === 'Escape') {
      skipEntrance();
    } else if (e.key === 'Enter') {
      const ae = document.activeElement;
      if (ae && ae.closest && ae.closest(interactiveSelector)) return;
      skipEntrance();
    }
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) startLoop();
    else stopLoop();
  }, { rootMargin: '80px 0px' }).observe(stage || canvas);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  if (!readyBeforePreloaderExit) {
    // Intro passée avant hero prêt, limite dépassée, retour session ou ancre -> fondu 400 ms direct état final
    activateHero({ directFinal: true });
  } else {
    window.addEventListener('app:ready', () => activateHero({ directFinal: false }), { once: true });
    setTimeout(() => activateHero({ directFinal: false }), 9500);
  }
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
