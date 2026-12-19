import {
  Component,
  useEffect,
  useMemo,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import {
  ChevronDown,
  ChevronUp,
  Grid3X3,
  Layers,
  Orbit,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Satellite,
  Tag,
  X,
} from 'lucide-react';
import { STATE_PROFILES, type StateProfile } from '../data/extendedModulesData';
import { BHARAT_MAP_SHAPES } from '../data/indiaMapGeo';
import { useTheme } from '../context/ThemeContext';
import Bharat3DMapScene, { type SceneViewMode } from './Bharat3DMapScene';
import type { MapMetricKey } from './IndiaChoroplethMap';

export interface Bharat3DMapModalProps {
  initialViewMode?: SceneViewMode;
  initialMetric?: MapMetricKey;
  initialStateId?: string;
  onSelectState?: (stateId: string) => void;
  onClose: () => void;
}

const METRICS: Array<{ key: MapMetricKey; label: string; short: string }> = [
  { key: 'perCapita', label: 'Per-Capita NSDP', short: 'NSDP' },
  { key: 'tapWater', label: 'Rural Tap Water %', short: 'Tap Water' },
  { key: 'renewable', label: 'Renewable Capacity', short: 'Renewables' },
  { key: 'highways', label: 'National Highways', short: 'Highways' },
  { key: 'literacy', label: 'Literacy Rate', short: 'Literacy' },
];

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function formatMetric(state: StateProfile, metric: MapMetricKey): string {
  switch (metric) {
    case 'perCapita':
      return state.perCapitaDisplay;
    case 'tapWater':
      return state.tapWaterDisplay;
    case 'renewable':
      return `${state.renewableGw} GW`;
    case 'highways':
      return `${state.highwaysKm.toLocaleString('en-IN')} km`;
    case 'literacy':
      return `${state.literacyPct}%`;
  }
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; onClose: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Handled gracefully by fallback UI
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950 text-slate-100">
          <p className="text-sm font-semibold">3D WebGL view could not initialize on this device.</p>
          <p className="mt-1.5 text-xs text-slate-400 max-w-md">
            Your browser may have hardware acceleration disabled. Return to the 2D Survey-of-India choropleth map to explore every state and union territory.
          </p>
          <button
            type="button"
            onClick={this.props.onClose}
            className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer"
          >
            Close 3D Atlas
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function Bharat3DMapModal({
  initialViewMode = 'atlas',
  initialMetric = 'perCapita',
  initialStateId = 'maharashtra',
  onSelectState,
  onClose,
}: Bharat3DMapModalProps) {
  const { isDark } = useTheme();
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  const [viewMode, setViewMode] = useState<SceneViewMode>(initialViewMode);
  const [metric, setMetric] = useState<MapMetricKey>(initialMetric);
  const [selectedStateId, setSelectedStateId] = useState<string>(initialStateId);
  const [hoveredStateId, setHoveredStateId] = useState<string | null>(null);
  const [controlsOpen, setControlsOpen] = useState<boolean>(true);
  const [showSatellites, setShowSatellites] = useState<boolean>(true);
  const [showIsroLinks, setShowIsroLinks] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(false);
  const [showGraticule, setShowGraticule] = useState<boolean>(true);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !isSoftwareGl;
  });
  const [resetCounter, setResetCounter] = useState<number>(0);
  const [focusRequest, setFocusRequest] = useState<{ id: string; nonce: number } | null>(null);

  const selectedProfile = useMemo(
    () => STATE_PROFILES.find((s) => s.id === selectedStateId) ?? STATE_PROFILES[0],
    [selectedStateId]
  );

  const hoveredShape = useMemo(
    () => (hoveredStateId ? BHARAT_MAP_SHAPES.find((s) => s.id === hoveredStateId) ?? null : null),
    [hoveredStateId]
  );

  const hoveredProfile = useMemo(
    () => (hoveredStateId ? STATE_PROFILES.find((s) => s.id === hoveredStateId) ?? null : null),
    [hoveredStateId]
  );

  // Escape closes modal, H toggles bottom dock; lock page scroll while mounted
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key.toLowerCase() === 'h' && !(e.target instanceof HTMLSelectElement) && !(e.target instanceof HTMLInputElement)) {
        setControlsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const handleSelectState = (id: string, focus = false) => {
    setSelectedStateId(id);
    onSelectState?.(id);
    if (focus) {
      setFocusRequest({ id, nonce: Date.now() });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="3D Extruded Bharat Map and ISRO Satellite Orbital View"
      className="fixed inset-0 z-50 flex flex-col bg-[#050914]"
    >
      {/* Top Bar (solid surface — no backdrop-blur over WebGL) */}
      <div
        className={`relative z-20 flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5 border-b ${
          isDark
            ? 'bg-[#0B1120] border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-950'
        }`}
      >
        <div className="min-w-0 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#1E3A8A] text-white flex items-center justify-center shrink-0">
            {viewMode === 'orbital' ? (
              <Satellite className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Layers className="w-4 h-4" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-serif font-semibold truncate">
              Bharat 3D Extruded Atlas &amp; Orbital View
            </h2>
            <p className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Official Survey-of-India geometry · All 28 States + 8 Union Territories · Cartosat-3, NavIC &amp; BAS
            </p>
          </div>
        </div>

        {/* Dynamic Hover Pill on Desktop */}
        {hoveredShape && hoveredProfile && (
          <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-md border border-slate-700 bg-[#0F172A] text-xs text-white shrink-0">
            <span className="font-semibold">{hoveredShape.name}</span>
            <span className="text-slate-400">·</span>
            <span className="font-mono text-amber-300 tabular-nums">
              {formatMetric(hoveredProfile, metric)}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close 3D Bharat map modal"
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer shrink-0 ${
            isDark
              ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
              : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
          }`}
        >
          <X className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Close</span>
        </button>
      </div>

      {/* Main 100% Unobstructed R3F 3D Viewport */}
      <div className="relative flex-1 min-h-0">
        <SceneErrorBoundary onClose={onClose}>
          <Bharat3DMapScene
            metric={metric}
            viewMode={viewMode}
            selectedStateId={selectedStateId}
            hoveredStateId={hoveredStateId}
            onSelectState={(id) => handleSelectState(id, false)}
            onHoverState={setHoveredStateId}
            showSatellites={showSatellites}
            showIsroLinks={showIsroLinks}
            showLabels={showLabels}
            showGraticule={showGraticule}
            autoOrbit={autoOrbit}
            resetCounter={resetCounter}
            focusRequest={focusRequest}
            isDark={isDark}
            isSoftwareGl={isSoftwareGl}
          />
        </SceneErrorBoundary>

        {/* Minimal Top-Left Navigation Hint (opaque surface, zero backdrop-blur) */}
        <div
          className={`pointer-events-none hidden sm:block absolute top-3 left-3.5 z-10 rounded-lg border px-3 py-1.5 text-[11px] ${
            isDark
              ? 'bg-[#0B1120]/94 border-slate-700/90 text-slate-300'
              : 'bg-white/95 border-slate-300/90 text-slate-700'
          }`}
        >
          Drag to orbit · Scroll to zoom · Click any state/UT · Press <kbd className="font-mono font-semibold">H</kbd> to toggle controls
        </div>

        {/* Collapsible Bottom Control Dock (solid/semi-opaque, NO backdrop-blur) */}
        <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-col items-center gap-1.5 pointer-events-none">
          <button
            type="button"
            onClick={() => setControlsOpen((o) => !o)}
            className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#0B1120]/95 border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-100'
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
              className={`pointer-events-auto w-full max-w-5xl rounded-xl border p-3 sm:p-3.5 shadow-xl ${
                isDark
                  ? 'bg-[#0B1120]/95 border-slate-700/90 text-slate-100'
                  : 'bg-white/95 border-slate-300/90 text-slate-900'
              }`}
            >
              {/* Row 1: View Mode + Extrusion Metric + Utility Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {/* View Mode Switcher */}
                <div
                  role="tablist"
                  aria-label="3D view mode"
                  className={`inline-flex items-center gap-1 p-0.5 rounded-lg border ${
                    isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'atlas'}
                    onClick={() => setViewMode('atlas')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                      viewMode === 'atlas'
                        ? 'bg-[#1E3A8A] text-white'
                        : isDark
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    <Layers className="w-3 h-3" aria-hidden="true" />
                    <span>3D Atlas</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'orbital'}
                    onClick={() => {
                      setViewMode('orbital');
                      setShowSatellites(true);
                      setShowIsroLinks(true);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                      viewMode === 'orbital'
                        ? 'bg-amber-500 text-slate-950'
                        : isDark
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    <Orbit className="w-3 h-3" aria-hidden="true" />
                    <span>Orbital View</span>
                  </button>
                </div>

                {/* Metric Extrusion Pills */}
                <div className="flex flex-wrap items-center gap-1">
                  {METRICS.map((m) => {
                    const active = metric === m.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setMetric(m.key)}
                        className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                          active
                            ? isDark
                              ? 'bg-blue-600 border-blue-500 text-white font-semibold'
                              : 'bg-[#1E3A8A] border-[#1E3A8A] text-white font-semibold'
                            : isDark
                              ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {m.short}
                      </button>
                    );
                  })}
                </div>

                {/* Layer & Camera Toggles */}
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowSatellites((v) => !v)}
                    title="Toggle ISRO satellites"
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                      showSatellites
                        ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Satellite className="w-3 h-3" aria-hidden="true" />
                    <span>Sats</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowIsroLinks((v) => !v)}
                    title="Toggle ISRO ground stations & downlink telemetry"
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                      showIsroLinks
                        ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                        : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Radio className="w-3 h-3" aria-hidden="true" />
                    <span>ISRO</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLabels((v) => !v)}
                    title="Toggle state code badges"
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                      showLabels
                        ? 'border-blue-500 bg-blue-500/15 text-blue-600 dark:text-blue-300'
                        : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Tag className="w-3 h-3" aria-hidden="true" />
                    <span>Codes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGraticule((v) => !v)}
                    title="Toggle lat/lon graticule & Tropic of Cancer"
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                      showGraticule
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                        : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Grid3X3 className="w-3 h-3" aria-hidden="true" />
                    <span>Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoOrbit((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                      isDark
                        ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {autoOrbit ? (
                      <Pause className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Play className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{autoOrbit ? 'Pause' : 'Orbit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetCounter((c) => c + 1)}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                      isDark
                        ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Selected State / UT Quick Focus & Live Metrics */}
              <div
                className={`mt-2.5 pt-2.5 border-t flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs ${
                  isDark ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <label htmlFor="bharat-3d-state-jump" className="sr-only">
                    Jump to state or union territory
                  </label>
                  <select
                    id="bharat-3d-state-jump"
                    value={selectedProfile.id}
                    onChange={(e) => handleSelectState(e.target.value, true)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer ${
                      isDark
                        ? 'bg-slate-900 border-slate-700 text-slate-100'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    {STATE_PROFILES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.region})
                      </option>
                    ))}
                  </select>

                  <span className="font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                    {formatMetric(selectedProfile, metric)}
                  </span>
                  <span className={`hidden sm:inline text-[11px] font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {selectedProfile.tapWaterDisplay} · {selectedProfile.renewableGw} GW RE · {selectedProfile.highwaysKm.toLocaleString('en-IN')} km NH · {selectedProfile.literacyPct}% lit.
                  </span>
                </div>

                <div className={`text-[11px] truncate max-w-md ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {selectedProfile.keyFocus}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
