import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExternalLink, Map as MapIcon, BarChart3, Search } from 'lucide-react';
import {
  ANNUAL_BUDGET_STAGES,
  BILL_TO_ACT_STAGES,
  BILL_TYPE_RULES,
  CITIZEN_PARTICIPATION_PORTALS,
  PARLIAMENT_SEATS,
  type ParliamentSeatRecord,
} from '../data/interactiveModulesData';
import BharatThematicMap, { type ThematicMapDatum } from './BharatThematicMap';
import { useTheme } from '../context/ThemeContext';

type GuideTab = 'seats' | 'bill-flow' | 'budget-cycle' | 'citizen-voice';
type SeatRegion = 'All' | ParliamentSeatRecord['region'];
type SeatMapLayer = 'total' | 'lokSabha' | 'rajyaSabha';

const REGIONS: SeatRegion[] = [
  'All',
  'North',
  'South',
  'West',
  'East',
  'Northeast',
  'Central',
  'UT',
];

const STATE_NAME_TO_MAP_ID: Record<string, string> = {
  'Uttar Pradesh': 'uttar-pradesh',
  Maharashtra: 'maharashtra',
  'West Bengal': 'west-bengal',
  Bihar: 'bihar',
  'Tamil Nadu': 'tamil-nadu',
  'Madhya Pradesh': 'madhya-pradesh',
  Karnataka: 'karnataka',
  Gujarat: 'gujarat',
  'Andhra Pradesh': 'andhra-pradesh',
  Rajasthan: 'rajasthan',
  Odisha: 'odisha',
  Kerala: 'kerala',
  Telangana: 'telangana',
  Assam: 'assam',
  Jharkhand: 'jharkhand',
  Punjab: 'punjab',
  Chhattisgarh: 'chhattisgarh',
  Haryana: 'haryana',
  'Delhi (NCT)': 'delhi',
  'Jammu & Kashmir': 'jammu-kashmir',
  Uttarakhand: 'uttarakhand',
  'Himachal Pradesh': 'himachal-pradesh',
  'Arunachal Pradesh': 'arunachal-pradesh',
  Goa: 'goa',
  Manipur: 'manipur',
  Meghalaya: 'meghalaya',
  Tripura: 'tripura',
  'Dadra & Nagar Haveli and Daman & Diu': 'dnh-dd',
  Mizoram: 'mizoram',
  Nagaland: 'nagaland',
  Puducherry: 'puducherry',
  Sikkim: 'sikkim',
  'Andaman & Nicobar Islands': 'andaman-nicobar',
  Chandigarh: 'chandigarh',
  Ladakh: 'ladakh',
  Lakshadweep: 'lakshadweep',
};

export default function ParliamentGuideSection() {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<GuideTab>('seats');
  const [seatView, setSeatView] = useState<'map' | 'chart'>('map');
  const [mapLayer, setMapLayer] = useState<SeatMapLayer>('total');
  const [selectedMapStateId, setSelectedMapStateId] = useState<string | null>(null);
  const [regionFilter, setRegionFilter] = useState<SeatRegion>('All');
  const [seatSearch, setSeatSearch] = useState<string>('');
  const [activeBillStageIdx, setActiveBillStageIdx] = useState<number>(0);
  const [activeBillTypeId, setActiveBillTypeId] = useState<string>('ordinary');

  const filteredSeats = useMemo(() => {
    const q = seatSearch.trim().toLowerCase();
    return PARLIAMENT_SEATS.filter((row) => {
      if (regionFilter !== 'All' && row.region !== regionFilter) return false;
      if (q && !row.state.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [regionFilter, seatSearch]);

  const mapDataByStateId = useMemo<Record<string, ThematicMapDatum>>(() => {
    const record: Record<string, ThematicMapDatum> = {};
    PARLIAMENT_SEATS.forEach((row) => {
      const id = STATE_NAME_TO_MAP_ID[row.state];
      if (!id) return;
      const total = row.lokSabha + row.rajyaSabha;
      const val =
        mapLayer === 'lokSabha'
          ? row.lokSabha
          : mapLayer === 'rajyaSabha'
            ? row.rajyaSabha
            : total;
      const inFilter =
        (regionFilter === 'All' || row.region === regionFilter) &&
        (!seatSearch.trim() ||
          row.state.toLowerCase().includes(seatSearch.trim().toLowerCase()));
      record[id] = {
        value: val,
        label: row.state,
        displayValue:
          mapLayer === 'lokSabha'
            ? `${row.lokSabha} LS`
            : mapLayer === 'rajyaSabha'
              ? `${row.rajyaSabha} RS`
              : `${total} MPs`,
        subLabel: `${row.lokSabha} Lok Sabha · ${row.rajyaSabha} Rajya Sabha · ${row.region}`,
        inFilter,
      };
    });
    return record;
  }, [mapLayer, regionFilter, seatSearch]);

  const topSeatsChart = useMemo(() => {
    return filteredSeats.slice(0, 12).map((row) => ({
      name: row.state
        .replace(' (NCT)', '')
        .replace('Dadra & Nagar Haveli and Daman & Diu', 'DNH & DD')
        .replace('Andaman & Nicobar Islands', 'A&N'),
      lokSabha: row.lokSabha,
      rajyaSabha: row.rajyaSabha,
    }));
  }, [filteredSeats]);

  const totals = useMemo(() => {
    const ls = filteredSeats.reduce((s, r) => s + r.lokSabha, 0);
    const rs = filteredSeats.reduce((s, r) => s + r.rajyaSabha, 0);
    return { ls, rs, total: ls + rs };
  }, [filteredSeats]);

  const selectedBillStage = BILL_TO_ACT_STAGES[activeBillStageIdx];
  const selectedBillType =
    BILL_TYPE_RULES.find((b) => b.id === activeBillTypeId) ?? BILL_TYPE_RULES[0];

  const selectedSeatRow = selectedMapStateId
    ? PARLIAMENT_SEATS.find(
        (r) => STATE_NAME_TO_MAP_ID[r.state] === selectedMapStateId
      ) ?? null
    : null;

  return (
    <section
      id="parliament-guide"
      className="py-10 lg:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Constitutional &amp; Legislative Guide · Parliament of Bharat (Sansad) · ECI · PRS
          </div>
          <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-slate-50 tracking-tight text-balance">
            How Parliament &amp; Policy Work in Bharat
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            Inspect Lok Sabha &amp; Rajya Sabha seat allocation on an interactive Bharat map, walk step-by-step through how a Bill becomes an Act, explore the Union Budget cycle, and find official consultation portals.
          </p>
        </div>

        {/* 4 Guide Tabs with sliding layoutId highlight */}
        <div
          role="tablist"
          aria-label="Choose parliamentary guide topic"
          className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full shrink-0"
        >
          {(
            [
              { id: 'seats', label: 'LS & RS Map (36)' },
              { id: 'bill-flow', label: 'Bill to Act' },
              { id: 'budget-cycle', label: 'Budget Cycle' },
              { id: 'citizen-voice', label: 'Comment on Drafts' },
            ] as const
          ).map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'text-slate-950 dark:text-slate-50 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="parliament-guide-tab"
                    transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                    className="absolute inset-0 bg-white dark:bg-slate-700 rounded-md shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* TAB 1: LOK SABHA & RAJYA SABHA SEAT MAP & TABLE */}
        {activeTab === 'seats' && (
          <motion.div
            key="tab-seats"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 space-y-6"
          >
            {/* Constitutional Seat KPI Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Lok Sabha (House of the People)
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#1E3A8A] dark:text-[#60A5FA] tabular-nums">
                  543 Elected
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Direct election · Majority mark: 272 seats
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Rajya Sabha (Council of States)
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                  245 Total (233 + 12)
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Permanent House · 1/3rd retire every 2 years
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedSeatRow
                    ? `Selected: ${selectedSeatRow.state}`
                    : `Filtered (${filteredSeats.length} States/UTs)`}
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-slate-950 dark:text-slate-50 tabular-nums">
                  {selectedSeatRow
                    ? `${selectedSeatRow.lokSabha} LS · ${selectedSeatRow.rajyaSabha} RS`
                    : `${totals.ls} LS · ${totals.rs} RS`}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {selectedSeatRow
                    ? `${(((selectedSeatRow.lokSabha / 543) * 100)).toFixed(1)}% of Lok Sabha (${selectedSeatRow.lokSabha + selectedSeatRow.rajyaSabha} total MPs)`
                    : `${totals.total} MPs (${((totals.ls / 543) * 100).toFixed(1)}% of Lok Sabha)`}
                </div>
              </div>
            </div>

            {/* Filter, Search & Map/Chart Toggle */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full">
                {REGIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRegionFilter(r);
                      setSelectedMapStateId(null);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      regionFilter === r
                        ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setSeatView('map')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      seatView === 'map'
                        ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Bharat Map</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeatView('chart')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      seatView === 'chart'
                        ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Bar Chart</span>
                  </button>
                </div>

                {seatView === 'map' && (
                  <div className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
                    {(
                      [
                        { id: 'total', label: 'Total' },
                        { id: 'lokSabha', label: 'LS' },
                        { id: 'rajyaSabha', label: 'RS' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setMapLayer(opt.id)}
                        className={`px-2 py-1 text-[11px] font-medium rounded-md cursor-pointer transition-colors ${
                          mapLayer === opt.id
                            ? 'bg-[#1E3A8A] dark:bg-[#2563EB] text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="relative flex-1 sm:w-52 sm:flex-none">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={seatSearch}
                    onChange={(e) => setSeatSearch(e.target.value)}
                    placeholder="Search state or UT..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 rounded-lg text-slate-950 dark:text-slate-50"
                  />
                </div>
              </div>
            </div>

            {/* Map/Chart + Table Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6">
                {seatView === 'map' ? (
                  <BharatThematicMap
                    title={
                      mapLayer === 'lokSabha'
                        ? 'Lok Sabha Elected Seats Map (543)'
                        : mapLayer === 'rajyaSabha'
                          ? 'Rajya Sabha Elected Seats Map (233)'
                          : 'Combined Parliamentary Representation (776 Elected MPs)'
                    }
                    subtitle="Click any state or UT to zoom and highlight its constitutional seat share"
                    dataByStateId={mapDataByStateId}
                    ramp={mapLayer === 'rajyaSabha' ? 'teal' : 'indigo'}
                    selectedStateId={selectedMapStateId}
                    onSelectState={setSelectedMapStateId}
                    formatLegendValue={(n) => `${Math.round(n)} seats`}
                    zeroLabel="0 seats"
                    renderSelectionSummary={(stateId, datum) => {
                      const row = PARLIAMENT_SEATS.find(
                        (r) => STATE_NAME_TO_MAP_ID[r.state] === stateId
                      );
                      if (!row) {
                        return (
                          <div className="font-semibold">{datum?.label ?? stateId}</div>
                        );
                      }
                      const lsPct = ((row.lokSabha / 543) * 100).toFixed(1);
                      return (
                        <div className="space-y-1.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-semibold text-slate-950 dark:text-slate-50">
                              {row.state}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#1E3A8A] dark:text-[#60A5FA] tabular-nums">
                              {row.lokSabha + row.rajyaSabha} Total MPs
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                            <span>LS: {row.lokSabha} ({lsPct}% of House)</span>
                            <span>·</span>
                            <span>RS: {row.rajyaSabha}</span>
                            <span>·</span>
                            <span className="font-sans text-slate-500 dark:text-slate-400">
                              {row.region}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                ) : (
                  <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
                    <h3 className="text-sm sm:text-base font-semibold text-slate-950 dark:text-slate-50">
                      Top {topSeatsChart.length} States by Parliamentary Seats ({regionFilter})
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
                      4th Schedule &amp; Representation of the People Act apportionment
                    </p>
                    <div className="w-full h-[360px] sm:h-[400px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={topSeatsChart}
                          layout="vertical"
                          margin={{ top: 4, right: 12, left: 0, bottom: 4 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={isDark ? '#1E293B' : '#E2E8F0'}
                            horizontal={false}
                          />
                          <XAxis
                            type="number"
                            tick={{ fill: isDark ? '#94A3B8' : '#475569', fontSize: 11 }}
                            tickLine={false}
                          />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={92}
                            tick={{ fill: isDark ? '#CBD5E1' : '#334155', fontSize: 10.5 }}
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#0F172A',
                              border: '1px solid #334155',
                              borderRadius: '8px',
                              fontSize: '12px',
                              color: '#FFFFFF',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <Bar
                            dataKey="lokSabha"
                            name="Lok Sabha"
                            stackId="seats"
                            fill={isDark ? '#3B82F6' : '#1E3A8A'}
                            isAnimationActive
                          />
                          <Bar
                            dataKey="rajyaSabha"
                            name="Rajya Sabha"
                            stackId="seats"
                            fill={isDark ? '#14B8A6' : '#0F766E'}
                            radius={[0, 4, 4, 0]}
                            isAnimationActive
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </div>

              {/* Scrollable Seat Ledger */}
              <div className="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    State &amp; UT Seat Distribution
                  </span>
                  {selectedSeatRow && (
                    <button
                      type="button"
                      onClick={() => setSelectedMapStateId(null)}
                      className="text-[#1E3A8A] dark:text-[#60A5FA] font-medium hover:underline cursor-pointer"
                    >
                      Clear highlight
                    </button>
                  )}
                </div>
                <div className="max-h-[480px] overflow-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[340px]">
                    <thead className="sticky top-0 bg-[#F8FAFC] dark:bg-[#162033] border-b border-slate-200 dark:border-slate-800 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="py-2.5 px-3 sm:px-4">State / UT</th>
                        <th className="py-2.5 px-2 sm:px-3 text-right">LS</th>
                        <th className="py-2.5 px-2 sm:px-3 text-right">RS</th>
                        <th className="py-2.5 px-3 sm:px-4 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredSeats.map((row) => {
                        const rowMapId = STATE_NAME_TO_MAP_ID[row.state];
                        const isSelected = selectedMapStateId === rowMapId;
                        return (
                          <tr
                            key={row.state}
                            onClick={() =>
                              setSelectedMapStateId(isSelected ? null : rowMapId)
                            }
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#1E3A8A]/10 dark:bg-[#2563EB]/20'
                                : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <td className="py-2.5 px-3 sm:px-4 font-medium text-slate-900 dark:text-slate-100">
                              {row.state}
                            </td>
                            <td className="py-2.5 px-2 sm:px-3 text-right font-mono font-semibold text-[#1E3A8A] dark:text-[#60A5FA] tabular-nums">
                              {row.lokSabha}
                            </td>
                            <td className="py-2.5 px-2 sm:px-3 text-right font-mono font-semibold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                              {row.rajyaSabha}
                            </td>
                            <td className="py-2.5 px-3 sm:px-4 text-right font-mono font-bold text-slate-950 dark:text-slate-50 tabular-nums">
                              {row.lokSabha + row.rajyaSabha}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 2: HOW A BILL BECOMES AN ACT */}
        {activeTab === 'bill-flow' && (
          <motion.div
            key="tab-bill-flow"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 space-y-6"
          >
            {/* Stage Progress Track */}
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Legislative Passage Progress
                </span>
                <span className="font-mono font-semibold text-[#1E3A8A] dark:text-[#60A5FA] tabular-nums">
                  Step {activeBillStageIdx + 1} / {BILL_TO_ACT_STAGES.length}
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-[#1E3A8A] dark:bg-[#3B82F6] origin-left rounded-full"
                  initial={false}
                  animate={{
                    scaleX: (activeBillStageIdx + 1) / BILL_TO_ACT_STAGES.length,
                  }}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 space-y-2">
                {BILL_TO_ACT_STAGES.map((stage, idx) => {
                  const isSelected = idx === activeBillStageIdx;
                  return (
                    <button
                      key={stage.step}
                      type="button"
                      onClick={() => setActiveBillStageIdx(idx)}
                      className={`w-full text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#1E3A8A]/8 dark:bg-[#2563EB]/16 border-[#1E3A8A] dark:border-[#60A5FA]'
                          : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 hover:border-slate-400'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-mono font-bold text-[#1E3A8A] dark:text-[#60A5FA]">
                          Stage {stage.step}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {stage.articleRef}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-950 dark:text-slate-50">
                        {stage.title}
                      </div>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedBillStage.step}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
                >
                  <div>
                    <div className="text-xs font-mono font-semibold text-[#1E3A8A] dark:text-[#60A5FA]">
                      Stage {selectedBillStage.step} of {BILL_TO_ACT_STAGES.length} ·{' '}
                      {selectedBillStage.articleRef}
                    </div>
                    <h3 className="mt-1.5 font-serif text-xl sm:text-2xl font-semibold text-slate-950 dark:text-slate-50">
                      {selectedBillStage.title}
                    </h3>
                    <p className="mt-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {selectedBillStage.summary}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Citizen &amp; Public Transparency Touchpoint
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {selectedBillStage.citizenTouchpoint}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      disabled={activeBillStageIdx === 0}
                      onClick={() => setActiveBillStageIdx((i) => Math.max(0, i - 1))}
                      className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Previous Stage
                    </button>
                    <button
                      type="button"
                      disabled={activeBillStageIdx === BILL_TO_ACT_STAGES.length - 1}
                      onClick={() =>
                        setActiveBillStageIdx((i) =>
                          Math.min(BILL_TO_ACT_STAGES.length - 1, i + 1)
                        )
                      }
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1E3A8A] dark:bg-[#2563EB] rounded-lg disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Next Stage
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bill Type Rules Comparison */}
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-semibold text-slate-950 dark:text-slate-50">
                    Ordinary vs. Money vs. Constitutional Amendment Bills
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Select a bill category to inspect exact voting thresholds and Rajya Sabha powers
                  </p>
                </div>
                <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
                  {BILL_TYPE_RULES.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setActiveBillTypeId(b.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        activeBillTypeId === b.id
                          ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-white shadow-xs font-semibold'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs sm:text-sm">
                <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Constitutional Provision &amp; Origin
                  </div>
                  <div className="mt-1 font-semibold text-slate-950 dark:text-slate-50">
                    {selectedBillType.article}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {selectedBillType.origin}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Majority &amp; Rajya Sabha Role
                  </div>
                  <div className="mt-1 font-semibold text-slate-950 dark:text-slate-50">
                    {selectedBillType.majority}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {selectedBillType.rajyaSabhaPower}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Joint Sitting &amp; Notable Examples
                  </div>
                  <div className="mt-1 font-semibold text-slate-950 dark:text-slate-50">
                    {selectedBillType.jointSitting}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    Examples: {selectedBillType.examples}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 3: ANNUAL UNION BUDGET & SESSION CALENDAR */}
        {activeTab === 'budget-cycle' && (
          <motion.div
            key="tab-budget-cycle"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  name: 'Budget Session',
                  window: 'Late January – April',
                  role: 'Longest sitting; opens with President’s Address, Economic Survey, Union Budget (Feb 1), Standing Committee recess, and Finance Act passage.',
                },
                {
                  name: 'Monsoon Session',
                  window: 'July – August',
                  role: 'Primary mid-year legislative session for new bills, supplementary demands for grants, and question-hour oversight on monsoon & rural affairs.',
                },
                {
                  name: 'Winter Session',
                  window: 'November – December',
                  role: 'Year-end legislative window clearing pending bills, committee reports, and second batch of supplementary budget allocations.',
                },
              ].map((s) => (
                <div
                  key={s.name}
                  className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5"
                >
                  <div className="text-xs font-mono font-semibold text-[#1E3A8A] dark:text-[#60A5FA]">
                    {s.window}
                  </div>
                  <h3 className="mt-1 font-serif text-lg font-semibold text-slate-950 dark:text-slate-50">
                    {s.name}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {s.role}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
              <h3 className="text-base font-semibold text-slate-950 dark:text-slate-50">
                How the Union Budget Moves from Drafting to Law (Article 112)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
                Every rupee raised or spent from the Consolidated Fund of Bharat requires explicit parliamentary authorization
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {ANNUAL_BUDGET_STAGES.map((item) => (
                  <div
                    key={item.stage}
                    className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-800"
                  >
                    <div className="font-mono text-xs font-bold text-[#1E3A8A] dark:text-[#60A5FA]">
                      {item.month}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-950 dark:text-slate-50">
                      {item.stage}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 4: CITIZEN COMMENT PORTALS */}
        {activeTab === 'citizen-voice' && (
          <motion.div
            key="tab-citizen-voice"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 space-y-6"
          >
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
              <h3 className="font-serif text-xl font-semibold text-slate-950 dark:text-slate-50">
                How Any Citizen Can Influence Draft Laws &amp; Rules
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                Under Bharat’s Pre-Legislative Consultation Policy (PLCP), Union ministries publish draft bills and subordinate rules online for public feedback—typically for 30 days—before placing them before Parliament.
              </p>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                {CITIZEN_PARTICIPATION_PORTALS.map((portal) => (
                  <div
                    key={portal.name}
                    className="p-5 rounded-xl bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {portal.agency}
                      </div>
                      <h4 className="mt-1 text-base font-semibold text-slate-950 dark:text-slate-50">
                        {portal.name}
                      </h4>
                      <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {portal.action}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700">
                      <a
                        href={portal.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] dark:text-[#60A5FA] hover:underline"
                      >
                        <span>Open Official Portal</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
