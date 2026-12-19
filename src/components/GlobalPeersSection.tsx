import { Suspense, lazy, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BarChart3, Globe } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GLOBAL_PEER_BENCHMARKS } from '../data/citizenModulesData';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../context/ThemeContext';

const GlobalPeersGlobe3D = lazy(() => import('./GlobalPeersGlobe3D'));

type PeerMetricKey =
  | 'realGdpGrowthPct'
  | 'gdpPerCapitaNominalUsd'
  | 'gdpPerCapitaPppUsd'
  | 'cleanElectricitySharePct'
  | 'hdiScore';

const METRIC_META: Record<
  PeerMetricKey,
  {
    label: string;
    shortLabel: string;
    unit: string;
    source: string;
    format: (v: number) => string;
  }
> = {
  realGdpGrowthPct: {
    label: 'Projected Real GDP Growth (2025–26)',
    shortLabel: 'GDP Growth %',
    unit: '%',
    source: 'IMF World Economic Outlook (WEO)',
    format: (v) => `${v.toFixed(1)}%`,
  },
  gdpPerCapitaNominalUsd: {
    label: 'GDP per Capita (Nominal USD)',
    shortLabel: 'Per Capita (USD)',
    unit: 'USD',
    source: 'IMF WEO / World Bank (2026 est.)',
    format: (v) => `$${v.toLocaleString('en-US')}`,
  },
  gdpPerCapitaPppUsd: {
    label: 'GDP per Capita (PPP Intl. $)',
    shortLabel: 'Per Capita (PPP)',
    unit: 'Intl. $',
    source: 'IMF WEO / World Bank (2026 est.)',
    format: (v) => `$${v.toLocaleString('en-US')}`,
  },
  cleanElectricitySharePct: {
    label: 'Clean & Renewable Electricity Share',
    shortLabel: 'Clean Power %',
    unit: '%',
    source: 'Ember Global Electricity Review / IRENA',
    format: (v) => `${v}%`,
  },
  hdiScore: {
    label: 'Human Development Index (0–1 Scale)',
    shortLabel: 'UNDP HDI',
    unit: 'Index',
    source: 'UNDP Human Development Report 2025',
    format: (v) => v.toFixed(3),
  },
};

export default function GlobalPeersSection() {
  const { t } = useLanguage();
  const { isDark } = useTheme();
  const [metric, setMetric] = useState<PeerMetricKey>('realGdpGrowthPct');
  const [viewMode, setViewMode] = useState<'chart' | 'globe'>('chart');
  const [selectedId, setSelectedId] = useState<string>('india');

  const meta = METRIC_META[metric];

  const chartData = [...GLOBAL_PEER_BENCHMARKS]
    .sort((a, b) => b[metric] - a[metric])
    .map((item) => ({
      id: item.id,
      economy: item.economy,
      value: item[metric],
    }));

  return (
    <section
      id="global-peers"
      className="py-14 lg:py-20 bg-white dark:bg-[#111827] border-t border-b border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.sections.globalPeersKicker}
            </div>
            <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-slate-50 tracking-tight">
              {t.sections.globalPeersTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              {t.sections.globalPeersSubtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Select global comparison metric"
            className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full w-fit"
          >
            {(Object.keys(METRIC_META) as PeerMetricKey[]).map((key) => {
              const isSelected = metric === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setMetric(key)}
                  className={`relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'text-slate-950 dark:text-slate-50 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="global-peers-metric-tab"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                      className="absolute inset-0 bg-white dark:bg-slate-700 rounded-md shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{METRIC_META[key].shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* View Switcher Row */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Global Peers view mode"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
          >
            {(
              [
                { id: 'chart', label: 'Bar Chart & Table', Icon: BarChart3 },
                { id: 'globe', label: '3D Globe & ISRO', Icon: Globe },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setViewMode(id)}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'text-slate-950 dark:text-slate-50 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="global-peers-view-mode"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 bg-white dark:bg-slate-700 rounded-md shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" aria-hidden="true" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          {viewMode === 'globe' && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Drag to orbit · Scroll to zoom · Click any beacon to focus
            </span>
          )}
        </div>

        {viewMode === 'globe' ? (
          <div className="mt-5">
            <Suspense
              fallback={
                <div className="h-[460px] sm:h-[520px] rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120] flex flex-col items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Globe className="w-6 h-6 text-[#1E3A8A] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>Loading 3D Earth & ISRO orbit engine…</span>
                </div>
              }
            >
              <GlobalPeersGlobe3D
                metric={metric}
                metricMeta={meta}
                selectedId={selectedId}
                onSelectEconomy={setSelectedId}
                isDark={isDark}
              />
            </Suspense>
          </div>
        ) : (
        /* Main Grid: Chart (6 cols) + Balanced Comparative Reading (6 cols) */
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-5">
                <h3 className="text-base font-semibold text-slate-950 dark:text-slate-50">
                  {meta.label}
                </h3>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Bharat highlighted
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={metric}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full h-[260px] sm:h-[290px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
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
                        axisLine={{ stroke: isDark ? '#334155' : '#CBD5E1' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="economy"
                        width={86}
                        tick={{ fill: isDark ? '#E2E8F0' : '#334155', fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                    <Tooltip
                      cursor={{ fill: isDark ? '#1E293B' : '#E2E8F0' }}
                      formatter={(val) => [
                        meta.format(Number(val ?? 0)),
                        meta.shortLabel,
                      ]}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#FFFFFF',
                      }}
                      itemStyle={{ color: '#FFFFFF' }}
                      labelStyle={{ color: '#CBD5E1' }}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.id}
                          fill={
                            entry.id === 'india'
                              ? isDark
                                ? '#60A5FA'
                                : '#1E3A8A'
                              : isDark
                                ? '#475569'
                                : '#94A3B8'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                  </ResponsiveContainer>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
              Source: <span className="font-medium text-slate-700 dark:text-slate-200">{meta.source}</span>
            </div>
          </div>

          {/* Right: 6-Economy Comparative Matrix */}
          <div className="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[520px] text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] dark:bg-[#162033] border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-3 pl-5 pr-2 font-semibold">Economy</th>
                    <th className="py-3 px-2 text-right font-semibold">Growth</th>
                    <th className="py-3 px-2 text-right font-semibold">Per Capita</th>
                    <th className="py-3 px-2 text-right font-semibold">Clean Power</th>
                    <th className="py-3 pl-2 pr-5 text-right font-semibold">HDI (2025)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {GLOBAL_PEER_BENCHMARKS.map((row) => {
                    const isIndia = row.id === 'india';
                    return (
                      <tr
                        key={row.id}
                        className={
                          isIndia
                            ? 'bg-blue-50/70 dark:bg-blue-950/30 font-semibold'
                            : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                        }
                      >
                        <td className="py-3 pl-5 pr-2 text-slate-950 dark:text-slate-50">
                          <div>{row.economy}</div>
                          <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                            ${row.nominalGdpTrillionUsd}T GDP
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-[#1E3A8A] dark:text-[#60A5FA]">
                          {row.realGdpGrowthPct.toFixed(1)}%
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          ${row.gdpPerCapitaNominalUsd.toLocaleString('en-US')}
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {row.cleanElectricitySharePct}%
                        </td>
                        <td className="py-3 pl-2 pr-5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          <div>{row.hdiScore.toFixed(3)}</div>
                          <div className="text-[10px] font-sans font-normal text-slate-500 dark:text-slate-400">
                            {row.hdiTier}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-5 bg-[#F8FAFC] dark:bg-[#162033] border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Global Benchmark Takeaway:{' '}
              </span>
              Bharat leads all major economies in headline GDP expansion (~7.0% IMF WEO) and total GDP scale ($4.06T), while Vietnam ($5,259), Indonesia ($5,153), and China ($15,371) illustrate the multi-decade per-capita income and HDI climb required to achieve upper-middle and high-income benchmarks by 2047.
            </div>
          </div>
        </div>
        )}
      </div>
    </section>
  );
}
