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
