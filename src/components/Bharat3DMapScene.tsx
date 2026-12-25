import { useEffect, useMemo, useRef, type ComponentRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import {
  ANDAMAN_BOX,
  GRATICULE_LATS,
  GRATICULE_LONS,
  LAKSHADWEEP_BOX,
  TROPIC_OF_CANCER_Y,
} from '../data/indiaMapGeo';
import { STATE_PROFILES, type StateProfile } from '../data/extendedModulesData';
import {
  CORRIDOR_ROUTES_3D,
  DEFENCE_BASES_3D,
  INFRA_HUBS_3D,
  ISRO_GROUND_STATIONS,
  PARLIAMENT_SEATS_BY_ID,
  buildAllBharatStateGeometries,
  createOceanPlinthTexture,
  createSatSolarTexture,
  svgToWorldXZ,
  type CorridorRoute3D,
  type DefenceBase3D,
  type InfraHub3D,
  type ParsedStateGeometry,
} from '../utils/bharatGeo3D';
import type { MapMetricKey } from './IndiaChoroplethMap';

export type SceneViewMode = 'atlas' | 'orbital';
export type Atlas3DMetricKey = MapMetricKey | 'parliament';

export type SelectedLandmark3D =
  | { kind: 'infra'; item: InfraHub3D }
  | { kind: 'defence'; item: DefenceBase3D };

export interface Bharat3DSceneProps {
  metric: Atlas3DMetricKey;
  viewMode: SceneViewMode;
  selectedStateId: string;
  hoveredStateId: string | null;
  onSelectState: (id: string) => void;
  onHoverState: (id: string | null) => void;
  showSatellites: boolean;
  showIsroLinks: boolean;
  showCorridors: boolean;
  showInfraHubs: boolean;
  showDefenceBases: boolean;
  selectedCorridorId: string | null;
  onSelectCorridor: (id: string | null) => void;
  selectedLandmarkId: string | null;
  onSelectLandmark: (landmark: SelectedLandmark3D | null) => void;
  showLabels: boolean;
  showGraticule: boolean;
  autoOrbit: boolean;
  resetCounter: number;
  focusRequest: { id: string; nonce: number } | null;
  corridorFocusRequest?: { id: string; nonce: number } | null;
  nodeFocusRequest?: { x: number; z: number; nonce: number } | null;
  captureRef?: MutableRefObject<(() => string | null) | null>;
  isDark: boolean;
  isSoftwareGl: boolean;
}

const LIGHT_RAMP = ['#DBEAFE', '#93C5FD', '#3B82F6', '#1D4ED8', '#1E3A8A'];
const DARK_RAMP = ['#172554', '#1E3A8A', '#1D4ED8', '#3B82F6', '#60A5FA'];

const PARLIAMENT_LIGHT_RAMP = ['#EDE9FE', '#C4B5FD', '#8B5CF6', '#6D28D9', '#4C1D95'];
const PARLIAMENT_DARK_RAMP = ['#2E1065', '#4C1D95', '#6D28D9', '#8B5CF6', '#C4B5FD'];

const ATLAS_CAM_POS = new THREE.Vector3(0.45, 8.6, 10.1);
const ATLAS_TARGET = new THREE.Vector3(0, 0.25, 0.15);
const ORBITAL_CAM_POS = new THREE.Vector3(6.4, 7.2, 11.6);
const ORBITAL_TARGET = new THREE.Vector3(0, 1.35, -0.05);

// Pre-allocated module-scope helpers (zero GC inside useFrame)
const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();
const _targetCam = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _curvePts: THREE.Vector3[] = [];
const _colorTmp = new THREE.Color();

function getMetricNumeric(
  state: StateProfile | undefined,
  stateId: string,
  metric: Atlas3DMetricKey
): number | null {
  if (metric === 'parliament') {
    return PARLIAMENT_SEATS_BY_ID[stateId]?.lokSabha ?? null;
  }
  if (!state) return null;
  switch (metric) {
    case 'perCapita':
      return state.perCapitaNsdpLakhs;
    case 'tapWater':
      return state.tapWaterPct;
    case 'renewable':
      return state.renewableGw;
    case 'highways':
      return state.highwaysKm;
    case 'literacy':
      return state.literacyPct;
  }
}

function getMetricStats(metric: Atlas3DMetricKey): { min: number; max: number } {
  if (metric === 'parliament') {
    const vals = Object.values(PARLIAMENT_SEATS_BY_ID).map((e) => e.lokSabha);
    return {
      min: Math.min(...vals),
      max: Math.max(...vals),
    };
  }
  const vals = STATE_PROFILES.map((s) => getMetricNumeric(s, s.id, metric)).filter(
    (v): v is number => v !== null
  );
  return {
    min: Math.min(...vals),
    max: Math.max(...vals),
  };
}

function getStateColorHex(
  val: number | null,
  min: number,
  max: number,
  metric: Atlas3DMetricKey,
  isDark: boolean,
  isSelected: boolean,
  isHovered: boolean
): string {
  if (isSelected) return isDark ? '#FBBF24' : '#D97706';
  if (isHovered) return isDark ? '#38BDF8' : '#0EA5E9';
  if (val === null) return isDark ? '#334155' : '#CBD5E1';
  const ramp =
    metric === 'parliament'
      ? isDark
        ? PARLIAMENT_DARK_RAMP
        : PARLIAMENT_LIGHT_RAMP
      : isDark
        ? DARK_RAMP
        : LIGHT_RAMP;
  const ratio = Math.min(1, Math.max(0, (val - min) / Math.max(0.001, max - min)));
  const idx = Math.min(ramp.length - 1, Math.floor(ratio * ramp.length));
  return ramp[idx];
}

function getStateTargetHeight(
  val: number | null,
  min: number,
  max: number,
  isCompactPin: boolean,
  isSelected: boolean,
  isHovered: boolean
): number {
  const base = val === null ? 0.14 : 0.14 + Math.pow(Math.max(0, (val - min) / Math.max(0.001, max - min)), 0.85) * 1.18;
  const compactLift = isCompactPin ? 0.14 : 0;
  const stateLift = isSelected ? 0.18 : isHovered ? 0.09 : 0;
  return base + compactLift + stateLift;
}

// Reusable composite ISRO spacecraft (7 distinct PBR parts)
function IsroSatelliteMesh({
  solarTex,
  withSwath = false,
  swathLength = 3.2,
  accentColor = '#F97316',
}: {
  solarTex: THREE.CanvasTexture;
  withSwath?: boolean;
  swathLength?: number;
  accentColor?: string;
}) {
  return (
    <group>
      {/* 1. Gold MLI foil octagonal bus */}
      <mesh>
        <cylinderGeometry args={[0.14, 0.14, 0.28, 8]} />
        <meshStandardMaterial color="#F5B841" metalness={0.86} roughness={0.26} />
      </mesh>
      {/* 2. Saffron optical payload collar */}
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.145, 0.018, 8, 18]} />
        <meshStandardMaterial color={accentColor} metalness={0.22} roughness={0.42} />
      </mesh>
      {/* 3. Solar wing connector boom */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.016, 0.016, 1.32, 8]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.75} roughness={0.32} />
      </mesh>
      {/* 4. Left & right photovoltaic solar wings */}
      <mesh position={[-0.45, 0, 0]}>
        <boxGeometry args={[0.52, 0.018, 0.24]} />
        <meshStandardMaterial
          map={solarTex}
          metalness={0.4}
          roughness={0.24}
          emissive="#0B2256"
          emissiveIntensity={0.32}
        />
      </mesh>
      <mesh position={[0.45, 0, 0]}>
        <boxGeometry args={[0.52, 0.018, 0.24]} />
        <meshStandardMaterial
          map={solarTex}
          metalness={0.4}
          roughness={0.24}
          emissive="#0B2256"
          emissiveIntensity={0.32}
        />
      </mesh>
      {/* 5. High-gain parabolic dish */}
      <mesh position={[0, -0.17, 0.12]} rotation={[Math.PI * 0.65, 0, 0]}>
        <sphereGeometry args={[0.11, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.32} roughness={0.38} side={THREE.DoubleSide} />
      </mesh>
      {/* 6. Optical nadir sensor pod */}
      <mesh position={[0, -0.17, 0]}>
        <cylinderGeometry args={[0.055, 0.075, 0.09, 12]} />
        <meshStandardMaterial color="#1E293B" metalness={0.65} roughness={0.3} />
      </mesh>
      {/* 7. Downward imaging swath beam (Cartosat Earth-observation pass) */}
      {withSwath && (
        <mesh position={[0, -swathLength / 2 - 0.18, 0]}>
          <coneGeometry args={[0.72, swathLength, 24, 1, true]} />
          <meshBasicMaterial
            color="#38BDF8"
            transparent
            opacity={0.14}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

// Bharatiya Antariksh Station (BAS) modular composite assembly (6 parts)
function BasStationMesh({ solarTex }: { solarTex: THREE.CanvasTexture }) {
  return (
    <group>
      {/* Core pressurized habitation cylinder */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.11, 0.11, 0.56, 16]} />
        <meshStandardMaterial color="#F1F5F9" metalness={0.45} roughness={0.32} />
      </mesh>
      {/* Forward docking node sphere */}
      <mesh position={[0.31, 0, 0]}>
        <sphereGeometry args={[0.125, 16, 12]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.62} roughness={0.28} />
      </mesh>
      {/* Research lab module */}
      <mesh position={[-0.36, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.095, 0.095, 0.34, 14]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.38} roughness={0.36} />
      </mesh>
      {/* Saffron docking collars */}
      <mesh position={[0.18, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.116, 0.014, 8, 18]} />
        <meshStandardMaterial color="#EA580C" metalness={0.2} roughness={0.42} />
      </mesh>
      {/* Transverse main truss */}
      <mesh position={[0.06, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 1.56, 8]} />
        <meshStandardMaterial color="#64748B" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Four large solar arrays */}
      <mesh position={[0.06, 0, -0.58]}>
        <boxGeometry args={[0.26, 0.016, 0.46]} />
        <meshStandardMaterial map={solarTex} metalness={0.38} roughness={0.24} emissive="#0C2461" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0.06, 0, 0.58]}>
        <boxGeometry args={[0.26, 0.016, 0.46]} />
        <meshStandardMaterial map={solarTex} metalness={0.38} roughness={0.24} emissive="#0C2461" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}

// Individual Extruded State/UT Mesh with smooth height damping + razor-sharp cap borders
function ExtrudedStateMesh({
  parsed,
  profile,
  metric,
  minVal,
  maxVal,
  isSelected,
  isHovered,
  isDark,
  showLabels,
  onSelect,
  onHover,
}: {
  parsed: ParsedStateGeometry;
  profile: StateProfile | undefined;
  metric: Atlas3DMetricKey;
  minVal: number;
  maxVal: number;
  isSelected: boolean;
  isHovered: boolean;
  isDark: boolean;
  showLabels: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const groupRef = useRef<THREE.Group | null>(null);
  const currentHRef = useRef(0.24);
  const val = getMetricNumeric(profile, parsed.shapeMeta.id, metric);
  const targetH = getStateTargetHeight(val, minVal, maxVal, parsed.isCompactPin, isSelected, isHovered);
  const colorHex = getStateColorHex(val, minVal, maxVal, metric, isDark, isSelected, isHovered);

  const lineObjects = useMemo(() => {
    const borderColor = isSelected
      ? '#FEF08A'
      : isHovered
        ? '#E0F2FE'
        : isDark
          ? '#93C5FD'
          : '#0F172A';
    const opacity = isSelected ? 1 : isHovered ? 0.95 : isDark ? 0.58 : 0.42;
    return parsed.borderLineGeometries.map((geo) => {
      const mat = new THREE.LineBasicMaterial({ color: borderColor, transparent: true, opacity });
      return new THREE.Line(geo, mat);
    });
  }, [isDark, isHovered, isSelected, parsed.borderLineGeometries]);

  useEffect(() => {
    return () => {
      for (const l of lineObjects) {
        (l.material as THREE.Material).dispose();
      }
    };
  }, [lineObjects]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    currentHRef.current = THREE.MathUtils.damp(currentHRef.current, targetH, 7.2, dt);
    if (groupRef.current) {
      groupRef.current.scale.y = currentHRef.current;
    }
  });

  const showLabelNow = showLabels && (!parsed.shapeMeta.isSmallCallout || isSelected || isHovered);

  return (
    <group>
      <group
        ref={groupRef}
        scale={[1, 0.24, 1]}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(parsed.shapeMeta.id);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHover(null);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(parsed.shapeMeta.id);
        }}
      >
        {parsed.geometries.map((geo, idx) => (
          <mesh key={`${parsed.shapeMeta.id}-${idx}`} geometry={geo} castShadow receiveShadow>
            <meshStandardMaterial
              color={colorHex}
              roughness={isSelected ? 0.28 : 0.52}
              metalness={isSelected ? 0.25 : 0.08}
              emissive={isSelected ? (isDark ? '#B45309' : '#92400E') : isHovered ? '#0369A1' : '#000000'}
              emissiveIntensity={isSelected ? 0.34 : isHovered ? 0.22 : 0}
            />
          </mesh>
        ))}

        {/* Exact perimeter borders riding cleanly on top cap */}
        {lineObjects.map((lineObj, idx) => (
          <primitive key={`${parsed.shapeMeta.id}-b-${idx}`} object={lineObj} />
        ))}
      </group>

      {/* Compact UT vertical beacon pin so tiny Union Territories stand crisp & clickable in 3D */}
      {parsed.isCompactPin && (
        <group
          position={[parsed.labelX, 0, parsed.labelZ]}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover(parsed.shapeMeta.id);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHover(null);
            document.body.style.cursor = 'auto';
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(parsed.shapeMeta.id);
          }}
        >
          <mesh position={[0, targetH * 0.5 + 0.14, 0]}>
            <cylinderGeometry args={[0.014, 0.014, targetH + 0.28, 8]} />
            <meshStandardMaterial color={isSelected ? '#FBBF24' : '#38BDF8'} metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, targetH + 0.29, 0]}>
            <sphereGeometry args={[isSelected ? 0.068 : 0.048, 12, 10]} />
            <meshStandardMaterial
              color={isSelected ? '#FDE047' : '#60A5FA'}
              emissive={isSelected ? '#F59E0B' : '#2563EB'}
              emissiveIntensity={0.72}
              roughness={0.22}
            />
          </mesh>
        </group>
      )}

      {/* Optional clean code labels */}
      {showLabelNow && (
        <Html
          position={[parsed.labelX, targetH + (parsed.isCompactPin ? 0.44 : 0.14), parsed.labelZ]}
          center
          distanceFactor={15}
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold whitespace-nowrap border ${
              isSelected
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : isDark
                  ? 'bg-[#0B1120]/90 text-slate-100 border-slate-700'
                  : 'bg-white/95 text-slate-900 border-slate-300'
            }`}
          >
            {parsed.shapeMeta.shortCode}
          </span>
        </Html>
      )}
    </group>
  );
}

// Graticule, Tropic of Cancer & Island Inset Frames sitting flush on ocean deck
function MapReferenceGrid({ isDark, visible }: { isDark: boolean; visible: boolean }) {
  const { latLines, lonLines, tropicLine, lakBox, andBox } = useMemo(() => {
    const mkLine = (pts: [number, number][], color: string, opacity: number) => {
      const verts = new Float32Array(pts.length * 3);
      pts.forEach(([sx, sy], i) => {
        const [wx, wz] = svgToWorldXZ(sx, sy);
        verts[i * 3] = wx;
        verts[i * 3 + 1] = 0.018;
        verts[i * 3 + 2] = wz;
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      return new THREE.Line(geo, mat);
    };

    const gridColor = isDark ? '#38BDF8' : '#1E3A8A';
    const latObjs = GRATICULE_LATS.map((l) => mkLine([[10, l.y], [590, l.y]], gridColor, isDark ? 0.16 : 0.13));
    const lonObjs = GRATICULE_LONS.map((l) => mkLine([[l.x, 12], [l.x, 668]], gridColor, isDark ? 0.16 : 0.13));
    const tropic = mkLine(
      [[10, TROPIC_OF_CANCER_Y], [590, TROPIC_OF_CANCER_Y]],
      isDark ? '#FBBF24' : '#D97706',
      0.62
    );

    const makeBox = (b: { x1: number; y1: number; x2: number; y2: number }) =>
      mkLine(
        [
          [b.x1, b.y1],
          [b.x2, b.y1],
          [b.x2, b.y2],
          [b.x1, b.y2],
          [b.x1, b.y1],
        ],
        isDark ? '#7DD3FC' : '#1D4ED8',
        0.55
      );

    return {
      latLines: latObjs,
      lonLines: lonObjs,
      tropicLine: tropic,
      lakBox: makeBox(LAKSHADWEEP_BOX),
      andBox: makeBox(ANDAMAN_BOX),
    };
  }, [isDark]);

  useEffect(() => {
    return () => {
      [...latLines, ...lonLines, tropicLine, lakBox, andBox].forEach((l) => {
        l.geometry.dispose();
        (l.material as THREE.Material).dispose();
      });
    };
  }, [andBox, lakBox, latLines, lonLines, tropicLine]);

  if (!visible) return null;

  return (
    <group>
      {latLines.map((l, i) => (
        <primitive key={`lat-${i}`} object={l} />
      ))}
      {lonLines.map((l, i) => (
        <primitive key={`lon-${i}`} object={l} />
      ))}
      <primitive object={tropicLine} />
      <primitive object={lakBox} />
      <primitive object={andBox} />
    </group>
  );
}

// Starfield around the orbital platter
function OrbitalStars({ isDark }: { isDark: boolean }) {
  const pointsGeo = useMemo(() => {
    const count = 950;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 18 + Math.random() * 20;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) - 3;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => pointsGeo.dispose();
  }, [pointsGeo]);

  return (
    <points geometry={pointsGeo}>
      <pointsMaterial
        color={isDark ? '#CBD5E1' : '#64748B'}
        size={isDark ? 0.14 : 0.08}
        transparent
        opacity={isDark ? 0.72 : 0.24}
        depthWrite={false}
      />
    </points>
  );
}

// Live Orbital Fleet + ISRO Telemetry Downlink Beams
function IsroOrbitalFleet({
  solarTex,
  showSatellites,
  showIsroLinks,
  isDark,
  autoOrbit,
}: {
  solarTex: THREE.CanvasTexture;
  showSatellites: boolean;
  showIsroLinks: boolean;
  isDark: boolean;
  autoOrbit: boolean;
}) {
  const cartosatRef = useRef<THREE.Group | null>(null);
  const basRef = useRef<THREE.Group | null>(null);
  const navicRefs = useRef<Array<THREE.Group | null>>([]);
  const beadRefs = useRef<Array<THREE.Mesh | null>>([]);
  const elapsedRef = useRef(0);

  // Build orbital ring tracks & telemetry arcs once
  const { polarTrack, navicTrack, basTrack, linkArcs } = useMemo(() => {
    const mkRing = (pts: THREE.Vector3[], color: string, opacity: number) => {
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      return new THREE.Line(geo, mat);
    };

    const pPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * Math.PI * 2;
      pPts.push(new THREE.Vector3(Math.sin(t) * 1.15 - 0.1, 3.85 + Math.cos(t) * 0.48, Math.cos(t) * 5.6));
    }

    const nPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 112; i++) {
      const t = (i / 112) * Math.PI * 2;
      nPts.push(new THREE.Vector3(Math.cos(t) * 6.8, 4.95 + Math.sin(t * 2) * 0.42, Math.sin(t) * 6.1));
    }

    const bPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      const t = (i / 96) * Math.PI * 2;
      bPts.push(new THREE.Vector3(Math.cos(t) * 5.1, 3.15 + Math.sin(t) * 0.35, Math.sin(t) * 4.5));
    }

    // Downlink arcs anchored to key ground stations (SHAR, ISTRAC, MCF)
    const anchors = [
      { id: 'shar', station: ISRO_GROUND_STATIONS[0], top: new THREE.Vector3(1.6, 4.65, 1.4) },
      { id: 'istrac', station: ISRO_GROUND_STATIONS[1], top: new THREE.Vector3(-1.4, 4.35, 2.2) },
      { id: 'mcf', station: ISRO_GROUND_STATIONS[4], top: new THREE.Vector3(-0.3, 4.85, -1.2) },
    ];

    const arcs = anchors.map((a) => {
      const start = new THREE.Vector3(a.station.x, 0.45, a.station.z);
      const mid = start.clone().lerp(a.top, 0.5);
      mid.y += 1.05;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, a.top);
      const geo = new THREE.TubeGeometry(curve, 36, 0.014, 6, false);
      return { id: a.id, curve, geo };
    });

    return {
      polarTrack: mkRing(pPts, isDark ? '#38BDF8' : '#0284C7', isDark ? 0.5 : 0.42),
      navicTrack: mkRing(nPts, isDark ? '#FBBF24' : '#D97706', isDark ? 0.42 : 0.36),
      basTrack: mkRing(bPts, isDark ? '#A78BFA' : '#7C3AED', isDark ? 0.45 : 0.36),
      linkArcs: arcs,
    };
  }, [isDark]);

  useEffect(() => {
    return () => {
      [polarTrack, navicTrack, basTrack].forEach((l) => {
        l.geometry.dispose();
        (l.material as THREE.Material).dispose();
      });
      linkArcs.forEach((a) => a.geo.dispose());
    };
  }, [basTrack, linkArcs, navicTrack, polarTrack]);

  useFrame((_, rawDelta) => {
    if (!showSatellites && !showIsroLinks) return;
    const dt = Math.min(0.05, rawDelta);
    if (autoOrbit) {
      elapsedRef.current += dt;
    }
    const t = elapsedRef.current;

    if (cartosatRef.current) {
      const a = t * 0.42;
      const x = Math.sin(a) * 1.15 - 0.1;
      const y = 3.85 + Math.cos(a) * 0.48;
      const z = Math.cos(a) * 5.6;
      cartosatRef.current.position.set(x, y, z);
      _tmpVecA.set(x, 0.2, z);
      cartosatRef.current.lookAt(_tmpVecA);
      cartosatRef.current.rotateX(Math.PI / 2);
    }

    if (basRef.current) {
      const b = t * 0.28 + 1.4;
      basRef.current.position.set(Math.cos(b) * 5.1, 3.15 + Math.sin(b) * 0.35, Math.sin(b) * 4.5);
      basRef.current.rotation.y = -b;
    }

    navicRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      const n = t * 0.22 + idx * ((Math.PI * 2) / 3);
      grp.position.set(Math.cos(n) * 6.8, 4.95 + Math.sin(n * 2) * 0.42, Math.sin(n) * 6.1);
      _tmpVecB.set(0, 0.2, 0);
      grp.lookAt(_tmpVecB);
    });

    if (showIsroLinks) {
      linkArcs.forEach((arc, i) => {
        const bead = beadRefs.current[i];
        if (!bead) return;
        const u = (t * 0.35 + i * 0.33) % 1;
        arc.curve.getPointAt(u, _tmpVecA);
        bead.position.copy(_tmpVecA);
      });
    }
  });

  // Unused helper reference silenced via clean module check
  void _curvePts;
  void _colorTmp;

  return (
    <group>
      {/* ISRO Ground Stations plotted accurately across Bharat */}
      {showIsroLinks &&
        ISRO_GROUND_STATIONS.map((st) => (
          <group key={st.id} position={[st.x, 0.26, st.z]}>
            <mesh position={[0, 0.55, 0]}>
              <cylinderGeometry args={[0.015, 0.025, 1.1, 8]} />
              <meshStandardMaterial color={isDark ? '#FBBF24' : '#D97706'} metalness={0.65} roughness={0.3} />
            </mesh>
            <mesh position={[0, 1.12, 0]}>
              <octahedronGeometry args={[0.075, 0]} />
              <meshStandardMaterial
                color="#FDE047"
                emissive="#F59E0B"
                emissiveIntensity={0.85}
                roughness={0.2}
              />
            </mesh>
            <mesh position={[0, 0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.08, 0.14, 24]} />
              <meshBasicMaterial color={isDark ? '#FCD34D' : '#B45309'} side={THREE.DoubleSide} transparent opacity={0.85} />
            </mesh>
          </group>
        ))}

      {/* Downlink Signal Arcs & Traveling Telemetry Pulses */}
      {showIsroLinks &&
        linkArcs.map((arc, i) => (
          <group key={arc.id}>
            <mesh geometry={arc.geo}>
              <meshBasicMaterial
                color={isDark ? '#38BDF8' : '#0284C7'}
                transparent
                opacity={isDark ? 0.52 : 0.45}
              />
            </mesh>
            <mesh
              ref={(el) => {
                beadRefs.current[i] = el;
              }}
            >
              <sphereGeometry args={[0.06, 12, 10]} />
              <meshBasicMaterial color={isDark ? '#FDE047' : '#EA580C'} />
            </mesh>
          </group>
        ))}

      {/* Orbital Tracks & Composite Spacecraft */}
      {showSatellites && (
        <group>
          <primitive object={polarTrack} />
          <primitive object={navicTrack} />
          <primitive object={basTrack} />

          {/* Cartosat-3 Polar LEO with live scanning swath */}
          <group ref={cartosatRef} scale={0.78}>
            <IsroSatelliteMesh solarTex={solarTex} withSwath swathLength={4.2} accentColor="#38BDF8" />
          </group>

          {/* Bharatiya Antariksh Station (BAS) */}
          <group ref={basRef} scale={0.9}>
            <BasStationMesh solarTex={solarTex} />
          </group>

          {/* 3 NavIC / IRNSS Constellation Satellites */}
          {[0, 1, 2].map((idx) => (
            <group
              key={`navic-${idx}`}
              ref={(el) => {
                navicRefs.current[idx] = el;
              }}
              scale={0.56}
            >
              <IsroSatelliteMesh solarTex={solarTex} accentColor="#F59E0B" />
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

// Elevated 3D Mega Project Transport Corridors (Bullet Train, Expressways, EDFC/WDFC, USBRL)
function MegaProjectCorridors({
  visible,
  selectedCorridorId,
  onSelectCorridor,
  autoOrbit,
  isDark,
}: {
  visible: boolean;
  selectedCorridorId: string | null;
  onSelectCorridor: (id: string | null) => void;
  autoOrbit: boolean;
  isDark: boolean;
}) {
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const elapsedRef = useRef(0);

  const builtRoutes = useMemo(() => {
    return CORRIDOR_ROUTES_3D.map((route: CorridorRoute3D) => {
      const y = route.elevation + 0.16;
      const pts = route.waypoints.map((wp, idx) => {
        const archLift = idx === 0 || idx === route.waypoints.length - 1 ? 0 : 0.05;
        return new THREE.Vector3(wp.x, y + archLift, wp.z);
      });
      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35);
      const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.032, 8, false);
      const selectedTubeGeo = new THREE.TubeGeometry(curve, 64, 0.052, 10, false);
      const hitGeo = new THREE.TubeGeometry(curve, 48, 0.095, 6, false);
      return {
        route,
        curve,
        tubeGeo,
        selectedTubeGeo,
        hitGeo,
        pts,
        y,
      };
    });
  }, []);

  useEffect(() => {
    return () => {
      builtRoutes.forEach((b) => {
        b.tubeGeo.dispose();
        b.selectedTubeGeo.dispose();
        b.hitGeo.dispose();
      });
    };
  }, [builtRoutes]);

  useFrame((_, rawDelta) => {
    if (!visible) return;
    const dt = Math.min(0.05, rawDelta);
    if (autoOrbit) {
      elapsedRef.current += dt;
    }
    const t = elapsedRef.current;
    builtRoutes.forEach((b, i) => {
      const bead = pulseRefs.current[i];
      if (!bead) return;
      const speed = b.route.category === 'High-Speed Rail' ? 0.34 : b.route.category === 'Expressway' ? 0.22 : 0.16;
      const u = (t * speed + i * 0.17) % 1;
      b.curve.getPointAt(u, _tmpVecA);
      bead.position.copy(_tmpVecA);
    });
  });

  if (!visible) return null;

  const hasSelection = Boolean(selectedCorridorId);

  return (
    <group>
      {builtRoutes.map(({ route, tubeGeo, selectedTubeGeo, hitGeo, pts }, idx) => {
        const isSelected = selectedCorridorId === route.id;
        const opacity = isSelected ? 1 : hasSelection ? 0.28 : 0.88;
        const firstWp = route.waypoints[0];
        const lastWp = route.waypoints[route.waypoints.length - 1];
        const firstPt = pts[0];
        const lastPt = pts[pts.length - 1];

        return (
          <group key={route.id}>
            {/* Invisible generous hit tube for easy clicking */}
            <mesh
              geometry={hitGeo}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'auto';
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectCorridor(isSelected ? null : route.id);
              }}
            >
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>

            {/* Primary glowing elevated viaduct tube */}
            <mesh geometry={isSelected ? selectedTubeGeo : tubeGeo}>
              <meshStandardMaterial
                color={route.color}
                emissive={route.color}
                emissiveIntensity={isSelected ? 0.72 : 0.28}
                metalness={0.35}
                roughness={0.28}
                transparent={opacity < 1}
                opacity={opacity}
              />
            </mesh>

            {/* Waypoint piers & station beacons */}
            {pts.map((pt, wpIdx) => {
              const isEndpoint = wpIdx === 0 || wpIdx === pts.length - 1;
              const pierH = Math.max(0.2, pt.y - 0.22);
              return (
                <group key={`${route.id}-wp-${wpIdx}`}>
                  {/* Slender architectural pier down to landmass */}
                  {(isEndpoint || isSelected || wpIdx % 2 === 0) && (
                    <mesh position={[pt.x, 0.22 + pierH / 2, pt.z]}>
                      <cylinderGeometry args={[0.011, 0.015, pierH, 6]} />
                      <meshStandardMaterial
                        color={isSelected ? route.color : isDark ? '#64748B' : '#475569'}
                        metalness={0.55}
                        roughness={0.38}
                        transparent={opacity < 1}
                        opacity={isSelected ? 0.88 : hasSelection ? 0.16 : 0.55}
                      />
                    </mesh>
                  )}
                  <mesh position={[pt.x, pt.y, pt.z]}>
                    <sphereGeometry args={[isEndpoint ? (isSelected ? 0.075 : 0.056) : isSelected ? 0.052 : 0.036, 12, 10]} />
                    <meshStandardMaterial
                      color={isSelected ? '#FFFFFF' : route.color}
                      emissive={route.color}
                      emissiveIntensity={isSelected ? 0.9 : 0.35}
                      roughness={0.22}
                      transparent={opacity < 1}
                      opacity={opacity}
                    />
                  </mesh>
                </group>
              );
            })}

            {/* Moving transit pulse bead along corridor */}
            <mesh
              ref={(el) => {
                pulseRefs.current[idx] = el;
              }}
              visible={!hasSelection || isSelected}
            >
              <sphereGeometry args={[isSelected ? 0.078 : 0.052, 12, 10]} />
              <meshBasicMaterial color={isDark ? '#FFFFFF' : '#0F172A'} />
            </mesh>

            {/* Terminal labels shown cleanly when a corridor is selected */}
            {isSelected && (
              <>
                <Html
                  position={[firstPt.x, firstPt.y + 0.26, firstPt.z]}
                  center
                  distanceFactor={15}
                  zIndexRange={[15, 0]}
                  style={{ pointerEvents: 'none' }}
                >
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap border shadow-sm ${
                      isDark
                        ? 'bg-[#0B1120] text-slate-100 border-slate-600'
                        : 'bg-white text-slate-900 border-slate-300'
                    }`}
                  >
                    {firstWp.name}
                  </span>
                </Html>
                <Html
                  position={[lastPt.x, lastPt.y + 0.26, lastPt.z]}
                  center
                  distanceFactor={15}
                  zIndexRange={[15, 0]}
                  style={{ pointerEvents: 'none' }}
                >
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap border shadow-sm ${
                      isDark
                        ? 'bg-[#0B1120] text-slate-100 border-slate-600'
                        : 'bg-white text-slate-900 border-slate-300'
                    }`}
                  >
                    {lastWp.name}
                  </span>
                </Html>
              </>
            )}
          </group>
        );
      })}
    </group>
  );
}

// Sculptural 3D Landmark Layer: Major Airports, Seaports & Renewable Solar Parks
function InfraHubPins({
  visible,
  selectedLandmarkId,
  onSelectLandmark,
  isDark,
}: {
  visible: boolean;
  selectedLandmarkId: string | null;
  onSelectLandmark: (landmark: SelectedLandmark3D | null) => void;
  isDark: boolean;
}) {
  if (!visible) return null;

  return (
    <group>
      {INFRA_HUBS_3D.map((hub) => {
        const isSelected = selectedLandmarkId === hub.id;
        const baseColor =
          hub.type === 'airport'
            ? '#38BDF8'
            : hub.type === 'seaport'
              ? '#10B981'
              : '#FBBF24';
        const height = hub.type === 'solar' ? 1.56 : 1.72;
        const stemH = height - 0.25;

        return (
          <group
            key={hub.id}
            position={[hub.x, 0, hub.z]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectLandmark(isSelected ? null : { kind: 'infra', item: hub });
            }}
          >
            {/* Slender anchor stem */}
            <mesh position={[0, 0.25 + stemH / 2, 0]}>
              <cylinderGeometry args={[0.011, 0.016, stemH, 6]} />
              <meshStandardMaterial
                color={isSelected ? '#FFFFFF' : baseColor}
                metalness={0.55}
                roughness={0.32}
                transparent
                opacity={isSelected ? 0.95 : 0.62}
              />
            </mesh>

            {/* Distinct icon silhouette per category */}
            {hub.type === 'airport' && (
              <group position={[0, height, 0]}>
                <mesh rotation={[0, Math.PI / 4, 0]}>
                  <octahedronGeometry args={[isSelected ? 0.115 : 0.082, 0]} />
                  <meshStandardMaterial
                    color={isSelected ? '#FFFFFF' : baseColor}
                    emissive={baseColor}
                    emissiveIntensity={isSelected ? 0.9 : 0.45}
                    roughness={0.22}
                    metalness={0.45}
                  />
                </mesh>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
                  <ringGeometry args={[0.095, 0.135, 18]} />
                  <meshBasicMaterial color={baseColor} side={THREE.DoubleSide} transparent opacity={isSelected ? 0.95 : 0.55} />
                </mesh>
              </group>
            )}

            {hub.type === 'seaport' && (
              <group position={[0, height, 0]}>
                <mesh>
                  <cylinderGeometry args={[isSelected ? 0.098 : 0.072, isSelected ? 0.098 : 0.072, 0.06, 6]} />
                  <meshStandardMaterial
                    color={isSelected ? '#FFFFFF' : baseColor}
                    emissive={baseColor}
                    emissiveIntensity={isSelected ? 0.85 : 0.4}
                    roughness={0.28}
                    metalness={0.4}
                  />
                </mesh>
              </group>
            )}

            {hub.type === 'solar' && (
              <group position={[0, height, 0]} rotation={[0.35, Math.PI / 6, 0]}>
                <mesh>
                  <boxGeometry args={[isSelected ? 0.19 : 0.145, 0.028, isSelected ? 0.14 : 0.105]} />
                  <meshStandardMaterial
                    color={isSelected ? '#FEF08A' : '#1E3A8A'}
                    emissive={baseColor}
                    emissiveIntensity={isSelected ? 0.95 : 0.5}
                    roughness={0.2}
                    metalness={0.55}
                  />
                </mesh>
              </group>
            )}

            {isSelected && (
              <Html
                position={[0, height + 0.3, 0]}
                center
                distanceFactor={15}
                zIndexRange={[18, 0]}
                style={{ pointerEvents: 'none' }}
              >
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap border shadow-sm ${
                    isDark
                      ? 'bg-[#0B1120] text-slate-100 border-slate-600'
                      : 'bg-white text-slate-900 border-slate-300'
                  }`}
                >
                  {hub.shortName}
                </span>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

// Sculptural 3D Strategic Layer: Defence Commands, IAF Airbases & Naval Bases
function DefenceBasePins({
  visible,
  selectedLandmarkId,
  onSelectLandmark,
  isDark,
}: {
  visible: boolean;
  selectedLandmarkId: string | null;
  onSelectLandmark: (landmark: SelectedLandmark3D | null) => void;
  isDark: boolean;
}) {
  if (!visible) return null;

  return (
    <group>
      {DEFENCE_BASES_3D.map((base) => {
        const isSelected = selectedLandmarkId === base.id;
        const baseColor =
          base.type === 'command'
            ? '#F43F5E'
            : base.type === 'airbase'
              ? '#A855F7'
              : '#06B6D4';
        const height = base.type === 'command' ? 1.88 : 1.76;
        const stemH = height - 0.25;

        return (
          <group
            key={base.id}
            position={[base.x, 0, base.z]}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'auto';
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectLandmark(isSelected ? null : { kind: 'defence', item: base });
            }}
          >
            {/* Slender command mast */}
            <mesh position={[0, 0.25 + stemH / 2, 0]}>
              <cylinderGeometry args={[0.012, 0.018, stemH, 6]} />
              <meshStandardMaterial
                color={isSelected ? '#FFFFFF' : baseColor}
                metalness={0.62}
                roughness={0.3}
                transparent
                opacity={isSelected ? 0.96 : 0.68}
              />
            </mesh>

            {/* Distinct beacon geometry per branch */}
            {base.type === 'command' && (
              <mesh position={[0, height, 0]}>
                <dodecahedronGeometry args={[isSelected ? 0.118 : 0.088, 0]} />
                <meshStandardMaterial
                  color={isSelected ? '#FFFFFF' : baseColor}
                  emissive={baseColor}
                  emissiveIntensity={isSelected ? 0.92 : 0.48}
                  roughness={0.22}
                  metalness={0.5}
                />
              </mesh>
            )}

            {base.type === 'airbase' && (
              <mesh position={[0, height, 0]}>
                <coneGeometry args={[isSelected ? 0.095 : 0.072, isSelected ? 0.2 : 0.15, 4]} />
                <meshStandardMaterial
                  color={isSelected ? '#FFFFFF' : baseColor}
                  emissive={baseColor}
                  emissiveIntensity={isSelected ? 0.9 : 0.46}
                  roughness={0.24}
                  metalness={0.48}
                />
              </mesh>
            )}

            {base.type === 'naval' && (
              <group position={[0, height, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[isSelected ? 0.082 : 0.062, 0.022, 8, 16]} />
                  <meshStandardMaterial
                    color={isSelected ? '#FFFFFF' : baseColor}
                    emissive={baseColor}
                    emissiveIntensity={isSelected ? 0.9 : 0.44}
                    roughness={0.25}
                    metalness={0.45}
                  />
                </mesh>
              </group>
            )}

            {isSelected && (
              <Html
                position={[0, height + 0.32, 0]}
                center
                distanceFactor={15}
                zIndexRange={[18, 0]}
                style={{ pointerEvents: 'none' }}
              >
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap border shadow-sm ${
                    isDark
                      ? 'bg-[#0B1120] text-slate-100 border-rose-500/70'
                      : 'bg-white text-slate-900 border-rose-400'
                  }`}
                >
                  {base.shortName}
                </span>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

// Exposes synchronous WebGL PNG capture without enabling preserveDrawingBuffer
function SnapshotBridge({
  captureRef,
}: {
  captureRef?: MutableRefObject<(() => string | null) | null>;
}) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (!captureRef) return;
    captureRef.current = () => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL('image/png');
    };
    return () => {
      captureRef.current = null;
    };
  }, [camera, captureRef, gl, scene]);
  return null;
}

// Camera Controller smoothly damping between Atlas, Orbital, Focus-State, Corridor, and Landmark views
function CameraRig({
  viewMode,
  autoOrbit,
  resetCounter,
  focusRequest,
  corridorFocusRequest,
  nodeFocusRequest,
  parsedStates,
  isSoftwareGl,
}: {
  viewMode: SceneViewMode;
  autoOrbit: boolean;
  resetCounter: number;
  focusRequest: { id: string; nonce: number } | null;
  corridorFocusRequest?: { id: string; nonce: number } | null;
  nodeFocusRequest?: { x: number; z: number; nonce: number } | null;
  parsedStates: ParsedStateGeometry[];
  isSoftwareGl: boolean;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const tweeningRef = useRef(false);
  const lastViewRef = useRef<SceneViewMode>(viewMode);
  const lastResetRef = useRef(resetCounter);
  const lastFocusNonceRef = useRef(focusRequest?.nonce ?? 0);
  const lastCorridorNonceRef = useRef(corridorFocusRequest?.nonce ?? 0);
  const lastNodeNonceRef = useRef(nodeFocusRequest?.nonce ?? 0);

  useEffect(() => {
    if (viewMode !== lastViewRef.current || resetCounter !== lastResetRef.current) {
      lastViewRef.current = viewMode;
      lastResetRef.current = resetCounter;
      if (viewMode === 'orbital') {
        _targetCam.copy(ORBITAL_CAM_POS);
        _targetLook.copy(ORBITAL_TARGET);
      } else {
        _targetCam.copy(ATLAS_CAM_POS);
        _targetLook.copy(ATLAS_TARGET);
      }
      tweeningRef.current = true;
    }
  }, [resetCounter, viewMode]);

  useEffect(() => {
    if (focusRequest && focusRequest.nonce !== lastFocusNonceRef.current) {
      lastFocusNonceRef.current = focusRequest.nonce;
      const found = parsedStates.find((s) => s.shapeMeta.id === focusRequest.id);
      if (found) {
        _targetLook.set(found.labelX, 0.45, found.labelZ);
        _targetCam.set(found.labelX + 0.6, 5.2, found.labelZ + 5.1);
        tweeningRef.current = true;
      }
    }
  }, [focusRequest, parsedStates]);

  useEffect(() => {
    if (corridorFocusRequest && corridorFocusRequest.nonce !== lastCorridorNonceRef.current) {
      lastCorridorNonceRef.current = corridorFocusRequest.nonce;
      const route = CORRIDOR_ROUTES_3D.find((r) => r.id === corridorFocusRequest.id);
      if (route && route.waypoints.length > 0) {
        let sumX = 0;
        let sumZ = 0;
        for (const wp of route.waypoints) {
          sumX += wp.x;
          sumZ += wp.z;
        }
        const cx = sumX / route.waypoints.length;
        const cz = sumZ / route.waypoints.length;
        _targetLook.set(cx, 1.15, cz);
        _targetCam.set(cx + 1.4, 5.8, cz + 5.8);
        tweeningRef.current = true;
      }
    }
  }, [corridorFocusRequest]);

  useEffect(() => {
    if (nodeFocusRequest && nodeFocusRequest.nonce !== lastNodeNonceRef.current) {
      lastNodeNonceRef.current = nodeFocusRequest.nonce;
      _targetLook.set(nodeFocusRequest.x, 1.35, nodeFocusRequest.z);
      _targetCam.set(nodeFocusRequest.x + 0.85, 4.9, nodeFocusRequest.z + 4.4);
      tweeningRef.current = true;
    }
  }, [nodeFocusRequest]);

  useFrame((_, rawDelta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const dt = Math.min(0.05, rawDelta);

    if (tweeningRef.current) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCam.x, 4.8, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCam.y, 4.8, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCam.z, 4.8, dt);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 4.8, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 4.8, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 4.8, dt);
      if (
        camera.position.distanceTo(_targetCam) < 0.05 &&
        controls.target.distanceTo(_targetLook) < 0.04
      ) {
        tweeningRef.current = false;
      }
    }
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.065}
      autoRotate={autoOrbit && !tweeningRef.current && !isSoftwareGl}
      autoRotateSpeed={viewMode === 'orbital' ? 0.55 : 0.38}
      minDistance={3.4}
      maxDistance={22}
      minPolarAngle={0.18}
      maxPolarAngle={Math.PI * 0.475}
      target={[ATLAS_TARGET.x, ATLAS_TARGET.y, ATLAS_TARGET.z]}
      onStart={() => {
        tweeningRef.current = false;
      }}
    />
  );
}

// Inner 3D Scene Composition
function InnerBharatScene(props: Bharat3DSceneProps) {
  const { isDark } = props;

  const parsedStates = useMemo(() => buildAllBharatStateGeometries(), []);
  const oceanTex = useMemo(() => createOceanPlinthTexture(isDark), [isDark]);
  const solarTex = useMemo(() => createSatSolarTexture(), []);
  const stats = useMemo(() => getMetricStats(props.metric), [props.metric]);

  const profileById = useMemo(() => {
    const map: Record<string, StateProfile> = {};
    for (const s of STATE_PROFILES) map[s.id] = s;
    return map;
  }, []);

  useEffect(() => {
    return () => {
      parsedStates.forEach((p) => {
        p.geometries.forEach((g) => g.dispose());
        p.borderLineGeometries.forEach((g) => g.dispose());
      });
    };
  }, [parsedStates]);

  useEffect(() => {
    return () => {
      oceanTex.dispose();
    };
  }, [oceanTex]);

  useEffect(() => {
    return () => {
      solarTex.dispose();
    };
  }, [solarTex]);

  const bgColor = isDark ? '#050914' : '#D9E8F6';

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[bgColor, 18, 42]} />

      {/* Zero-network procedural studio IBL environment */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.8} position={[8, 10, 8]} scale={[14, 14, 1]} color="#FFF7ED" />
        <Lightformer form="rect" intensity={1.1} position={[-10, 6, -6]} scale={[12, 10, 1]} color="#DBEAFE" />
        <Lightformer form="ring" intensity={0.7} position={[0, 14, 0]} rotation={[Math.PI / 2, 0, 0]} scale={12} color="#93C5FD" />
      </Environment>

      {/* Studio 3-point lighting with warm/cool contrast */}
      <hemisphereLight args={[isDark ? '#BFDBFE' : '#FFFFFF', isDark ? '#0F172A' : '#64748B', isDark ? 0.65 : 0.92]} />
      <directionalLight
        position={[9, 13, 8]}
        intensity={isDark ? 2.1 : 1.95}
        color="#FFF5E1"
        castShadow={!props.isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-8, 5, -9]} intensity={isDark ? 0.95 : 0.55} color="#60A5FA" />

      <OrbitalStars isDark={isDark} />

      {/* Grounded Ocean Bathymetric Platter & Bevel Base */}
      <group position={[0, -0.14, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[7.45, 7.85, 0.28, 72]} />
          <meshStandardMaterial
            color={isDark ? '#081427' : '#8EB4DA'}
            roughness={0.55}
            metalness={0.18}
          />
        </mesh>
        <mesh position={[0, 0.145, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[7.42, 72]} />
          <meshStandardMaterial map={oceanTex} roughness={0.36} metalness={0.15} />
        </mesh>
        {/* Outer atmospheric rim collar */}
        <mesh position={[0, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[7.36, 7.52, 84]} />
          <meshBasicMaterial
            color={isDark ? '#38BDF8' : '#1E3A8A'}
            transparent
            opacity={isDark ? 0.45 : 0.28}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      <MapReferenceGrid isDark={isDark} visible={props.showGraticule} />

      {/* All 28 States + 8 Union Territories (exact Survey of India geometry) */}
      <group>
        {parsedStates.map((parsed) => (
          <ExtrudedStateMesh
            key={parsed.shapeMeta.id}
            parsed={parsed}
            profile={profileById[parsed.shapeMeta.id]}
            metric={props.metric}
            minVal={stats.min}
            maxVal={stats.max}
            isSelected={props.selectedStateId === parsed.shapeMeta.id}
            isHovered={props.hoveredStateId === parsed.shapeMeta.id}
            isDark={isDark}
            showLabels={props.showLabels}
            onSelect={props.onSelectState}
            onHover={props.onHoverState}
          />
        ))}
      </group>

      {/* Mega Project 3D Corridors (Bullet Train, Expressways, DFCs, USBRL) */}
      <MegaProjectCorridors
        visible={props.showCorridors}
        selectedCorridorId={props.selectedCorridorId}
        onSelectCorridor={props.onSelectCorridor}
        autoOrbit={props.autoOrbit}
        isDark={isDark}
      />

      {/* Major Airports, Seaports & Renewable Solar Parks */}
      <InfraHubPins
        visible={props.showInfraHubs}
        selectedLandmarkId={props.selectedLandmarkId}
        onSelectLandmark={props.onSelectLandmark}
        isDark={isDark}
      />

      {/* Defence Commands, IAF Airbases & Naval Bases */}
      <DefenceBasePins
        visible={props.showDefenceBases}
        selectedLandmarkId={props.selectedLandmarkId}
        onSelectLandmark={props.onSelectLandmark}
        isDark={isDark}
      />

      {/* ISRO Orbiting Fleet & Ground Station Downlinks */}
      <IsroOrbitalFleet
        solarTex={solarTex}
        showSatellites={props.showSatellites}
        showIsroLinks={props.showIsroLinks}
        isDark={isDark}
        autoOrbit={props.autoOrbit}
      />

      <SnapshotBridge captureRef={props.captureRef} />

      <CameraRig
        viewMode={props.viewMode}
        autoOrbit={props.autoOrbit}
        resetCounter={props.resetCounter}
        focusRequest={props.focusRequest}
        corridorFocusRequest={props.corridorFocusRequest}
        nodeFocusRequest={props.nodeFocusRequest}
        parsedStates={parsedStates}
        isSoftwareGl={props.isSoftwareGl}
      />
    </>
  );
}

export default function Bharat3DMapScene(props: Bharat3DSceneProps) {
  return (
    <Canvas
      shadows={!props.isSoftwareGl}
      dpr={props.isSoftwareGl ? 1 : [1, 2]}
      camera={{ position: [ATLAS_CAM_POS.x, ATLAS_CAM_POS.y, ATLAS_CAM_POS.z], fov: 40, near: 0.1, far: 100 }}
      gl={{
        antialias: !props.isSoftwareGl,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: props.isDark ? 1.08 : 1.02,
        outputColorSpace: THREE.SRGBColorSpace,
        powerPreference: 'high-performance',
      }}
      className="w-full h-full block"
    >
      <InnerBharatScene {...props} />
    </Canvas>
  );
}
