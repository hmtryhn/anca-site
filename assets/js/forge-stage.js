import { _t3 } from './viewer.js';

const {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator,
  MeshPhysicalMaterial, ShaderMaterial, Points, PointLight, SpotLight,
  Mesh, PlaneGeometry, BufferGeometry, BufferAttribute, Object3D,
  Vector3, Vector4, Matrix4, Box3, Quaternion, CanvasTexture,
  GLTFLoader, DRACOLoader, createGemSystem, centreGem,
  ACESFilmicToneMapping, EquirectangularReflectionMapping, LinearSRGBColorSpace, DoubleSide, MathUtils, base
} = _t3;

const ADDITIVE = 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => innerWidth <= 760;
const TARGET_FRAME_MS = 1000 / 60 - 0.6;
const stageVis = { hero: 1, cushion: 0 };
const isActive3D = id => stageVis[id] > 0.01 && (id === 'hero' ? stageVis.hero >= stageVis.cushion : stageVis.cushion > stageVis.hero);

function buildDarkStudioEnv(renderer, mode = 'gold') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d');

  const drawStrip = (cx, cy, w, h, rot, inner, mid, outer = 'rgba(0,0,0,0)') => {
    x.save();
    x.translate(cx, cy);
    x.rotate(rot);
    const rad = Math.max(w, h) * 0.55;
    const g = x.createRadialGradient(0, 0, Math.max(2, rad * 0.06), 0, 0, rad);
    g.addColorStop(0, inner);
    g.addColorStop(0.46, mid);
    g.addColorStop(1, outer);
    x.fillStyle = g;
    x.scale(w / Math.max(w, h), h / Math.max(w, h));
    x.beginPath();
    x.arc(0, 0, rad, 0, Math.PI * 2);
    x.fill();
    x.restore();
  };

  if (mode === 'gold') {

    const bg = x.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#2e220e');
    bg.addColorStop(0.38, '#1a1207');
    bg.addColorStop(0.68, '#0e0903');
    bg.addColorStop(1.0, '#201507');
    x.fillStyle = bg;
    x.fillRect(0, 0, 512, 256);

    drawStrip(134, 66, 225, 76, -0.18, 'rgba(255,252,238,1)', 'rgba(244,210,132,0.62)');
    drawStrip(366, 80, 205, 70, 0.20, 'rgba(255,250,232,0.98)', 'rgba(232,196,118,0.54)');

    drawStrip(256, 22, 280, 34, 0.0, 'rgba(255,255,248,1)', 'rgba(255,238,184,0.72)');

    drawStrip(48, 134, 38, 155, 0.08, 'rgba(255,248,224,0.92)', 'rgba(210,166,88,0.38)');
    drawStrip(464, 132, 36, 150, -0.08, 'rgba(255,246,220,0.88)', 'rgba(204,160,82,0.35)');

    drawStrip(256, 168, 460, 44, 0.0, 'rgba(12,8,3,0.96)', 'rgba(20,13,5,0.52)');

    drawStrip(256, 234, 240, 28, 0.0, 'rgba(238,194,112,0.44)', 'rgba(148,102,38,0.16)');
  } else {

    const bg = x.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0.0, '#eef0f3');
    bg.addColorStop(0.28, '#c6cacf');
    bg.addColorStop(0.50, '#72767d');
    bg.addColorStop(0.70, '#2a2c30');
    bg.addColorStop(0.86, '#7a7e86');
    bg.addColorStop(1.0, '#b8bcc2');
    x.fillStyle = bg;
    x.fillRect(0, 0, 512, 256);

    drawStrip(132, 56, 225, 62, -0.18, 'rgba(255,255,255,1)', 'rgba(232,234,238,0.82)');
    drawStrip(372, 74, 210, 56, 0.16, 'rgba(255,255,255,0.98)', 'rgba(222,225,230,0.78)');
    drawStrip(256, 20, 290, 36, 0.0, 'rgba(255,255,255,1)', 'rgba(236,238,242,0.72)');
    drawStrip(256, 158, 220, 42, 0.0, 'rgba(236,238,242,0.82)', 'rgba(170,174,180,0.34)');

    x.fillStyle = '#060708';
    x.fillRect(0, 108, 512, 24);
    x.fillRect(14, 52, 28, 156);
    x.fillRect(470, 52, 28, 156);
    drawStrip(256, 198, 420, 22, 0.0, 'rgba(8,9,11,0.92)', 'rgba(22,24,28,0.35)');
  }

  const tex = new CanvasTexture(c);
  tex.mapping = EquirectangularReflectionMapping;
  const pm = new PMREMGenerator(renderer);
  const envScene = new Scene();
  envScene.background = tex;
  const out = pm.fromScene(envScene, mode === 'gold' ? 0.015 : 0.011).texture;
  tex.dispose();
  pm.dispose();
  return out;
}

function buildDiamondFireEnv() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const x = c.getContext('2d');

  const bg = x.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0.0, '#f4f6f9');
  bg.addColorStop(0.32, '#b8bec8');
  bg.addColorStop(0.62, '#7d838d');
  bg.addColorStop(0.85, '#565b64');
  bg.addColorStop(1.0, '#a8aeb8');
  x.fillStyle = bg;
  x.fillRect(0, 0, 1024, 512);

  x.fillStyle = '#040506';
  for (let i = 0; i < 16; i++) {
    const px = (i / 16) * 1024 + 6;
    const w = (i % 3 === 0) ? 36 : 24;
    const h = 88 + (i % 4) * 32;
    const py = 36 + (i % 3) * 64;
    x.fillRect(px, py, w, h);
  }
  for (let i = 0; i < 10; i++) {
    x.fillRect(i * 102 + 16, 260 + (i % 2) * 34, 44, 46);
  }

  x.fillStyle = '#ffffff';
  for (let i = 0; i < 16; i++) {
    const px = (i / 16) * 1024 + 42;
    x.fillRect(px, 28 + (i % 3) * 56, 28, 92);
  }

  const fire = [
    [180, 165, 18, '#4cb4ff'], [370, 150, 17, '#ffcf64'], [560, 170, 18, '#5de0ff'],
    [740, 155, 17, '#c27cff'], [910, 175, 16, '#ffa84c'], [270, 315, 18, '#58c4ff'],
    [510, 325, 17, '#ffc258'], [720, 310, 18, '#76e2ff'], [860, 330, 16, '#cc88ff'],
  ];
  for (const [cx, cy, r, col] of fire) {
    const g = x.createRadialGradient(cx, cy, 1, cx, cy, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, col);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fill();
  }

  const tex = new CanvasTexture(c);
  tex.mapping = EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

function buildSurfaceCloud(root, maxSamples = 2800) {
  const pts = [];
  root.updateMatrixWorld(true);
  const invRoot = new Matrix4().copy(root.matrixWorld).invert();
  const v = new Vector3();
  let totalVerts = 0;
  root.traverse(o => { if (o.isMesh && o.geometry?.attributes?.position) totalVerts += o.geometry.attributes.position.count; });
  const stride = Math.max(1, Math.floor(totalVerts / maxSamples));
  root.traverse(o => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    const pos = o.geometry.attributes.position;
    const m = new Matrix4().multiplyMatrices(invRoot, o.matrixWorld);
    for (let i = 0; i < pos.count; i += stride) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(m);
      pts.push(v.x, v.y, v.z);
    }
  });
  return new Float32Array(pts);
}

function raycastCloud(cloud, rayOriginLocal, rayDirLocal, radiusTol) {
  const ox = rayOriginLocal.x, oy = rayOriginLocal.y, oz = rayOriginLocal.z;
  const dx = rayDirLocal.x, dy = rayDirLocal.y, dz = rayDirLocal.z;
  const tol2 = radiusTol * radiusTol;
  let bestT = Infinity, bx = 0, by = 0, bz = 0, found = false;
  for (let i = 0; i < cloud.length; i += 3) {
    const px = cloud[i] - ox, py = cloud[i + 1] - oy, pz = cloud[i + 2] - oz;
    const t = px * dx + py * dy + pz * dz;
    if (t <= 0) continue;
    const cx = px - t * dx, cy = py - t * dy, cz = pz - t * dz;
    const d2 = cx * cx + cy * cy + cz * cz;
    if (d2 < tol2 && t < bestT) {
      bestT = t; bx = cloud[i]; by = cloud[i + 1]; bz = cloud[i + 2]; found = true;
    }
  }
  return found ? new Vector3(bx, by, bz) : null;
}

function makeAdaptiveDpr(renderer, initialDpr) {
  let dpr = initialDpr, samples = 0, sumMs = 0, reduced = false;
  return (frameMs) => {
    if (reduced || frameMs > 400) return;
    samples++; sumMs += frameMs;
    if (samples === 16) {
      const avg = sumMs / samples;
      if (avg > 38 && dpr > 1.0) {
        dpr = Math.max(0.85, +(dpr * 0.72).toFixed(2));
        renderer.setPixelRatio(dpr);
        reduced = true;
      }
      samples = 0; sumMs = 0;
    }
  };
}

export async function mountForgeHero(section) {
  const mountEl = section.querySelector('[data-forge-canvas]');
  if (!mountEl || mountEl._forgeHero) return mountEl?._forgeHero;
  const glbUrl = mountEl.dataset.glb || (base + 'dragon-ring.glb');

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  const initDpr = isMobile()
    ? Math.min(devicePixelRatio || 1, 1.75)
    : Math.min(Math.max(devicePixelRatio || 1, 1.5), 2);
  renderer.setPixelRatio(initDpr);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const cv = renderer.domElement;
  cv.setAttribute('aria-hidden', 'true');
  cv.style.touchAction = 'pan-y';

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.05, 80);
  scene.environment = buildDarkStudioEnv(renderer, 'gold');

  const draco = new DRACOLoader().setDecoderPath(base + 'draco/');
  const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync(glbUrl);
  draco.dispose();

  const pivot = new Object3D();
  const ring = gltf.scene;
  ring.updateMatrixWorld(true);
  const rawBox = new Box3().setFromObject(ring);
  const rawCenter = rawBox.getCenter(new Vector3());
  const rawSize = rawBox.getSize(new Vector3());
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
  ring.position.sub(rawCenter);
  const normScale = 2.24 / maxDim;
  ring.scale.setScalar(normScale);
  pivot.add(ring);
  scene.add(pivot);

  const HERO_X = 0.22;
  const HERO_Y = 0.56;
  const HERO_Z = -0.04;
  pivot.rotation.set(HERO_X, HERO_Y, HERO_Z);
  pivot.updateMatrixWorld(true);

  const cloud = buildSurfaceCloud(ring, isMobile() ? 1600 : 2800);

  const HEAT_N = 16;
  const heatPts = Array.from({ length: HEAT_N }, () => new Vector4(0, 0, 0, 0));
  let heatHead = 0;

  function seedOpeningEmbers() {
    for (let i = 0; i < HEAT_N; i++) heatPts[i].set(0, 0, 0, 0);
    const targets = [
      new Vector3(-0.22 / normScale, 0.84 / normScale, 0.14 / normScale),
      new Vector3(0.06 / normScale, 0.78 / normScale, 0.20 / normScale),
      new Vector3(0.28 / normScale, 0.56 / normScale, 0.24 / normScale),
      new Vector3(-0.40 / normScale, 0.52 / normScale, 0.08 / normScale),
    ];
    targets.forEach((tg, idx) => {
      let bestD = Infinity, bx = tg.x, by = tg.y, bz = tg.z;
      for (let i = 0; i < cloud.length; i += 3) {
        const dx = cloud[i] - tg.x, dy = cloud[i + 1] - tg.y, dz = cloud[i + 2] - tg.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < bestD) { bestD = d2; bx = cloud[i]; by = cloud[i + 1]; bz = cloud[i + 2]; }
      }
      heatPts[idx].set(bx, by, bz, calm ? 0.45 : (0.94 - idx * 0.08));
    });
    heatHead = 4;
  }
  seedOpeningEmbers();

  const heatUniforms = {
    uHeatPts: { value: heatPts },
    uHeatRadius: { value: 0.34 / normScale },
    uWaveCenter: { value: new Vector3(0, 0, 0) },
    uWavePower: { value: 0.0 },
    uTime: { value: 0.0 },
  };

  const goldMat = new MeshPhysicalMaterial({
    metalness: 1.0,
    roughness: 0.095,
    clearcoat: 0.30,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.82,
    side: DoubleSide,
  });
  goldMat.color.setRGB(1.0, 0.785, 0.30, LinearSRGBColorSpace);

  goldMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, heatUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vForgeLocal;\nvarying vec3 vForgeNorm;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvForgeLocal = position;\nvForgeNorm = normalize(normal);`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vForgeLocal;
        varying vec3 vForgeNorm;
        uniform vec4 uHeatPts[${HEAT_N}];
        uniform float uHeatRadius;
        uniform vec3 uWaveCenter;
        uniform float uWavePower;
        uniform float uTime;

        vec3 forgeEmber(float h, float ridge, float crevice) {
          vec3 deepCrimson = vec3(0.62, 0.006, 0.0);
          vec3 emberRed    = vec3(1.24, 0.075, 0.0);
          vec3 vividOrange = vec3(1.66, 0.30,  0.0);
          vec3 hotYellow   = vec3(2.02, 0.84,  0.0);

          float localH = clamp(h * mix(0.42, 1.12, ridge) * (1.0 - crevice * 0.58), 0.0, 0.98);
          vec3 col = mix(vec3(0.0), deepCrimson, smoothstep(0.02, 0.20, localH));
          col      = mix(col,       emberRed,    smoothstep(0.18, 0.46, localH));
          col      = mix(col,       vividOrange, smoothstep(0.42, 0.74, localH));
          col      = mix(col,       hotYellow,   smoothstep(0.70, 0.96, localH));
          float depthMod = mix(0.30, 1.08, ridge) * mix(1.0, 0.46, crevice);
          return col * depthMod;
        }
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float fHeat = 0.0;
        for (int i = 0; i < ${HEAT_N}; i++) {
          float w = uHeatPts[i].w;
          if (w > 0.004) {
            float d = length(vForgeLocal - uHeatPts[i].xyz);
            float spread = uHeatRadius * (0.64 + (1.0 - clamp(w, 0.0, 1.0)) * 0.56);
            fHeat += w * exp(-(d * d) / (spread * spread));
          }
        }
        if (uWavePower > 0.004) {
          float dw = length(vForgeLocal - uWaveCenter);
          float rw = uHeatRadius * 1.10;
          fHeat += uWavePower * exp(-(dw * dw) / (rw * rw));
        }
        fHeat = clamp(fHeat, 0.0, 0.98);
        float shimmer = 0.95 + 0.05 * sin(uTime * 10.5 + vForgeLocal.x * 16.0 + vForgeLocal.y * 11.0);
        fHeat *= shimmer;

        vec3 fN = normalize(vForgeNorm);
        vec3 dPx = dFdx(vForgeLocal);
        vec3 dPy = dFdy(vForgeLocal);
        vec3 dNx = dFdx(fN);
        vec3 dNy = dFdy(fN);
        float lenX = max(length(dPx), 1e-5);
        float lenY = max(length(dPy), 1e-5);
        float meanCurv = (dot(dNx, dPx / lenX) + dot(dNy, dPy / lenY)) * 0.5;
        float fCrevice = clamp(-meanCurv * 1.25, 0.0, 1.0);
        float fConvex  = clamp(meanCurv * 0.95 + 0.5, 0.0, 1.0);
        float fDirRel  = clamp(dot(fN, normalize(vec3(0.28, 0.72, 0.64))) * 0.5 + 0.5, 0.0, 1.0);
        float fRidge   = clamp(mix(fDirRel, fConvex, 0.62), 0.0, 1.0);

        roughnessFactor = mix(roughnessFactor, 0.19, smoothstep(0.25, 0.92, fHeat) * 0.40);
        float heatDarken = mix(1.0, mix(0.20, 0.66, fRidge), smoothstep(0.08, 0.72, fHeat));
        diffuseColor.rgb *= mix(1.0, 0.76, fCrevice) * heatDarken;
      `)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>

        vec3 outerHalo = vec3(0.42, 0.025, 0.0) * smoothstep(0.01, 0.30, fHeat) * (1.0 - smoothstep(0.32, 0.78, fHeat));
        totalEmissiveRadiance += forgeEmber(fHeat, fRidge, fCrevice) + outerHalo;
      `);
  };

  ring.traverse(o => { if (o.isMesh) o.material = goldMat; });

  const keyLight = new SpotLight(0xfff5de, 26, 18, 0.58, 0.80, 1.5);
  keyLight.position.set(2.4, 3.4, 4.4);
  scene.add(keyLight);

  const rimLight = new PointLight(0xfff1ce, 11, 12, 1.5);
  rimLight.position.set(-3.0, 2.2, -1.8);
  scene.add(rimLight);

  const fillLight = new PointLight(0xffecc2, 6.5, 13, 1.5);
  fillLight.position.set(-2.2, 0.9, 3.2);
  scene.add(fillLight);

  const moltenUnder = new PointLight(0xff8e24, 3.6, 8, 1.7);
  moltenUnder.position.set(0.1, -2.05, 1.0);
  scene.add(moltenUnder);

  const torchLight = new PointLight(0xff4e08, 0, 5.5, 1.8);
  torchLight.position.set(0.1, 0.5, 1.1);
  scene.add(torchLight);

  const floorUniforms = { uTime: { value: 0 }, uBoost: { value: 0 } };
  const floorMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: ADDITIVE,
    uniforms: floorUniforms,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      precision mediump float;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uBoost;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r2 = dot(p, p);
        float soft = exp(-r2 * 4.5);
        float edge = smoothstep(0.94, 0.22, length(p));
        float pulse = 0.92 + 0.08 * sin(uTime * 1.9);
        vec3 col = mix(vec3(0.68, 0.20, 0.01), vec3(1.0, 0.44, 0.05), exp(-r2 * 6.5));
        float alpha = soft * edge * (0.20 + uBoost * 0.16) * pulse;
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
  });
  const floorMesh = new Mesh(new PlaneGeometry(3.8, 2.8), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0.0, -1.24, 0.0);
  scene.add(floorMesh);

  const SPARK_N = isMobile() ? 18 : 34;
  const sPos = new Float32Array(SPARK_N * 3);
  const sVel = new Float32Array(SPARK_N * 3);
  const sLife = new Float32Array(SPARK_N);
  const sSize = new Float32Array(SPARK_N);
  const spawnSpark = (i, originWorld) => {
    if (originWorld) {
      sPos[i * 3] = originWorld.x + (Math.random() - 0.5) * 0.16;
      sPos[i * 3 + 1] = originWorld.y + (Math.random() - 0.5) * 0.14;
      sPos[i * 3 + 2] = originWorld.z + (Math.random() - 0.5) * 0.14;
      sVel[i * 3] = (Math.random() - 0.5) * 0.28;
      sVel[i * 3 + 1] = 0.42 + Math.random() * 0.52;
      sVel[i * 3 + 2] = (Math.random() - 0.5) * 0.20;
      sLife[i] = 0.85 + Math.random() * 0.6;
      sSize[i] = 3.6 + Math.random() * 3.4;
    } else {
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.30 + Math.random() * 1.05;
      sPos[i * 3] = Math.cos(ang) * rad;
      sPos[i * 3 + 1] = -1.10 + Math.random() * 0.36;
      sPos[i * 3 + 2] = Math.sin(ang) * rad * 0.60;
      sVel[i * 3] = (Math.random() - 0.5) * 0.10;
      sVel[i * 3 + 1] = 0.24 + Math.random() * 0.40;
      sVel[i * 3 + 2] = (Math.random() - 0.5) * 0.10;
      sLife[i] = Math.random();
      sSize[i] = 2.2 + Math.random() * 2.6;
    }
  };
  for (let i = 0; i < SPARK_N; i++) spawnSpark(i);
  const sparkGeo = new BufferGeometry();
  sparkGeo.setAttribute('position', new BufferAttribute(sPos, 3));
  sparkGeo.setAttribute('aLife', new BufferAttribute(sLife, 1));
  sparkGeo.setAttribute('aSize', new BufferAttribute(sSize, 1));
  const sparkMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: ADDITIVE,
    vertexShader: `
      attribute float aLife;
      attribute float aSize;
      varying float vLife;
      void main() {
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (4.6 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      precision mediump float;
      varying float vLife;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 4.5);
        float env = smoothstep(0.0, 0.2, vLife) * smoothstep(1.0, 0.3, vLife);
        vec3 col = mix(vec3(1.0, 0.24, 0.0), vec3(1.0, 0.78, 0.12), core);
        gl_FragColor = vec4(col, core * env * 0.78);
      }
    `,
  });
  scene.add(new Points(sparkGeo, sparkMat));
  let sparkCursor = 0;

  function fit() {
    const w = mountEl.clientWidth, h = mountEl.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const mob = w <= 760;
    const vFov = MathUtils.degToRad(camera.fov * 0.5);
    const hFov = Math.atan(Math.tan(vFov) * camera.aspect);
    if (mob) {

      const fitD = (1.14 / Math.sin(Math.min(vFov, hFov))) * 0.94;
      camera.position.set(0.02, 0.06, fitD);
      camera.lookAt(0.02, 0.0, 0);
    } else {
      const fitD = (1.16 / Math.sin(Math.min(vFov, hFov))) * 1.12;
      camera.position.set(-0.76, 0.24, fitD);
      camera.lookAt(-0.48, 0.11, 0);
    }
  }
  fit();
  new ResizeObserver(fit).observe(mountEl);

  let simTime = 0;
  let lastInteract = -10;
  let targetTiltX = 0, targetTiltY = 0, curTiltX = 0, curTiltY = 0;
  let lastHeatWorld = new Vector3(0.15, 0.55, 0.35);
  let activeTorch = 0.65;
  const invRingMat = new Matrix4();
  const tmpRayOrigin = new Vector3(), tmpRayDir = new Vector3(), tmpVec = new Vector3();

  function heatAtNDC(nx, ny, boost = 0.98) {
    lastInteract = simTime;
    targetTiltY = nx * 0.22;
    targetTiltX = -ny * 0.13;

    tmpVec.set(nx, ny, 0.5).unproject(camera);
    tmpRayOrigin.copy(camera.position);
    tmpRayDir.copy(tmpVec).sub(tmpRayOrigin).normalize();

    ring.updateMatrixWorld(true);
    invRingMat.copy(ring.matrixWorld).invert();
    const lo = tmpRayOrigin.clone().applyMatrix4(invRingMat);
    const ld = tmpRayDir.clone().transformDirection(invRingMat).normalize();

    const hit = raycastCloud(cloud, lo, ld, 0.25 / normScale);
    if (hit) {
      let merged = false;
      for (let i = 0; i < HEAT_N; i++) {
        if (heatPts[i].w > 0.15 && hit.distanceToSquared(heatPts[i]) < (0.15 / normScale) ** 2) {
          heatPts[i].x = heatPts[i].x * 0.6 + hit.x * 0.4;
          heatPts[i].y = heatPts[i].y * 0.6 + hit.y * 0.4;
          heatPts[i].z = heatPts[i].z * 0.6 + hit.z * 0.4;
          heatPts[i].w = Math.min(1.06, heatPts[i].w + 0.28 * boost);
          merged = true;
          break;
        }
      }
      if (!merged) {
        heatPts[heatHead].set(hit.x, hit.y, hit.z, Math.min(1.02, boost));
        heatHead = (heatHead + 1) % HEAT_N;
      }
      lastHeatWorld.copy(hit).applyMatrix4(ring.matrixWorld);
      activeTorch = Math.min(1.0, activeTorch + 0.36);
      if (!calm && Math.random() < 0.72) {
        spawnSpark(sparkCursor, lastHeatWorld);
        sparkCursor = (sparkCursor + 1) % SPARK_N;
      }
      return true;
    }
    return false;
  }

  const onPointer = (clientX, clientY, boost = 0.96) => {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = ((clientX - r.left) / r.width) * 2 - 1;
    const ny = -((clientY - r.top) / r.height) * 2 + 1;
    heatAtNDC(nx, ny, boost);
  };
  section.addEventListener('pointermove', e => onPointer(e.clientX, e.clientY, e.pointerType === 'touch' ? 1.04 : 0.94), { passive: true });
  section.addEventListener('pointerdown', e => onPointer(e.clientX, e.clientY, 1.08), { passive: true });
  section.addEventListener('pointerleave', () => { targetTiltX = 0; targetTiltY = 0; }, { passive: true });

  function stepFrame(dt, skipRender = false) {
    simTime += dt;
    heatUniforms.uTime.value = simTime;
    floorUniforms.uTime.value = simTime;

    const swayY = Math.sin(simTime * 0.48) * 0.24;
    const swayX = Math.sin(simTime * 0.65) * 0.04;
    curTiltX += (targetTiltX - curTiltX) * Math.min(1, dt * 4.5);
    curTiltY += (targetTiltY - curTiltY) * Math.min(1, dt * 4.5);
    pivot.rotation.y = HERO_Y + swayY + curTiltY;
    pivot.rotation.x = HERO_X + swayX + curTiltX;

    let maxHeat = 0;
    for (let i = 0; i < HEAT_N; i++) {
      if (heatPts[i].w > 0) {
        heatPts[i].w = Math.max(0, heatPts[i].w - dt * 0.38);
        if (heatPts[i].w > maxHeat) maxHeat = heatPts[i].w;
      }
    }

    if (simTime > 5.5 && (simTime - lastInteract) > 3.2) {
      const cycle = ((simTime - 5.5) % 6.6) / 6.6;
      if (cycle < 0.42) {
        const k = cycle / 0.42;
        const env = Math.sin(k * Math.PI);
        const ang = (k - 0.5) * 2.1;
        heatUniforms.uWaveCenter.value.set(
          (Math.sin(ang) * 0.78) / normScale,
          (Math.cos(ang) * 0.54 + 0.08) / normScale,
          (Math.cos(ang * 0.7) * 0.30) / normScale
        );
        heatUniforms.uWavePower.value = env * 0.86;
        maxHeat = Math.max(maxHeat, env * 0.82);
      } else {
        heatUniforms.uWavePower.value = 0;
      }
    } else {
      heatUniforms.uWavePower.value *= Math.max(0, 1 - dt * 3.5);
    }

    activeTorch = Math.max(0, activeTorch - dt * 0.42);
    torchLight.position.lerp(lastHeatWorld.clone().add(new Vector3(0, 0.05, 0.62)), Math.min(1, dt * 8));
    torchLight.intensity = Math.max(activeTorch * 14, maxHeat * 11);
    moltenUnder.intensity = 3.4 + Math.sin(simTime * 2.2) * 0.6 + maxHeat * 3.5;
    floorUniforms.uBoost.value = maxHeat;

    for (let i = 0; i < SPARK_N; i++) {
      sLife[i] -= dt * 0.38;
      if (sLife[i] <= 0) spawnSpark(i);
      else {
        sPos[i * 3] += (sVel[i * 3] + Math.sin(simTime * 2.2 + i) * 0.07) * dt;
        sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt;
        sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
      }
    }
    sparkGeo.attributes.position.needsUpdate = true;
    sparkGeo.attributes.aLife.needsUpdate = true;

    if (!skipRender) renderer.render(scene, camera);
  }

  mountEl.append(cv);
  section.classList.add('is-live');

  if (calm) {
    stepFrame(0.016);
    return (mountEl._forgeHero = { heatAtNDC, stepFrame, seedOpeningEmbers, getMaxHeat: () => Math.max(...heatPts.map(p => p.w)) });
  }

  new IntersectionObserver(([e]) => { stageVis.hero = e.isIntersecting ? e.intersectionRatio : 0; }, { threshold: [0, 0.1, 0.3, 0.5, 0.7, 1] }).observe(section);
  const checkDpr = makeAdaptiveDpr(renderer, initDpr);

  let manualMode = false;
  let lastRender = performance.now();
  renderer.setAnimationLoop(() => {
    if (manualMode || !isActive3D('hero') || document.hidden) { lastRender = performance.now(); return; }
    const now = performance.now();
    const ms = now - lastRender;
    if (ms < TARGET_FRAME_MS) return;
    lastRender = now;
    checkDpr(ms);
    stepFrame(Math.min(0.12, Math.max(0.001, ms * 0.001)));
  });

  return (mountEl._forgeHero = {
    heatAtNDC,
    stepFrame,
    setManual: v => { manualMode = !!v; },
    resetOpening: () => { simTime = 0; lastInteract = -10; seedOpeningEmbers(); },
    getMaxHeat: () => Math.max(...heatPts.map(p => p.w), heatUniforms.uWavePower.value),
    getStats: () => ({ dpr: renderer.getPixelRatio(), aa: !!renderer.getContext().getContextAttributes()?.antialias })
  });
}

export async function mountCushionStage(section) {
  const mountEl = section.querySelector('[data-cushion-canvas]');
  if (!mountEl || mountEl._cushionStage) return mountEl?._cushionStage;
  const glbUrl = mountEl.dataset.glb || (base + 'cushion-ring.glb');

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  const initDpr = isMobile()
    ? Math.min(devicePixelRatio || 1, 1.75)
    : Math.min(Math.max(devicePixelRatio || 1, 1.5), 2);
  renderer.setPixelRatio(initDpr);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const cv = renderer.domElement;
  cv.setAttribute('aria-hidden', 'true');
  cv.style.touchAction = 'pan-y';

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.05, 80);
  scene.environment = buildDarkStudioEnv(renderer, 'platinum');

  const draco = new DRACOLoader().setDecoderPath(base + 'draco/');
  const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync(glbUrl);
  draco.dispose();

  const pivot = new Object3D();
  const ring = gltf.scene;

  const metalMat = new MeshPhysicalMaterial({
    metalness: 1.0,
    roughness: 0.048,
    clearcoat: 0.36,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.48,
    side: DoubleSide,
  });
  metalMat.color.setRGB(0.96, 0.96, 0.96, LinearSRGBColorSpace);

  const stones = [];
  ring.traverse(o => {
    if (!o.isMesh) return;
    if (/^gem/i.test(o.name) || /gem/i.test(o.material?.name || '')) stones.push(o);
    else o.material = metalMat;
  });

  const gemMats = [];
  const diamondFireTex = stones.length ? buildDiamondFireEnv() : null;
  if (stones.length) {
    const gems = createGemSystem(renderer, base + 'env-gem-002.exr');
    stones.forEach(o => {
      centreGem(o);
      const m = gems.apply(o, 'diamond');
      m.uniforms.envMap.value = diamondFireTex;
      m.uniforms.gammaFactor.value = 1.32;
      m.uniforms.rIndexDelta.value = 0.056;
      m.uniforms.envMapIntensity.value = 1.76;
      m.uniforms.reflectivity.value = 0.86;
      m.uniforms.absorptionFactor.value = 0.96;
      m.uniforms.boostFactors.value.set(1.16, 1.16, 1.20);
      gemMats.push(m);
    });
  }

  ring.updateMatrixWorld(true);
  const rawBox = new Box3().setFromObject(ring);
  const rawCenter = rawBox.getCenter(new Vector3());
  const rawSize = rawBox.getSize(new Vector3());
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z) || 1;
  ring.position.sub(rawCenter);
  ring.scale.setScalar(2.00 / maxDim);
  pivot.add(ring);
  scene.add(pivot);

  const BASE_RX = 0.34;
  const BASE_RY = 0.44;
  pivot.rotation.set(BASE_RX, BASE_RY, -0.05);

  const keyLight = new PointLight(0xffffff, 26, 15, 1.45);
  keyLight.position.set(2.0, 2.4, 3.5);
  scene.add(keyLight);

  const fillLight = new PointLight(0xf6f7f9, 10, 14, 1.45);
  fillLight.position.set(-2.4, 1.1, 2.8);
  scene.add(fillLight);

  const rimLight = new PointLight(0xf4f6f9, 13, 12, 1.45);
  rimLight.position.set(-2.8, 1.5, -1.6);
  scene.add(rimLight);

  function fit() {
    const w = mountEl.clientWidth, h = mountEl.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const mob = w <= 760;
    const vFov = MathUtils.degToRad(camera.fov * 0.5);
    const hFov = Math.atan(Math.tan(vFov) * camera.aspect);
    if (mob) {
      const fitD = (1.16 / Math.sin(hFov)) * 0.96;
      camera.position.set(0, 0.30, fitD);
      camera.lookAt(0, 0.16, 0);
    } else {
      const fitD = (1.20 / Math.sin(Math.min(vFov, hFov))) * 1.16;
      camera.position.set(-0.56, 0.32, fitD);
      camera.lookAt(-0.36, 0.20, 0);
    }
  }
  fit();
  new ResizeObserver(fit).observe(mountEl);

  let simTime = 0, lastMove = -10;
  let ptrX = 0.28, ptrY = 0.24, smoothX = 0.28, smoothY = 0.24;
  const setLight = (nx, ny) => {
    ptrX = Math.max(-1, Math.min(1, nx));
    ptrY = Math.max(-1, Math.min(1, ny));
    lastMove = simTime;
  };
  const onPtr = (cx, cy) => {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    setLight(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  };
  section.addEventListener('pointermove', e => onPtr(e.clientX, e.clientY), { passive: true });
  section.addEventListener('pointerdown', e => onPtr(e.clientX, e.clientY), { passive: true });

  mountEl.append(cv);
  section.classList.add('is-live');

  const envQuat = new Quaternion();
  const axisX = new Vector3(1, 0, 0);
  const axisY = new Vector3(0, 1, 0);
  const qx = new Quaternion(), qy = new Quaternion();

  function applyOpticalPose(lx, ly, sway = 0) {
    keyLight.position.set(lx * 3.6, ly * 2.5 + 1.0, 3.2 - Math.abs(lx) * 0.5);
    rimLight.position.set(-lx * 2.8, 1.5 - ly * 1.1, -1.7);
    pivot.rotation.y = BASE_RY + sway + lx * 0.34;
    pivot.rotation.x = BASE_RX - ly * 0.16;
    qx.setFromAxisAngle(axisX, ly * 0.72);
    qy.setFromAxisAngle(axisY, -lx * 1.15 - sway * 0.85);
    envQuat.multiplyQuaternions(qy, qx);
    for (const m of gemMats) {
      if (diamondFireTex && m.uniforms.envMap.value !== diamondFireTex) m.uniforms.envMap.value = diamondFireTex;
      m.uniforms.envMapRotation.value = lx * 0.95 + sway * 0.7;
      m.uniforms.envMapRotationQuat.value.set(envQuat.x, envQuat.y, envQuat.z, envQuat.w);
    }
  }

  function stepFrame(dt, skipRender = false) {
    simTime += dt;
    if (simTime - lastMove > 3.0) {
      ptrX = Math.sin(simTime * 0.72) * 0.78;
      ptrY = Math.sin(simTime * 1.18) * 0.42 + 0.14;
    }
    smoothX += (ptrX - smoothX) * Math.min(1, dt * 5.5);
    smoothY += (ptrY - smoothY) * Math.min(1, dt * 5.5);
    applyOpticalPose(smoothX, smoothY, Math.sin(simTime * 0.38) * 0.20);
    if (!skipRender) renderer.render(scene, camera);
  }

  if (calm) {
    applyOpticalPose(0.36, 0.28, 0);
    renderer.render(scene, camera);
    return (mountEl._cushionStage = { setLight, stepFrame });
  }

  new IntersectionObserver(([e]) => { stageVis.cushion = e.isIntersecting ? e.intersectionRatio : 0; }, { threshold: [0, 0.1, 0.3, 0.5, 0.7, 1] }).observe(section);
  const checkDpr = makeAdaptiveDpr(renderer, initDpr);

  let manualMode = false;
  let lastRender = performance.now();
  renderer.setAnimationLoop(() => {
    if (manualMode || !isActive3D('cushion') || document.hidden) { lastRender = performance.now(); return; }
    const now = performance.now();
    const ms = now - lastRender;
    if (ms < TARGET_FRAME_MS) return;
    lastRender = now;
    checkDpr(ms);
    stepFrame(Math.min(0.12, Math.max(0.001, ms * 0.001)));
  });

  return (mountEl._cushionStage = {
    setLight,
    stepFrame,
    setManual: v => { manualMode = !!v; },
    getStats: () => ({ dpr: renderer.getPixelRatio(), aa: !!renderer.getContext().getContextAttributes()?.antialias })
  });
}
