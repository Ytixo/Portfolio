/**
 * ==============================================================================
 * LOTUS 3D (À PROPOS) — v2 « Lotus nacré + traînée de lumière »
 * - Pétales pointus, veinés, bords rosés, matériau physique satiné (sheen + clearcoat + irisation)
 * - Cœur de lotus réaliste : réceptacle à graines + couronne d'étamines (InstancedMesh = 2 draw calls)
 * - Halo doux derrière la fleur + respiration individuelle des pétales
 * - Traînée en ruban ondulant (rose → lilas → bleu ciel) + étincelles qui s'en échappent
 * Trajectoire Droite → Gauche → Droite le long du scroll de #apropos, veille totale hors écran.
 * ==============================================================================
 */
import * as THREE from 'three';

const canvas = document.getElementById('lotus-canvas');
const section = document.getElementById('apropos');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const smooth = THREE.MathUtils.smoothstep; // smoothstep(x, min, max)
const NB = (window.NB = window.NB || {});

function signalReady(ok) {
  if (typeof NB.lotus3dReady === 'boolean') return;
  NB.lotus3dReady = ok;
  window.dispatchEvent(new Event('lotus:3d-ready'));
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

function webglAvailable() {
  if (typeof window.hasWebGL === 'function') return window.hasWebGL();
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Textures procédurales     */
/* ------------------------------------------------------------------ */
function makeRadialTexture(stops, size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const h = size / 2;
  const g = ctx.createRadialGradient(h, h, 0, h, h, h);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Environnement studio (ciel azur / horizon nacré / sol rose)         */
/* ------------------------------------------------------------------ */
function buildStudioSkyEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  const domeGeo = new THREE.SphereGeometry(14, 18, 12);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
 gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      void main() {
 float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
 vec3 pinkFloor = vec3(0.98, 0.70, 0.84);
 vec3 pearlHorizon = vec3(0.97, 0.95, 0.99);
        vec3 azureSky = vec3(0.20, 0.60, 0.90);
        vec3 col = mix(pinkFloor, pearlHorizon, smoothstep(0.12, 0.48, h));
        col = mix(col, azureSky, smoothstep(0.50, 0.95, h));
        float keyPatch = pow(max(dot(vDir, normalize(vec3(-0.45, 0.72, 0.52))), 0.0), 12.0);
 float rimPatch = pow(max(dot(vDir, normalize(vec3(0.62, 0.35, -0.58))), 0.0), 10.0);
        float warmPatch = pow(max(dot(vDir, normalize(vec3(0.2, -0.3, 0.9))), 0.0), 8.0);
        col += vec3(1.0, 0.99, 0.98) * keyPatch * 1.5;
        col += vec3(0.75, 0.91, 1.0) * rimPatch * 1.0;
        col += vec3(1.0, 0.78, 0.88) * warmPatch * 0.5;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const envRT = pmrem.fromScene(envScene, 0.03);
  domeGeo.dispose();
  domeMat.dispose();
  pmrem.dispose();
  return envRT;
}

/* ------------------------------------------------------------------ */
/* Pétale : forme de lotus (pointu), creusé, veiné, bords rosés */
/* ------------------------------------------------------------------ */
function createPetalGeometry({ length, width, curl, cup, base, mid, tip, edge }) {
  const geo = new THREE.PlaneGeometry(1, 1, 10, 16);
  geo.translate(0, 0.5, 0);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cBase = new THREE.Color(base);
  const cMid = new THREE.Color(mid);
  const cTip = new THREE.Color(tip);
  const cEdge = new THREE.Color(edge);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2; // -1 .. 1 (largeur)
    const t = THREE.MathUtils.clamp(pos.getY(i), 0, 1); // 0 .. 1 (base → pointe)
    const au = Math.abs(u);

    // Silhouette : ventrue au milieu, pointe effilée typique du lotus
    const profile = Math.pow(Math.sin(Math.pow(t, 0.72) * Math.PI), 0.85);
    const taper = 1 - 0.28 * smooth(t, 0.7, 1.0);
    const x = u * 0.5 * width * (0.1 + 0.9 * profile) * taper;
    const y = t * length;

    // Relief : creux en cuillère + nervures fines + arche + pointe qui rebique
    const cupZ = -cup * u * u * Math.sin(t * Math.PI);
    const ribs = 0.012 * Math.cos(u * Math.PI * 3.5) * Math.sin(t * Math.PI) * (1 - au);
    const midVein = 0.02 * Math.exp(-u * u * 12) * Math.sin(t * Math.PI);
    const archZ = curl * Math.pow(t, 1.6);
    const tipFlick = 0.07 * smooth(t, 0.82, 1.0);

    pos.setXYZ(i, x, y, cupZ + ribs + midVein + archZ + tipFlick);

    // Dégradé longitudinal
    if (t < 0.5) tmp.copy(cBase).lerp(cMid, t / 0.5);
    else tmp.copy(cMid).lerp(cTip, (t - 0.5) / 0.5);
    // Bords plus soutenus (blush)
    tmp.lerp(cEdge, smooth(au, 0.5, 1.0) * 0.55 * Math.sqrt(t));
    // Veines légèrement plus sombres
    const vein = 1 - 0.06 * (0.5 + 0.5 * Math.cos(u * Math.PI * 7)) * Math.sin(t * Math.PI);
    colors[i * 3] = tmp.r * vein;
    colors[i * 3 + 1] = tmp.g * vein;
    colors[i * 3 + 2] = tmp.b * vein;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/* ------------------------------------------------------------------ */
/* Fleur complète     */
/* ------------------------------------------------------------------ */
function buildSatinLotus(small) {
  const flower = new THREE.Group();
  const petals = [];
  const petalInstMeshes = [];

  // --- Réceptacle à graines (cœur du lotus) ---
  const podGeo = new THREE.CylinderGeometry(0.2, 0.12, 0.16, 28, 1);
  const podMat = new THREE.MeshPhysicalMaterial({
    color: 0xeadf78,
    roughness: 0.45,
    sheen: 1,
    sheenColor: new THREE.Color(0xfff3b0),
    sheenRoughness: 0.5,
    emissive: 0x5a4a10,
    emissiveIntensity: 0.12
  });
  const pod = new THREE.Mesh(podGeo, podMat);
  pod.position.y = 0.1;
  flower.add(pod);

  // Alvéoles du réceptacle
  const holeGeo = new THREE.CircleGeometry(0.024, 12);
  holeGeo.rotateX(-Math.PI / 2);
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x9aa63c, roughness: 0.7 });
  const HOLES = 9;
  const holes = new THREE.InstancedMesh(holeGeo, holeMat, HOLES);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < HOLES; i++) {
    const r = i === 0 ? 0 : i < 7 ? 0.095 : 0.15;
    const a = i === 0 ? 0 : (i / 6) * Math.PI * 2 + (i >= 7 ? 0.5 * i : 0);
    dummy.position.set(Math.cos(a) * r, 0.181, Math.sin(a) * r);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    holes.setMatrixAt(i, dummy.matrix);
  }
  flower.add(holes);

  // --- Couronne d'étamines dorées (instanciées) ---
  const STAMENS = small ? 28 : 40;
  const stemGeo = new THREE.CylinderGeometry(0.006, 0.009, 0.24, 5);
  stemGeo.translate(0, 0.12, 0);
  const antherGeo = new THREE.CapsuleGeometry(0.016, 0.04, 3, 6);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xfff1d0, roughness: 0.35 });
  const antherMat = new THREE.MeshStandardMaterial({
    color: 0xffb44d, roughness: 0.25, metalness: 0.15, emissive: 0x7a3a00, emissiveIntensity: 0.15
  });
  const stems = new THREE.InstancedMesh(stemGeo, stemMat, STAMENS);
  const anthers = new THREE.InstancedMesh(antherGeo, antherMat, STAMENS);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const tipOffset = new THREE.Matrix4().makeTranslation(0, 0.26, 0);
  const m = new THREE.Matrix4();
  for (let i = 0; i < STAMENS; i++) {
    const k = i / STAMENS;
    const a = i * goldenAngle;
    const r = 0.19 + k * 0.07;
    dummy.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r);
    dummy.rotation.set(0, -a, 0);
    dummy.rotateZ(-(0.35 + k * 0.45)); // penche vers l'extérieur
    dummy.scale.setScalar(0.85 + Math.random() * 0.3);
    dummy.updateMatrix();
    stems.setMatrixAt(i, dummy.matrix);
    m.multiplyMatrices(dummy.matrix, tipOffset);
    anthers.setMatrixAt(i, m);
  }
  flower.add(stems, anthers);

  // --- Couronnes de pétales (rose nacré → sépales bleu ciel) ---
  const rings = [
    { count: 5, radius: 0.15, closedTilt: 0.06, openTilt: 0.36, length: 0.80, width: 0.50, curl: 0.14, cup: 0.20, base: '#fffafc', mid: '#ffe1ee', tip: '#f7a6cb', edge: '#f27fb4', offset: 0.0, y: 0.04 },
    { count: 8, radius: 0.22, closedTilt: 0.18, openTilt: 0.72, length: 1.04, width: 0.64, curl: 0.30, cup: 0.21, base: '#fff3f8', mid: '#fbc3dc', tip: '#ec7ab0', edge: '#e05a9a', offset: 0.39, y: 0.0 },
    { count: 10, radius: 0.29, closedTilt: 0.32, openTilt: 1.06, length: 1.22, width: 0.74, curl: 0.42, cup: 0.20, base: '#ffe9f3', mid: '#f6a3c9', tip: '#dc5f9c', edge: '#c94489', offset: 0.16, y: -0.04 },
    { count: 7, radius: 0.34, closedTilt: 0.55, openTilt: 1.38, length: 1.00, width: 0.62, curl: 0.34, cup: 0.15, base: '#f6fbff', mid: '#d3ebfb', tip: '#9fd3f5', edge: '#7cc0ee', offset: 0.5, y: -0.08 }
  ];

  const petalMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.4,
    metalness: 0.0,
    sheen: 1,
    sheenColor: new THREE.Color(0xffc6e2),
    sheenRoughness: 0.45,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
    iridescence: small ? 0 : 0.28,
    iridescenceIOR: 1.3,
    envMapIntensity: 1.25
  });

  const instDummy = new THREE.Object3D();
  instDummy.rotation.order = 'YXZ';

  rings.forEach((ring) => {
    const geo = createPetalGeometry(ring);
    const instMesh = new THREE.InstancedMesh(geo, petalMat, ring.count);
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + ring.offset;
      const px = Math.cos(a) * ring.radius;
      const py = ring.y;
      const pz = Math.sin(a) * ring.radius;
      const yaw = -a + Math.PI / 2 + (Math.random() - 0.5) * 0.12;
      const scale = 0.94 + Math.random() * 0.1;

      instDummy.position.set(px, py, pz);
      instDummy.rotation.set(ring.openTilt, yaw, 0, 'YXZ');
      instDummy.scale.setScalar(scale);
      instDummy.updateMatrix();
      instMesh.setMatrixAt(i, instDummy.matrix);

      petals.push({
        instMesh,
        idx: i,
        px,
        py,
        pz,
        yaw,
        scale,
        closedTilt: ring.closedTilt,
        openTilt: ring.openTilt,
        phase: Math.random() * Math.PI * 2
      });
    }
    instMesh.instanceMatrix.needsUpdate = true;
    flower.add(instMesh);
    petalInstMeshes.push(instMesh);
  });

  flower.rotation.x = 0.48;
  return { flower, petals, petalInstMeshes };
}

/* ------------------------------------------------------------------ */
/* Traînée en ruban          */
/* ------------------------------------------------------------------ */
function createRibbonTrail(count) {
  const pts = Array.from({ length: count }, () => new THREE.Vector3());
  const positions = new Float32Array(count * 2 * 3);
  const aT = new Float32Array(count * 2);
  const aSide = new Float32Array(count * 2);
  const index = [];

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    aT[i * 2] = aT[i * 2 + 1] = t;
    aSide[i * 2] = -1;
    aSide[i * 2 + 1] = 1;
    if (i < count - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      index.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  geo.setAttribute('aSide', new THREE.BufferAttribute(aSide, 1));
  geo.setIndex(index);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColorA: { value: new THREE.Color('#ff6fae') },
      uColorB: { value: new THREE.Color('#c99cff') },
      uColorC: { value: new THREE.Color('#6ec3f7') }
    },
    vertexShader: `
      attribute float aT;
      attribute float aSide;
      varying float vT;
      varying float vSide;
      void main() {
        vT = aT;
 vSide = aSide;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uColorC;
      varying float vT;
      varying float vSide;
      void main() {
        float edge = 1.0 - abs(vSide);
 float soft = pow(edge, 1.4);
        float core = pow(edge, 6.0);
        float fade = pow(1.0 - vT, 1.5) * smoothstep(0.0, 0.08, vT);
        float shimmer = 0.82 + 0.18 * sin(vT * 38.0 - uTime * 6.0);

 vec3 col = mix(uColorA, uColorB, smoothstep(0.0, 0.5, vT));
        col = mix(col, uColorC, smoothstep(0.5, 1.0, vT));
        col = mix(col, vec3(1.0), core * 0.55 * (1.0 - vT));

        float a = (soft * 0.5 + core * 0.5) * fade * shimmer * uOpacity;
 gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, pts, positions, geo, mat };
}

/* ------------------------------------------------------------------ */
/* Étincelles émises par la traînée        */
/* ------------------------------------------------------------------ */
function createSparkles(count) {
  const pos = new Float32Array(count * 3);
  const alpha = new Float32Array(count);
  const size = new Float32Array(count);
  const hue = new Float32Array(count);
  const vel = new Float32Array(count * 3);
  const life = new Float32Array(count);
  const maxLife = new Float32Array(count).fill(1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aHue', new THREE.BufferAttribute(hue, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uPixelRatio: { value: 1 },
      uColorA: { value: new THREE.Color('#ff8cc0') },
      uColorB: { value: new THREE.Color('#8fd0ff') }
    },
    vertexShader: `
      uniform float uPixelRatio;
      attribute float aAlpha;
      attribute float aSize;
      attribute float aHue;
      varying float vAlpha;
      varying float vHue;
      void main() {
 vAlpha = aAlpha;
        vHue = aHue;
 vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (220.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying float vAlpha;
      varying float vHue;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p);
        float glow = smoothstep(0.5, 0.0, d);
        float star = max(0.0, 1.0 - abs(p.x * p.y) * 120.0) * smoothstep(0.5, 0.1, d);
 vec3 col = mix(uColorA, uColorB, vHue);
 col = mix(col, vec3(1.0), pow(glow, 3.0) * 0.7);
        float a = (glow * 0.8 + star * 0.5) * vAlpha;
 if (a < 0.01) discard;
        gl_FragColor = vec4(col, a);
 #include <colorspace_fragment>
      }
    `
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, geo, mat, pos, alpha, size, hue, vel, life, maxLife, count, cursor: 0, acc: 0 };
}

/* ------------------------------------------------------------------ */
function readSectionProgress() {
  if (typeof NB.manifestoProgress === 'number') {
    return THREE.MathUtils.clamp(NB.manifestoProgress, 0, 1);
  }
  if (!section) return 0.5;
  const r = section.getBoundingClientRect();
  const vh = window.innerHeight || 1;
  const start = vh * 0.85;
  const end = vh * 0.25 - r.height;
  return THREE.MathUtils.clamp((start - r.top) / Math.max(1, start - end), 0, 1);
}

/* ------------------------------------------------------------------ */
async function init() {
  const small = window.matchMedia('(max-width: 900px)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: true, powerPreference: 'default' });
  const pixelRatio = Math.min(window.devicePixelRatio, small ? 1.0 : 1.35);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const envRT = buildStudioSkyEnvironment(renderer);
  scene.environment = envRT.texture;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 0.15, 7.2);

  const hemi = new THREE.HemisphereLight(0xdff2ff, 0xf9b8d7, 1.2);
  const key = new THREE.DirectionalLight(0xfff9f3, 1.8);
  key.position.set(-3, 5, 4.5);
  const skyRim = new THREE.DirectionalLight(0x6ec3f7, 1.3);
  skyRim.position.set(4.5, 2.5, -3);
  const pinkFill = new THREE.PointLight(0xff9cc8, 2.2, 6, 1.6);
  pinkFill.position.set(0, -1.2, 2);
  scene.add(hemi, key, skyRim, pinkFill);

  const carrier = new THREE.Group();
  scene.add(carrier);

  const { flower, petals, petalInstMeshes } = buildSatinLotus(small);
  carrier.add(flower);

  // Halo doux derrière la fleur
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeRadialTexture([
      [0, 'rgba(255,220,238,0.9)'],
      [0.35, 'rgba(255,170,212,0.35)'],
      [0.7, 'rgba(160,210,255,0.12)'],
      [1, 'rgba(160,210,255,0)']
    ], 128),
    transparent: true,
    depthWrite: false,
    opacity: 0.55
  }));
  halo.scale.setScalar(3.4);
  halo.position.z = -0.6;
  halo.renderOrder = -2;
  carrier.add(halo);

  // Poussière rosée qui orbite autour de la fleur
  const MOTE_COUNT = small ? 24 : 48;
  const motePos = new Float32Array(MOTE_COUNT * 3);
  for (let i = 0; i < MOTE_COUNT; i++) {
    const r = 1.35 + Math.random() * 1.05;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    motePos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    motePos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.65;
    motePos[i * 3 + 2] = r * Math.cos(phi);
  }
  const motesGeo = new THREE.BufferGeometry();
  motesGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(motesGeo, new THREE.PointsMaterial({
    color: 0xffd7ea,
    size: 0.055,
    map: makeRadialTexture([[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,214,234,0.8)'], [1, 'rgba(255,214,234,0)']], 48),
    transparent: true,
    opacity: 0.6,
    depthWrite: false
  }));
  carrier.add(motes);

  // Traînée simplifiée (longueur bornée) + étincelles (désactivées si reduced-motion)
  const TRAIL_N = small ? 18 : 26;
  const trail = createRibbonTrail(TRAIL_N);
  const sparks = createSparkles(small ? 32 : 72);
  if (!reduceMotion) scene.add(trail.mesh, sparks.points);

  const layout = { ampX: 2.2, scale: 0.9 };
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
    const halfW = halfH * camera.aspect;
    const portrait = w / h < 0.95;
    layout.ampX = halfW * (portrait ? 0.42 : 0.66);
    layout.scale = portrait ? 0.56 : 0.9;
    sparks.mat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  }
  resize();
  const onResize = typeof window.onViewportResize === 'function'
    ? window.onViewportResize
    : (fn) => window.addEventListener('resize', fn, { passive: true });
  onResize(resize);

  /* ---------- Mise à jour traînée (vitesse plafonnée, longueur bornée, fondu) ---------- */
  const head = new THREE.Vector3();
  const lastHead = new THREE.Vector3();
  const FOLLOW_K = 6.5;
  const MIN_MAX_SPEED = 0.5; // progression/s plancher (rattrapage max en 0,8 s)
  const MAX_CATCHUP_S = 0.8;
  let trailNeedsReset = true;
  let speedSmooth = 0;
  let trailFade = 0;

  function resetTrail() {
    trail.pts.forEach((p) => p.copy(head));
    lastHead.copy(head);
    speedSmooth = 0;
    trailFade = 0;
    trail.mat.uniforms.uOpacity.value = 0;
    trailNeedsReset = false;
  }

  function updateTrail(dt, time) {
    const pts = trail.pts;
    pts[0].copy(head);
    // Poursuite amortie puis contrainte stricte de longueur maximale
    const k = 1 - Math.exp(-dt * 24);
    for (let i = pts.length - 1; i >= 1; i--) pts[i].lerp(pts[i - 1], k);

    const maxLen = 1.35 * layout.scale;
    const maxSeg = maxLen / Math.max(1, pts.length - 1);
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      const dz = pts[i].z - pts[i - 1].z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > maxSeg) {
        const inv = maxSeg / dist;
        pts[i].set(
          pts[i - 1].x + dx * inv,
          pts[i - 1].y + dy * inv,
          pts[i - 1].z + dz * inv
        );
      }
    }

    const P = trail.positions;
    const baseW = 0.24 * layout.scale;
    let nx = 0, ny = 1;
    for (let i = 0; i < pts.length; i++) {
      const t = i / (pts.length - 1);
      const prev = pts[Math.max(i - 1, 0)];
      const next = pts[Math.min(i + 1, pts.length - 1)];
      const tx = prev.x - next.x;
      const ty = prev.y - next.y;
      const len = Math.hypot(tx, ty);
      if (len > 1e-5) { nx = -ty / len; ny = tx / len; }

      const width = baseW * Math.pow(1 - t, 1.15) * (0.4 + 0.6 * smooth(t, 0, 0.18));
      const wave = Math.sin(t * 7 - time * 3.5) * 0.045 * t * layout.scale;
      const cx = pts[i].x + nx * wave;
      const cy = pts[i].y + ny * wave;
      const o = i * 6;
      P[o] = cx - nx * width; P[o + 1] = cy - ny * width; P[o + 2] = pts[i].z;
      P[o + 3] = cx + nx * width; P[o + 4] = cy + ny * width; P[o + 5] = pts[i].z;
    }
    trail.geo.attributes.position.needsUpdate = true;

    trailFade = Math.min(1, trailFade + dt * 2.4);
    const speedFactor = THREE.MathUtils.clamp(speedSmooth / 1.5, 0, 1);
    const overspeedFade = 1 - smooth(speedSmooth, 2.2, 4.0) * 0.55;
    const targetOpacity = (0.26 + speedFactor * 0.44) * trailFade * overspeedFade;
    const u = trail.mat.uniforms;
    u.uOpacity.value += (targetOpacity - u.uOpacity.value) * (1 - Math.exp(-6 * dt));
    u.uTime.value = time;
  }

  /* ---------- Mise à jour étincelles ---------- */
  function spawnSpark(vx, vy) {
    const s = sparks;
    const i = s.cursor;
    s.cursor = (s.cursor + 1) % s.count;
    const sc = layout.scale;
    s.pos[i * 3] = head.x + (Math.random() - 0.5) * 0.5 * sc;
    s.pos[i * 3 + 1] = head.y + (Math.random() - 0.5) * 0.5 * sc;
    s.pos[i * 3 + 2] = head.z + (Math.random() - 0.5) * 0.3;
    s.vel[i * 3] = -vx * 0.12 + (Math.random() - 0.5) * 0.35;
    s.vel[i * 3 + 1] = -vy * 0.12 + (Math.random() - 0.5) * 0.35 + 0.1;
    s.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
    s.maxLife[i] = 0.9 + Math.random() * 0.8;
    s.life[i] = s.maxLife[i];
    s.size[i] = (0.6 + Math.random() * 1.1) * sc;
    s.hue[i] = Math.random();
  }

  function updateSparks(dt, vx, vy) {
    const s = sparks;
    const cappedSpeed = Math.min(speedSmooth, 2.2);
    s.acc += dt * (3 + cappedSpeed * 14);
    let spawned = 0;
    while (s.acc >= 1 && spawned < 3) { spawnSpark(vx, vy); s.acc -= 1; spawned++; }
    if (s.acc > 3) s.acc = 0;

    const drag = Math.exp(-dt * 1.6);
    for (let i = 0; i < s.count; i++) {
      if (s.life[i] <= 0) { s.alpha[i] = 0; continue; }
      s.life[i] -= dt;
      s.vel[i * 3] *= drag;
      s.vel[i * 3 + 1] = s.vel[i * 3 + 1] * drag - 0.08 * dt;
      s.vel[i * 3 + 2] *= drag;
      s.pos[i * 3] += s.vel[i * 3] * dt;
      s.pos[i * 3 + 1] += s.vel[i * 3 + 1] * dt;
      s.pos[i * 3 + 2] += s.vel[i * 3 + 2] * dt;
      const r = Math.max(s.life[i], 0) / s.maxLife[i];
      s.alpha[i] = Math.sin(r * Math.PI) * (0.75 + 0.25 * Math.sin(r * 30 + i));
    }
    s.geo.attributes.position.needsUpdate = true;
    s.geo.attributes.aAlpha.needsUpdate = true;
    s.geo.attributes.aSize.needsUpdate = true;
    s.geo.attributes.aHue.needsUpdate = true;
  }

  /* ---------- Boucle & progression cible (hors renderFrame) ---------- */
  let visible = false;
  let wasOffscreen = true;
  let rafId = 0;
  const clock = new THREE.Clock();
  let time = 0;
  let targetProgress = reduceMotion ? 0.5 : readSectionProgress();
  let smoothProgress = reduceMotion ? 0.5 : 0;
  const petalDummy = new THREE.Object3D();
  petalDummy.rotation.order = 'YXZ';

  function syncTargetProgress(explicitValue) {
    if (reduceMotion) {
      targetProgress = 0.5;
      return;
    }
    if (typeof explicitValue === 'number' && Number.isFinite(explicitValue)) {
      targetProgress = THREE.MathUtils.clamp(explicitValue, 0, 1);
      return;
    }
    targetProgress = readSectionProgress();
  }

  function renderFrame() {
    const dt = Math.min(clock.getDelta(), 0.05);

    if (!(NB && NB.anchorJumping)) {
      if (!reduceMotion) {
        time += dt;
        const diff = targetProgress - smoothProgress;
        const follow = 1 - Math.exp(-FOLLOW_K * dt);
        const maxStep = Math.max(MIN_MAX_SPEED, Math.abs(diff) / MAX_CATCHUP_S) * dt;
        const step = THREE.MathUtils.clamp(diff * follow, -maxStep, maxStep);
        smoothProgress += step;
      }

      // Éclosion + respiration individuelle des pétales (InstancedMesh)
      const bloom = 0.26 + 0.74 * Math.sin(smoothProgress * Math.PI * 0.85 + 0.15);
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        const breathe = reduceMotion ? 0 : Math.sin(time * 1.3 + p.phase) * 0.035;
        const tilt = THREE.MathUtils.lerp(p.closedTilt, p.openTilt, bloom) + breathe;
        petalDummy.position.set(p.px, p.py, p.pz);
        petalDummy.rotation.set(tilt, p.yaw, 0, 'YXZ');
        petalDummy.scale.setScalar(p.scale);
        petalDummy.updateMatrix();
        p.instMesh.setMatrixAt(p.idx, petalDummy.matrix);
      }
      for (let i = 0; i < petalInstMeshes.length; i++) {
        petalInstMeshes[i].instanceMatrix.needsUpdate = true;
      }

      // Trajectoire Droite (+ampX) -> Gauche (-ampX) -> Droite (+ampX)
      const angle = smoothProgress * Math.PI * 2;
      const sweepX = reduceMotion ? layout.ampX * 0.7 : Math.cos(angle) * layout.ampX;
      const sweepY = reduceMotion ? 0 : Math.sin(angle) * 0.28 + Math.sin(time * 0.85) * 0.08;

      carrier.position.set(sweepX, sweepY, 0);
      carrier.rotation.z = reduceMotion ? 0 : Math.sin(angle) * 0.26;
      carrier.scale.setScalar(layout.scale * (0.84 + bloom * 0.18));

      flower.rotation.y = smoothProgress * Math.PI * 2.2 + time * 0.18;
      flower.rotation.x = 0.44 + Math.sin(smoothProgress * Math.PI) * 0.14;

      halo.material.opacity = 0.4 + bloom * 0.25 + Math.sin(time * 1.1) * 0.05;
      motes.rotation.y = -time * 0.08;
      motes.rotation.z = time * 0.03;

      if (!reduceMotion) {
        head.set(carrier.position.x, carrier.position.y, -0.35);
        const jumpLimit = Math.max(layout.ampX * 0.55, 0.25 * layout.scale);
        if (trailNeedsReset || head.distanceTo(lastHead) > jumpLimit) {
          resetTrail();
        }
        const vx = dt > 0 ? THREE.MathUtils.clamp((head.x - lastHead.x) / dt, -4, 4) : 0;
        const vy = dt > 0 ? THREE.MathUtils.clamp((head.y - lastHead.y) / dt, -4, 4) : 0;
        lastHead.copy(head);
        speedSmooth += (Math.min(Math.hypot(vx, vy), 4) - speedSmooth) * (1 - Math.exp(-6 * dt));
        updateTrail(dt, time);
        updateSparks(dt, vx, vy);
      }

      renderer.render(scene, camera);
    }

    if (!reduceMotion && visible && !document.hidden) {
      rafId = requestAnimationFrame(renderFrame);
    } else {
      rafId = 0;
    }
  }

  function revealCanvas() {
    if (canvas.classList.contains('is-ready')) return;
    requestAnimationFrame(() => canvas.classList.add('is-ready'));
  }

  // Laisser une image entre la construction et la compilation / premier rendu invisible à taille réelle
  await nextFrame();
  resize();

  // Pré-compilation asynchrone si KHR_parallel_shader_compile existe (Chromium),
  // sinon premier rendu invisible (canvas opacity: 0) hors transition (Firefox/Safari)
  const gl = renderer.getContext();
  const hasParallelCompile = Boolean(gl && gl.getExtension('KHR_parallel_shader_compile'));
  if (hasParallelCompile && typeof renderer.compileAsync === 'function') {
    await renderer.compileAsync(scene, camera);
  }

  if (reduceMotion) {
    renderFrame();
    signalReady(true);
    revealCanvas();
    onResize(renderFrame);
    return;
  }

  window.addEventListener('manifesto:progress', (ev) => {
    syncTargetProgress(ev.detail);
  });
  if (typeof NB.manifestoProgress !== 'number') {
    window.addEventListener('scroll', () => syncTargetProgress(), { passive: true });
  }
  onResize(() => syncTargetProgress());

  window.addEventListener('anchor:done', () => {
    syncTargetProgress();
    smoothProgress = targetProgress;
    trailNeedsReset = true; // évite une longue traînée parasite après un saut d'ancre
  });

  function startLoop({ snap = false } = {}) {
    if (!rafId && visible && !document.hidden) {
      clock.getDelta();
      if (snap) {
        smoothProgress = targetProgress;
        trailNeedsReset = true;
      }
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  // Premier rendu invisible (canvas à opacity: 0) : force la compilation hors transition puis fondu
  syncTargetProgress();
  const secRect = section ? section.getBoundingClientRect() : null;
  const alreadyVisible = Boolean(secRect && secRect.top < window.innerHeight && secRect.bottom > 0);
  visible = alreadyVisible;
  wasOffscreen = !alreadyVisible;
  if (alreadyVisible && targetProgress > 0.02) {
    // Section déjà visible (ex. limite 3 s dépassée) : partir de l'état initial et rattraper pendant le fondu
    smoothProgress = 0;
  } else {
    smoothProgress = targetProgress;
  }
  trailNeedsReset = true;
  clock.getDelta();
  renderFrame();
  signalReady(true);
  revealCanvas();

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      syncTargetProgress();
      startLoop({ snap: wasOffscreen });
      wasOffscreen = false;
    } else {
      wasOffscreen = true;
      stopLoop();
    }
  }, { rootMargin: '120px 0px' }).observe(section || canvas);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else {
      syncTargetProgress();
      startLoop({ snap: false });
    }
  });
}

if (canvas && webglAvailable()) {
  init().catch((err) => {
    console.warn('[lotus-3d] WebGL indisponible, repli CSS.', err);
    canvas.style.display = 'none';
    signalReady(false);
  });
} else {
  if (canvas) canvas.style.display = 'none';
  signalReady(false);
}
