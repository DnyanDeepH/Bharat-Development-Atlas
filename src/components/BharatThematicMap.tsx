import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Grid3X3, Maximize2, RotateCcw, Tag, ZoomIn, ZoomOut } from 'lucide-react';
import {
  ANDAMAN_BOX,
  BHARAT_MAP_SHAPES,
  GRATICULE_LATS,
  GRATICULE_LONS,
  LAKSHADWEEP_BOX,
  TROPIC_OF_CANCER_Y,
  type BharatMapShape,
} from '../data/indiaMapGeo';
import { useTheme } from '../context/ThemeContext';

export interface ThematicMapDatum {
  value: number;
  label: string; // Full display name
  displayValue: string; // Formatted metric string
  subLabel?: string; // Secondary metadata line
  inFilter?: boolean; // Whether highlighted in active filter
}

export type ThematicRamp = 'indigo' | 'teal' | 'amber';

interface BharatThematicMapProps {
  title: string;
  subtitle: string;
  dataByStateId: Record<string, ThematicMapDatum>;
  ramp?: ThematicRamp;
  selectedStateId?: string | null;
  onSelectState: (stateId: string | null) => void;
  formatLegendValue?: (n: number) => string;
  zeroLabel?: string;
  corridorPaths?: {
    id: string;
    label: string;
    points: [number, number][];
    color: string;
    dashed?: boolean;
  }[];
  renderSelectionSummary?: (
    stateId: string,
    datum: ThematicMapDatum | undefined
  ) => React.ReactNode;
}

interface ViewBoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const BASE_W = 600;
const BASE_H = 680;
const ASPECT = BASE_W / BASE_H;
const FULL_VIEWBOX: ViewBoxRect = { x: 0, y: 0, w: BASE_W, h: BASE_H };
const MIN_FOCUS_W = 132;
const MIN_MANUAL_W = 98;

const RAMPS: Record<ThematicRamp, { light: string[]; dark: string[] }> = {
  indigo: {
    light: ['#E0E7FF', '#93C5FD', '#3B82F6', '#1D4ED8', '#1E3A8A'],
    dark: ['#172554', '#1E3A8A', '#1D4ED8', '#3B82F6', '#60A5FA'],
  },
  teal: {
    light: ['#CCFBF1', '#5EEAD4', '#14B8A6', '#0F766E', '#115E59'],
    dark: ['#042F2E', '#115E59', '#0F766E', '#14B8A6', '#2DD4BF'],
  },
  amber: {
    light: ['#FEF3C7', '#FCD34D', '#F59E0B', '#D97706', '#92400E'],
    dark: ['#451A03', '#78350F', '#B45309', '#D97706', '#FBBF24'],
  },
};

const DOT_MARKER_IDS = new Set([
  'delhi',
  'chandigarh',
  'dnh-dd',
  'puducherry',
  'lakshadweep',
]);

const COMPACT_UT_IDS = [
  { id: 'delhi', label: 'Delhi' },
  { id: 'chandigarh', label: 'Chandigarh' },
  { id: 'goa', label: 'Goa' },
  { id: 'sikkim', label: 'Sikkim' },
  { id: 'puducherry', label: 'Puducherry' },
  { id: 'dnh-dd', label: 'DNH & DD' },
  { id: 'lakshadweep', label: 'Lakshadweep' },
  { id: 'andaman-nicobar', label: 'A&N Islands' },
];

function clampViewBox(rect: ViewBoxRect): ViewBoxRect {
  const w = Math.max(MIN_MANUAL_W, Math.min(BASE_W, rect.w));
  const h = w / ASPECT;
  const maxX = Math.max(0, BASE_W - w);
  const maxY = Math.max(0, BASE_H - h);
  return {
    x: Math.max(0, Math.min(maxX, rect.x)),
    y: Math.max(0, Math.min(maxY, rect.y)),
    w,
    h,
  };
}

function computeFocusViewBox(shape: BharatMapShape): ViewBoxRect {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  if (shape.id === 'lakshadweep') {
    minX = LAKSHADWEEP_BOX.x1;
    maxX = LAKSHADWEEP_BOX.x2;
    minY = LAKSHADWEEP_BOX.y1;
    maxY = LAKSHADWEEP_BOX.y2;
  } else if (shape.id === 'andaman-nicobar') {
    minX = ANDAMAN_BOX.x1;
    maxX = ANDAMAN_BOX.x2;
    minY = ANDAMAN_BOX.y1;
    maxY = ANDAMAN_BOX.y2;
  } else {
    const regex = /(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(shape.path)) !== null) {
      const x = Number.parseFloat(match[1]);
      const y = Number.parseFloat(match[2]);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
    minX = shape.labelX - 20;
    maxX = shape.labelX + 20;
    minY = shape.labelY - 20;
    maxY = shape.labelY + 20;
  }

  const bboxW = Math.max(6, maxX - minX);
  const bboxH = Math.max(6, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const padFactor = 1.9;
  const targetW = Math.max(
    MIN_FOCUS_W,
    Math.min(BASE_W * 0.65, Math.max(bboxW * padFactor, bboxH * padFactor * ASPECT))
  );
  const targetH = targetW / ASPECT;
  return clampViewBox({ x: cx - targetW / 2, y: cy - targetH / 2, w: targetW, h: targetH });
}

export default function BharatThematicMap({
  title,
  subtitle,
  dataByStateId,
  ramp = 'indigo',
  selectedStateId = null,
  onSelectState,
  formatLegendValue = (n) => Math.round(n).toString(),
  zeroLabel = 'None',
  corridorPaths = [],
  renderSelectionSummary,
}: BharatThematicMapProps) {
  const { isDark } = useTheme();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [showGraticule, setShowGraticule] = useState(true);
  const [viewBox, setViewBox] = useState<ViewBoxRect>(FULL_VIEWBOX);

  const viewBoxRef = useRef<ViewBoxRect>(FULL_VIEWBOX);
  const animRef = useRef<number | null>(null);

  const animateViewBoxTo = useCallback((targetRaw: ViewBoxRect) => {
    const target = clampViewBox(targetRaw);
    if (animRef.current !== null) {
      window.cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    const start = viewBoxRef.current;
    const dx = target.x - start.x;
    const dy = target.y - start.y;
    const dw = target.w - start.w;
    const dh = target.h - start.h;
    if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3 && Math.abs(dw) < 0.3 && Math.abs(dh) < 0.3) {
      viewBoxRef.current = target;
      setViewBox(target);
      return;
    }
    const startTime = performance.now();
    const durationMs = 340;
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = {
        x: start.x + dx * eased,
        y: start.y + dy * eased,
        w: start.w + dw * eased,
        h: start.h + dh * eased,
      };
      viewBoxRef.current = next;
      setViewBox(next);
      if (t < 1) {
        animRef.current = window.requestAnimationFrame(step);
      } else {
        viewBoxRef.current = target;
        setViewBox(target);
        animRef.current = null;
      }
    };
    animRef.current = window.requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    return () => {
      if (animRef.current !== null) {
        window.cancelAnimationFrame(animRef.current);
      }
    };
  }, []);

  const focusBoxMap = useMemo(() => {
    const map = new Map<string, ViewBoxRect>();
    BHARAT_MAP_SHAPES.forEach((s) => map.set(s.id, computeFocusViewBox(s)));
    return map;
  }, []);

  // Zoom smoothly when external selectedStateId changes
  useEffect(() => {
    if (!selectedStateId) {
      animateViewBoxTo(FULL_VIEWBOX);
      return;
    }
    const box = focusBoxMap.get(selectedStateId);
    if (box) animateViewBoxTo(box);
  }, [selectedStateId, focusBoxMap, animateViewBoxTo]);

  const { minVal, maxVal, legendSteps } = useMemo(() => {
    const vals = Object.values(dataByStateId)
      .map((d) => d.value)
      .filter((v) => v > 0);
    if (vals.length === 0) {
      return { minVal: 0, maxVal: 1, legendSteps: ['0', '—', '—', '—', '—'] };
    }
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = Math.max(0.001, max - min);
    return {
      minVal: min,
      maxVal: max,
      legendSteps: [0, 0.25, 0.5, 0.75, 1].map((f) =>
        formatLegendValue(min + span * f)
      ),
    };
  }, [dataByStateId, formatLegendValue]);

  const palette = RAMPS[ramp][isDark ? 'dark' : 'light'];

  const getFill = (stateId: string): string => {
    const d = dataByStateId[stateId];
    if (!d || d.value <= 0) return isDark ? '#1E293B' : '#E2E8F0';
    const ratio = maxVal === minVal ? 0.8 : (d.value - minVal) / (maxVal - minVal);
    // Mild sqrt easing helps skewed distributions like UP (80) vs NE (1–2) stay legible
    const eased = Math.sqrt(Math.max(0, Math.min(1, ratio)));
    const bucket = Math.min(4, Math.floor(eased * 5));
    return palette[bucket];
  };

  const handleReset = () => {
    onSelectState(null);
    animateViewBoxTo(FULL_VIEWBOX);
  };

  const handleZoomIn = () => {
    const cur = viewBoxRef.current;
    const nextW = Math.max(MIN_MANUAL_W, cur.w / 1.32);
    const nextH = nextW / ASPECT;
    const cx = cur.x + cur.w / 2;
    const cy = cur.y + cur.h / 2;
    animateViewBoxTo({ x: cx - nextW / 2, y: cy - nextH / 2, w: nextW, h: nextH });
  };

  const handleZoomOut = () => {
    const cur = viewBoxRef.current;
    const nextW = Math.min(BASE_W, cur.w * 1.32);
    if (nextW >= BASE_W - 6) {
      handleReset();
      return;
    }
    const nextH = nextW / ASPECT;
    const cx = cur.x + cur.w / 2;
    const cy = cur.y + cur.h / 2;
    animateViewBoxTo({ x: cx - nextW / 2, y: cy - nextH / 2, w: nextW, h: nextH });
  };

  const effectiveZoom = BASE_W / viewBox.w;
  const isZoomed = effectiveZoom > 1.03 || selectedStateId !== null;
  const labelScale = 1 / Math.sqrt(effectiveZoom);

  const orderedShapes = useMemo(() => {
    return [...BHARAT_MAP_SHAPES].sort((a, b) => {
      const rank = (id: string) =>
        id === selectedStateId ? 3 : id === hoveredId ? 2 : 0;
      return rank(a.id) - rank(b.id);
    });
  }, [selectedStateId, hoveredId]);

  const activeInspectId = hoveredId ?? selectedStateId ?? null;
  const activeDatum = activeInspectId ? dataByStateId[activeInspectId] : undefined;
  const activeShape = activeInspectId
    ? BHARAT_MAP_SHAPES.find((s) => s.id === activeInspectId)
    : undefined;

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col justify-between h-full">
      <div>
        {/* Title & Controls */}
        <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-semibold text-slate-950 dark:text-slate-50">
              {title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {subtitle}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              aria-pressed={showLabels}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                showLabels
                  ? 'bg-slate-900 dark:bg-slate-200 text-white dark:text-slate-900 border-slate-900 dark:border-slate-200'
                  : 'bg-[#F8FAFC] dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Tag className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">Codes</span>
            </button>
            <button
              type="button"
              onClick={() => setShowGraticule((v) => !v)}
              aria-pressed={showGraticule}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                showGraticule
                  ? 'bg-slate-900 dark:bg-slate-200 text-white dark:text-slate-900 border-slate-900 dark:border-slate-200'
                  : 'bg-[#F8FAFC] dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Grid3X3 className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">Grid</span>
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={effectiveZoom <= 1.02}
              aria-label="Zoom out"
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={viewBox.w <= MIN_MANUAL_W + 1}
              aria-label="Zoom in"
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {isZoomed && (
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset map view"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* SVG Viewport */}
        <div className="relative mt-3 overflow-hidden bg-[#F0F6FC] dark:bg-[#0B1526] border border-slate-200 dark:border-slate-800 rounded-lg p-2 flex items-center justify-center">
          {selectedStateId && activeShape && (
            <div className="absolute top-2 left-2 right-2 z-10 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/92 dark:bg-[#0F172A]/92 backdrop-blur-xs border border-slate-200/90 dark:border-slate-700/90 shadow-xs text-xs">
              <span className="font-semibold text-slate-950 dark:text-slate-50 truncate">
                {activeDatum?.label ?? activeShape.name}
                {activeDatum && (
                  <span className="ml-1.5 font-mono text-[#1E3A8A] dark:text-[#60A5FA] tabular-nums">
                    {activeDatum.displayValue}
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer shrink-0"
              >
                <Maximize2 className="w-3 h-3" aria-hidden="true" />
                <span>All Bharat</span>
              </button>
            </div>
          )}

          <div className="w-full max-w-[420px]">
            <svg
              viewBox={`${viewBox.x.toFixed(2)} ${viewBox.y.toFixed(2)} ${viewBox.w.toFixed(2)} ${viewBox.h.toFixed(2)}`}
              role="img"
              aria-label={title}
              className="w-full h-auto block select-none"
            >
              <rect
                x={0}
                y={0}
                width={BASE_W}
                height={BASE_H}
                fill="transparent"
                onClick={() => {
                  if (isZoomed) handleReset();
                }}
              />

              {showGraticule && (
                <g pointerEvents="none">
                  {GRATICULE_LATS.map((g) => (
                    <line
                      key={`lat-${g.lat}`}
                      x1={10}
                      y1={g.y}
                      x2={590}
                      y2={g.y}
                      stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.16)'}
                      strokeWidth={0.7}
                      vectorEffect="non-scaling-stroke"
                      strokeDasharray="3 3"
                    />
                  ))}
                  {GRATICULE_LONS.map((g) => (
                    <line
                      key={`lon-${g.lon}`}
                      x1={g.x}
                      y1={10}
                      x2={g.x}
                      y2={670}
                      stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(100,116,139,0.16)'}
                      strokeWidth={0.7}
                      vectorEffect="non-scaling-stroke"
                      strokeDasharray="3 3"
                    />
                  ))}
                  <line
                    x1={10}
                    y1={TROPIC_OF_CANCER_Y}
                    x2={590}
                    y2={TROPIC_OF_CANCER_Y}
                    stroke={isDark ? 'rgba(251,191,36,0.28)' : 'rgba(180,83,9,0.3)'}
                    strokeWidth={0.85}
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray="5 4"
                  />
                </g>
              )}

              {/* Island UT Reference Boxes */}
              <g pointerEvents="none">
                <rect
                  x={LAKSHADWEEP_BOX.x1}
                  y={LAKSHADWEEP_BOX.y1}
                  width={LAKSHADWEEP_BOX.x2 - LAKSHADWEEP_BOX.x1}
                  height={LAKSHADWEEP_BOX.y2 - LAKSHADWEEP_BOX.y1}
                  rx={4 * labelScale}
                  fill="none"
                  stroke={isDark ? 'rgba(148,163,184,0.26)' : 'rgba(100,116,139,0.3)'}
                  strokeWidth={0.8}
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray="3 2"
                />
                <rect
                  x={ANDAMAN_BOX.x1}
                  y={ANDAMAN_BOX.y1}
                  width={ANDAMAN_BOX.x2 - ANDAMAN_BOX.x1}
                  height={ANDAMAN_BOX.y2 - ANDAMAN_BOX.y1}
                  rx={4 * labelScale}
                  fill="none"
                  stroke={isDark ? 'rgba(148,163,184,0.26)' : 'rgba(100,116,139,0.3)'}
                  strokeWidth={0.8}
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray="3 2"
                />
              </g>

              {/* State Polygons */}
              {orderedShapes.map((shape) => {
                const datum = dataByStateId[shape.id];
                const isSelected = shape.id === selectedStateId;
                const isHovered = shape.id === hoveredId;
                const inFilter = datum?.inFilter !== false;
                const opacity = !inFilter
                  ? 0.18
                  : selectedStateId
                    ? isSelected
                      ? 1
                      : isHovered
                        ? 0.85
                        : 0.36
                    : 1;
                const strokeColor = isSelected
                  ? isDark
                    ? '#FDE047'
                    : '#0F172A'
                  : isHovered
                    ? isDark
                      ? '#FFFFFF'
                      : '#1E293B'
                    : isDark
                      ? '#0B1120'
                      : '#FFFFFF';
                const strokeWidth = isSelected ? 2.4 : isHovered ? 1.5 : 0.7;
                const showDot = DOT_MARKER_IDS.has(shape.id);
                const canLabel =
                  showLabels &&
                  (!shape.isSmallCallout || isSelected || effectiveZoom >= 2.2);

                return (
                  <g
                    key={shape.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-label={`${datum?.label ?? shape.name}: ${
                      datum?.displayValue ?? zeroLabel
                    }`}
                    onMouseEnter={() => setHoveredId(shape.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectState(isSelected ? null : shape.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectState(isSelected ? null : shape.id);
                      }
                    }}
                    className="cursor-pointer outline-none"
                    style={{ opacity, transition: 'opacity 180ms ease' }}
                  >
                    <path
                      d={shape.path}
                      fill={getFill(shape.id)}
                      fillRule="evenodd"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                    {showDot && (
                      <circle
                        cx={shape.labelX}
                        cy={shape.labelY}
                        r={(isSelected || isHovered ? 4.4 : 3) * labelScale}
                        fill={getFill(shape.id)}
                        stroke={strokeColor}
                        strokeWidth={isSelected ? 1.8 : 1}
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                    {canLabel && (
                      <text
                        x={shape.labelX}
                        y={showDot ? shape.labelY - 8 * labelScale : shape.labelY}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={(isSelected ? 10 : 8) * labelScale}
                        fontFamily="var(--font-mono)"
                        fontWeight={isSelected ? '700' : '600'}
                        fill={isDark ? '#F8FAFC' : '#0F172A'}
                        paintOrder="stroke"
                        stroke={
                          isDark ? 'rgba(11,17,32,0.88)' : 'rgba(255,255,255,0.92)'
                        }
                        strokeWidth={2.2 * labelScale}
                        pointerEvents="none"
                      >
                        {shape.shortCode}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Optional Infrastructure Corridor Overlays */}
              {corridorPaths.map((c) => {
                const d = c.points
                  .map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt[0]},${pt[1]}`)
                  .join(' ');
                return (
                  <g key={c.id} pointerEvents="none">
                    <path
                      d={d}
                      fill="none"
                      stroke={c.color}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={c.dashed ? '4 3' : undefined}
                      vectorEffect="non-scaling-stroke"
                      opacity={0.9}
                    />
                    {c.points.map((pt, idx) => (
                      <circle
                        key={`${c.id}-pt-${idx}`}
                        cx={pt[0]}
                        cy={pt[1]}
                        r={2.8 * labelScale}
                        fill="#FFFFFF"
                        stroke={c.color}
                        strokeWidth={1.4}
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Compact UTs quick-select row */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1">
          {COMPACT_UT_IDS.map((ut) => {
            const isSel = selectedStateId === ut.id;
            return (
              <button
                key={ut.id}
                type="button"
                onClick={() => onSelectState(isSel ? null : ut.id)}
                onMouseEnter={() => setHoveredId(ut.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`px-2 py-0.5 text-[10px] font-medium rounded border transition-colors cursor-pointer ${
                  isSel
                    ? 'bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 border-slate-900 dark:border-amber-400'
                    : 'bg-[#F8FAFC] dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                }`}
              >
                {ut.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Live Inspector + Legend */}
      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
        <AnimatePresence mode="wait">
          {activeInspectId && (activeDatum || activeShape) ? (
            <motion.div
              key={activeInspectId}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="text-xs bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2"
            >
              {renderSelectionSummary ? (
                renderSelectionSummary(activeInspectId, activeDatum)
              ) : (
                <div className="flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-950 dark:text-slate-50">
                      {activeDatum?.label ?? activeShape?.name}
                    </span>
                    {activeDatum?.subLabel && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {activeDatum.subLabel}
                      </div>
                    )}
                  </div>
                  <span className="font-mono font-bold text-[#1E3A8A] dark:text-[#60A5FA] tabular-nums shrink-0">
                    {activeDatum?.displayValue ?? zeroLabel}
                  </span>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="map-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-[11px] text-slate-500 dark:text-slate-400"
            >
              Hover any state to inspect · Click to zoom and filter details
            </motion.div>
          )}
        </AnimatePresence>

        {/* Legend Ramp */}
        <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
          <span>{legendSteps[0]}</span>
          <div className="flex-1 flex h-2 rounded-full overflow-hidden max-w-[200px]">
            {palette.map((hex) => (
              <span key={hex} className="flex-1" style={{ backgroundColor: hex }} />
            ))}
          </div>
          <span>{legendSteps[4]}</span>
        </div>

        {corridorPaths.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400 pt-1">
            {corridorPaths.map((c) => (
              <span key={c.id} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block w-3 h-0.5 rounded-full"
                  style={{
                    backgroundColor: c.color,
                    borderBottom: c.dashed ? `1px dashed ${c.color}` : undefined,
                  }}
                />
                <span>{c.label}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
