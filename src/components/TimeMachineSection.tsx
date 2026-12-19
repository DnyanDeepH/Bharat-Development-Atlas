import { Suspense, lazy, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { TIME_MACHINE_YEARS } from '../data/interactiveModulesData';

const TimeMachineRaceChart = lazy(() => import('./TimeMachineRaceChart'));

interface GaugeDef {
  id: string;
  label: string;
  source: string;
  accentClass: string;
  barClass: string;
  strokeHex: string;
  strokeHexDark: string;
  getValue: (idx: number) => number;
  maxValue: number;
  formatValue: (val: number) => string;
  formatBaseline: () => string;
  formatDelta: (idx: number) => string;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;
const YEAR_SPRING = { type: 'spring' as const, stiffness: 460, damping: 34 };
const BASELINE = TIME_MACHINE_YEARS[0];
const LATEST = TIME_MACHINE_YEARS[TIME_MACHINE_YEARS.length - 1];

const GAUGES: GaugeDef[] = [
  {
    id: 'gdp',
    label: 'Nominal GDP Scale',
    source: 'MoSPI / IMF',
    accentClass: 'text-[#1E3A8A] dark:text-[#60A5FA]',
    barClass: 'bg-[#1E3A8A] dark:bg-[#3B82F6]',
    strokeHex: '#1E3A8A',
    strokeHexDark: '#60A5FA',
    getValue: (i) => TIME_MACHINE_YEARS[i].nominalGdpUsdTn,
    maxValue: LATEST.nominalGdpUsdTn,
    formatValue: (v) => `$${v.toFixed(2)} Tn`,
    formatBaseline: () => `$${BASELINE.nominalGdpUsdTn.toFixed(2)} Tn`,
    formatDelta: (i) => {
      const cur = TIME_MACHINE_YEARS[i].nominalGdpUsdTn;
      const pct = Math.round(
        ((cur - BASELINE.nominalGdpUsdTn) / BASELINE.nominalGdpUsdTn) * 100
      );
      return i === 0 ? '2014 Baseline' : `+${pct}% vs 2014`;
    },
  },
  {
    id: 'highways',
    label: 'National Highways Network',
    source: 'MoRTH',
    accentClass: 'text-amber-700 dark:text-amber-400',
    barClass: 'bg-amber-600 dark:bg-amber-500',
    strokeHex: '#D97706',
    strokeHexDark: '#FBBF24',
    getValue: (i) => TIME_MACHINE_YEARS[i].highwaysKm,
    maxValue: LATEST.highwaysKm,
    formatValue: (v) => `${Math.round(v).toLocaleString('en-IN')} km`,
    formatBaseline: () => `${BASELINE.highwaysKm.toLocaleString('en-IN')} km`,
    formatDelta: (i) => {
      const diff = TIME_MACHINE_YEARS[i].highwaysKm - BASELINE.highwaysKm;
      return i === 0 ? '2014 Baseline' : `+${diff.toLocaleString('en-IN')} km`;
    },
  },
  {
    id: 'airports',
    label: 'Operational Airports',
    source: 'MoCA / AAI',
    accentClass: 'text-[#1E3A8A] dark:text-[#60A5FA]',
    barClass: 'bg-[#1E3A8A] dark:bg-[#3B82F6]',
    strokeHex: '#1E3A8A',
    strokeHexDark: '#60A5FA',
    getValue: (i) => TIME_MACHINE_YEARS[i].airports,
    maxValue: LATEST.airports,
    formatValue: (v) => `${Math.round(v)} Airports`,
    formatBaseline: () => `${BASELINE.airports} Airports`,
    formatDelta: (i) => {
      const cur = TIME_MACHINE_YEARS[i].airports;
      const mult = (cur / BASELINE.airports).toFixed(2);
      return i === 0 ? '2014 Baseline' : `${mult}× (+${cur - BASELINE.airports})`;
    },
  },
  {
    id: 'metro',
    label: 'Metro Rail Cities & Length',
    source: 'MoHUA',
    accentClass: 'text-[#0F766E] dark:text-[#2DD4BF]',
    barClass: 'bg-[#0F766E] dark:bg-[#14B8A6]',
    strokeHex: '#0F766E',
    strokeHexDark: '#2DD4BF',
    getValue: (i) => TIME_MACHINE_YEARS[i].metroKm,
    maxValue: LATEST.metroKm,
    formatValue: (v) => `${Math.round(v).toLocaleString('en-IN')} km`,
    formatBaseline: () =>
      `${BASELINE.metroCities} cities · ${BASELINE.metroKm} km`,
    formatDelta: (i) => {
      const rec = TIME_MACHINE_YEARS[i];
      return `${rec.metroCities} operational cities`;
    },
  },
  {
    id: 'solar',
    label: 'Installed Solar Power',
    source: 'MNRE',
    accentClass: 'text-emerald-700 dark:text-emerald-400',
    barClass: 'bg-emerald-600 dark:bg-emerald-500',
    strokeHex: '#059669',
    strokeHexDark: '#34D399',
    getValue: (i) => TIME_MACHINE_YEARS[i].solarGw,
    maxValue: LATEST.solarGw,
    formatValue: (v) => `${v.toFixed(1)} GW`,
    formatBaseline: () => `${BASELINE.solarGw.toFixed(1)} GW`,
    formatDelta: (i) => {
      const cur = TIME_MACHINE_YEARS[i].solarGw;
      const mult = (cur / BASELINE.solarGw).toFixed(1);
      return i === 0 ? '2014 Baseline' : `${mult}× scale vs 2014`;
    },
  },
  {
    id: 'tapwater',
    label: 'Rural Tap Water Coverage',
    source: 'Jal Jeevan Mission',
    accentClass: 'text-sky-700 dark:text-sky-400',
    barClass: 'bg-sky-600 dark:bg-sky-500',
    strokeHex: '#0284C7',
    strokeHexDark: '#38BDF8',
    getValue: (i) => TIME_MACHINE_YEARS[i].ruralTapWaterPct,
    maxValue: 100,
    formatValue: (v) => `${v.toFixed(1)}%`,
    formatBaseline: () => `${BASELINE.ruralTapWaterPct}% rural homes`,
    formatDelta: (i) => {
      const diff = (
        TIME_MACHINE_YEARS[i].ruralTapWaterPct - BASELINE.ruralTapWaterPct
      ).toFixed(1);
      return i === 0 ? '2014 Baseline' : `+${diff} pts coverage`;
    },
  },
  {
    id: 'upi',
    label: 'UPI Annual Transactions',
    source: 'NPCI (Launched 2016)',
    accentClass: 'text-indigo-700 dark:text-indigo-400',
    barClass: 'bg-indigo-600 dark:bg-indigo-500',
    strokeHex: '#4F46E5',
    strokeHexDark: '#818CF8',
    getValue: (i) => TIME_MACHINE_YEARS[i].upiAnnualCr,
    maxValue: LATEST.upiAnnualCr,
    formatValue: (v) =>
      v === 0 ? 'Pre-Launch' : `${Math.round(v).toLocaleString('en-IN')} Cr`,
    formatBaseline: () => 'Launched Apr 2016',
    formatDelta: (i) => {
      const cur = TIME_MACHINE_YEARS[i].upiAnnualCr;
      if (cur === 0) return 'Not yet launched';
      if (cur < 10) return 'Launch year (1.8 Cr)';
      return `~${Math.round(cur / 12).toLocaleString('en-IN')} Cr / month`;
    },
  },
];

function MiniDecadeSparkline({
  gauge,
  activeIdx,
}: {
  gauge: GaugeDef;
  activeIdx: number;
}) {
  const w = 120;
  const h = 30;
  const pad = 3;
  const count = TIME_MACHINE_YEARS.length;
  const pts = TIME_MACHINE_YEARS.map((_, i) => {
    const x = pad + (i / (count - 1)) * (w - pad * 2);
    const ratio = Math.min(1, Math.max(0, gauge.getValue(i) / gauge.maxValue));
    const y = h - pad - ratio * (h - pad * 2);
    return { x, y };
  });

  const fullPath = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const activePath = pts
    .slice(0, activeIdx + 1)
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const head = pts[activeIdx];

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-24 h-7 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <path
        d={fullPath}
        fill="none"
        stroke="currentColor"
        className="text-slate-200 dark:text-slate-700"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={activePath}
        fill="none"
        stroke="currentColor"
        className={gauge.accentClass}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <motion.circle
        animate={{ cx: head.x, cy: head.y }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        r={3.2}
        fill="currentColor"
        className={gauge.accentClass}
      />
    </svg>
  );
}

export default function TimeMachineSection() {
  const [yearIndex, setYearIndex] = useState<number>(
    TIME_MACHINE_YEARS.length - 1
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const activeRecord = TIME_MACHINE_YEARS[yearIndex];

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setYearIndex((prev) => {
        if (prev >= TIME_MACHINE_YEARS.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 900);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (yearIndex >= TIME_MACHINE_YEARS.length - 1) {
      setYearIndex(0);
    }
    setIsPlaying(true);
  };

  return (
    <section
      id="time-machine"
      className="py-12 lg:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800"
      >
        <div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Interactive Decade Scrub · MoSPI · MoRTH · MoCA · MoHUA · MNRE · JJM · NPCI
          </div>
          <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-slate-50 tracking-tight">
            2014 → 2026 Interactive Time-Machine
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            Drag the year slider—or press Play—to watch seven core national indicators evolve together with synchronized sparklines across every year from 2014 to 2026.
          </p>
        </div>

        {/* Playback Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] dark:bg-[#2563EB] hover:bg-[#172E6E] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause Timeline</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Play 2014 → 2026</span>
              </>
            )}
          </motion.button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setYearIndex(0);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 hover:border-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>2014</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setYearIndex(TIME_MACHINE_YEARS.length - 1);
            }}
            className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 hover:border-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Jump to 2026
          </button>
        </div>
      </motion.div>

      {/* Master Interactive Timeline Scrub Console */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, delay: 0.05, ease: EASE_OUT }}
        className="mt-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6"
      >
        <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <AnimatePresence mode="wait">
              <motion.span
                key={activeRecord.year}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                className="font-mono text-4xl sm:text-5xl font-bold text-[#1E3A8A] dark:text-[#60A5FA] tabular-nums tracking-tight inline-block"
              >
                {activeRecord.year}
              </motion.span>
            </AnimatePresence>
            <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
              {activeRecord.fiscalLabel}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeRecord.year}-headline`}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              {activeRecord.yearHeadline}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Range Slider */}
        <div className="mt-5">
          <label htmlFor="time-machine-slider" className="sr-only">
            Select year between 2014 and 2026
          </label>
          <input
            id="time-machine-slider"
            type="range"
            min={0}
            max={TIME_MACHINE_YEARS.length - 1}
            step={1}
            value={yearIndex}
            onChange={(e) => {
              setIsPlaying(false);
              setYearIndex(Number(e.target.value));
            }}
            className="w-full h-2 accent-[#1E3A8A] dark:accent-[#3B82F6] cursor-pointer"
          />

          {/* Direct Clickable Year Ticks with sliding active highlight */}
          <div className="mt-3 grid grid-cols-7 sm:grid-cols-13 gap-1">
            {TIME_MACHINE_YEARS.map((rec, idx) => {
              const isCurrent = idx === yearIndex;
              return (
                <button
                  key={rec.year}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setYearIndex(idx);
                  }}
                  className={`relative py-1 text-[11px] font-mono tabular-nums rounded-md transition-colors cursor-pointer ${
                    isCurrent
                      ? 'text-white font-semibold'
                      : idx < yearIndex
                        ? 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {isCurrent && (
                    <motion.span
                      layoutId="time-machine-active-year"
                      transition={YEAR_SPRING}
                      className="absolute inset-0 bg-[#1E3A8A] dark:bg-[#2563EB] rounded-md"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{rec.year}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Animated Year Context Milestone */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 min-h-[2.75rem]">
          <AnimatePresence mode="wait">
            <motion.p
              key={`${activeRecord.year}-milestone`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
            >
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {activeRecord.year} Milestone:{' '}
              </span>
              {activeRecord.keyMilestone}
            </motion.p>
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Animated ECharts Racing Bar Chart */}
      <Suspense
        fallback={
          <div className="mt-6 h-[390px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
            Loading animated racing bar chart…
          </div>
        }
      >
        <TimeMachineRaceChart yearIndex={yearIndex} isPlaying={isPlaying} />
      </Suspense>

      {/* 7 Live Synchronized National Gauges with Staggered Entry & GPU scaleX Bars */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {GAUGES.map((g, idx) => {
          const val = g.getValue(yearIndex);
          const ratio = Math.min(1, Math.max(0, val / g.maxValue));
          const pct = Math.round(ratio * 100);
          const baselineVal = g.getValue(0);
          const baselinePct = Math.min(
            100,
            Math.max(0, (baselineVal / g.maxValue) * 100)
          );

          return (
            <motion.div
              key={g.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.34,
                delay: 0.08 + idx * 0.04,
                ease: EASE_OUT,
              }}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{g.source}</span>
                  <span className="font-mono">{activeRecord.year}</span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-50 leading-snug">
                    {g.label}
                  </h3>
                  <MiniDecadeSparkline gauge={g} activeIdx={yearIndex} />
                </div>

                <div
                  className={`mt-2.5 font-mono text-2xl font-bold tabular-nums ${g.accentClass}`}
                >
                  {g.formatValue(val)}
                </div>

                <div className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {g.formatDelta(yearIndex)}
                </div>
              </div>

              {/* GPU-Composited Animated Gauge Bar with 2014 Baseline Notch */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="relative h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: ratio }}
                    transition={{
                      type: 'spring',
                      stiffness: 230,
                      damping: 26,
                    }}
                    style={{ transformOrigin: 'left center' }}
                    className={`h-full w-full rounded-full ${g.barClass}`}
                  />
                  {baselinePct > 2 && baselinePct < 98 && (
                    <div
                      title={`2014 baseline: ${g.formatBaseline()}`}
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-900/50 dark:bg-white/70"
                      style={{ left: `${baselinePct}%` }}
                    />
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  <span>2014: {g.formatBaseline()}</span>
                  <span>{pct}%</span>
                </div>
              </div>
            </motion.div>
          );
        })}

        {/* Summary Decade Comparison Card filling the 8th slot symmetrically */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, delay: 0.38, ease: EASE_OUT }}
          className="bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
        >
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Decade Context · 2014 vs. {activeRecord.year}
            </div>
            <h3 className="mt-1 font-serif text-base font-semibold text-slate-950 dark:text-slate-50">
              Reading the Pace of Change
            </h3>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Notice how physical networks (highways, airports, metros) grew steadily year-over-year, while digital and mission-mode rails (UPI, solar parks, Jal Jeevan tap connections) accelerated sharply after 2019.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400">
            Vertical notch on each bar marks the 2014 baseline; sparkline dots track {activeRecord.year}.
          </div>
        </motion.div>
      </div>
    </section>
  );
}
