import { Suspense, lazy, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, LayoutGrid, Link2 } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import Header from './components/Header';
import HeroSection from './components/HeroSection';
import type { WorkspaceView } from './components/WorkspaceBar';
import WorkspaceSidebar, {
  type SidebarWorkspaceEntry,
} from './components/WorkspaceSidebar';
import OverviewHub, { type Overview3DLaunchOptions } from './components/OverviewHub';
import GlobalSearchModal, { type SearchHit } from './components/GlobalSearchModal';

const Bharat3DMapModal = lazy(() => import('./components/Bharat3DMapModal'));
const FinancialPulseSection = lazy(() => import('./components/FinancialPulseSection'));
import PolicyNewsSection from './components/PolicyNewsSection';
import TimeMachineSection from './components/TimeMachineSection';
import TimeSeriesExplorer from './components/TimeSeriesExplorer';
import IndicatorLedger from './components/IndicatorLedger';
import DpiDashboardSection from './components/DpiDashboardSection';
import StateExplorerSection from './components/StateExplorerSection';
import StateComparatorSection from './components/StateComparatorSection';
import BudgetExplorerSection from './components/BudgetExplorerSection';
import BudgetSimulatorSection from './components/BudgetSimulatorSection';
import TaxSubsidyCalculatorSection from './components/TaxSubsidyCalculatorSection';
import CostOfLivingSection from './components/CostOfLivingSection';
import WorkforceSkillingSection from './components/WorkforceSkillingSection';
import SchemeFinderSection from './components/SchemeFinderSection';
import CitizenImpactSection from './components/CitizenImpactSection';
import LawsTimelineSection from './components/LawsTimelineSection';
import ParliamentGuideSection from './components/ParliamentGuideSection';
import CivicActionSection from './components/CivicActionSection';
import MegaProjectsSection from './components/MegaProjectsSection';
import EnvironmentEnergySection from './components/EnvironmentEnergySection';
import DefenceSpaceSection from './components/DefenceSpaceSection';
import GlobalPeersSection from './components/GlobalPeersSection';
import FutureRoadmapSection from './components/FutureRoadmapSection';
import FiscalAccountabilitySection from './components/FiscalAccountabilitySection';
import FactCardStudioSection from './components/FactCardStudioSection';
import BalancedContextSection from './components/BalancedContextSection';
import Footer from './components/Footer';
import OfflineIndicator from './components/OfflineIndicator';
import { INDICATOR_LEDGER } from './data/developmentData';
import { LanguageProvider } from './i18n/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';

interface SubModuleMeta {
  id: string;
  label: string;
}

const WORKSPACE_SUBMODULES: Record<
  Exclude<WorkspaceView, 'overview'>,
  { title: string; modules: SubModuleMeta[] }
> = {
  'policy-news': {
    title: 'Policy & Development Newsroom',
    modules: [{ id: 'policy-news', label: 'Live PIB & Economic Feed' }],
  },
  indicators: {
    title: 'National Data, Time-Machine, Digital Stack (DPI) & Workforce',
    modules: [
      { id: 'time-machine', label: '2014–2026 Time Machine' },
      { id: 'financial-pulse', label: 'Financial & Economic Pulse' },
      { id: 'time-series', label: 'Growth Trajectories' },
      { id: 'indicator-ledger', label: '22-Indicator Ledger' },
      { id: 'dpi-dashboard', label: 'Digital Stack (DPI)' },
      { id: 'cost-of-living', label: 'Cost of Living' },
      { id: 'workforce-skilling', label: 'Workforce & PLFS' },
    ],
  },
  'states-budget': {
    title: 'Bharat Map, State Comparator, Budget Simulator & Tax',
    modules: [
      { id: 'states-explorer', label: 'Bharat Map (36)' },
      { id: 'state-comparator', label: 'State Comparator (2–3)' },
      { id: 'budget-explorer', label: 'Union Budget Explorer' },
      { id: 'budget-simulator', label: 'Design Your Budget' },
      { id: 'tax-calculator', label: 'Tax & Subsidy Calculator' },
    ],
  },
  'schemes-laws': {
    title: 'Citizen Schemes, Laws, Parliament & Civic Rights',
    modules: [
      { id: 'scheme-finder', label: 'Scheme Eligibility Finder' },
      { id: 'citizen-impact', label: 'Citizen Impact Profiles' },
      { id: 'laws-timeline', label: 'Landmark Laws (2014–26)' },
      { id: 'parliament-guide', label: 'How Parliament Works' },
      { id: 'civic-action', label: 'Civic Action & RTI' },
    ],
  },
  'defence-roadmap': {
    title: 'Mega Projects, Clean Energy, Defence & Vision 2047',
    modules: [
      { id: 'mega-projects', label: 'Mega Projects & GatiShakti' },
      { id: 'environment-ev', label: 'Clean Energy & EVs' },
      { id: 'defence-space', label: 'Defence & ISRO' },
      { id: 'global-peers', label: 'Bharat vs. Global Peers' },
      { id: 'future-roadmap', label: 'Viksit Bharat 2047' },
    ],
  },
  'fiscal-sources': {
    title: 'Fiscal Health, Fact Cards & Verified Portals',
    modules: [
      { id: 'fact-cards', label: 'Fact Cards & PDF Export' },
      { id: 'fiscal-accountability', label: 'Fiscal Deficit & Audits' },
      { id: 'context-sources', label: 'Independent Context & Portals' },
    ],
  },
};

const WORKSPACE_ORDER: Exclude<WorkspaceView, 'overview'>[] = [
  'states-budget',
  'indicators',
  'schemes-laws',
  'policy-news',
  'defence-roadmap',
  'fiscal-sources',
];

const SIDEBAR_SHORT_TITLES: Record<Exclude<WorkspaceView, 'overview'>, string> = {
  'states-budget': 'States & Budget',
  indicators: 'Indicators & DPI',
  'schemes-laws': 'Schemes & Laws',
  'policy-news': 'Policy Newsroom',
  'defence-roadmap': 'Defence & Roadmap',
  'fiscal-sources': 'Fiscal & Sources',
};

const SIDEBAR_WORKSPACES: SidebarWorkspaceEntry[] = WORKSPACE_ORDER.map((id) => ({
  id,
  shortTitle: SIDEBAR_SHORT_TITLES[id],
  modules: WORKSPACE_SUBMODULES[id].modules,
}));

const ORDERED_MODULES: {
  view: Exclude<WorkspaceView, 'overview'>;
  subModuleId: string;
  label: string;
}[] = WORKSPACE_ORDER.flatMap((view) =>
  WORKSPACE_SUBMODULES[view].modules.map((mod) => ({
    view,
    subModuleId: mod.id,
    label: mod.label,
  }))
);

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

const MODULE_TRANSITION_VARIANTS = {
  initial: (dir: number) => ({
    opacity: 0,
    x: dir === 0 ? 0 : dir * 20,
    y: dir === 0 ? 10 : 0,
  }),
  animate: {
    opacity: 1,
    x: 0,
    y: 0,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir === 0 ? 0 : dir * -16,
    y: dir === 0 ? -6 : 0,
  }),
};

const DEFAULT_SUBMODULES: Record<Exclude<WorkspaceView, 'overview'>, string> = {
  'policy-news': 'policy-news',
  indicators: 'time-machine',
  'states-budget': 'states-explorer',
  'schemes-laws': 'scheme-finder',
  'defence-roadmap': 'mega-projects',
  'fiscal-sources': 'fact-cards',
};

const VALID_VIEWS = new Set<WorkspaceView>([
  'overview',
  'policy-news',
  'indicators',
  'states-budget',
  'schemes-laws',
  'defence-roadmap',
  'fiscal-sources',
]);

function parseHashRoute(): {
  view: WorkspaceView;
  subModuleId?: string;
  stateId?: string;
} {
  if (typeof window === 'undefined') return { view: 'overview' };
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw) return { view: 'overview' };
  const [pathPart, queryPart] = raw.split('?');
  const [viewSeg, subSeg] = pathPart.split('/').filter(Boolean);
  const candidateView = (viewSeg ?? 'overview') as WorkspaceView;
  if (!VALID_VIEWS.has(candidateView)) return { view: 'overview' };

  const params = new URLSearchParams(queryPart ?? '');
  const stateParam = params.get('state') || undefined;

  if (candidateView === 'overview') {
    return { view: 'overview', stateId: stateParam };
  }

  const validSubs = WORKSPACE_SUBMODULES[candidateView].modules.map((m) => m.id);
  const resolvedSub =
    subSeg && validSubs.includes(subSeg)
      ? subSeg
      : DEFAULT_SUBMODULES[candidateView];

  return { view: candidateView, subModuleId: resolvedSub, stateId: stateParam };
}

function buildHashRoute(
  view: WorkspaceView,
  subModuleId?: string,
  stateId?: string
): string {
  if (view === 'overview') return '#/';
  const base = `#/${view}/${subModuleId ?? DEFAULT_SUBMODULES[view]}`;
  if (
    stateId &&
    (subModuleId === 'states-explorer' || subModuleId === 'fact-cards')
  ) {
    return `${base}?state=${encodeURIComponent(stateId)}`;
  }
  return base;
}

function AtlasContent() {
  const [initialRoute] = useState(parseHashRoute);
  const [activeView, setActiveView] = useState<WorkspaceView>(initialRoute.view);
  const [subModulesByView, setSubModulesByView] = useState<
    Record<Exclude<WorkspaceView, 'overview'>, string>
  >(() => ({
    ...DEFAULT_SUBMODULES,
    ...(initialRoute.view !== 'overview' && initialRoute.subModuleId
      ? { [initialRoute.view]: initialRoute.subModuleId }
      : {}),
  }));
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [focusedStateId, setFocusedStateId] = useState<string | undefined>(
    initialRoute.stateId
  );
  const [factCardStateId, setFactCardStateId] = useState<string | undefined>(
    initialRoute.subModuleId === 'fact-cards' ? initialRoute.stateId : undefined
  );
  const [navDirection, setNavDirection] = useState<number>(1);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem('bda_sidebar_pinned');
      return saved === '1' ? false : true;
    } catch {
      return true;
    }
  });
  const [modal3DConfig, setModal3DConfig] = useState<{
    mode: 'atlas' | 'orbital';
    showCorridors?: boolean;
    metric?: 'perCapita' | 'parliament';
  } | null>(null);

  const handleOpen3DModal = (
    mode: 'atlas' | 'orbital',
    options?: Overview3DLaunchOptions
  ) => {
    setModal3DConfig({
      mode,
      showCorridors: options?.showCorridors,
      metric: options?.metric,
    });
  };

  const handleToggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('bda_sidebar_pinned', next ? '0' : '1');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const showToast = (msg: string) => {
    setExportNotice(msg);
    window.setTimeout(() => {
      setExportNotice((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  // Sync dynamic canonical URL & OpenGraph URL / image absolute links
  useEffect(() => {
    const baseUrl = window.location.origin + window.location.pathname;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = baseUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = baseUrl;

    const absoluteOgImage = `${window.location.origin}/og-preview.jpg`;
    const ogImg = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
    if (ogImg) ogImg.content = absoluteOgImage;
    const twImg = document.querySelector<HTMLMetaElement>('meta[name="twitter:image"]');
    if (twImg) twImg.content = absoluteOgImage;
  }, []);

  // Sync browser Back/Forward hash navigation
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setActiveView(parsed.view);
      if (parsed.view !== 'overview' && parsed.subModuleId) {
        setSubModulesByView((prev) => ({
          ...prev,
          [parsed.view as Exclude<WorkspaceView, 'overview'>]:
            parsed.subModuleId!,
        }));
      }
      if (parsed.stateId) {
        if (parsed.subModuleId === 'fact-cards') {
          setFactCardStateId(parsed.stateId);
        } else {
          setFocusedStateId(parsed.stateId);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Keep URL hash synced with current view, sub-module, and deep-linked state
  useEffect(() => {
    const activeSub =
      activeView === 'overview' ? undefined : subModulesByView[activeView];
    const activeState =
      activeSub === 'fact-cards'
        ? factCardStateId
        : activeSub === 'states-explorer'
          ? focusedStateId
          : undefined;
    const nextHash = buildHashRoute(activeView, activeSub, activeState);
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [activeView, subModulesByView, focusedStateId, factCardStateId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const scrollToTopSmooth = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const computeDirection = (
    targetView: WorkspaceView,
    targetSubModule?: string
  ): number => {
    if (activeView === 'overview' || targetView === 'overview') return 0;
    const prevIdx = ORDERED_MODULES.findIndex(
      (m) => m.view === activeView && m.subModuleId === subModulesByView[activeView]
    );
    const resolvedSub = targetSubModule ?? subModulesByView[targetView];
    const nextIdx = ORDERED_MODULES.findIndex(
      (m) => m.view === targetView && m.subModuleId === resolvedSub
    );
    if (prevIdx === -1 || nextIdx === -1 || prevIdx === nextIdx) return 0;
    return nextIdx > prevIdx ? 1 : -1;
  };

  const handleNavigateView = (view: WorkspaceView, subModuleId?: string) => {
    const validTargetSub =
      view !== 'overview' &&
      subModuleId &&
      WORKSPACE_SUBMODULES[view].modules.some((m) => m.id === subModuleId)
        ? subModuleId
        : undefined;
    setNavDirection(computeDirection(view, validTargetSub));
    setActiveView(view);
    if (view !== 'overview' && validTargetSub) {
      setSubModulesByView((prev) => ({ ...prev, [view]: validTargetSub }));
    }
    const nextHash = buildHashRoute(
      view,
      validTargetSub ?? (view === 'overview' ? undefined : subModulesByView[view]),
      validTargetSub === 'states-explorer' ? focusedStateId : undefined
    );
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    scrollToTopSmooth();
  };

  const handleCopyShareLink = async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setLinkCopied(true);
    showToast('Shareable link copied to clipboard.');
    window.setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleSearchNavigate = (hit: SearchHit) => {
    if (hit.stateId) {
      setFocusedStateId(hit.stateId);
    }
    handleNavigateView(hit.view, hit.subModuleId);
  };

  const handleOpenStateFactCard = (stateId: string) => {
    setFactCardStateId(stateId);
    handleNavigateView('fiscal-sources', 'fact-cards');
  };

  const handleSelectSubModule = (
    view: Exclude<WorkspaceView, 'overview'>,
    subModuleId: string
  ) => {
    setNavDirection(computeDirection(view, subModuleId));
    setSubModulesByView((prev) => ({ ...prev, [view]: subModuleId }));
    const nextHash = buildHashRoute(
      view,
      subModuleId,
      subModuleId === 'states-explorer'
        ? focusedStateId
        : subModuleId === 'fact-cards'
          ? factCardStateId
          : undefined
    );
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    scrollToTopSmooth();
  };

  const handleExportCsv = () => {
    const headers = [
      'Indicator',
      'Sector',
      'Baseline Year',
      'Baseline Value',
      'Latest Period',
      'Latest Official Value',
      'Scale / Shift',
      'Unit',
      'Official Source',
      'Official Summary',
      'Independent Context',
    ];

    const rows = INDICATOR_LEDGER.map((row) =>
      [
        row.name,
        row.sectorLabel,
        row.baselineYear,
        row.baselineDisplay,
        row.latestYear,
        row.latestDisplay,
        row.changeLabel,
        row.unit,
        row.officialSource,
        row.summary,
        row.contextNote,
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join(
      '\n'
    );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'bharat-development-atlas-2014-2026.csv';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    setExportNotice('Exported 22 official indicators to CSV.');
    window.setTimeout(() => {
      setExportNotice(null);
    }, 3200);
  };

  const currentSubModule =
    activeView === 'overview' ? null : subModulesByView[activeView];

  const currentFlatIdx =
    activeView === 'overview'
      ? -1
      : ORDERED_MODULES.findIndex(
          (m) => m.view === activeView && m.subModuleId === currentSubModule
        );
  const prevStep =
    currentFlatIdx > 0 ? ORDERED_MODULES[currentFlatIdx - 1] : null;
  const nextStep =
    currentFlatIdx >= 0 && currentFlatIdx < ORDERED_MODULES.length - 1
      ? ORDERED_MODULES[currentFlatIdx + 1]
      : null;

  const renderFocusedModule = () => {
    if (activeView === 'overview') return null;

    switch (currentSubModule) {
      case 'policy-news':
        return <PolicyNewsSection />;
      case 'time-machine':
        return <TimeMachineSection />;
      case 'financial-pulse':
        return (
          <Suspense
            fallback={
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-5">
                <div className="h-8 w-72 rounded-lg bg-slate-200/80 dark:bg-slate-800" />
                <div className="h-10 w-full rounded-xl bg-slate-200/70 dark:bg-slate-800" />
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="h-44 rounded-xl bg-slate-200/70 dark:bg-slate-800" />
                  <div className="h-44 rounded-xl bg-slate-200/70 dark:bg-slate-800" />
                  <div className="h-44 rounded-xl bg-slate-200/70 dark:bg-slate-800" />
                  <div className="h-44 rounded-xl bg-slate-200/70 dark:bg-slate-800" />
                </div>
              </div>
            }
          >
            <FinancialPulseSection />
          </Suspense>
        );
      case 'time-series':
        return <TimeSeriesExplorer />;
      case 'indicator-ledger':
        return <IndicatorLedger />;
      case 'dpi-dashboard':
        return <DpiDashboardSection />;
      case 'cost-of-living':
        return <CostOfLivingSection />;
      case 'workforce-skilling':
        return <WorkforceSkillingSection />;
      case 'states-explorer':
        return (
          <StateExplorerSection
            initialStateId={focusedStateId}
            onActiveStateChange={(stateId) => setFocusedStateId(stateId)}
          />
        );
      case 'state-comparator':
        return (
          <StateComparatorSection onOpenFactCard={handleOpenStateFactCard} />
        );
      case 'budget-explorer':
        return <BudgetExplorerSection />;
      case 'budget-simulator':
        return <BudgetSimulatorSection />;
      case 'tax-calculator':
        return <TaxSubsidyCalculatorSection />;
      case 'scheme-finder':
        return <SchemeFinderSection />;
      case 'citizen-impact':
        return <CitizenImpactSection />;
      case 'laws-timeline':
        return <LawsTimelineSection />;
      case 'parliament-guide':
        return <ParliamentGuideSection />;
      case 'civic-action':
        return <CivicActionSection />;
      case 'mega-projects':
        return <MegaProjectsSection />;
      case 'environment-ev':
        return <EnvironmentEnergySection />;
      case 'defence-space':
        return <DefenceSpaceSection />;
      case 'global-peers':
        return <GlobalPeersSection />;
      case 'future-roadmap':
        return <FutureRoadmapSection />;
      case 'fact-cards':
        return <FactCardStudioSection initialStateId={factCardStateId} />;
      case 'fiscal-accountability':
        return <FiscalAccountabilitySection />;
      case 'context-sources':
        return <BalancedContextSection />;
      default:
        return null;
    }
  };

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100 transition-colors duration-200"
    >
      <Header
        activeView={activeView}
        onExportCsv={handleExportCsv}
        onOpenSearch={() => setSearchOpen(true)}
        onNavigateView={handleNavigateView}
      />

      <GlobalSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigateResult={handleSearchNavigate}
      />

      {/* Top padding leaves clean breathing room for the floating glassmorphism navbar */}
      <main className="flex-1 pt-20 sm:pt-[84px]">
        <div className="flex min-h-[calc(100vh-84px)]">
          <WorkspaceSidebar
            activeView={activeView}
            activeSubModuleId={
              activeView === 'overview'
                ? ''
                : currentSubModule ?? DEFAULT_SUBMODULES[activeView]
            }
            workspaces={SIDEBAR_WORKSPACES}
            collapsed={sidebarCollapsed}
            onToggleCollapse={handleToggleSidebar}
            onNavigateView={handleNavigateView}
            onSelectSubModule={handleSelectSubModule}
          />

          <div className="flex-1 min-w-0 flex flex-col">
            {activeView === 'overview' ? (
              <>
                <HeroSection onNavigateView={handleNavigateView} />
                <OverviewHub
                  onNavigateView={handleNavigateView}
                  onOpen3DModal={handleOpen3DModal}
                />
              </>
            ) : (
              <>
              {/* Contextual Breadcrumb & Mobile/Tablet Sub-Module Switcher */}
              <div className="bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleNavigateView('overview')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#1E3A8A] dark:hover:text-[#60A5FA] bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Overview</span>
                    </button>
                    <span
                      aria-hidden="true"
                      className="text-slate-300 dark:text-slate-600 text-xs"
                    >
                      /
                    </span>
                    <h1 className="font-serif text-base sm:text-lg font-semibold text-slate-950 dark:text-slate-50 truncate">
                      {WORKSPACE_SUBMODULES[activeView].title}
                    </h1>
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      aria-label="Copy shareable link to this exact view"
                      title="Copy direct URL link to share this module"
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-[#1E3A8A] dark:hover:text-[#60A5FA] bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {linkCopied ? (
                        <>
                          <Check
                            className="w-3 h-3 text-emerald-600 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="w-3 h-3" aria-hidden="true" />
                          <span>Copy link</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Mobile/Tablet sub-module tabs (desktop uses WorkspaceSidebar) */}
                  {WORKSPACE_SUBMODULES[activeView].modules.length > 1 && (
                    <div
                      role="tablist"
                      aria-label="Select module inside workspace"
                      className="lg:hidden flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full"
                    >
                      {WORKSPACE_SUBMODULES[activeView].modules.map((mod) => {
                        const isSelected = currentSubModule === mod.id;
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            onClick={() =>
                              handleSelectSubModule(activeView, mod.id)
                            }
                            className={`relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] dark:focus-visible:ring-[#60A5FA] ${
                              isSelected
                                ? 'text-white font-semibold'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                            }`}
                          >
                            {isSelected && (
                              <motion.span
                                layoutId={`workspace-subtab-${activeView}`}
                                transition={{
                                  type: 'spring',
                                  stiffness: 420,
                                  damping: 34,
                                }}
                                className="absolute inset-0 bg-[#1E3A8A] dark:bg-[#2563EB] rounded-md"
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">{mod.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

            {/* Single Focused Interactive Module — Smooth Framer Motion Transition */}
            <AnimatePresence mode="wait" custom={navDirection}>
              <motion.div
                key={`${activeView}-${currentSubModule}`}
                custom={navDirection}
                variants={MODULE_TRANSITION_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{
                  duration: 0.24,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {renderFocusedModule()}
              </motion.div>
            </AnimatePresence>

            {/* Clean Previous / Next Module Stepper Footer */}
            <div className="border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4">
                {prevStep ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleNavigateView(prevStep.view, prevStep.subModuleId)
                    }
                    className="inline-flex items-center gap-2.5 px-4 py-2.5 text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-[#1E3A8A]/45 dark:hover:border-[#60A5FA]/45 rounded-xl transition-colors cursor-pointer"
                  >
                    <ArrowLeft
                      className="w-4 h-4 text-slate-400 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Previous Module
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {prevStep.label}
                      </div>
                    </div>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNavigateView('overview')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-[#1E3A8A]/45 dark:hover:border-[#60A5FA]/45 rounded-xl transition-colors cursor-pointer"
                  >
                    <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                    <span>Back to Overview</span>
                  </button>
                )}

                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Module {currentFlatIdx + 1} of {ORDERED_MODULES.length}
                </span>

                {nextStep ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleNavigateView(nextStep.view, nextStep.subModuleId)
                    }
                    className="inline-flex items-center gap-2.5 px-4 py-2.5 text-right bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-[#1E3A8A]/45 dark:hover:border-[#60A5FA]/45 rounded-xl transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Next Module
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {nextStep.label}
                      </div>
                    </div>
                    <ArrowRight
                      className="w-4 h-4 text-[#1E3A8A] dark:text-[#60A5FA] shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNavigateView('overview')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#1E3A8A] dark:bg-[#2563EB] hover:bg-[#172E6E] dark:hover:bg-[#1D4ED8] rounded-xl transition-colors cursor-pointer"
                  >
                    <span>Return to Overview</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
              </>
            )}
          </div>
        </div>
      </main>

      <Footer onExportCsv={handleExportCsv} />

      <OfflineIndicator />

      {modal3DConfig && (
        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#050914] text-slate-200 text-sm font-medium"
            >
              Loading 3D Bharat Atlas…
            </div>
          }
        >
          <Bharat3DMapModal
            initialViewMode={modal3DConfig.mode}
            initialMetric={modal3DConfig.metric ?? 'perCapita'}
            initialShowCorridors={modal3DConfig.showCorridors}
            initialStateId={focusedStateId ?? 'maharashtra'}
            onSelectState={(id) => setFocusedStateId(id)}
            onClose={() => setModal3DConfig(null)}
          />
        </Suspense>
      )}

      {exportNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-950 dark:bg-slate-800 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg border border-slate-800 dark:border-slate-700"
        >
          {exportNotice}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <LanguageProvider>
          <AtlasContent />
        </LanguageProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
