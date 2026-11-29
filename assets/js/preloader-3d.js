/**
 * ==============================================================================
 * PRELOADER 3D — Traversée d'un tunnel de cumulus procéduraux (Three.js)
 * - Nuages : billboards instanciés, silhouette fbm animée + éclairage solaire
 *   (liseré argenté côté soleil, dessous rose barbe-à-papa, brume lointaine).
 * - Soleil : halo + rayons volumétriques dont l'intensité suit le chargement.
 * - Sortie : la caméra fonce à travers les nuages (FOV qui s'ouvre, traînées
 *   de lumière, voile nacré), piloté par window.NB.preloaderFlight.v (GSAP).
 * Repli : les SVG du preloader restent affichés si WebGL est absent.
 * ==============================================================================
 */
import * as THREE from 'three';

const NB = (window.NB = window.NB || {});
const pre = document.getElementById('preloader');
const canvas = document.getElementById('preloader-canvas');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function signal(ok) {
  NB.preloader3dReady = ok;
  window.dispatchEvent(new CustomEvent('preloader:3d', { detail: { ok } }));
}

const NOISE_GLSL = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = m * p;
      a *= 0.5;
    }
    return v;
  }
`;

// Quad plein écran (ignore la caméra) : soleil + voile final
const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

function makeRand(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Répartition : tunnel ouvert au centre (logo lisible), mer rose en bas, mur central à traverser
function buildCloudLayout(small) {
  const rand = makeRand(1337);
  const items = [];
  const tunnelCount = small ? 34 : 56;
  const floorCount = small ? 12 : 18;
  const wallCount = small ? 8 : 11;
  const scaleBoost = small ? 1.15 : 1;

  for (let i = 0; i < tunnelCount; i++) {
    const t = i / tunnelCount;
    let angle = rand() * Math.PI * 2;
    if (Math.sin(angle) > 0.55) angle += Math.PI * 0.55; // ciel dégagé en haut
    const radius = 2.7 + rand() * 3.4;
    const y = Math.sin(angle) * radius * 0.72 - 0.55;
    const s = (3.0 + rand() * 3.6) * scaleBoost;
    items.push({
      x: Math.cos(angle) * radius * 1.25,
      y,
      z: -48 + t * 51 + (rand() - 0.5) * 2,
      sx: s * 1.4,
      sy: s,
      seed: rand(),
      tint: THREE.MathUtils.clamp(-y / 4.2, 0, 1),
      alpha: 0.82 + rand() * 0.18
    });
  }

  for (let i = 0; i < floorCount; i++) {
    const s = (6 + rand() * 3.5) * scaleBoost;
    items.push({
      x: (rand() - 0.5) * 22,
      y: -3.4 - rand() * 1.1,
      z: -46 + (i / floorCount) * 48,
      sx: s * 1.5,
      sy: s * 0.8,
      seed: rand(),
      tint: 1,
      alpha: 0.95
    });
  }

  for (let i = 0; i < wallCount; i++) {
    const s = (4 + rand() * 2.4) * (small ? 1.12 : 1);
    items.push({
      x: (rand() - 0.5) * 5.2,
      y: (rand() - 0.5) * 3.0,
      z: -25 + rand() * 6,
      sx: s * 1.35,
      sy: s,
      seed: rand(),
      tint: 0.25,
      alpha: -0.96 // négatif = mur central, révélé seulement pendant la traversée
    });
  }

  // Ordre de dessin fixe du plus lointain au plus proche (la caméra avance vers -z)
  items.sort((a, b) => a.z - b.z);
  return items;
}

function createClouds(small) {
  const items = buildCloudLayout(small);
  const base = new THREE.PlaneGeometry(2, 2);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.attributes.position);

  const offset = new Float32Array(items.length * 3);
  const scale = new Float32Array(items.length * 2);
  const params = new Float32Array(items.length * 3);
  items.forEach((c, i) => {
    offset.set([c.x, c.y, c.z], i * 3);
    scale.set([c.sx * 0.5, c.sy * 0.5], i * 2);
    params.set([c.seed, c.tint, c.alpha], i * 3);
  });
  geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offset, 3));
  geo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scale, 2));
  geo.setAttribute('aParams', new THREE.InstancedBufferAttribute(params, 3));
  geo.instanceCount = items.length;

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uSpread: { value: 1 },
      uSun: { value: 0.5 },
      uWall: { value: 0 },
      uTop: { value: new THREE.Vector3(1.0, 0.996, 0.982) },
      uMid: { value: new THREE.Vector3(0.925, 0.955, 1.0) },
      uPink: { value: new THREE.Vector3(0.975, 0.78, 0.885) },
      uPinkDeep: { value: new THREE.Vector3(0.93, 0.6, 0.77) },
      uHaze: { value: new THREE.Vector3(0.82, 0.91, 0.985) }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aOffset;
      attribute vec2 aScale;
      attribute vec3 aParams;
      uniform float uTime;
      uniform float uSpread;
      varying vec2 vP;
      varying vec3 vParams;
      varying float vDepth;
      void main() {
        vec3 o = aOffset;
        o.x *= uSpread;
        o.y += sin(uTime * 0.35 + aParams.x * 6.2831) * 0.09;
        vec4 mv = modelViewMatrix * vec4(o, 1.0);
        mv.xy += position.xy * aScale;
        vP = position.xy;
        vParams = aParams;
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSun;
      uniform float uWall;
      uniform vec3 uTop, uMid, uPink, uPinkDeep, uHaze;
      varying vec2 vP;
      varying vec3 vParams;
      varying float vDepth;
      ${NOISE_GLSL}

      float density(vec2 p, float seed) {
        vec2 q = vec2(p.x * 0.82, (p.y + 0.12) * 1.2);
        float r = length(q) + max(0.0, -0.3 - p.y) * 1.9; // base aplatie
        vec2 drift = vec2(uTime * 0.02, -uTime * 0.035);
        float n = fbm(p * 1.7 + vec2(seed * 13.1, seed * 7.7) + drift);
        float n2 = noise(p * 5.2 + seed * 3.0 - drift * 1.6);
        float d = 0.76 - r + (n - 0.5) * 0.9 + (n2 - 0.5) * 0.12;
        float edge = 1.0 - smoothstep(0.8, 1.0, length(p));
        return smoothstep(0.0, 0.26, d) * edge;
      }

      void main() {
        if (length(vP) > 1.0) discard;
        float nearFade = smoothstep(0.35, 2.4, vDepth);
        float farFade = 1.0 - smoothstep(30.0, 50.0, vDepth);
        float wall = vParams.z < 0.0 ? uWall : 1.0;
        float vis = abs(vParams.z) * wall * nearFade * farFade;
        if (vis < 0.004) discard;

        float seed = vParams.x;
        float d = density(vP, seed);
        if (d < 0.004) discard;

        // Occlusion vers le soleil (haut-droite) : liseré lumineux côté soleil
        vec2 L = normalize(vec2(0.5, 0.86));
        float occl = density(vP + L * 0.22, seed);
        float lit = pow(1.0 - occl, 1.4);

        float h = smoothstep(-0.95, 0.35, vP.y);
        float pinkness = clamp(vParams.y * 0.8 + (1.0 - h) * 0.45, 0.0, 1.0);
        vec3 shadow = mix(uMid, mix(uPink, uPinkDeep, 1.0 - h), pinkness);
        vec3 col = mix(shadow, uTop, clamp(lit * 0.9 + h * 0.4 * (1.0 - vParams.y), 0.0, 1.0));
        col += vec3(1.0, 0.95, 0.86) * pow(lit, 3.0) * smoothstep(0.05, 0.5, d) * (0.12 + 0.22 * uSun);

        float fog = smoothstep(16.0, 50.0, vDepth);
        col = mix(col, uHaze, fog * 0.75);

        gl_FragColor = vec4(col, d * vis);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return { mesh, mat, geo, base };
}

function createSun() {
  const geo = new THREE.PlaneGeometry(2, 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: 0.5 },
      uAspect: { value: 1 },
      uPos: { value: new THREE.Vector2(0.8, 0.85) }
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: /* glsl */ `
      uniform float uTime, uSun, uAspect;
      uniform vec2 uPos;
      varying vec2 vUv;
      ${NOISE_GLSL}
      void main() {
        vec2 d = vUv - uPos;
        d.x *= uAspect;
        float r = length(d);
        vec2 dir = d / max(r, 1e-4);
        float rays = noise(dir * 5.0 + vec2(uTime * 0.12, 0.0)) * 0.6
                   + noise(dir * 11.0 - vec2(0.0, uTime * 0.09)) * 0.4;
        rays = pow(rays, 3.0) * (1.0 - smoothstep(0.0, 1.25, r));
        float glow = exp(-r * 5.0) * 0.95 + exp(-r * 1.5) * 0.22;
        float a = (glow + rays * 0.42) * (0.45 + 0.55 * uSun);
        gl_FragColor = vec4(vec3(1.0, 0.975, 0.93), clamp(a, 0.0, 1.0));
      }
    `
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 0;
  return { mesh, mat, geo };
}

function createVeil() {
  const geo = new THREE.PlaneGeometry(2, 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { uFlash: { value: 0 } },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: /* glsl */ `
      uniform float uFlash;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(vec3(0.99, 0.9, 0.95), vec3(1.0, 0.985, 0.975), vUv.y);
        float soft = 0.82 + 0.18 * (1.0 - length(vUv - 0.5) * 1.15);
        gl_FragColor = vec4(col, uFlash * clamp(soft, 0.0, 1.0));
      }
    `
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return { mesh, mat, geo };
}

// Éclats de lumière : segments qui s'étirent en traînées pendant la traversée
function createStreaks(count) {
  const rand = makeRand(4242);
  const pos = new Float32Array(count * 6);
  const end = new Float32Array(count * 2);
  const seed = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * 18;
    const y = (rand() - 0.5) * 9;
    const z = -50 + rand() * 56;
    pos.set([x, y, z, x, y, z], i * 6);
    end.set([0, 1], i * 2);
    const s = rand();
    seed.set([s, s], i * 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uStretch: { value: 0.06 },
      uSpread: { value: 1 },
      uOpacity: { value: 0.3 }
    },
    vertexShader: /* glsl */ `
      attribute float aEnd;
      attribute float aSeed;
      uniform float uTime, uStretch, uSpread;
      varying float vA;
      void main() {
        vec3 p = position;
        p.x *= uSpread;
        p.z += aEnd * uStretch;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float depth = -mv.z;
        float twinkle = 0.55 + 0.45 * sin(uTime * 2.2 + aSeed * 40.0);
        vA = smoothstep(0.4, 2.5, depth) * (1.0 - smoothstep(22.0, 42.0, depth)) * twinkle;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vA;
      void main() {
        gl_FragColor = vec4(1.0, 0.94, 0.975, vA * uOpacity);
      }
    `
  });
  const mesh = new THREE.LineSegments(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return { mesh, mat, geo };
}

function init() {
  const small = window.matchMedia('(max-width: 900px)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'default' });
  const maxDpr = small ? 1 : 1.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr) * (small ? 0.65 : 0.75));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 80);
  camera.position.set(0, 0.1, 8);

  const sun = createSun();
  const clouds = createClouds(small);
  const streaks = createStreaks(small ? 64 : 220);
  const veil = createVeil();
  scene.add(sun.mesh, clouds.mesh, streaks.mesh, veil.mesh);

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const spread = THREE.MathUtils.clamp(camera.aspect / 1.78, 0.45, 1.25);
    clouds.mat.uniforms.uSpread.value = spread;
    streaks.mat.uniforms.uSpread.value = spread;
    sun.mat.uniforms.uAspect.value = camera.aspect;
  }
  resize();
  const unsubResize = typeof window.onViewportResize === 'function'
    ? window.onViewportResize(resize)
    : (window.addEventListener('resize', resize, { passive: true }), () => window.removeEventListener('resize', resize));

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e) => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = -((e.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  const clock = new THREE.Clock();
  let time = 0;
  let sunLevel = 0;
  let rafId = 0;
  let disposed = false;

  const disposeMaterial = (mat) => {
    if (!mat) return;
    Object.values(mat).forEach((val) => {
      if (val && typeof val === 'object' && val.isTexture) val.dispose();
    });
    if (mat.uniforms) {
      Object.values(mat.uniforms).forEach((u) => {
        if (u && u.value && u.value.isTexture) u.value.dispose();
      });
    }
    mat.dispose();
  };

  let stopped = false;

  function stopRender() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(rafId);
    rafId = 0;
    unsubResize();
    window.removeEventListener('pointermove', onPointer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('preloader:stop', stopRender);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    stopRender();
    window.removeEventListener('preloader:dispose', dispose);
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach(disposeMaterial);
      else disposeMaterial(obj.material);
    });
    clouds.base.dispose();
    scene.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  function scheduleDispose() {
    stopRender();
    if (disposed) return;
    setTimeout(() => {
      if (disposed) return;
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(dispose);
      } else {
        dispose();
      }
    }, 650);
  }

  function frame() {
    if (stopped || disposed) return;
    if (!canvas.isConnected) return scheduleDispose();
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;

    const fv = NB.preloaderFlight ? NB.preloaderFlight.v : 0;
    const progress = NB.preloaderProgress || 0;
    sunLevel += (progress - sunLevel) * 0.06;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;

    const idle = Math.min(time, 8) * 0.3;
    const fovCurve = THREE.MathUtils.smoothstep(fv, 0.0, 0.92);
    const streakWave = Math.sin(fv * Math.PI);
    const streakOut = 1 - THREE.MathUtils.smoothstep(fv, 0.68, 1.0);
    const veilIn = THREE.MathUtils.smoothstep(fv, 0.45, 0.78);
    const veilOut = 1 - THREE.MathUtils.smoothstep(fv, 0.78, 1.0) * 0.35;

    camera.position.set(mouse.x * 0.35, 0.1 + mouse.y * 0.2 - fv * 0.35, 8 - idle - fv * 40);
    camera.rotation.set(-0.015 + mouse.y * 0.02, -mouse.x * 0.03, Math.sin(time * 0.25) * 0.015 + fv * 0.055);
    camera.fov = 50 + fovCurve * 20;
    camera.updateProjectionMatrix();

    clouds.mat.uniforms.uTime.value = time;
    clouds.mat.uniforms.uSun.value = sunLevel;
    clouds.mat.uniforms.uWall.value = THREE.MathUtils.smoothstep(fv, 0.04, 0.3);
    sun.mat.uniforms.uTime.value = time;
    sun.mat.uniforms.uSun.value = sunLevel * (1 - fv * 0.65);
    sun.mat.uniforms.uPos.value.set(0.8 - mouse.x * 0.015, 0.85 - mouse.y * 0.015);
    streaks.mat.uniforms.uTime.value = time;
    streaks.mat.uniforms.uStretch.value = 0.06 + streakWave * 5.2;
    streaks.mat.uniforms.uOpacity.value = (0.28 + streakWave * 0.55) * streakOut;
    veil.mat.uniforms.uFlash.value = veilIn * veilOut * 0.78;

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(frame);
  }

  const onVisibility = () => {
    if (stopped || disposed) return;
    if (document.hidden) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!rafId) {
      clock.getDelta();
      rafId = requestAnimationFrame(frame);
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('preloader:stop', stopRender, { once: true });
  window.addEventListener('preloader:dispose', scheduleDispose, { once: true });

  // Premier rendu puis affichage WebGL (sauf si la sortie a déjà commencé)
  renderer.render(scene, camera);
  if (NB.preloaderFlight && NB.preloaderFlight.started) {
    dispose();
    signal(false);
    return;
  }
  pre.classList.add('preloader--3d');
  signal(true);
  rafId = requestAnimationFrame(frame);
}

if (pre && canvas) {
  if (reduceMotion) {
    signal(false);
  } else {
    try {
      const ok = typeof window.hasWebGL === 'function'
        ? window.hasWebGL()
        : !!(document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl'));
      if (!ok) throw new Error('WebGL absent');
      init();
    } catch (err) {
      console.warn('[preloader-3d] repli SVG.', err);
      pre.classList.add('preloader--fallback');
      signal(false);
    }
  }
}
