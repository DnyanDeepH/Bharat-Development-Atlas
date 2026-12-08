import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { TIME_MACHINE_YEARS } from '../data/interactiveModulesData';

interface GaugeDef {
  id: string;
  label: string;
  source: string;
  accentClass: string;
  barClass: string;
  getValue: (idx: number) => number;
  maxValue: number;
  formatValue: (val: number) => string;
  formatBaseline: () => string;
  formatDelta: (idx: number) => string;
}

const BASELINE = TIME_MACHINE_YEARS[0];
const LATEST = TIME_MACHINE_YEARS[TIME_MACHINE_YEARS.length - 1];

const GAUGES: GaugeDef[] = [
  {
    id: 'gdp',
    label: 'Nominal GDP Scale',
    source: 'MoSPI / IMF',
    accentClass: 'text-[#1E3A8A] dark:text-[#60A5FA]',
    barClass: 'bg-[#1E3A8A] dark:bg-[#3B82F6]',
    getValue: (i) => TIME_MACHINE_YEARS[i].nominalGdpUsdTn,
    maxValue: LATEST.nominalGdpUsdTn,
    formatValue: (v) => `$${v.toFixed(2)} Tn`,
    formatBaseline: () => `$${BASELINE.nominalGdpUsdTn.toFixed(2)} Tn`,
    formatDelta: (i) => {
      const cur = TIME_MACHINE_YEARS[i].nominalGdpUsdTn;
      const pct = Math.round(((cur - BASELINE.nominalGdpUsdTn) / BASELINE.nominalGdpUsdTn) * 100);
      return i === 0 ? '2014 Baseline' : `+${pct}% vs 2014`;
    },
  },
  {
    id: 'highways',
    label: 'National Highways Network',
    source: 'MoRTH',
    accentClass: 'text-amber-700 dark:text-amber-400',
    barClass: 'bg-amber-600 dark:bg-amber-500',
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
    getValue: (i) => TIME_MACHINE_YEARS[i].metroKm,
    maxValue: LATEST.metroKm,
    formatValue: (v) => `${Math.round(v).toLocaleString('en-IN')} km`,
    formatBaseline: () => `${BASELINE.metroCities} cities · ${BASELINE.metroKm} km`,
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
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Interactive Decade Scrub · MoSPI · MoRTH · MoCA · MoHUA · MNRE · JJM · NPCI
          </div>
          <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-slate-50 tracking-tight">
            2014 → 2026 Interactive Time-Machine
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            Drag the year slider—or press Play—to watch seven core national indicators evolve together across every year from 2014 to 2026.
          </p>
        </div>

        {/* Playback Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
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
          </button>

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
      </div>

      {/* Master Interactive Timeline Scrub Console */}
      <div className="mt-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-4xl sm:text-5xl font-bold text-[#1E3A8A] dark:text-[#60A5FA] tabular-nums tracking-tight">
              {activeRecord.year}
            </span>
            <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
              {activeRecord.fiscalLabel}
            </span>
          </div>
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {activeRecord.yearHeadline}
          </div>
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

          {/* Direct Clickable Year Ticks */}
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
                  className={`py-1 text-[11px] font-mono tabular-nums rounded-md transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#1E3A8A] dark:bg-[#2563EB] text-white font-semibold'
                      : idx < yearIndex
                        ? 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {rec.year}
                </button>
              );
            })}
          </div>
        </div>

        {/* Year Context Milestone */}
        <p className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {activeRecord.year} Milestone:{' '}
          </span>
          {activeRecord.keyMilestone}
        </p>
      </div>

      {/* 7 Live Synchronized National Gauges */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {GAUGES.map((g) => {
          const val = g.getValue(yearIndex);
          const pct = Math.min(100, Math.max(0, (val / g.maxValue) * 100));
          const baselineVal = g.getValue(0);
          const baselinePct = Math.min(
            100,
            Math.max(0, (baselineVal / g.maxValue) * 100)
          );

          return (
            <div
              key={g.id}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{g.source}</span>
                  <span className="font-mono">{activeRecord.year}</span>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-slate-950 dark:text-slate-50">
                  {g.label}
                </h3>

                <div
                  className={`mt-2.5 font-mono text-2xl font-bold tabular-nums ${g.accentClass}`}
                >
                  {g.formatValue(val)}
                </div>

                <div className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {g.formatDelta(yearIndex)}
                </div>
              </div>

              {/* Smooth Animated Gauge Bar with 2014 Baseline Notch */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="relative h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ease-out ${g.barClass}`}
                    style={{ width: `${pct}%` }}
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
                  <span>{Math.round(pct)}%</span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Summary Decade Comparison Card filling the 8th slot symmetrically */}
        <div className="bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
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
            Vertical notch on each gauge marks the 2014 baseline level.
          </div>
        </div>
      </div>
    </section>
  );
}
