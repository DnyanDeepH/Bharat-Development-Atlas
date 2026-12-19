import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Map as MapIcon, Search, X } from 'lucide-react';
import {
  MEGA_PROJECTS,
  type ProjectSector,
  type ProjectStatus,
} from '../data/advancedModulesData';
import BharatThematicMap, { type ThematicMapDatum } from './BharatThematicMap';
import { BHARAT_MAP_SHAPES } from '../data/indiaMapGeo';

const SECTORS: ('All' | ProjectSector)[] = [
  'All',
  'Expressways',
  'Rail & Vande Bharat',
  'Metro & Urban Transit',
  'Semiconductors & Industry',
  'Ports & Institutions',
];

const STATUSES: ('All' | ProjectStatus)[] = [
  'All',
  'Operational',
  'Partially Operational',
  'Under Construction',
];

// Explicit mapping from flagship projects to official Bharat map state IDs
const PROJECT_STATE_IDS: Record<string, string[]> = {
  'delhi-mumbai-expressway': [
    'delhi',
    'haryana',
    'rajasthan',
    'madhya-pradesh',
    'gujarat',
    'maharashtra',
  ],
  'samruddhi-mahamarg': ['maharashtra'],
  'ganga-expressway': ['uttar-pradesh'],
  'mumbai-ahmedabad-hsr': ['gujarat', 'maharashtra', 'dnh-dd'],
  'dedicated-freight-corridors': [
    'punjab',
    'haryana',
    'uttar-pradesh',
    'bihar',
    'jharkhand',
    'west-bengal',
    'rajasthan',
    'gujarat',
    'maharashtra',
  ],
  'vande-bharat-expansion': [
    'delhi',
    'uttar-pradesh',
    'maharashtra',
    'gujarat',
    'tamil-nadu',
    'karnataka',
    'kerala',
    'telangana',
    'andhra-pradesh',
    'west-bengal',
    'bihar',
    'rajasthan',
    'madhya-pradesh',
    'punjab',
    'haryana',
    'odisha',
    'assam',
    'goa',
    'chhattisgarh',
    'jharkhand',
    'uttarakhand',
    'himachal-pradesh',
    'jammu-kashmir',
  ],
  'usbrl-chenab-bridge': ['jammu-kashmir'],
  'metro-rail-network': [
    'delhi',
    'uttar-pradesh',
    'haryana',
    'maharashtra',
    'gujarat',
    'karnataka',
    'tamil-nadu',
    'telangana',
    'kerala',
    'west-bengal',
    'madhya-pradesh',
    'rajasthan',
    'bihar',
  ],
  'tata-dholera-semicon': ['gujarat'],
  'micron-sanand-atmp': ['gujarat', 'assam'],
  'vizhinjam-vadhavan-ports': ['kerala', 'maharashtra'],
  'greenfield-airports': ['uttar-pradesh', 'maharashtra'],
  'aiims-iit-expansion': [
    'delhi',
    'uttar-pradesh',
    'maharashtra',
    'gujarat',
    'tamil-nadu',
    'karnataka',
    'kerala',
    'telangana',
    'andhra-pradesh',
    'west-bengal',
    'bihar',
    'rajasthan',
    'madhya-pradesh',
    'odisha',
    'assam',
    'punjab',
    'himachal-pradesh',
    'jammu-kashmir',
    'jharkhand',
    'chhattisgarh',
    'uttarakhand',
  ],
};

// Schematic corridor alignments plotted in 600x680 Survey-of-Bharat coordinate space
const CORRIDOR_OVERLAYS = [
  {
    id: 'dm-expressway',
    label: 'Delhi–Mumbai Expressway',
    color: '#D97706',
    points: [
      [196, 198],
      [188, 232],
      [154, 282],
      [130, 344],
      [126, 405],
    ] as [number, number][],
  },
  {
    id: 'mahsr',
    label: 'Mumbai–Ahmedabad HSR',
    color: '#2563EB',
    dashed: true,
    points: [
      [104, 316],
      [120, 360],
      [126, 405],
    ] as [number, number][],
  },
  {
    id: 'samruddhi',
    label: 'Samruddhi Mahamarg',
    color: '#0F766E',
    points: [
      [216, 364],
      [170, 386],
      [126, 405],
    ] as [number, number][],
  },
  {
    id: 'ganga-exp',
    label: 'Ganga Expressway',
    color: '#7C3AED',
    points: [
      [212, 198],
      [266, 252],
      [304, 282],
    ] as [number, number][],
  },
  {
    id: 'usbrl',
    label: 'USBRL Kashmir Rail',
    color: '#DC2626',
    points: [
      [158, 128],
      [156, 98],
    ] as [number, number][],
  },
];

export default function MegaProjectsSection() {
  const [sector, setSector] = useState<'All' | ProjectSector>('All');
  const [status, setStatus] = useState<'All' | ProjectStatus>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStateId, setSelectedStateId] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);

  const selectedStateName = selectedStateId
    ? BHARAT_MAP_SHAPES.find((s) => s.id === selectedStateId)?.name ??
      selectedStateId
    : null;

  // Projects matching sector/status/search (before state filter) feed map density
  const baseFiltered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return MEGA_PROJECTS.filter((proj) => {
      if (sector !== 'All' && proj.sector !== sector) return false;
      if (status !== 'All' && proj.status !== status) return false;
      if (q) {
        const hay =
          `${proj.name} ${proj.statesCovered} ${proj.ministry} ${proj.headlineSpec} ${proj.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sector, status, searchTerm]);

  const filtered = useMemo(() => {
    if (!selectedStateId) return baseFiltered;
    return baseFiltered.filter((proj) =>
      (PROJECT_STATE_IDS[proj.id] ?? []).includes(selectedStateId)
    );
  }, [baseFiltered, selectedStateId]);

  const mapDataByStateId = useMemo<Record<string, ThematicMapDatum>>(() => {
    const counts: Record<string, { count: number; outlayCr: number; names: string[] }> = {};
    baseFiltered.forEach((proj) => {
      const states = PROJECT_STATE_IDS[proj.id] ?? [];
      states.forEach((stId) => {
        if (!counts[stId]) counts[stId] = { count: 0, outlayCr: 0, names: [] };
        counts[stId].count += 1;
        counts[stId].outlayCr += proj.outlayCrore / Math.max(1, states.length);
        counts[stId].names.push(proj.name);
      });
    });

    const out: Record<string, ThematicMapDatum> = {};
    BHARAT_MAP_SHAPES.forEach((s) => {
      const c = counts[s.id];
      const count = c?.count ?? 0;
      out[s.id] = {
        value: count,
        label: s.name,
        displayValue: `${count} ${count === 1 ? 'project' : 'projects'}`,
        subLabel:
          count > 0
            ? c.names.slice(0, 2).join(' · ')
            : 'No tracked corridors match current filters',
        inFilter: count > 0,
      };
    });
    return out;
  }, [baseFiltered]);

  const totals = useMemo(() => {
    const totalOutlayLakhCr =
      filtered.reduce((acc, p) => acc + p.outlayCrore, 0) / 100000;
    const operationalCount = filtered.filter(
      (p) => p.status === 'Operational'
    ).length;
    const partialCount = filtered.filter(
      (p) => p.status === 'Partially Operational'
    ).length;
    const avgProgress =
      filtered.length > 0
        ? Math.round(
            filtered.reduce((acc, p) => acc + p.completionPct, 0) /
              filtered.length
          )
        : 0;
    return {
      totalOutlayLakhCr,
      operationalCount,
      partialCount,
      avgProgress,
    };
  }, [filtered]);

  const getStatusTextClass = (s: ProjectStatus) => {
    switch (s) {
      case 'Operational':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'Partially Operational':
        return 'text-amber-700 dark:text-amber-400';
      case 'Under Construction':
        return 'text-[#1E3A8A] dark:text-[#60A5FA]';
    }
  };

  return (
    <section
      id="mega-projects"
      className="py-10 lg:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            PM GatiShakti &amp; National Infrastructure Pipeline · PIB · MoRTH · Railways · MeitY
          </div>
          <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-slate-50 tracking-tight text-balance">
            Mega Infrastructure &amp; Flagship Projects Tracker
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            Click any state on the corridor map or filter by sector and status to inspect Bharat’s flagship expressways, Vande Bharat rail corridors, metros, semiconductor fabs, and deep-water ports.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              showMap
                ? 'bg-[#1E3A8A] dark:bg-[#2563EB] text-white border-[#1E3A8A] dark:border-[#2563EB]'
                : 'bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showMap ? 'Hide Map' : 'Show Map'}</span>
          </button>

          <div className="relative flex-1 sm:w-60">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter project or state..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-950 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] dark:focus:ring-[#60A5FA]"
            />
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            Tracked Outlay
          </div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-slate-950 dark:text-slate-50 tabular-nums">
            ₹{totals.totalOutlayLakhCr.toFixed(2)}L Cr
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {filtered.length} flagship programs
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            Operational Status
          </div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {totals.operationalCount} · {totals.partialCount} partial
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Full vs partial service
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            Mean Progress
          </div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-[#1E3A8A] dark:text-[#60A5FA] tabular-nums">
            {totals.avgProgress}%
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Across active selection
          </div>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            FY26 Union Capex
          </div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-slate-950 dark:text-slate-50 tabular-nums">
            ₹11.21L Cr
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            3.1% of GDP · MoF
          </div>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="mt-6 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter projects by sector"
          className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full"
        >
          {SECTORS.map((sec) => (
            <button
              key={sec}
              type="button"
              role="tab"
              aria-selected={sector === sec}
              onClick={() => setSector(sec)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sector === sec
                  ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        <div
          role="tablist"
          aria-label="Filter projects by status"
          className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full w-fit"
        >
          {STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={status === st}
              onClick={() => setStatus(st)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                status === st
                  ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Map + Active Project Cards */}
      <div
        className={`mt-6 grid grid-cols-1 gap-6 items-start ${
          showMap ? 'xl:grid-cols-12' : ''
        }`}
      >
        {showMap && (
          <div className="xl:col-span-5 xl:sticky xl:top-[104px]">
            <BharatThematicMap
              title="Flagship Corridors & State Footprint"
              subtitle="Click any state to filter projects traversing it · overlays show major alignments"
              dataByStateId={mapDataByStateId}
              ramp="amber"
              selectedStateId={selectedStateId}
              onSelectState={setSelectedStateId}
              formatLegendValue={(n) => `${Math.round(n)} proj`}
              zeroLabel="0 tracked projects"
              corridorPaths={CORRIDOR_OVERLAYS}
            />
          </div>
        )}

        <div className={showMap ? 'xl:col-span-7' : ''}>
          {selectedStateName && (
            <div className="mb-4 flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-[#1E3A8A]/8 dark:bg-[#2563EB]/16 border border-[#1E3A8A]/25 dark:border-[#60A5FA]/30 text-xs">
              <span className="text-slate-800 dark:text-slate-100">
                Showing <strong>{filtered.length}</strong> flagship{' '}
                {filtered.length === 1 ? 'project' : 'projects'} touching{' '}
                <strong>{selectedStateName}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedStateId(null)}
                className="inline-flex items-center gap-1 font-semibold text-[#1E3A8A] dark:text-[#60A5FA] hover:underline cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear state</span>
              </button>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No infrastructure projects match your current filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSector('All');
                  setStatus('All');
                  setSearchTerm('');
                  setSelectedStateId(null);
                }}
                className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] dark:bg-[#2563EB] rounded-lg cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-4 ${
                showMap ? 'md:grid-cols-2 xl:grid-cols-1' : 'lg:grid-cols-2'
              }`}
            >
              {filtered.map((proj, idx) => (
                <motion.article
                  key={proj.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.24,
                    delay: Math.min(idx * 0.03, 0.24),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">
                        {proj.sector} · {proj.timeline}
                      </span>
                      <span className={`font-semibold ${getStatusTextClass(proj.status)}`}>
                        {proj.status}
                      </span>
                    </div>

                    <h3 className="mt-2 font-serif text-lg font-semibold text-slate-950 dark:text-slate-50 leading-snug">
                      {proj.name}
                    </h3>

                    <div className="mt-1.5 text-xs font-medium text-[#1E3A8A] dark:text-[#60A5FA]">
                      {proj.headlineSpec}
                    </div>

                    <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {proj.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-500 dark:text-slate-400">
                          Physical / Operational Progress
                        </span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {proj.completionPct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-[#1E3A8A] dark:bg-[#3B82F6] origin-left rounded-full"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: proj.completionPct / 100 }}
                          transition={{
                            duration: 0.55,
                            delay: Math.min(idx * 0.03, 0.2),
                            ease: [0.16, 1, 0.3, 1],
                          }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Estimated Outlay
                        </div>
                        <div className="font-mono font-semibold text-slate-950 dark:text-slate-50 tabular-nums">
                          {proj.outlayDisplay}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          States / Coverage
                        </div>
                        <div
                          className="font-medium text-slate-800 dark:text-slate-200 truncate"
                          title={proj.statesCovered}
                        >
                          {proj.statesCovered}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                      <span>Agency: {proj.ministry}</span>
                      <span>Source: {proj.officialSource}</span>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
