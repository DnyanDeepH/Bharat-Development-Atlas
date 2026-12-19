import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Check, ChevronDown, ChevronUp, Download, Pause, Play, RotateCcw } from 'lucide-react';
import {
  GLOBAL_PEER_BENCHMARKS,
  type GlobalPeerRecord,
} from '../data/citizenModulesData';
import { downloadDataUrl } from '../utils/downloadSnapshot';

export type GlobeMetricKey =
  | 'realGdpGrowthPct'
  | 'gdpPerCapitaNominalUsd'
  | 'gdpPerCapitaPppUsd'
  | 'cleanElectricitySharePct'
  | 'hdiScore';

export interface GlobeMetricMeta {
  label: string;
  shortLabel: string;
  unit: string;
  source: string;
  format: (v: number) => string;
}

interface GlobalPeersGlobe3DProps {
  metric: GlobeMetricKey;
  metricMeta: GlobeMetricMeta;
  selectedId: string;
  onSelectEconomy: (id: string) => void;
  isDark: boolean;
}

const EARTH_RADIUS = 1.65;
const HUB_COORDS: Record<string, { lat: number; lng: number; city: string }> = {
  india: { lat: 28.6, lng: 77.2, city: 'New Delhi' },
  vietnam: { lat: 21.0, lng: 105.8, city: 'Hanoi' },
  indonesia: { lat: -6.2, lng: 106.8, city: 'Jakarta' },
  china: { lat: 39.9, lng: 116.4, city: 'Beijing' },
  usa: { lat: 38.9, lng: -77.0, city: 'Washington D.C.' },
  eu: { lat: 50.8, lng: 4.4, city: 'Brussels' },
};

// Simplified accurate world polygons [lng, lat] for crisp procedural canvas map
const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
  // North America
  [[-168,66],[-162,70],[-138,69],[-122,71],[-98,68],[-84,65],[-78,56],[-66,60],[-56,52],[-60,44],[-70,42],[-75,35],[-81,25],[-83,30],[-94,29],[-97,22],[-90,21],[-84,10],[-79,8],[-84,13],[-93,16],[-105,20],[-112,30],[-117,32],[-124,42],[-130,54],[-140,60],[-155,58],[-166,60]],
  // Greenland
  [[-55,60],[-42,60],[-20,70],[-18,82],[-42,83],[-68,78],[-56,68]],
  // South America
  [[-79,9],[-72,11],[-60,8],[-50,0],[-35,-6],[-38,-14],[-42,-23],[-50,-32],[-58,-38],[-66,-46],[-69,-55],[-74,-50],[-72,-35],[-70,-18],[-81,-5],[-78,2]],
  // Europe
  [[-9,37],[-9,43],[-2,43],[2,51],[8,54],[10,58],[5,60],[12,66],[22,70],[30,70],[38,66],[48,66],[52,55],[42,46],[30,46],[26,41],[20,40],[14,45],[16,38],[10,44],[4,43],[-2,36]],
  // UK & Ireland
  [[-6,50],[2,51],[1,55],[-3,58],[-6,57],[-5,52]],
  [[-10,52],[-6,52],[-6,55],[-9,55]],
  // Africa
  [[-17,15],[-13,28],[-6,35],[10,37],[18,32],[32,31],[42,12],[51,11],[41,-1],[35,-16],[32,-26],[25,-34],[18,-34],[14,-22],[12,-6],[9,4],[0,5],[-8,5],[-16,11]],
  // Madagascar
  [[44,-25],[47,-25],[50,-14],[49,-12],[45,-17]],
  // Eurasia (Asia mainland)
  [[30,46],[38,44],[44,41],[52,40],[52,55],[48,66],[62,68],[80,72],[105,74],[130,72],[158,68],[172,66],[164,58],[156,50],[142,54],[136,44],[129,38],[122,38],[122,30],[119,23],[109,21],[106,10],[103,2],[99,10],[96,17],[88,22],[80,14],[77,8],[72,18],[67,24],[58,25],[50,30],[44,12],[36,18],[35,30],[36,36],[28,36],[26,40]],
  // Japan
  [[130,31],[134,33],[140,36],[142,41],[145,44],[140,42],[136,36],[131,33]],
  // Philippines
  [[120,18],[123,18],[126,7],[122,7],[120,14]],
  // Sumatra & Java & Borneo (Indonesia)
  [[95,5],[100,1],[106,-6],[104,-6],[99,-1]],
  [[106,-6],[115,-8],[114,-9],[106,-7]],
  [[109,2],[117,5],[118,0],[115,-4],[110,-3]],
  // Sri Lanka
  [[79.5,9.5],[81.8,7.5],[80.5,5.9],[79.8,7.2]],
  // Australia
  [[114,-22],[122,-18],[132,-12],[142,-11],[150,-22],[153,-28],[149,-37],[140,-38],[132,-32],[122,-34],[115,-34],[114,-26]],
  // New Zealand
  [[167,-46],[172,-43],[178,-37],[174,-35],[172,-41]],
  // Antarctica strip
  [[-180,-72],[-120,-74],[-60,-68],[0,-70],[60,-71],[120,-68],[180,-72],[180,-90],[-180,-90]],
];

// Bharat highlight silhouette [lng, lat]
const BHARAT_POLYGON: Array<[number, number]> = [
  [68.2,23.6],[70.0,27.5],[74.0,32.5],[74.5,36.8],[78.8,35.6],[81.0,30.4],
  [84.5,27.5],[88.2,27.8],[91.8,27.9],[96.8,28.5],[95.0,25.0],[92.8,22.5],
  [89.0,22.0],[85.0,19.8],[80.3,13.0],[77.5,8.1],[74.8,12.8],[72.8,19.0],[70.5,21.5],
];

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);

function latLngToVec3(lat: number, lng: number, radius: number, target: THREE.Vector3): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lng + 180);
  target.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return target;
}

function createEarthTextures(isDark: boolean): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const width = 2048;
  const height = 1024;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Roughness canvas (R=G=B: darker = smoother/glossier, lighter = rougher/matte)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 1024;
  rCanvas.height = 512;
  const rCtx = rCanvas.getContext('2d')!;

  // Ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (isDark) {
    grad.addColorStop(0, '#0B1D33');
    grad.addColorStop(0.5, '#0F2C4C');
    grad.addColorStop(1, '#0A192D');
  } else {
    grad.addColorStop(0, '#CBE0F5');
    grad.addColorStop(0.5, '#9EC3E8');
    grad.addColorStop(1, '#BDD6F0');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Ocean roughness (glossier)
  rCtx.fillStyle = isDark ? '#585858' : '#6A6A6A';
  rCtx.fillRect(0, 0, 1024, 512);

  const px = (lng: number, scale = 1) => ((lng + 180) / 360) * width * scale;
  const py = (lat: number, scale = 1) => ((90 - lat) / 180) * height * scale;

  // Graticule lines every 30 degrees
  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(30, 58, 138, 0.12)';
  ctx.lineWidth = 1;
  for (let lng = -180; lng <= 180; lng += 30) {
    ctx.beginPath();
    ctx.moveTo(px(lng), 0);
    ctx.lineTo(px(lng), height);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    ctx.beginPath();
    ctx.moveTo(0, py(lat));
    ctx.lineTo(width, py(lat));
    ctx.stroke();
  }

  // Continents
  ctx.fillStyle = isDark ? '#1E3249' : '#E9EEF4';
  ctx.strokeStyle = isDark ? '#4B6B8A' : '#7B94B0';
  ctx.lineWidth = 1.6;
  rCtx.fillStyle = '#CFCFCF';

  for (const poly of CONTINENT_POLYGONS) {
    ctx.beginPath();
    rCtx.beginPath();
    poly.forEach(([lng, lat], i) => {
      if (i === 0) {
        ctx.moveTo(px(lng), py(lat));
        rCtx.moveTo(px(lng, 0.5), py(lat, 0.5));
      } else {
        ctx.lineTo(px(lng), py(lat));
        rCtx.lineTo(px(lng, 0.5), py(lat, 0.5));
      }
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    rCtx.closePath();
    rCtx.fill();
  }

  // Bharat Highlight Silhouette
  ctx.beginPath();
  BHARAT_POLYGON.forEach(([lng, lat], i) => {
    if (i === 0) ctx.moveTo(px(lng), py(lat));
    else ctx.lineTo(px(lng), py(lat));
  });
  ctx.closePath();
  ctx.fillStyle = isDark ? 'rgba(245, 158, 11, 0.52)' : 'rgba(217, 119, 6, 0.42)';
  ctx.fill();
  ctx.strokeStyle = isDark ? '#FCD34D' : '#B45309';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;
  colorMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.needsUpdate = true;

  return { colorMap, roughnessMap };
}

function createSolarPanelTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0F2B6B';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= 128; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 64);
    ctx.stroke();
  }
  for (let y = 0; y <= 64; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildIsroSatellite(solarTex: THREE.CanvasTexture): THREE.Group {
  const sat = new THREE.Group();

  // 1. Gold MLI thermal foil bus
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b841,
    metalness: 0.85,
    roughness: 0.28,
  });
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.072, 8), goldMat);
  sat.add(bus);

  // 2. Solar wing connector struts
  const strutMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.7,
    roughness: 0.35,
  });
  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.30, 8), strutMat);
  strut.rotation.z = Math.PI / 2;
  sat.add(strut);

  // 3. Dual blue solar array wings
  const wingMat = new THREE.MeshStandardMaterial({
    map: solarTex,
    metalness: 0.4,
    roughness: 0.25,
    emissive: 0x0b2256,
    emissiveIntensity: 0.3,
  });
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.006, 0.062), wingMat);
  leftWing.position.set(-0.098, 0, 0);
  sat.add(leftWing);

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.006, 0.062), wingMat);
  rightWing.position.set(0.098, 0, 0);
  sat.add(rightWing);

  // 4. Parabolic high-gain dish antenna (facing Earth / +Z after lookAt)
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.3,
    roughness: 0.4,
    side: THREE.DoubleSide,
  });
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
    dishMat
  );
  dish.rotation.x = -Math.PI / 2;
  dish.position.set(0, 0, 0.048);
  sat.add(dish);

  // 5. Feed horn spike on dish
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.004, 0.032, 8), strutMat);
  horn.rotation.x = Math.PI / 2;
  horn.position.set(0, 0, 0.056);
  sat.add(horn);

  // 6. Optical payload ring / saffron accent collar
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    metalness: 0.2,
    roughness: 0.45,
  });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.0045, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.015, 0);
  sat.add(collar);

  return sat;
}

function getNormalizedMetricHeight(record: GlobalPeerRecord, metric: GlobeMetricKey): number {
  const maxVal = Math.max(...GLOBAL_PEER_BENCHMARKS.map((r) => r[metric]), 0.001);
  const raw = record[metric];
  const minVal = metric === 'hdiScore' ? 0.5 : 0;
  const norm = Math.max(0.08, (raw - minVal) / (maxVal - minVal));
  return 0.14 + norm * 0.78;
}

function isSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '').toLowerCase();
    return /swiftshader|llvmpipe|software|mesa offscreen|subzero/.test(renderer);
  } catch {
    return false;
  }
}

export default function GlobalPeersGlobe3D({
  metric,
  metricMeta,
  selectedId,
  onSelectEconomy,
  isDark,
}: GlobalPeersGlobe3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [controlsOpen, setControlsOpen] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglError, setWebglError] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{
    id: string;
    x: number;
    y: number;
    maxW: number;
  } | null>(null);

  // Refs synced into the Three.js loop without re-initializing WebGL context
  const metricRef = useRef(metric);
  const selectedIdRef = useRef(selectedId);
  const autoRotateRef = useRef(autoRotate);
  const onSelectRef = useRef(onSelectEconomy);
  const focusTargetRef = useRef<string | null>(null);
  const resetSignalRef = useRef(false);
  const captureFnRef = useRef<(() => string | null) | null>(null);

  metricRef.current = metric;
  selectedIdRef.current = selectedId;
  autoRotateRef.current = autoRotate;
  onSelectRef.current = onSelectEconomy;

  const selectedRecord = useMemo(
    () => GLOBAL_PEER_BENCHMARKS.find((r) => r.id === selectedId) ?? GLOBAL_PEER_BENCHMARKS[0],
    [selectedId]
  );

  const hoveredRecord = useMemo(
    () => (hoverInfo ? GLOBAL_PEER_BENCHMARKS.find((r) => r.id === hoverInfo.id) ?? null : null),
    [hoverInfo]
  );

  const handleSelectChip = (id: string) => {
    onSelectEconomy(id);
    focusTargetRef.current = id;
  };

  const handleResetView = () => {
    resetSignalRef.current = true;
    focusTargetRef.current = null;
  };

  const handleSavePng = () => {
    const dataUrl = captureFnRef.current?.();
    if (!dataUrl) return;
    downloadDataUrl(dataUrl, `bharat-global-peers-globe-${metric}.png`);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Respect prefers-reduced-motion
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      autoRotateRef.current = false;
      setAutoRotate(false);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const gl = renderer.getContext();
    const isSoftware = isSoftwareWebGL(gl);

    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.12 : 1.04;
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 480);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D globe comparing Bharat with global peer economies');
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDark ? '#060B16' : '#DCE8F5');

    // Environment reflections for metallic satellite & glossy oceans
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);

    // Frame Bharat cleanly toward camera at start
    const indiaNormal = latLngToVec3(HUB_COORDS.india.lat, HUB_COORDS.india.lng, 1, new THREE.Vector3());
    const initialCamPos = indiaNormal.clone().multiplyScalar(5.05);
    initialCamPos.y += 0.55;
    camera.position.copy(initialCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 2.85;
    controls.maxDistance = 8.4;
    controls.target.set(0, 0, 0);
    controls.update();

    // Camera transition state (immediately cancelled if user grabs canvas)
    let desiredCamPos: THREE.Vector3 | null = null;
    const cancelCamTween = () => {
      desiredCamPos = null;
      focusTargetRef.current = null;
      resetSignalRef.current = false;
    };
    controls.addEventListener('start', cancelCamTween);

    // Lighting rig: warm key + cool fill + rim + hemisphere
    const hemi = new THREE.HemisphereLight(
      isDark ? 0xaecbfa : 0xffffff,
      isDark ? 0x0f172a : 0x64748b,
      isDark ? 0.62 : 0.88
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, isDark ? 2.1 : 1.9);
    keyLight.position.set(6, 5, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(isDark ? 0x60a5fa : 0x93c5fd, isDark ? 1.15 : 0.65);
    rimLight.position.set(-6, -2, -5);
    scene.add(rimLight);

    // Starfield (subtle astronomical ambience in dark, soft crisp dust in light)
    const starCount = 850;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 14 + Math.random() * 16;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: isDark ? 0xcbd5e1 : 0x64748b,
      size: isDark ? 0.085 : 0.055,
      sizeAttenuation: true,
      transparent: true,
      opacity: isDark ? 0.72 : 0.25,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Earth Globe
    const { colorMap, roughnessMap } = createEarthTextures(isDark);
    colorMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 64, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      map: colorMap,
      roughnessMap,
      roughness: 0.78,
      metalness: 0.08,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earthMesh);

    // Subtle Equator Reference Ring
    const eqGeo = new THREE.TorusGeometry(EARTH_RADIUS + 0.012, 0.003, 8, 128);
    const eqMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0x38bdf8 : 0x1e3a8a,
      transparent: true,
      opacity: isDark ? 0.24 : 0.16,
    });
    const eqRing = new THREE.Mesh(eqGeo, eqMat);
    eqRing.rotation.x = Math.PI / 2;
    scene.add(eqRing);

    // Fresnel Atmospheric Shell (additive, depthWrite: false)
    const atmoGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.075, 48, 36);
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      uniforms: {
        uColor: { value: new THREE.Color(isDark ? 0x3b82f6 : 0x60a5fa) },
        uIntensity: { value: isDark ? 0.85 : 0.42 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(max(0.0, 0.68 - dot(vNormal, -viewDir)), 2.8);
          gl_FragColor = vec4(uColor, fresnel * uIntensity);
        }
      `,
    });
    const atmosphere = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmosphere);

    // 6 Clickable Economy Beacons (composite base + column + glowing cap + proxy hit cylinder)
    interface BeaconEntry {
      id: string;
      group: THREE.Group;
      normal: THREE.Vector3;
      column: THREE.Mesh;
      cap: THREE.Mesh;
      ring: THREE.Mesh;
      hitProxy: THREE.Mesh;
      colMat: THREE.MeshStandardMaterial;
      capMat: THREE.MeshStandardMaterial;
      currentHeight: number;
    }

    const baseRingGeo = new THREE.RingGeometry(0.045, 0.072, 24);
    const colGeo = new THREE.CylinderGeometry(0.026, 0.032, 1, 16);
    colGeo.translate(0, 0.5, 0); // scale cleanly along +Y from surface
    const capGeo = new THREE.SphereGeometry(0.038, 16, 12);
    const hitGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.05, 8);
    hitGeo.translate(0, 0.525, 0);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    const beacons: BeaconEntry[] = [];
    const hitTargets: THREE.Object3D[] = [];

    for (const record of GLOBAL_PEER_BENCHMARKS) {
      const coords = HUB_COORDS[record.id];
      if (!coords) continue;

      const isIndia = record.id === 'india';
      const normal = latLngToVec3(coords.lat, coords.lng, 1, new THREE.Vector3());
      const anchorPos = normal.clone().multiplyScalar(EARTH_RADIUS + 0.004);

      const group = new THREE.Group();
      group.position.copy(anchorPos);
      group.quaternion.setFromUnitVectors(_upVec, normal);

      const ringMat = new THREE.MeshBasicMaterial({
        color: isIndia ? 0xf59e0b : isDark ? 0x60a5fa : 0x1e3a8a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isIndia ? 0.95 : 0.65,
      });
      const ring = new THREE.Mesh(baseRingGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      group.add(ring);

      const colMat = new THREE.MeshStandardMaterial({
        color: isIndia ? 0xf59e0b : isDark ? 0x3b82f6 : 0x1e3a8a,
        emissive: isIndia ? 0xd97706 : isDark ? 0x1d4ed8 : 0x1e3a8a,
        emissiveIntensity: isIndia ? 0.45 : 0.2,
        roughness: 0.28,
        metalness: 0.35,
      });
      const initialH = getNormalizedMetricHeight(record, metricRef.current);
      const column = new THREE.Mesh(colGeo, colMat);
      column.scale.set(1, initialH, 1);
      group.add(column);

      const capMat = new THREE.MeshStandardMaterial({
        color: isIndia ? 0xfde68a : isDark ? 0xbfdbfe : 0x60a5fa,
        emissive: isIndia ? 0xf59e0b : 0x3b82f6,
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.1,
      });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(0, initialH, 0);
      group.add(cap);

      const hitProxy = new THREE.Mesh(hitGeo, hitMat);
      hitProxy.userData = { economyId: record.id };
      group.add(hitProxy);
      hitTargets.push(hitProxy);

      scene.add(group);
      beacons.push({
        id: record.id,
        group,
        normal,
        column,
        cap,
        ring,
        hitProxy,
        colMat,
        capMat,
        currentHeight: initialH,
      });
    }

    // Great-Circle Comparison Arcs from Bharat to the 5 Peers + traveling pulse beads
    interface ArcPulse {
      curve: THREE.QuadraticBezierCurve3;
      bead: THREE.Mesh;
      speed: number;
      offset: number;
      targetId: string;
    }

    const arcPulses: ArcPulse[] = [];
    const arcMaterials: THREE.MeshBasicMaterial[] = [];
    const arcGeometries: THREE.BufferGeometry[] = [];
    const beadGeo = new THREE.SphereGeometry(0.024, 12, 10);
    const beadMat = new THREE.MeshBasicMaterial({ color: isDark ? 0xfde047 : 0xf59e0b });

    const startVec = latLngToVec3(HUB_COORDS.india.lat, HUB_COORDS.india.lng, EARTH_RADIUS + 0.02, new THREE.Vector3());

    for (let i = 0; i < GLOBAL_PEER_BENCHMARKS.length; i++) {
      const rec = GLOBAL_PEER_BENCHMARKS[i];
      if (rec.id === 'india') continue;
      const coords = HUB_COORDS[rec.id];
      if (!coords) continue;

      const endVec = latLngToVec3(coords.lat, coords.lng, EARTH_RADIUS + 0.02, new THREE.Vector3());
      const dist = startVec.distanceTo(endVec);
      const midVec = startVec
        .clone()
        .add(endVec)
        .multiplyScalar(0.5)
        .normalize()
        .multiplyScalar(EARTH_RADIUS + Math.max(0.38, dist * 0.42));

      const curve = new THREE.QuadraticBezierCurve3(startVec, midVec, endVec);
      const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.0065, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: isDark ? 0x60a5fa : 0x2563eb,
        transparent: true,
        opacity: 0.48,
      });
      const arcMesh = new THREE.Mesh(tubeGeo, tubeMat);
      scene.add(arcMesh);

      const bead = new THREE.Mesh(beadGeo, beadMat);
      scene.add(bead);

      arcGeometries.push(tubeGeo);
      arcMaterials.push(tubeMat);
      arcPulses.push({
        curve,
        bead,
        speed: 0.19 + (i % 3) * 0.055,
        offset: i * 0.21,
        targetId: rec.id,
      });
    }

    // Inclined ISRO Orbital Ring + Composite 6-Part Satellite
    const orbitRadius = EARTH_RADIUS + 0.56;
    const orbitPivot = new THREE.Group();
    orbitPivot.rotation.set(0.48, 0.72, -0.34);
    scene.add(orbitPivot);

    const orbitRingGeo = new THREE.TorusGeometry(orbitRadius, 0.0038, 8, 128);
    const orbitRingMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0xfbbf24 : 0xd97706,
      transparent: true,
      opacity: isDark ? 0.42 : 0.38,
    });
    const orbitRing = new THREE.Mesh(orbitRingGeo, orbitRingMat);
    orbitRing.rotation.x = Math.PI / 2;
    orbitPivot.add(orbitRing);

    const solarTex = createSolarPanelTexture();
    const satellite = buildIsroSatellite(solarTex);
    orbitPivot.add(satellite);

    // Pointer Raycasting (Click vs Drag check)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const getHitEconomy = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        return String(hits[0].object.userData.economyId ?? '');
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const hitId = getHitEconomy(e.clientX, e.clientY);
      if (hitId) {
        onSelectRef.current(hitId);
        focusTargetRef.current = hitId;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hitId = getHitEconomy(e.clientX, e.clientY);
      if (hitId) {
        renderer.domElement.style.cursor = 'pointer';
        const rect = renderer.domElement.getBoundingClientRect();
        setHoverInfo({
          id: hitId,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          maxW: rect.width,
        });
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoverInfo(null);
      }
    };

    const handlePointerLeave = () => {
      setHoverInfo(null);
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    // ResizeObserver for crisp responsive sizing
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // Animation loop with software-WebGL pacing & zero GC
    let rafId = 0;
    let timeoutId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let orbitAngle = 0.8;
    let disposed = false;

    const afterDraw = (fn: FrameRequestCallback) => {
      if (isSoftware) {
        timeoutId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(fn);
        }, 42);
      } else {
        rafId = window.requestAnimationFrame(fn);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const animateMotion = autoRotateRef.current && !prefersReduced;
      if (animateMotion) {
        elapsed += dt;
        orbitAngle += dt * 0.38;
      }

      // Apply pending focus/reset camera goals
      if (resetSignalRef.current) {
        desiredCamPos = initialCamPos.clone();
        resetSignalRef.current = false;
      } else if (focusTargetRef.current) {
        const coords = HUB_COORDS[focusTargetRef.current];
        if (coords) {
          desiredCamPos = latLngToVec3(coords.lat, coords.lng, 4.75, _vec3C).clone();
          desiredCamPos.y = Math.max(-2.6, Math.min(2.8, desiredCamPos.y + 0.35));
        }
        focusTargetRef.current = null;
      }

      if (desiredCamPos) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 4.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 4.5, dt);
        if (camera.position.distanceTo(desiredCamPos) < 0.04) {
          desiredCamPos = null;
        }
      } else if (animateMotion) {
        // Gentle orbital drift around globe Y-axis
        const rot = dt * 0.095;
        const x = camera.position.x;
        const z = camera.position.z;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        camera.position.x = x * cosR + z * sinR;
        camera.position.z = -x * sinR + z * cosR;
      }

      // Update beacons with smooth height damping & active highlight
      const curMetric = metricRef.current;
      const curSel = selectedIdRef.current;

      for (const b of beacons) {
        const rec = GLOBAL_PEER_BENCHMARKS.find((r) => r.id === b.id);
        if (!rec) continue;
        const targetH = getNormalizedMetricHeight(rec, curMetric);
        b.currentHeight = THREE.MathUtils.damp(b.currentHeight, targetH, 7.5, dt);
        b.column.scale.y = b.currentHeight;
        b.cap.position.y = b.currentHeight;

        const isIndia = b.id === 'india';
        const isSelected = b.id === curSel;
        if (isSelected) {
          b.colMat.emissiveIntensity = isIndia ? 0.85 : 0.72;
          b.cap.scale.setScalar(1.32);
        } else {
          b.colMat.emissiveIntensity = isIndia ? 0.42 : 0.18;
          b.cap.scale.setScalar(1.0);
        }
      }

      // Update arc opacity & pulse bead positions (zero GC)
      for (let i = 0; i < arcPulses.length; i++) {
        const ap = arcPulses[i];
        const t = (elapsed * ap.speed + ap.offset) % 1;
        ap.curve.getPointAt(t, _vec3A);
        ap.bead.position.copy(_vec3A);
        ap.bead.visible = !prefersReduced;
        const arcMat = arcMaterials[i];
        if (arcMat) {
          arcMat.opacity = ap.targetId === curSel ? 0.92 : 0.36;
        }
      }

      // Update ISRO satellite orbit & point dish toward Earth center
      satellite.position.set(
        Math.cos(orbitAngle) * orbitRadius,
        0,
        Math.sin(orbitAngle) * orbitRadius
      );
      _vec3B.set(0, 0, 0);
      satellite.lookAt(_vec3B);

      controls.update();
      renderer.render(scene, camera);

      afterDraw(tick);
    };

    captureFnRef.current = () => {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      captureFnRef.current = null;
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      ro.disconnect();
      controls.removeEventListener('start', cancelCamTween);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      controls.dispose();

      // Dispose GPU assets
      starGeo.dispose();
      starMat.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      colorMap.dispose();
      roughnessMap.dispose();
      eqGeo.dispose();
      eqMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      baseRingGeo.dispose();
      colGeo.dispose();
      capGeo.dispose();
      hitGeo.dispose();
      hitMat.dispose();
      for (const b of beacons) {
        b.colMat.dispose();
        b.capMat.dispose();
        (b.ring.material as THREE.Material).dispose();
      }
      beadGeo.dispose();
      beadMat.dispose();
      for (const g of arcGeometries) g.dispose();
      for (const m of arcMaterials) m.dispose();
      orbitRingGeo.dispose();
      orbitRingMat.dispose();
      solarTex.dispose();
      satellite.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });

      envRT.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isDark]);

  if (webglError) {
    return (
      <div className="h-[460px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          3D WebGL view is unavailable on this browser
        </p>
        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 max-w-md">
          Switch back to the Bar Chart & Table view above to inspect all six peer economies across every indicator.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-xl border overflow-hidden ${
        isDark
          ? 'border-slate-800 bg-[#060B16]'
          : 'border-slate-200 bg-[#DCE8F5]'
      }`}
    >
      {/* Isolated WebGL Canvas Mount */}
      <div ref={mountRef} className="w-full h-[460px] sm:h-[520px] select-none" />

      {/* Minimal Top-Left Metric Title (solid/opaque, no backdrop-blur over WebGL) */}
      <div
        className={`pointer-events-none absolute top-3.5 left-3.5 rounded-lg border px-3.5 py-2 ${
          isDark
            ? 'bg-[#0B1120]/94 border-slate-700/90 text-slate-100'
            : 'bg-white/95 border-slate-300/90 text-slate-900'
        }`}
      >
        <div className={`text-[10px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Interactive 3D Globe · Orbiting ISRO Satellite
        </div>
        <div className="text-xs sm:text-sm font-semibold tracking-tight">
          {metricMeta.label}
        </div>
      </div>

      {/* Hover Tooltip (no backdrop-blur) */}
      {hoverInfo && hoveredRecord && (
        <div
          className="pointer-events-none absolute z-20 rounded-lg border border-slate-700 bg-[#0F172A] px-3 py-2 text-xs text-white shadow-lg"
          style={{
            left: Math.max(12, Math.min(hoverInfo.x + 14, hoverInfo.maxW - 190)),
            top: Math.max(hoverInfo.y - 54, 12),
          }}
        >
          <div className="font-semibold">
            {hoveredRecord.economy} · {HUB_COORDS[hoveredRecord.id]?.city}
          </div>
          <div className="mt-0.5 font-mono text-amber-300 tabular-nums">
            {metricMeta.format(hoveredRecord[metric])}
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock (solid/semi-opaque, zero backdrop-blur) */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-col items-center gap-2 pointer-events-none">
        <button
          type="button"
          onClick={() => setControlsOpen((o) => !o)}
          className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
            isDark
              ? 'bg-[#0B1120]/95 border-slate-700 text-slate-200 hover:bg-slate-800'
              : 'bg-white/95 border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
        >
          {controlsOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          )}
        </button>

        {controlsOpen && (
          <div
            className={`pointer-events-auto w-full max-w-4xl rounded-xl border p-3.5 ${
              isDark
                ? 'bg-[#0B1120]/95 border-slate-700/90 text-slate-100'
                : 'bg-white/95 border-slate-300/90 text-slate-900'
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Quick Focus Economy Buttons */}
              <div className="flex flex-wrap items-center gap-1.5">
                {GLOBAL_PEER_BENCHMARKS.map((row) => {
                  const active = row.id === selectedId;
                  const isIndia = row.id === 'india';
                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => handleSelectChip(row.id)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                        active
                          ? isIndia
                            ? 'bg-amber-500 border-amber-500 text-slate-950 font-semibold'
                            : 'bg-[#1E3A8A] border-[#1E3A8A] text-white font-semibold'
                          : isDark
                            ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {row.economy}
                    </button>
                  );
                })}
              </div>

              {/* Orbit Controls */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setAutoRotate((r) => !r)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                      : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {autoRotate ? (
                    <>
                      <Pause className="w-3 h-3" aria-hidden="true" />
                      <span>Pause Orbit</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3" aria-hidden="true" />
                      <span>Auto-Orbit</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                      : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={handleSavePng}
                  aria-label="Save 3D globe snapshot as PNG"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                    savedNotice
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : isDark
                        ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                        : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {savedNotice ? (
                    <>
                      <Check className="w-3 h-3" aria-hidden="true" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>Save PNG</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Selected Economy Readout */}
            <div
              className={`mt-2.5 pt-2.5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                isDark ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <div>
                <span className="font-semibold">{selectedRecord.economy}</span>
                <span className={`mx-1.5 ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>·</span>
                <span className={`font-mono font-semibold tabular-nums ${selectedRecord.id === 'india' ? 'text-amber-600 dark:text-amber-400' : 'text-[#1E3A8A] dark:text-[#60A5FA]'}`}>
                  {metricMeta.format(selectedRecord[metric])}
                </span>
                <span className={`ml-2 text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  (${selectedRecord.nominalGdpTrillionUsd}T GDP · HDI {selectedRecord.hdiScore.toFixed(3)})
                </span>
              </div>
              <p className={`text-[11px] sm:text-right max-w-md ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {selectedRecord.highlightNote}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
