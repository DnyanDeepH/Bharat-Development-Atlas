import * as THREE from 'three';
import {
  BHARAT_MAP_SHAPES,
  GRATICULE_LATS,
  GRATICULE_LONS,
  type BharatMapShape,
} from '../data/indiaMapGeo';

export const MAP_VIEW_W = 600;
export const MAP_VIEW_H = 680;
export const MAP_CENTER_X = MAP_VIEW_W / 2;
export const MAP_CENTER_Y = MAP_VIEW_H / 2;
export const MAP_WORLD_SCALE = 0.0148;

export interface ParsedStateGeometry {
  shapeMeta: BharatMapShape;
  geometries: THREE.ExtrudeGeometry[];
  borderLineGeometries: THREE.BufferGeometry[];
  centerX: number;
  centerZ: number;
  labelX: number;
  labelZ: number;
  isCompactPin: boolean;
}

export interface IsroGroundStation {
  id: string;
  name: string;
  shortName: string;
  role: string;
  lat: number;
  lon: number;
  x: number;
  z: number;
}

export const COMPACT_PIN_IDS = new Set([
  'delhi',
  'chandigarh',
  'goa',
  'sikkim',
  'puducherry',
  'dnh-dd',
  'lakshadweep',
]);

// Exact SVG -> World XZ projection matching IndiaChoroplethMap orientation:
// After rotating ExtrudeGeometry by -PI/2 around X:
//   localX -> worldX (+East)
//   localY -> world-Z (+North)
//   localZ -> world+Y (+Up)
export function svgToLocalXY(svgX: number, svgY: number): [number, number] {
  return [
    (svgX - MAP_CENTER_X) * MAP_WORLD_SCALE,
    (MAP_CENTER_Y - svgY) * MAP_WORLD_SCALE,
  ];
}

export function svgToWorldXZ(svgX: number, svgY: number): [number, number] {
  return [
    (svgX - MAP_CENTER_X) * MAP_WORLD_SCALE,
    (svgY - MAP_CENTER_Y) * MAP_WORLD_SCALE,
  ];
}

// Web Mercator projection anchored directly to GRATICULE_LONS and GRATICULE_LATS in indiaMapGeo.ts
function mercatorY(latDeg: number): number {
  const rad = (latDeg * Math.PI) / 180;
  return Math.log(Math.tan(Math.PI / 4 + rad / 2));
}

const LON_MIN = GRATICULE_LONS[0].lon;
const LON_MAX = GRATICULE_LONS[GRATICULE_LONS.length - 1].lon;
const X_MIN = GRATICULE_LONS[0].x;
const X_MAX = GRATICULE_LONS[GRATICULE_LONS.length - 1].x;

const LAT_MIN = GRATICULE_LATS[0].lat;
const LAT_MAX = GRATICULE_LATS[GRATICULE_LATS.length - 1].lat;
const Y_AT_LAT_MIN = GRATICULE_LATS[0].y;
const Y_AT_LAT_MAX = GRATICULE_LATS[GRATICULE_LATS.length - 1].y;
const M_MIN = mercatorY(LAT_MIN);
const M_MAX = mercatorY(LAT_MAX);

export function latLonToSvg(lat: number, lon: number): [number, number] {
  const x = X_MIN + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * (X_MAX - X_MIN);
  const m = mercatorY(lat);
  const t = (m - M_MIN) / (M_MAX - M_MIN);
  const y = Y_AT_LAT_MIN + t * (Y_AT_LAT_MAX - Y_AT_LAT_MIN);
  return [x, y];
}

export function latLonToWorldXZ(lat: number, lon: number): [number, number] {
  const [sx, sy] = latLonToSvg(lat, lon);
  return svgToWorldXZ(sx, sy);
}

// Parse every SVG subpath ("M x,y L x,y ... Z") accurately with zero skipped islands or enclaves
export function parseSvgSubpaths(d: string): Array<Array<[number, number]>> {
  const subpaths: Array<Array<[number, number]>> = [];
  const rawChunks = d.split(/[Mm]/);

  for (const chunk of rawChunks) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;

    const nums = trimmed.match(/-?\d+(?:\.\d+)?/g);
    if (!nums || nums.length < 6) continue;

    const pts: Array<[number, number]> = [];
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const x = Number.parseFloat(nums[i]);
      const y = Number.parseFloat(nums[i + 1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;

      // Deduplicate consecutive identical/near-identical points to keep earcut clean
      const prev = pts[pts.length - 1];
      if (prev && Math.hypot(x - prev[0], y - prev[1]) < 0.02) continue;
      pts.push([x, y]);
    }

    // Remove closing duplicate if it matches the start vertex
    if (pts.length > 2) {
      const first = pts[0];
      const last = pts[pts.length - 1];
      if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.02) {
        pts.pop();
      }
    }

    if (pts.length >= 3) {
      subpaths.push(pts);
    }
  }

  return subpaths;
}

// Compute signed polygon area in SVG coords (positive = CW in screen coords, negative = CCW)
function signedArea(pts: Array<[number, number]>): number {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    sum += x1 * y2 - x2 * y1;
  }
  return sum / 2;
}

// Build complete unit-height (local Z = 0..1) 3D geometries for all 28 States + 8 UTs
export function buildAllBharatStateGeometries(): ParsedStateGeometry[] {
  const results: ParsedStateGeometry[] = [];

  for (const meta of BHARAT_MAP_SHAPES) {
    const subpaths = parseSvgSubpaths(meta.path);
    const geometries: THREE.ExtrudeGeometry[] = [];
    const borderLineGeometries: THREE.BufferGeometry[] = [];

    for (const rawPts of subpaths) {
      // Ensure non-degenerate area and consistent CCW winding in local (X, -Y) coordinates
      const localPts = rawPts.map(([sx, sy]) => svgToLocalXY(sx, sy));
      if (Math.abs(signedArea(localPts)) < 1e-6) continue;
      const ordered = signedArea(localPts) < 0 ? [...localPts].reverse() : localPts;

      const shape = new THREE.Shape();
      shape.moveTo(ordered[0][0], ordered[0][1]);
      for (let i = 1; i < ordered.length; i++) {
        shape.lineTo(ordered[i][0], ordered[i][1]);
      }
      shape.closePath();

      // Unit extrusion depth = 1.0 along local +Z (becomes world +Y after rotateX(-PI/2))
      // Very subtle bevel creates studio specular highlights on every state ridge
      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 1,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.008,
        bevelSegments: 2,
        curveSegments: 1,
      });
      // Rotate right into world XZ orientation with base strictly at y = 0
      extrudeGeo.rotateX(-Math.PI / 2);
      extrudeGeo.computeBoundingBox();
      if (extrudeGeo.boundingBox) {
        const minY = extrudeGeo.boundingBox.min.y;
        const maxY = extrudeGeo.boundingBox.max.y;
        const spanY = Math.max(0.001, maxY - minY);
        extrudeGeo.translate(0, -minY, 0);
        extrudeGeo.scale(1, 1 / spanY, 1);
      }
      extrudeGeo.computeVertexNormals();
      geometries.push(extrudeGeo);

      // Razor-sharp top perimeter border riding strictly at y = 1.003 inside the scaled group
      const lineVerts = new Float32Array((ordered.length + 1) * 3);
      for (let i = 0; i <= ordered.length; i++) {
        const [lx, ly] = ordered[i % ordered.length];
        lineVerts[i * 3] = lx;
        lineVerts[i * 3 + 1] = 1.004;
        lineVerts[i * 3 + 2] = -ly;
      }
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.BufferAttribute(lineVerts, 3));
      borderLineGeometries.push(lineGeo);
    }

    const [lx, lz] = svgToWorldXZ(meta.labelX, meta.labelY);
    results.push({
      shapeMeta: meta,
      geometries,
      borderLineGeometries,
      centerX: lx,
      centerZ: lz,
      labelX: lx,
      labelZ: lz,
      isCompactPin: COMPACT_PIN_IDS.has(meta.id),
    });
  }

  return results;
}

// Verified ISRO Launch & Telemetry Ground Station Coordinates
export const ISRO_GROUND_STATIONS: IsroGroundStation[] = [
  {
    id: 'shar',
    name: 'Satish Dhawan Space Centre (SHAR)',
    shortName: 'Sriharikota SHAR',
    role: 'Primary Orbital Launchpad (PSLV / LVM3 / Gaganyaan)',
    lat: 13.7199,
    lon: 80.2304,
    ...(() => {
      const [x, z] = latLonToWorldXZ(13.7199, 80.2304);
      return { x, z };
    })(),
  },
  {
    id: 'istrac',
    name: 'ISRO HQ & ISTRAC',
    shortName: 'Bengaluru ISTRAC',
    role: 'Telemetry, Tracking & Deep Space Command',
    lat: 12.9716,
    lon: 77.5946,
    ...(() => {
      const [x, z] = latLonToWorldXZ(12.9716, 77.5946);
      return { x, z };
    })(),
  },
  {
    id: 'vssc',
    name: 'Vikram Sarabhai Space Centre (VSSC)',
    shortName: 'Thumba VSSC',
    role: 'Launch Vehicle Systems & Sounding Rockets',
    lat: 8.531,
    lon: 76.868,
    ...(() => {
      const [x, z] = latLonToWorldXZ(8.531, 76.868);
      return { x, z };
    })(),
  },
  {
    id: 'sac',
    name: 'Space Applications Centre (SAC)',
    shortName: 'Ahmedabad SAC',
    role: 'Satellite Payloads, NavIC & Earth Observation',
    lat: 23.0225,
    lon: 72.5714,
    ...(() => {
      const [x, z] = latLonToWorldXZ(23.0225, 72.5714);
      return { x, z };
    })(),
  },
  {
    id: 'mcf',
    name: 'Master Control Facility (MCF)',
    shortName: 'Bhopal MCF',
    role: 'Geostationary & NavIC Satellite Operations',
    lat: 23.2599,
    lon: 77.4126,
    ...(() => {
      const [x, z] = latLonToWorldXZ(23.2599, 77.4126);
      return { x, z };
    })(),
  },
  {
    id: 'iprc',
    name: 'ISRO Propulsion Complex (IPRC)',
    shortName: 'Mahendragiri IPRC',
    role: 'Cryogenic & Semi-Cryogenic Engine Testing',
    lat: 8.382,
    lon: 77.55,
    ...(() => {
      const [x, z] = latLonToWorldXZ(8.382, 77.55);
      return { x, z };
    })(),
  },
];

// Procedural ocean-basin bathymetric CanvasTexture (zero external files)
export function createOceanPlinthTexture(isDark: boolean): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size * 0.56);
  if (isDark) {
    grad.addColorStop(0, '#0C2340');
    grad.addColorStop(0.5, '#07162A');
    grad.addColorStop(1, '#040A15');
  } else {
    grad.addColorStop(0, '#D2E4F5');
    grad.addColorStop(0.55, '#B7D2EC');
    grad.addColorStop(1, '#9EBEE0');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric sonar/orbital rings
  ctx.strokeStyle = isDark ? 'rgba(96, 165, 250, 0.12)' : 'rgba(30, 58, 138, 0.11)';
  ctx.lineWidth = 1.25;
  for (let r = 80; r <= 480; r += 65) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle compass crosshairs
  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(30, 58, 138, 0.08)';
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Procedural solar panel grid texture for ISRO spacecraft wings
export function createSatSolarTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0E2D73';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 0; y <= 128; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(147, 197, 253, 0.14)';
  for (let x = 4; x < 252; x += 48) {
    ctx.fillRect(x, 4, 16, 120);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- MEGA PROJECT 3D CORRIDORS (accurate city waypoints projected via Web Mercator) ---
export interface CorridorWaypoint3D {
  name: string;
  lat: number;
  lon: number;
  x: number;
  z: number;
}

export interface CorridorRoute3D {
  id: string;
  shortName: string;
  name: string;
  category: 'High-Speed Rail' | 'Expressway' | 'Freight Corridor' | 'Mountain Rail';
  lengthSpec: string;
  completionPct: number;
  status: string;
  outlay: string;
  color: string;
  elevation: number;
  waypoints: CorridorWaypoint3D[];
}

function makeWaypoints(pts: Array<[string, number, number]>): CorridorWaypoint3D[] {
  return pts.map(([name, lat, lon]) => {
    const [x, z] = latLonToWorldXZ(lat, lon);
    return { name, lat, lon, x, z };
  });
}

export const CORRIDOR_ROUTES_3D: CorridorRoute3D[] = [
  {
    id: 'mumbai-ahmedabad-hsr',
    shortName: 'Bullet Train',
    name: 'Mumbai–Ahmedabad High-Speed Rail (MAHSR)',
    category: 'High-Speed Rail',
    lengthSpec: '508 km · 320 km/h',
    completionPct: 58,
    status: 'Under Construction',
    outlay: '₹1,08,000 Cr',
    color: '#EC4899',
    elevation: 1.56,
    waypoints: makeWaypoints([
      ['Mumbai BKC', 19.065, 72.868],
      ['Thane', 19.218, 72.978],
      ['Vapi', 20.372, 72.905],
      ['Surat', 21.17, 72.831],
      ['Vadodara', 22.307, 73.181],
      ['Ahmedabad', 23.022, 72.571],
    ]),
  },
  {
    id: 'delhi-mumbai-expressway',
    shortName: 'Delhi–Mumbai Exp.',
    name: 'Delhi–Mumbai 8-Lane Greenfield Expressway',
    category: 'Expressway',
    lengthSpec: '1,386 km · 8-lane',
    completionPct: 84,
    status: 'Partially Operational',
    outlay: '₹1,00,000 Cr',
    color: '#F59E0B',
    elevation: 1.48,
    waypoints: makeWaypoints([
      ['Delhi / Sohna', 28.25, 77.06],
      ['Dausa', 26.89, 76.33],
      ['Kota', 25.21, 75.86],
      ['Ratlam', 23.33, 75.04],
      ['Vadodara', 22.31, 73.18],
      ['Bharuch', 21.71, 72.99],
      ['Surat', 21.17, 72.83],
      ['Virar / Mumbai', 19.45, 72.81],
    ]),
  },
  {
    id: 'samruddhi-mahamarg',
    shortName: 'Samruddhi',
    name: 'Samruddhi Mahamarg (Nagpur–Mumbai)',
    category: 'Expressway',
    lengthSpec: '701 km · 6-lane',
    completionPct: 100,
    status: 'Operational',
    outlay: '₹55,335 Cr',
    color: '#10B981',
    elevation: 1.45,
    waypoints: makeWaypoints([
      ['Nagpur', 21.145, 79.088],
      ['Amravati', 20.932, 77.752],
      ['Jalna', 19.834, 75.881],
      ['Chh. Sambhajinagar', 19.876, 75.343],
      ['Nashik / Igatpuri', 19.696, 73.562],
      ['Thane / Mumbai', 19.29, 73.11],
    ]),
  },
  {
    id: 'ganga-expressway',
    shortName: 'Ganga Exp.',
    name: 'Ganga Expressway (Meerut–Prayagraj)',
    category: 'Expressway',
    lengthSpec: '594 km · 6-lane',
    completionPct: 86,
    status: 'Under Construction',
    outlay: '₹36,230 Cr',
    color: '#38BDF8',
    elevation: 1.42,
    waypoints: makeWaypoints([
      ['Meerut', 28.984, 77.706],
      ['Budaun', 28.036, 79.126],
      ['Shahjahanpur', 27.879, 79.911],
      ['Hardoi', 27.394, 80.131],
      ['Unnao', 26.539, 80.487],
      ['Prayagraj', 25.435, 81.846],
    ]),
  },
  {
    id: 'edfc',
    shortName: 'Eastern DFC',
    name: 'Eastern Dedicated Freight Corridor (EDFC)',
    category: 'Freight Corridor',
    lengthSpec: '1,337 km · Heavy Freight',
    completionPct: 96,
    status: 'Operational',
    outlay: '₹62,000 Cr',
    color: '#A78BFA',
    elevation: 1.38,
    waypoints: makeWaypoints([
      ['Ludhiana', 30.9, 75.85],
      ['Khurja', 28.25, 77.85],
      ['Kanpur', 26.449, 80.331],
      ['Prayagraj', 25.435, 81.846],
      ['Pt. DDU Jn.', 25.28, 83.12],
      ['Sonnagar', 24.8, 84.19],
      ['Dankuni', 22.675, 88.293],
    ]),
  },
  {
    id: 'wdfc',
    shortName: 'Western DFC',
    name: 'Western Dedicated Freight Corridor (WDFC)',
    category: 'Freight Corridor',
    lengthSpec: '1,506 km · Double-Stack',
    completionPct: 93,
    status: 'Partially Operational',
    outlay: '₹62,000 Cr',
    color: '#FB923C',
    elevation: 1.36,
    waypoints: makeWaypoints([
      ['Dadri (NCR)', 28.55, 77.55],
      ['Rewari', 28.19, 76.62],
      ['Ajmer', 26.45, 74.64],
      ['Palanpur', 24.17, 72.43],
      ['Mehsana', 23.59, 72.37],
      ['Vadodara', 22.31, 73.18],
      ['JNPA Mumbai', 18.95, 72.95],
    ]),
  },
  {
    id: 'usbrl-chenab',
    shortName: 'USBRL / Chenab',
    name: 'USBRL Kashmir Rail Link & Chenab Bridge',
    category: 'Mountain Rail',
    lengthSpec: '272 km · World’s Highest Arch',
    completionPct: 100,
    status: 'Operational',
    outlay: '₹41,000 Cr',
    color: '#2DD4BF',
    elevation: 1.44,
    waypoints: makeWaypoints([
      ['Jammu', 32.726, 74.857],
      ['Katra', 32.991, 74.931],
      ['Chenab Bridge', 33.151, 74.883],
      ['Banihal', 33.435, 75.197],
      ['Srinagar', 34.083, 74.797],
      ['Baramulla', 34.209, 74.343],
    ]),
  },
];

// Explicit 36-state/UT constitutional Parliament seat counts matching PARLIAMENT_SEATS (543 LS, 233 elected RS)
export interface SeatCountEntry {
  lokSabha: number;
  rajyaSabha: number;
  total: number;
}

export const PARLIAMENT_SEATS_BY_ID: Record<string, SeatCountEntry> = {
  'uttar-pradesh': { lokSabha: 80, rajyaSabha: 31, total: 111 },
  maharashtra: { lokSabha: 48, rajyaSabha: 19, total: 67 },
  'west-bengal': { lokSabha: 42, rajyaSabha: 16, total: 58 },
  bihar: { lokSabha: 40, rajyaSabha: 16, total: 56 },
  'tamil-nadu': { lokSabha: 39, rajyaSabha: 18, total: 57 },
  'madhya-pradesh': { lokSabha: 29, rajyaSabha: 11, total: 40 },
  karnataka: { lokSabha: 28, rajyaSabha: 12, total: 40 },
  gujarat: { lokSabha: 26, rajyaSabha: 11, total: 37 },
  'andhra-pradesh': { lokSabha: 25, rajyaSabha: 11, total: 36 },
  rajasthan: { lokSabha: 25, rajyaSabha: 10, total: 35 },
  odisha: { lokSabha: 21, rajyaSabha: 10, total: 31 },
  kerala: { lokSabha: 20, rajyaSabha: 9, total: 29 },
  telangana: { lokSabha: 17, rajyaSabha: 7, total: 24 },
  assam: { lokSabha: 14, rajyaSabha: 7, total: 21 },
  jharkhand: { lokSabha: 14, rajyaSabha: 6, total: 20 },
  punjab: { lokSabha: 13, rajyaSabha: 7, total: 20 },
  chhattisgarh: { lokSabha: 11, rajyaSabha: 5, total: 16 },
  haryana: { lokSabha: 10, rajyaSabha: 5, total: 15 },
  delhi: { lokSabha: 7, rajyaSabha: 3, total: 10 },
  'jammu-kashmir': { lokSabha: 5, rajyaSabha: 4, total: 9 },
  uttarakhand: { lokSabha: 5, rajyaSabha: 3, total: 8 },
  'himachal-pradesh': { lokSabha: 4, rajyaSabha: 3, total: 7 },
  'arunachal-pradesh': { lokSabha: 2, rajyaSabha: 1, total: 3 },
  goa: { lokSabha: 2, rajyaSabha: 1, total: 3 },
  manipur: { lokSabha: 2, rajyaSabha: 1, total: 3 },
  meghalaya: { lokSabha: 2, rajyaSabha: 1, total: 3 },
  tripura: { lokSabha: 2, rajyaSabha: 1, total: 3 },
  'dnh-dd': { lokSabha: 2, rajyaSabha: 0, total: 2 },
  mizoram: { lokSabha: 1, rajyaSabha: 1, total: 2 },
  nagaland: { lokSabha: 1, rajyaSabha: 1, total: 2 },
  puducherry: { lokSabha: 1, rajyaSabha: 1, total: 2 },
  sikkim: { lokSabha: 1, rajyaSabha: 1, total: 2 },
  'andaman-nicobar': { lokSabha: 1, rajyaSabha: 0, total: 1 },
  chandigarh: { lokSabha: 1, rajyaSabha: 0, total: 1 },
  ladakh: { lokSabha: 1, rajyaSabha: 0, total: 1 },
  lakshadweep: { lokSabha: 1, rajyaSabha: 0, total: 1 },
};

// --- MAJOR STRATEGIC INFRASTRUCTURE HUBS (Airports, Seaports, Renewable Solar Parks) ---
export type InfraHubType = 'airport' | 'seaport' | 'solar';

export interface InfraHub3D {
  id: string;
  stateId: string;
  type: InfraHubType;
  shortName: string;
  name: string;
  spec: string;
  role: string;
  lat: number;
  lon: number;
  x: number;
  z: number;
}

function makeHub(
  id: string,
  stateId: string,
  type: InfraHubType,
  shortName: string,
  name: string,
  spec: string,
  role: string,
  lat: number,
  lon: number
): InfraHub3D {
  const [x, z] = latLonToWorldXZ(lat, lon);
  return { id, stateId, type, shortName, name, spec, role, lat, lon, x, z };
}

export const INFRA_HUBS_3D: InfraHub3D[] = [
  // Major Airports
  makeHub('air-del', 'delhi', 'airport', 'Delhi IGI (DEL)', 'Indira Gandhi International Airport', '109M+ pax capacity', 'Bharat’s largest aviation & international transit hub', 28.556, 77.1),
  makeHub('air-dxn', 'uttar-pradesh', 'airport', 'Noida Jewar (DXN)', 'Noida International Greenfield Airport', '4,000+ ha · Phase 1 ready', 'NCR second international hub & cargo gateway', 28.175, 77.61),
  makeHub('air-bom', 'maharashtra', 'airport', 'Mumbai CSMIA (BOM)', 'Chhatrapati Shivaji Maharaj Int’l Airport', '52M+ pax/yr', 'Financial capital primary international gateway', 19.089, 72.868),
  makeHub('air-nmi', 'maharashtra', 'airport', 'Navi Mumbai (NMI)', 'Navi Mumbai International Greenfield Airport', '90M ultimate capacity', 'Dual-runway relief airport linked via Atal Setu', 18.993, 73.068),
  makeHub('air-blr', 'karnataka', 'airport', 'Bengaluru BLR', 'Kempegowda International Airport', 'Terminal 2 garden hub', 'Southern tech & aerospace aviation hub', 13.199, 77.706),
  makeHub('air-hyd', 'telangana', 'airport', 'Hyderabad RGIA', 'Rajiv Gandhi International Airport', 'Aerotropolis & pharma cargo', 'Central-south domestic & global transit hub', 17.24, 78.429),
  makeHub('air-maa', 'tamil-nadu', 'airport', 'Chennai MAA', 'Chennai International Airport', 'Modernized T2 hub', 'Major Bay of Bengal international & cargo gateway', 12.994, 80.171),
  makeHub('air-ccu', 'west-bengal', 'airport', 'Kolkata CCU', 'Netaji Subhas Chandra Bose Int’l Airport', 'Eastern & NE hub', 'Primary gateway to Northeast Bharat & Southeast Asia', 22.652, 88.447),

  // Major Seaports
  makeHub('port-jnpa', 'maharashtra', 'seaport', 'JNPA Mumbai', 'Jawaharlal Nehru Port Authority', '6.4M+ TEU/yr', 'Bharat’s premier container port linked to WDFC', 18.95, 72.95),
  makeHub('port-vadhavan', 'maharashtra', 'seaport', 'Vadhavan Port', 'Vadhavan Deep-Sea Mega Port', '20m draft · ₹76,220 Cr', 'Future top-10 global container hub under Sagarmala', 19.99, 72.66),
  makeHub('port-mundra', 'gujarat', 'seaport', 'Mundra Port', 'Mundra Deep-Water Port', '180+ MMT/yr cargo', 'Bharat’s largest commercial container & energy port', 22.74, 69.7),
  makeHub('port-kandla', 'gujarat', 'seaport', 'Deendayal Kandla', 'Deendayal Port Authority (Kandla)', '132+ MMT/yr', 'Major bulk, crude & green hydrogen export port', 23.003, 70.22),
  makeHub('port-vizhinjam', 'kerala', 'seaport', 'Vizhinjam Port', 'Vizhinjam Int’l Seaport Thiruvananthapuram', 'Deepwater transshipment', 'Located 10 nm from international east-west shipping lane', 8.375, 76.992),
  makeHub('port-vizag', 'andhra-pradesh', 'seaport', 'Visakhapatnam Port', 'Visakhapatnam Port Authority', 'East coast deep port', 'Iron ore, energy & container gateway for East Bharat', 17.686, 83.283),
  makeHub('port-paradip', 'odisha', 'seaport', 'Paradip Port', 'Paradip Port Authority', '145+ MMT/yr', 'Top east-coast bulk cargo & industrial port', 20.264, 86.676),

  // Mega Renewable Solar & Hybrid Parks
  makeHub('sol-khavda', 'gujarat', 'solar', 'Khavda RE Park', 'Khavda Renewable Energy Park (Kutch)', '30 GW hybrid target', 'World’s largest solar-wind hybrid park in Rann of Kutch', 24.08, 69.73),
  makeHub('sol-bhadla', 'rajasthan', 'solar', 'Bhadla Solar Park', 'Bhadla Ultra Mega Solar Park', '2.25 GW operational', 'Flagship desert solar complex in Jodhpur district', 27.539, 71.915),
  makeHub('sol-pavagada', 'karnataka', 'solar', 'Pavagada Solar', 'Pavagada Shakti Sthala Solar Park', '2.05 GW operational', 'Community-leased mega solar park in Tumakuru', 14.236, 77.45),
  makeHub('sol-kurnool', 'andhra-pradesh', 'solar', 'Kurnool Solar', 'Kurnool Ultra Mega Solar Park', '1.0 GW operational', 'Pioneering single-location solar generation park', 15.681, 78.282),
  makeHub('sol-rewa', 'madhya-pradesh', 'solar', 'Rewa Ultra Mega', 'Rewa Ultra Mega Solar Park', '750 MW operational', 'Supplies clean traction power to Delhi Metro rail', 24.477, 81.57),
  makeHub('sol-fatehgarh', 'rajasthan', 'solar', 'Fatehgarh Solar', 'Fatehgarh / Pokhran Green Corridor', '1.5+ GW cluster', 'High-irradiance solar hub feeding northern grid', 26.47, 71.15),
];

// --- DEFENCE COMMANDS, KEY AIRBASES & NAVAL BASES ---
export type DefenceBaseType = 'command' | 'airbase' | 'naval';

export interface DefenceBase3D {
  id: string;
  stateId: string;
  type: DefenceBaseType;
  shortName: string;
  name: string;
  spec: string;
  role: string;
  lat: number;
  lon: number;
  x: number;
  z: number;
}

function makeDefence(
  id: string,
  stateId: string,
  type: DefenceBaseType,
  shortName: string,
  name: string,
  spec: string,
  role: string,
  lat: number,
  lon: number
): DefenceBase3D {
  const [x, z] = latLonToWorldXZ(lat, lon);
  return { id, stateId, type, shortName, name, spec, role, lat, lon, x, z };
}

export const DEFENCE_BASES_3D: DefenceBase3D[] = [
  // Strategic / Tri-Service & Theatre Commands
  makeDefence('cmd-del', 'delhi', 'command', 'HQ IDS Delhi', 'Integrated Defence Staff & MoD HQ', 'Tri-Service HQ', 'Central joint military planning & strategic command', 28.613, 77.209),
  makeDefence('cmd-udhampur', 'jammu-kashmir', 'command', 'Northern Cmd', 'Northern Command HQ (Udhampur)', 'Indian Army', 'Himalayan & Line of Control strategic theatre command', 32.916, 75.142),
  makeDefence('cmd-chandimandir', 'chandigarh', 'command', 'Western Cmd', 'Western Command HQ (Chandimandir)', 'Indian Army', 'Western plains deterrence & mechanized corps HQ', 30.73, 76.89),
  makeDefence('cmd-pune', 'maharashtra', 'command', 'Southern Cmd', 'Southern Command HQ (Pune)', 'Indian Army', 'Largest command covering peninsular & desert sectors', 18.52, 73.856),
  makeDefence('cmd-kolkata', 'west-bengal', 'command', 'Eastern Cmd', 'Eastern Command HQ (Fort William)', 'Indian Army', 'Eastern Himalayan & Northeast frontier command', 22.554, 88.335),
  makeDefence('cmd-anc', 'andaman-nicobar', 'command', 'ANC Port Blair', 'Andaman & Nicobar Command (ANC)', 'Tri-Service Command', 'Bharat’s first integrated tri-service command guarding Malacca Strait', 11.623, 92.726),

  // Key IAF Airbases
  makeDefence('af-ambala', 'haryana', 'airbase', 'AFS Ambala', 'Air Force Station Ambala', 'No. 17 Golden Arrows', 'First Rafale multi-role fighter squadron base', 30.368, 76.817),
  makeDefence('af-hasimara', 'west-bengal', 'airbase', 'AFS Hasimara', 'Air Force Station Hasimara', 'No. 101 Falcons', 'Eastern Rafale detachment securing the Siliguri corridor', 26.697, 89.369),
  makeDefence('af-jodhpur', 'rajasthan', 'airbase', 'AFS Jodhpur', 'Air Force Station Jodhpur', 'Su-30MKI & LCH Prachand', 'Premier desert airbase & Tarang Shakti host', 26.251, 73.049),
  makeDefence('af-tezpur', 'assam', 'airbase', 'AFS Tezpur', 'Air Force Station Tezpur', 'Su-30MKI', 'Forward Brahmaputra Valley air superiority base', 26.709, 92.785),
  makeDefence('af-sulur', 'tamil-nadu', 'airbase', 'AFS Sulur', 'Air Force Station Sulur (Coimbatore)', 'HAL Tejas LCA', 'Indigenous Tejas fighter fleet home base', 11.013, 77.159),
  makeDefence('af-jamnagar', 'gujarat', 'airbase', 'AFS Jamnagar', 'Air Force Station Jamnagar', 'Jaguar Maritime', 'Western coastal strike & maritime air defence station', 22.465, 70.012),

  // Key Indian Navy Bases
  makeDefence('nav-karwar', 'karnataka', 'naval', 'INS Kadamba', 'INS Kadamba Naval Base (Karwar)', 'Project Seabird', 'Home port of INS Vikramaditya & western carrier fleet', 14.79, 74.12),
  makeDefence('nav-mumbai', 'maharashtra', 'naval', 'WNC Mumbai', 'Western Naval Command HQ', 'INS Vikrant / Fleet', 'Arabian Sea carrier strike & submarine operations hub', 18.926, 72.833),
  makeDefence('nav-vizag', 'andhra-pradesh', 'naval', 'ENC Vizag', 'Eastern Naval Command HQ', 'INS Arihant / Eastern Fleet', 'Bay of Bengal command & strategic submarine base', 17.69, 83.28),
  makeDefence('nav-kochi', 'kerala', 'naval', 'SNC Kochi', 'Southern Naval Command HQ', 'Training & INS Vikrant refit', 'Indian Navy training command & Cochin Shipyard hub', 9.939, 76.26),
  makeDefence('nav-baaz', 'andaman-nicobar', 'naval', 'INS Baaz', 'INS Baaz Naval Air Station (Campbell Bay)', 'Great Nicobar', 'Southernmost maritime air watch over Six Degree Channel', 6.996, 93.924),
];


