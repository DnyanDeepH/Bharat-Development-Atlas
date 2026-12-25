import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  GitFork,
  Layers,
  Newspaper,
  Satellite,
} from 'lucide-react';
import cardStatesBudgetImg from '../assets/images/card_states_budget_1797678264636.jpg';
import cardIndicatorsDpiImg from '../assets/images/card_indicators_dpi_1797678264027.jpg';
import cardSchemesParliamentImg from '../assets/images/card_schemes_parliament_1797678263149.jpg';
import cardDefenceInfraImg from '../assets/images/card_defence_infra_1797678266505.jpg';
import cardFiscalSourcesImg from '../assets/images/card_fiscal_sources_1797678266121.jpg';
import type { WorkspaceView } from './WorkspaceBar';
import { useLanguage } from '../i18n/LanguageContext';

export interface Overview3DLaunchOptions {
  showCorridors?: boolean;
  metric?: 'perCapita' | 'parliament';
}

interface OverviewHubProps {
  onNavigateView: (view: WorkspaceView, subModuleId?: string) => void;
  onOpen3DModal?: (
    mode: 'atlas' | 'orbital',
    options?: Overview3DLaunchOptions
  ) => void;
}

interface HubWorkspaceCard {
  index: string;
  figLabel: string;
  view: WorkspaceView;
  title: string;
  statValue: string;
  statCaption: string;
  description: string;
  sources: string;
  imageSrc: string;
  imageAlt: string;
  imageObjectPos?: string;
  quickJumps: { label: string; subModuleId: string }[];
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const ILLUSTRATED_WORKSPACES: HubWorkspaceCard[] = [
  {
    index: '01',
    figLabel: 'Fig. 01 · Federalism & Union Budget',
    view: 'states-budget',
    title: 'Bharat Map, State Comparator & Tax/Budget Tools',
    statValue: '36 States & UTs',
    statCaption:
      'BharatMaps choropleth · 2–3 state radar · Union Budget & FY26 Tax Calculator',
    description:
      'Explore local state data on the official Bharat map, compare up to 3 states head-to-head with NITI Aayog SDG scores, inspect where every budget rupee goes, and simulate your own Union Budget.',
    sources: 'BharatMaps · MoSPI · NITI Aayog · Ministry of Finance',
    imageSrc: cardStatesBudgetImg,
    imageAlt:
      'Modern editorial architectural illustration of a sandstone circular parliament dome flanked by classical colonnades and topographical contours',
    imageObjectPos: 'object-center',
    quickJumps: [
      { label: 'Bharat Map (36)', subModuleId: 'states-explorer' },
      { label: 'State Comparator', subModuleId: 'state-comparator' },
      { label: 'Union Budget', subModuleId: 'budget-explorer' },
      { label: 'Design Your Budget', subModuleId: 'budget-simulator' },
      { label: 'Tax & Subsidies', subModuleId: 'tax-calculator' },
    ],
  },
  {
    index: '02',
    figLabel: 'Fig. 02 · Indicators & Digital Stack',
    view: 'indicators',
    title: 'National Data, Time-Machine & Digital Stack',
    statValue: '2014 → 2026',
    statCaption:
      'Interactive Time-Machine · 22 Indicators · Bharat Stack (DPI) · PLFS',
    description:
      'Scrub the 2014–2026 Time-Machine slider to watch seven national gauges evolve live, inspect sortable official milestones, explore Digital Public Infrastructure, household costs, and formal payroll trends.',
    sources: 'MoSPI · NPCI · MeitY · PPAC · TRAI · EPFO',
    imageSrc: cardIndicatorsDpiImg,
    imageAlt:
      'Modern editorial vector illustration of a minimalist urban skyline bridged by geometric digital payment arcs and stepped terrace platforms',
    imageObjectPos: 'object-center',
    quickJumps: [
      { label: 'Time-Machine Slider', subModuleId: 'time-machine' },
      { label: 'Growth Charts', subModuleId: 'time-series' },
      { label: '22 Indicators', subModuleId: 'indicator-ledger' },
      { label: 'Digital Stack (DPI)', subModuleId: 'dpi-dashboard' },
      { label: 'Cost of Living', subModuleId: 'cost-of-living' },
      { label: 'Workforce & PLFS', subModuleId: 'workforce-skilling' },
    ],
  },
  {
    index: '03',
    figLabel: 'Fig. 03 · Citizen Welfare & Sansad',
    view: 'schemes-laws',
    title: 'Schemes, Laws, Parliament & Civic Rights',
    statValue: '543 LS · 245 RS',
    statCaption:
      'myScheme finder · 2014–2026 Acts · How Parliament Works · RTI',
    description:
      'Filter central welfare schemes by demographic profile, review major reforms alongside PRS scrutiny, explore Lok Sabha/Rajya Sabha seats & how a Bill becomes an Act, and access RTI & CPGRAMS portals.',
    sources: 'myScheme · Sansad · PIB · PRS Legislative Research · DARPG',
    imageSrc: cardSchemesParliamentImg,
    imageAlt:
      'Modern editorial architectural illustration of sunlit community homes with rooftop solar panels, shade trees, a clean water channel, and an arched civic library',
    imageObjectPos: 'object-center',
    quickJumps: [
      { label: 'Scheme Finder', subModuleId: 'scheme-finder' },
      { label: 'How Parliament Works', subModuleId: 'parliament-guide' },
      { label: 'Laws Timeline', subModuleId: 'laws-timeline' },
      { label: 'Citizen Impact', subModuleId: 'citizen-impact' },
      { label: 'Civic Action', subModuleId: 'civic-action' },
    ],
  },
  {
    index: '04',
    figLabel: 'Fig. 04 · Infrastructure, Energy & Aerospace',
    view: 'defence-roadmap',
    title: 'Mega Projects, Clean Energy, Defence & 2047',
    statValue: '256 GW · 13 Flagships',
    statCaption: 'PM GatiShakti · 500 GW & EVs · Defence/ISRO · Global Peers',
    description:
      'Track expressways, Bullet Train, semiconductor fabs, progress toward 500 GW clean energy & Vahan EV adoption, indigenous defence/ISRO missions, global peer benchmarks, and Viksit Bharat 2047 targets.',
    sources: 'PM GatiShakti · MNRE · MoD · ISRO · IMF · CPCB',
    imageSrc: cardDefenceInfraImg,
    imageAlt:
      'Modern editorial vector illustration of a curving expressway interchange sweeping past solar panel arrays, wind turbines, and an ascending space launch rocket',
    imageObjectPos: 'object-center',
    quickJumps: [
      { label: 'Mega Projects', subModuleId: 'mega-projects' },
      { label: 'Clean Energy & EVs', subModuleId: 'environment-ev' },
      { label: 'Defence & ISRO', subModuleId: 'defence-space' },
      { label: 'Global Peers', subModuleId: 'global-peers' },
      { label: 'Vision 2047', subModuleId: 'future-roadmap' },
    ],
  },
  {
    index: '05',
    figLabel: 'Fig. 05 · Institutional Archives & Verification',
    view: 'fiscal-sources',
    title: 'Fiscal Health, Fact Cards & Verified Portals',
    statValue: 'PNG & Print PDF',
    statCaption:
      '4.3% FY27 BE · CAG/PRS oversight · Shareable Fact Card Studio',
    description:
      'Evaluate fiscal consolidation, inflation trends, and independent audits, or generate clean source-cited 16:9 PNG fact cards and printable PDF reports for any state, indicator, or budget.',
    sources: 'Ministry of Finance · RBI · CAG · IMF · World Bank',
    imageSrc: cardFiscalSourcesImg,
    imageAlt:
      'Modern editorial architectural illustration of a classical stone treasury facade framed by drafting grid lines, a balanced plumb line, and symmetrical archival folios',
    imageObjectPos: 'object-center',
    quickJumps: [
      { label: 'Fact Cards & PDF', subModuleId: 'fact-cards' },
      { label: 'Fiscal & Audits', subModuleId: 'fiscal-accountability' },
      { label: 'Context & Portals', subModuleId: 'context-sources' },
    ],
  },
];

function WorkspaceIllustratedCard({
  card,
  index,
  wide,
  onNavigateView,
}: {
  card: HubWorkspaceCard;
  index: number;
  wide?: boolean;
  onNavigateView: (view: WorkspaceView, subModuleId?: string) => void;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.4, delay: (index % 3) * 0.06, ease: EASE_OUT }}
      className={`group bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-[#1E3A8A]/45 dark:hover:border-[#60A5FA]/45 rounded-xl overflow-hidden flex flex-col justify-between transition-colors duration-150 ${
        wide ? 'lg:col-span-6' : 'lg:col-span-4'
      }`}
    >
      <div>
        {/* Bespoke Architectural Vector Artwork Header */}
        <button
          type="button"
          onClick={() => onNavigateView(card.view)}
          aria-label={`Open ${card.title}`}
          className={`block w-full relative overflow-hidden bg-slate-100 dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A8A] ${
            wide ? 'aspect-[21/9]' : 'aspect-[16/9]'
          }`}
        >
          <img
            src={card.imageSrc}
            alt={card.imageAlt}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover ${card.imageObjectPos ?? 'object-center'} dark:brightness-[0.86] dark:contrast-[1.06] transition-transform duration-500 ease-out group-hover:scale-[1.035]`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/50 to-transparent"
          />
          <span className="pointer-events-none absolute bottom-2.5 left-3.5 text-[10px] font-mono tracking-wide text-white/95">
            {card.figLabel}
          </span>
        </button>

        {/* Editorial Copy Body */}
        <div className="p-4 sm:p-6">
          <div className="flex items-baseline justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-medium">Section {card.index}</span>
            <span className="font-mono font-semibold text-[#1E3A8A] dark:text-[#60A5FA] tabular-nums">
              {card.statValue}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onNavigateView(card.view)}
            className="mt-2 text-left w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] dark:focus-visible:ring-[#60A5FA] rounded"
          >
            <h3 className="font-serif text-lg sm:text-xl font-semibold text-slate-950 dark:text-slate-50 group-hover:text-[#1E3A8A] dark:group-hover:text-[#60A5FA] transition-colors leading-snug">
              {card.title}
            </h3>
          </button>

          <div className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            {card.statCaption}
          </div>

          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {card.description}
          </p>
        </div>
      </div>

      {/* Footer Quick Jumps + Attribution */}
      <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-3.5 sm:pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {card.quickJumps.map((jump) => (
            <button
              key={jump.subModuleId}
              type="button"
              onClick={() => onNavigateView(card.view, jump.subModuleId)}
              className="px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 bg-[#F8FAFC] dark:bg-[#162033] hover:bg-[#1E3A8A] dark:hover:bg-[#2563EB] hover:text-white border border-slate-200 dark:border-slate-700 hover:border-[#1E3A8A] dark:hover:border-[#2563EB] rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              {jump.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="truncate">{card.sources}</span>
          <button
            type="button"
            onClick={() => onNavigateView(card.view)}
            className="inline-flex items-center gap-1 font-semibold text-[#1E3A8A] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}

export default function OverviewHub({
  onNavigateView,
  onOpen3DModal,
}: OverviewHubProps) {
  const { t } = useLanguage();
  const topRow = ILLUSTRATED_WORKSPACES.slice(0, 3);
  const bottomRow = ILLUSTRATED_WORKSPACES.slice(3, 5);

  const quickLaunchItems = [
    {
      id: '3d-atlas',
      eyebrow: 'Three.js · 3D Atlas',
      title: '3D Bharat Map & Corridors',
      description:
        'Extrude all 36 states by NSDP or Lok Sabha seats with 7 interactive Bullet Train, Expressway & DFC routes.',
      cta: 'Launch 3D Atlas',
      icon: Layers,
      accentClass:
        'text-[#1E3A8A] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/60 border-blue-200/80 dark:border-blue-800/70',
      onClick: () =>
        onOpen3DModal
          ? onOpen3DModal('atlas', { showCorridors: true, metric: 'perCapita' })
          : onNavigateView('states-budget', 'states-explorer'),
    },
    {
      id: '3d-orbital',
      eyebrow: 'Three.js · Aerospace',
      title: 'ISRO Orbital Satellite View',
      description:
        'Inspect Cartosat-3 imaging swath, NavIC constellation, Bharatiya Antariksh Station & live downlink arcs.',
      cta: 'Open Orbital View',
      icon: Satellite,
      accentClass:
        'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-200/80 dark:border-amber-800/70',
      onClick: () =>
        onOpen3DModal
          ? onOpen3DModal('orbital', { showCorridors: false })
          : onNavigateView('defence-roadmap', 'defence-space'),
    },
    {
      id: 'budget-sankey',
      eyebrow: 'ECharts · Flow Diagram',
      title: 'Union Budget Sankey Flow',
      description:
        'Trace every rupee from taxes & borrowings through the Consolidated Fund out to capex, interest & states.',
      cta: 'Open Sankey Flow',
      icon: GitFork,
      accentClass:
        'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200/80 dark:border-emerald-800/70',
      onClick: () => onNavigateView('states-budget', 'budget-explorer'),
    },
    {
      id: 'racing-bars',
      eyebrow: 'ECharts · Animated Timeline',
      title: '2014–2026 Racing Bar Chart',
      description:
        'Watch solar power, UPI, tap water, metro rail, airports & GDP re-rank year by year with PNG export.',
      cta: 'Open Race Chart',
      icon: BarChart3,
      accentClass:
        'text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50 border-violet-200/80 dark:border-violet-800/70',
      onClick: () => onNavigateView('indicators', 'time-machine'),
    },
  ];

  return (
    <section
      aria-labelledby="overview-hub-heading"
      className="py-8 sm:py-12 lg:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.34, ease: EASE_OUT }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800"
      >
        <div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Interactive Workspace Navigator · 25 Official Modules Across 6 Sections · Press Ctrl+K to Search Anything
          </div>
          <h2
            id="overview-hub-heading"
            className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-slate-50 tracking-tight text-balance"
          >
            Choose a Workspace to Explore — Zero Endless Scrolling
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Every section opens as a focused interactive view with built-in sub-module tabs and a shareable URL link. Select any workspace below or press Ctrl + K to jump straight to states, schemes, laws, or indicators.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateView('states-budget', 'states-explorer')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1E3A8A] dark:text-[#60A5FA] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 hover:border-[#1E3A8A]/40 dark:hover:border-[#60A5FA]/40 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
        >
          <span>Open {t.nav.statesBudget}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </motion.div>

      {/* Interactive 3D & Data Studio Quick-Launch Strip */}
      <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickLaunchItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={item.onClick}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.34, delay: idx * 0.05, ease: EASE_OUT }}
              className="group text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-[#1E3A8A]/45 dark:hover:border-[#60A5FA]/45 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${item.accentClass}`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    {item.eyebrow}
                  </span>
                </div>
                <h3 className="mt-3 font-serif text-base font-semibold text-slate-950 dark:text-slate-50 group-hover:text-[#1E3A8A] dark:group-hover:text-[#60A5FA] transition-colors leading-snug">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] dark:text-[#60A5FA]">
                <span>{item.cta}</span>
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Balanced Editorial 3 + 2 Illustrated Bento Grid */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
        {topRow.map((card, idx) => (
          <WorkspaceIllustratedCard
            key={card.view}
            card={card}
            index={idx}
            onNavigateView={onNavigateView}
          />
        ))}
        {bottomRow.map((card, idx) => (
          <WorkspaceIllustratedCard
            key={card.view}
            card={card}
            index={idx + 3}
            wide
            onNavigateView={onNavigateView}
          />
        ))}
      </div>

      {/* Section 06: Distinctive Full-Width Live Policy Newsroom Broadsheet Dispatch Band */}
      <motion.article
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.38, ease: EASE_OUT }}
        className="mt-6 relative overflow-hidden bg-slate-950 dark:bg-[#0F172A] border border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
      >
        {/* Minimal Architectural Broadsheet SVG Grid Accent */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 180"
          className="pointer-events-none hidden lg:block absolute right-0 top-0 bottom-0 h-full w-auto opacity-[0.14]"
        >
          <g stroke="#93C5FD" strokeWidth="1" fill="none">
            <line x1="60" y1="0" x2="60" y2="180" />
            <line x1="160" y1="0" x2="160" y2="180" />
            <line x1="260" y1="0" x2="260" y2="180" />
            <line x1="360" y1="0" x2="360" y2="180" />
            <line x1="0" y1="45" x2="420" y2="45" />
            <line x1="0" y1="90" x2="420" y2="90" />
            <line x1="0" y1="135" x2="420" y2="135" />
            <path d="M20 140 Q120 50 220 98 T420 38" stroke="#FBBF24" strokeWidth="2" />
            <circle cx="220" cy="98" r="5" fill="#FBBF24" stroke="none" />
            <circle cx="360" cy="56" r="4" fill="#2DD4BF" stroke="none" />
          </g>
        </svg>

        <div className="relative z-10 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-amber-300">
            <Newspaper className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Section 06</span>
            <span aria-hidden="true">·</span>
            <span>Live Policy &amp; Development Newsroom</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-300">Search-Grounded Feed</span>
          </div>
          <h3 className="mt-2 font-serif text-xl sm:text-2xl font-semibold text-white leading-snug">
            Real-Time Union Cabinet, PIB, RBI &amp; Macroeconomic Briefings
          </h3>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            Browse live government announcements, monetary policy releases, and national infrastructure updates filtered by ministry or custom topic — sourced from PIB Bharat, RBI, Economic Times, Mint, and BusinessLine.
          </p>
        </div>

        <div className="relative z-10 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateView('policy-news', 'policy-news')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-white hover:bg-amber-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Open Live Newsroom</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </motion.article>
    </section>
  );
}
