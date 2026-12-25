import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import {
  Anchor,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Grid3X3,
  Layers,
  Orbit,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Route,
  Satellite,
  Shield,
  Tag,
  X,
} from 'lucide-react';
import { STATE_PROFILES, type StateProfile } from '../data/extendedModulesData';
import { BHARAT_MAP_SHAPES } from '../data/indiaMapGeo';
import { CORRIDOR_ROUTES_3D, PARLIAMENT_SEATS_BY_ID } from '../utils/bharatGeo3D';
import { downloadDataUrl } from '../utils/downloadSnapshot';
import { useTheme } from '../context/ThemeContext';
import Bharat3DMapScene, {
  type Atlas3DMetricKey,
  type SceneViewMode,
  type SelectedLandmark3D,
} from './Bharat3DMapScene';
import StateReportCardModal from './StateReportCardModal';

export interface Bharat3DMapModalProps {
  initialViewMode?: SceneViewMode;
  initialMetric?: Atlas3DMetricKey;
  initialShowCorridors?: boolean;
  initialStateId?: string;
  onSelectState?: (stateId: string) => void;
  onClose: () => void;
}

const METRICS: Array<{ key: Atlas3DMetricKey; label: string; short: string }> = [
  { key: 'perCapita', label: 'Per-Capita NSDP', short: 'NSDP' },
  { key: 'parliament', label: 'Lok Sabha Seats', short: 'Parliament' },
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

function formatMetric(state: StateProfile, metric: Atlas3DMetricKey): string {
  if (metric === 'parliament') {
    const seats = PARLIAMENT_SEATS_BY_ID[state.id];
    if (!seats) return '—';
    return `${seats.lokSabha} LS · ${seats.rajyaSabha} RS`;
  }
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
  initialShowCorridors,
  initialStateId = 'maharashtra',
  onSelectState,
  onClose,
}: Bharat3DMapModalProps) {
  const { isDark } = useTheme();
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const captureRef = useRef<(() => string | null) | null>(null);

  const [viewMode, setViewMode] = useState<SceneViewMode>(initialViewMode);
  const [metric, setMetric] = useState<Atlas3DMetricKey>(initialMetric);
  const [selectedStateId, setSelectedStateId] = useState<string>(initialStateId);
  const [hoveredStateId, setHoveredStateId] = useState<string | null>(null);
  const [controlsOpen, setControlsOpen] = useState<boolean>(true);
  const [showSatellites, setShowSatellites] = useState<boolean>(true);
  const [showIsroLinks, setShowIsroLinks] = useState<boolean>(true);
  const [showCorridors, setShowCorridors] = useState<boolean>(
    initialShowCorridors ?? initialViewMode === 'atlas'
  );
  const [showInfraHubs, setShowInfraHubs] = useState<boolean>(false);
  const [showDefenceBases, setShowDefenceBases] = useState<boolean>(false);
  const [selectedCorridorId, setSelectedCorridorId] = useState<string | null>(null);
  const [selectedLandmark, setSelectedLandmark] = useState<SelectedLandmark3D | null>(null);
  const [corridorFocusRequest, setCorridorFocusRequest] = useState<{
    id: string;
    nonce: number;
  } | null>(null);
  const [nodeFocusRequest, setNodeFocusRequest] = useState<{
    x: number;
    z: number;
    nonce: number;
  } | null>(null);
  const [showLabels, setShowLabels] = useState<boolean>(false);
  const [showGraticule, setShowGraticule] = useState<boolean>(true);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !isSoftwareGl;
  });
  const [resetCounter, setResetCounter] = useState<number>(0);
  const [focusRequest, setFocusRequest] = useState<{ id: string; nonce: number } | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const selectedProfile = useMemo(
    () => STATE_PROFILES.find((s) => s.id === selectedStateId) ?? STATE_PROFILES[0],
    [selectedStateId]
  );

  const selectedSeats = PARLIAMENT_SEATS_BY_ID[selectedProfile.id];

  const selectedCorridor = useMemo(
    () => (selectedCorridorId ? CORRIDOR_ROUTES_3D.find((c) => c.id === selectedCorridorId) ?? null : null),
    [selectedCorridorId]
  );

  const hoveredShape = useMemo(
    () => (hoveredStateId ? BHARAT_MAP_SHAPES.find((s) => s.id === hoveredStateId) ?? null : null),
    [hoveredStateId]
  );

  const hoveredProfile = useMemo(
    () => (hoveredStateId ? STATE_PROFILES.find((s) => s.id === hoveredStateId) ?? null : null),
    [hoveredStateId]
  );

  // Escape closes report card first (if open), then modal; H toggles left dock; lock page scroll while mounted
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showReportModal) {
          setShowReportModal(false);
        } else {
          onClose();
        }
      }
      if (e.key.toLowerCase() === 'h' && !(e.target instanceof HTMLSelectElement) && !(e.target instanceof HTMLInputElement)) {
        setControlsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, showReportModal]);

  const handleSelectState = (id: string, focus = false) => {
    setSelectedStateId(id);
    onSelectState?.(id);
    if (focus) {
      setFocusRequest({ id, nonce: Date.now() });
    }
  };

  const handleSelectCorridor = (id: string | null, focus = false) => {
    setSelectedCorridorId(id);
    if (id && focus) {
      setCorridorFocusRequest({ id, nonce: Date.now() });
    }
  };

  const handleSavePng = () => {
    const dataUrl = captureRef.current?.();
    if (!dataUrl) return;
    downloadDataUrl(
      dataUrl,
      `bharat-3d-${viewMode}-${metric}${selectedCorridorId ? `-${selectedCorridorId}` : ''}.png`
    );
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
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
            <p className={`hidden sm:block text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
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

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            aria-label={`Open printable report card for ${selectedProfile.name}`}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">State Report</span>
          </button>

          <button
            type="button"
            onClick={handleSavePng}
            aria-label="Save 3D atlas snapshot as PNG"
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              savedNotice
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                  : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
            }`}
          >
            {savedNotice ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Saved</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Save PNG</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close 3D Bharat map modal"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
            }`}
          >
            <X className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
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
            showCorridors={showCorridors}
            showInfraHubs={showInfraHubs}
            showDefenceBases={showDefenceBases}
            selectedCorridorId={selectedCorridorId}
            onSelectCorridor={(id) => handleSelectCorridor(id, false)}
            selectedLandmarkId={selectedLandmark?.item.id ?? null}
            onSelectLandmark={(landmark) => {
              setSelectedLandmark(landmark);
              if (landmark) {
                setSelectedCorridorId(null);
              }
            }}
            showLabels={showLabels}
            showGraticule={showGraticule}
            autoOrbit={autoOrbit}
            resetCounter={resetCounter}
            focusRequest={focusRequest}
            corridorFocusRequest={corridorFocusRequest}
            nodeFocusRequest={nodeFocusRequest}
            captureRef={captureRef}
            isDark={isDark}
            isSoftwareGl={isSoftwareGl}
          />
        </SceneErrorBoundary>

        {/* Minimal Top-Right Navigation Hint (opaque surface, zero backdrop-blur) */}
        <div
          className={`pointer-events-none hidden md:block absolute top-3 right-3.5 z-10 rounded-lg border px-3 py-1.5 text-[11px] ${
            isDark
              ? 'bg-[#0B1120]/94 border-slate-700/90 text-slate-300'
              : 'bg-white/95 border-slate-300/90 text-slate-700'
          }`}
        >
          Drag to orbit · Scroll to zoom · Click any state/UT · Press <kbd className="font-mono font-semibold">H</kbd> to toggle controls
        </div>

        {/* Collapsible Vertical Left Control Dock (solid/semi-opaque, NO backdrop-blur) */}
        <div className="absolute top-3 left-3 bottom-3 z-20 flex items-start gap-2 pointer-events-none">
          {controlsOpen && (
            <div
              className={`pointer-events-auto w-[256px] sm:w-[272px] max-h-full overflow-y-auto rounded-xl border p-3 shadow-xl flex flex-col gap-3 ${
                isDark
                  ? 'bg-[#0B1120]/95 border-slate-700/90 text-slate-100'
                  : 'bg-white/95 border-slate-300/90 text-slate-900'
              }`}
            >
              {/* Section 1: View Mode Switcher */}
              <div>
                <div className={`text-[10px] font-semibold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  View Mode
                </div>
                <div
                  role="tablist"
                  aria-label="3D view mode"
                  className={`grid grid-cols-2 gap-1 p-0.5 rounded-lg border ${
                    isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'atlas'}
                    onClick={() => setViewMode('atlas')}
                    className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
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
                    className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                      viewMode === 'orbital'
                        ? 'bg-amber-500 text-slate-950'
                        : isDark
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    <Orbit className="w-3 h-3" aria-hidden="true" />
                    <span>Orbital</span>
                  </button>
                </div>
              </div>

              {/* Section 2: Extrusion Metric Grid */}
              <div className={`pt-2.5 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className={`text-[10px] font-semibold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Extrusion Metric
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {METRICS.map((m) => {
                    const active = metric === m.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setMetric(m.key)}
                        className={`px-2 py-1.5 text-[11px] font-medium rounded-md border text-left truncate transition-colors cursor-pointer ${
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
              </div>

              {/* Section 3: Layers & Camera Controls */}
              <div className={`pt-2.5 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className={`text-[10px] font-semibold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Layers &amp; Camera
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCorridors((v) => {
                        if (v) setSelectedCorridorId(null);
                        return !v;
                      });
                    }}
                    title="Toggle Expressways, Bullet Train & DFC 3D corridors"
                    className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                      showCorridors
                        ? 'border-pink-500 bg-pink-500/15 text-pink-600 dark:text-pink-300'
                        : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Route className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Corridors</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSatellites((v) => !v)}
                    title="Toggle ISRO satellites"
                    className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                      showSatellites
                        ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                        : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Satellite className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Sats</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowIsroLinks((v) => !v)}
                    title="Toggle ISRO ground stations & downlink telemetry"
                    className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                      showIsroLinks
                        ? 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                        : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Radio className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>ISRO</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLabels((v) => !v)}
                    title="Toggle state code badges"
                    className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                      showLabels
                        ? 'border-blue-500 bg-blue-500/15 text-blue-600 dark:text-blue-300'
                        : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Tag className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Codes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGraticule((v) => !v)}
                    title="Toggle lat/lon graticule & Tropic of Cancer"
                    className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                      showGraticule
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                        : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Grid3X3 className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoOrbit((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                      isDark
                        ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {autoOrbit ? (
                      <Pause className="w-3 h-3 shrink-0" aria-hidden="true" />
                    ) : (
                      <Play className="w-3 h-3 shrink-0" aria-hidden="true" />
                    )}
                    <span>{autoOrbit ? 'Pause' : 'Orbit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowInfraHubs((v) => {
                        if (v && selectedLandmark?.kind === 'infra') {
                          setSelectedLandmark(null);
                        }
                        return !v;
                      });
                    }}
                    title="Toggle major airports, seaports & renewable solar parks"
                    className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                      showInfraHubs
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Anchor className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Hubs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDefenceBases((v) => {
                        if (v && selectedLandmark?.kind === 'defence') {
                          setSelectedLandmark(null);
                        }
                        return !v;
                      });
                    }}
                    title="Toggle Defence commands, airbases & naval bases"
                    className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                      showDefenceBases
                        ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : isDark
                          ? 'border-slate-700 text-slate-400'
                          : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Shield className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Defence</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetCounter((c) => c + 1)}
                    className={`col-span-2 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer ${
                      isDark
                        ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Reset View</span>
                  </button>
                </div>

                {(showInfraHubs || showDefenceBases) && (
                  <div className="mt-2 flex flex-col gap-1 text-[10px]">
                    {showInfraHubs && (
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#0284C7]" aria-hidden="true" />
                          Airport
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#059669]" aria-hidden="true" />
                          Seaport
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#F59E0B]" aria-hidden="true" />
                          Solar
                        </span>
                      </div>
                    )}
                    {showDefenceBases && (
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#E11D48]" aria-hidden="true" />
                          Cmd
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#9333EA]" aria-hidden="true" />
                          Airbase
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-[#0891B2]" aria-hidden="true" />
                          Naval
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Selected Strategic Landmark Card (Hub or Defence Base) */}
              {selectedLandmark && (
                <div
                  className={`rounded-lg border p-2.5 text-[11px] leading-snug ${
                    selectedLandmark.kind === 'defence'
                      ? isDark
                        ? 'bg-rose-950/35 border-rose-800/70 text-slate-200'
                        : 'bg-rose-50/80 border-rose-200 text-slate-800'
                      : isDark
                        ? 'bg-emerald-950/35 border-emerald-800/70 text-slate-200'
                        : 'bg-emerald-50/80 border-emerald-200 text-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className={`text-[9px] font-mono uppercase tracking-wider font-semibold ${
                        selectedLandmark.kind === 'defence'
                          ? 'text-rose-600 dark:text-rose-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}>
                        {selectedLandmark.kind === 'defence'
                          ? selectedLandmark.item.type === 'command'
                            ? 'Tri-Service / Theatre Command'
                            : selectedLandmark.item.type === 'airbase'
                              ? 'Strategic Airbase'
                              : 'Naval Base'
                          : selectedLandmark.item.type === 'airport'
                            ? 'Major Airport'
                            : selectedLandmark.item.type === 'seaport'
                              ? 'Major Seaport'
                              : 'Renewable Solar Park'}
                      </div>
                      <div className="font-semibold text-xs mt-0.5 leading-tight">
                        {selectedLandmark.item.name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedLandmark(null)}
                      aria-label="Clear selected landmark"
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="mt-1 font-mono text-[10px] tabular-nums opacity-90">
                    {selectedLandmark.item.spec}
                  </div>
                  <div className="mt-1 text-[10px] opacity-80">
                    {selectedLandmark.item.role}
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setNodeFocusRequest({
                          x: selectedLandmark.item.x,
                          z: selectedLandmark.item.z,
                          nonce: Date.now(),
                        })
                      }
                      className={`px-2 py-1 text-[10px] font-semibold rounded border cursor-pointer ${
                        isDark
                          ? 'bg-slate-900 border-slate-600 text-slate-100 hover:bg-slate-800'
                          : 'bg-white border-slate-300 text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      Focus Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectState(selectedLandmark.item.stateId, false)}
                      className="px-2 py-1 text-[10px] font-semibold rounded bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer"
                    >
                      Select State
                    </button>
                  </div>
                </div>
              )}

              {/* Section 4: Mega Project 3D Corridor Vertical List */}
              {showCorridors && (
                <div className={`pt-2.5 border-t ${isDark ? 'border-slate-800/90' : 'border-slate-200/90'}`}>
                  <div className={`text-[10px] font-semibold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Mega Project Corridors
                  </div>
                  <div className="flex flex-col gap-1">
                    {CORRIDOR_ROUTES_3D.map((route) => {
                      const active = selectedCorridorId === route.id;
                      return (
                        <button
                          key={route.id}
                          type="button"
                          onClick={() =>
                            handleSelectCorridor(active ? null : route.id, !active)
                          }
                          className={`inline-flex items-center justify-between gap-2 px-2 py-1.5 rounded-md border text-[11px] font-medium text-left transition-colors cursor-pointer ${
                            active
                              ? isDark
                                ? 'bg-slate-800 border-slate-500 text-white font-semibold'
                                : 'bg-slate-900 border-slate-900 text-white font-semibold'
                              : isDark
                                ? 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: route.color }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{route.shortName}</span>
                          </span>
                          <span className={`text-[10px] font-mono tabular-nums shrink-0 ${active ? 'text-slate-300' : isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            {route.completionPct}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {selectedCorridor && (
                    <div
                      className={`mt-2 rounded-lg border p-2 text-[11px] leading-snug ${
                        isDark
                          ? 'bg-slate-900/90 border-slate-700/80 text-slate-300'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="font-semibold" style={{ color: selectedCorridor.color }}>
                        {selectedCorridor.name}
                      </div>
                      <div className="mt-1 font-mono text-[10px] tabular-nums">
                        {selectedCorridor.lengthSpec} · {selectedCorridor.outlay}
                      </div>
                      <div className={`mt-0.5 text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {selectedCorridor.status} · {selectedCorridor.completionPct}% complete
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Section 5: Selected State / UT Quick Focus, Parliament Seats & Live Metrics */}
              <div className={`pt-2.5 border-t flex flex-col gap-2 text-xs ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className={`text-[10px] font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Selected State / UT
                </div>
                <label htmlFor="bharat-3d-state-jump" className="sr-only">
                  Jump to state or union territory
                </label>
                <select
                  id="bharat-3d-state-jump"
                  value={selectedProfile.id}
                  onChange={(e) => handleSelectState(e.target.value, true)}
                  className={`w-full px-2.5 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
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

                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                    {formatMetric(selectedProfile, metric)}
                  </span>

                  {selectedSeats && (
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-mono font-semibold tabular-nums ${
                        metric === 'parliament'
                          ? 'border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                          : isDark
                            ? 'border-slate-700 bg-slate-900 text-slate-300'
                            : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {selectedSeats.lokSabha} LS · {selectedSeats.rajyaSabha} RS
                    </span>
                  )}
                </div>

                <div className={`text-[10px] font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {selectedProfile.tapWaterDisplay} · {selectedProfile.renewableGw} GW RE · {selectedProfile.highwaysKm.toLocaleString('en-IN')} km NH
                </div>

                <div className={`text-[11px] leading-snug ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {selectedProfile.keyFocus}
                </div>

                <button
                  type="button"
                  onClick={() => setShowReportModal(true)}
                  className="mt-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold rounded-md bg-[#1E3A8A] dark:bg-[#2563EB] text-white hover:bg-[#172E6E] dark:hover:bg-[#1D4ED8] transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open State Report (PNG/PDF)</span>
                </button>
              </div>
            </div>
          )}

          {/* Vertical Collapse / Expand Handle Button */}
          <button
            type="button"
            onClick={() => setControlsOpen((o) => !o)}
            aria-label={controlsOpen ? 'Hide 3D map controls' : 'Show 3D map controls'}
            title={controlsOpen ? 'Hide controls (H)' : 'Show controls (H)'}
            className={`pointer-events-auto inline-flex items-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-medium transition-colors cursor-pointer shadow-md ${
              isDark
                ? 'bg-[#0B1120]/95 border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'bg-white/95 border-slate-300 text-slate-800 hover:bg-slate-100'
            }`}
          >
            {controlsOpen ? (
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            ) : (
              <>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
                <span className="pr-1">Controls</span>
              </>
            )}
          </button>
        </div>
      </div>

      {showReportModal && (
        <StateReportCardModal
          stateId={selectedProfile.id}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}
