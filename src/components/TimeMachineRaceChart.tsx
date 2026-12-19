import { useEffect, useMemo, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { motion } from 'motion/react';
import { Check, Download } from 'lucide-react';
import { TIME_MACHINE_YEARS } from '../data/interactiveModulesData';
import { useTheme } from '../context/ThemeContext';
import { downloadDataUrl } from '../utils/downloadSnapshot';

type RaceMode = 'milestonePct' | 'multiplier';

interface RaceMetricDef {
  id: string;
  label: string;
  colorLight: string;
  colorDark: string;
  getRaw: (idx: number) => number;
  targetMax: number;
  formatRaw: (v: number) => string;
  includeInMultiplier: boolean;
}

const BASELINE = TIME_MACHINE_YEARS[0];
const LATEST = TIME_MACHINE_YEARS[TIME_MACHINE_YEARS.length - 1];

const RACE_METRICS: RaceMetricDef[] = [
  {
    id: 'solar',
    label: 'Solar Power (GW)',
    colorLight: '#059669',
    colorDark: '#34D399',
    getRaw: (i) => TIME_MACHINE_YEARS[i].solarGw,
    targetMax: LATEST.solarGw,
    formatRaw: (v) => `${v.toFixed(1)} GW`,
    includeInMultiplier: true,
  },
  {
    id: 'upi',
    label: 'UPI Volume (Cr/yr)',
    colorLight: '#4F46E5',
    colorDark: '#818CF8',
    getRaw: (i) => TIME_MACHINE_YEARS[i].upiAnnualCr,
    targetMax: LATEST.upiAnnualCr,
    formatRaw: (v) => (v === 0 ? 'Pre-launch' : `${Math.round(v).toLocaleString('en-IN')} Cr`),
    includeInMultiplier: false,
  },
  {
    id: 'tapwater',
    label: 'Rural Tap Water',
    colorLight: '#0284C7',
    colorDark: '#38BDF8',
    getRaw: (i) => TIME_MACHINE_YEARS[i].ruralTapWaterPct,
    targetMax: 100,
    formatRaw: (v) => `${v.toFixed(1)}%`,
    includeInMultiplier: true,
  },
  {
    id: 'metro',
    label: 'Metro Rail (km)',
    colorLight: '#0F766E',
    colorDark: '#2DD4BF',
    getRaw: (i) => TIME_MACHINE_YEARS[i].metroKm,
    targetMax: LATEST.metroKm,
    formatRaw: (v) => `${Math.round(v).toLocaleString('en-IN')} km`,
    includeInMultiplier: true,
  },
  {
    id: 'airports',
    label: 'Airports (count)',
    colorLight: '#1E3A8A',
    colorDark: '#60A5FA',
    getRaw: (i) => TIME_MACHINE_YEARS[i].airports,
    targetMax: LATEST.airports,
    formatRaw: (v) => `${Math.round(v)}`,
    includeInMultiplier: true,
  },
  {
    id: 'gdp',
    label: 'Nominal GDP ($Tn)',
    colorLight: '#2563EB',
    colorDark: '#93C5FD',
    getRaw: (i) => TIME_MACHINE_YEARS[i].nominalGdpUsdTn,
    targetMax: LATEST.nominalGdpUsdTn,
    formatRaw: (v) => `$${v.toFixed(2)}T`,
    includeInMultiplier: true,
  },
  {
    id: 'highways',
    label: 'Highways (km)',
    colorLight: '#D97706',
    colorDark: '#FBBF24',
    getRaw: (i) => TIME_MACHINE_YEARS[i].highwaysKm,
    targetMax: LATEST.highwaysKm,
    formatRaw: (v) => `${Math.round(v).toLocaleString('en-IN')} km`,
    includeInMultiplier: true,
  },
];

interface TimeMachineRaceChartProps {
  yearIndex: number;
  isPlaying: boolean;
}

export default function TimeMachineRaceChart({
  yearIndex,
  isPlaying,
}: TimeMachineRaceChartProps) {
  const { isDark } = useTheme();
  const [mode, setMode] = useState<RaceMode>('milestonePct');
  const [savedNotice, setSavedNotice] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  const activeRecord = TIME_MACHINE_YEARS[yearIndex];

  const handleSavePng = () => {
    const chart = chartRef.current;
    if (!chart) return;
    const dataUrl = chart.getDataURL({
      type: 'png',
      pixelRatio: 2,
      backgroundColor: isDark ? '#111827' : '#FFFFFF',
    });
    downloadDataUrl(
      dataUrl,
      `bharat-time-machine-${activeRecord.year}-${mode}.png`
    );
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const activeMetrics = useMemo(
    () =>
      mode === 'milestonePct'
        ? RACE_METRICS
        : RACE_METRICS.filter((m) => m.includeInMultiplier),
    [mode]
  );

  // Compute global multiplier max so the x-axis stays steady during playback
  const maxMultiplier = useMemo(() => {
    let maxVal = 1;
    for (const m of RACE_METRICS) {
      if (!m.includeInMultiplier) continue;
      const base = m.getRaw(0);
      const end = m.getRaw(TIME_MACHINE_YEARS.length - 1);
      if (base > 0) maxVal = Math.max(maxVal, end / base);
    }
    return Math.ceil(maxVal / 5) * 5;
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chartRef.current = chart;

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    const textPrimary = isDark ? '#F1F5F9' : '#0F172A';
    const textMuted = isDark ? '#94A3B8' : '#64748B';
    const splitLine = isDark ? 'rgba(51, 65, 85, 0.55)' : 'rgba(203, 213, 225, 0.7)';
    const watermarkColor = isDark
      ? 'rgba(148, 163, 184, 0.14)'
      : 'rgba(15, 23, 42, 0.065)';

    const labels = activeMetrics.map((m) => m.label);
    const barData = activeMetrics.map((m) => {
      const raw = m.getRaw(yearIndex);
      const base = m.getRaw(0);
      const value =
        mode === 'milestonePct'
          ? Math.min(100, Math.max(0, (raw / m.targetMax) * 100))
          : base > 0
            ? raw / base
            : 0;
      return {
        value: Number(value.toFixed(2)),
        rawFormatted: m.formatRaw(raw),
        baselineFormatted: m.formatRaw(base),
        metricLabel: m.label,
        itemStyle: {
          color: isDark ? m.colorDark : m.colorLight,
          borderRadius: [0, 5, 5, 0],
        },
      };
    });

    const option: echarts.EChartsOption = {
      animationDuration: 550,
      animationDurationUpdate: isPlaying ? 740 : 480,
      animationEasing: 'cubicOut',
      animationEasingUpdate: 'cubicOut',
      grid: {
        top: 12,
        right: 128,
        bottom: 32,
        left: 132,
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: '#0F172A',
        borderColor: '#334155',
        borderWidth: 1,
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [params];
          const first = arr[0] as {
            data?: {
              metricLabel?: string;
              value?: number;
              rawFormatted?: string;
              baselineFormatted?: string;
            };
          };
          const d = first?.data;
          if (!d) return '';
          const valText =
            mode === 'milestonePct'
              ? `${Number(d.value ?? 0).toFixed(1)}% of target`
              : `${Number(d.value ?? 0).toFixed(2)}× vs 2014`;
          return [
            `<div style="font-weight:600;margin-bottom:4px;">${d.metricLabel} · ${activeRecord.year}</div>`,
            `<div style="font-family:ui-monospace,monospace;">${d.rawFormatted} (${valText})</div>`,
            `<div style="color:#94A3B8;font-size:11px;margin-top:2px;">2014 baseline: ${d.baselineFormatted}</div>`,
          ].join('');
        },
      },
      xAxis: {
        type: 'value',
        min: 0,
        max: mode === 'milestonePct' ? 100 : maxMultiplier,
        axisLabel: {
          color: textMuted,
          fontSize: 11,
          fontFamily: 'ui-monospace, SFMono-Regular, monospace',
          formatter: (v: number) => (mode === 'milestonePct' ? `${v}%` : `${v}×`),
        },
        splitLine: {
          lineStyle: { color: splitLine, type: 'dashed' },
        },
      },
      yAxis: {
        type: 'category',
        data: labels,
        inverse: true,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: textPrimary,
          fontSize: 12,
          fontWeight: 500,
        },
        animationDuration: 300,
        animationDurationUpdate: 420,
      },
      series: [
        {
          id: `race-${mode}`,
          type: 'bar',
          realtimeSort: true,
          barMaxWidth: 24,
          data: barData,
          label: {
            show: true,
            position: 'right',
            distance: 8,
            color: textPrimary,
            fontSize: 11,
            fontFamily: 'ui-monospace, SFMono-Regular, monospace',
            valueAnimation: false,
            formatter: (params: unknown) => {
              const p = params as {
                data?: { value?: number; rawFormatted?: string };
              };
              const val = Number(p.data?.value ?? 0);
              const raw = p.data?.rawFormatted ?? '';
              return mode === 'milestonePct'
                ? `${Math.round(val)}% · ${raw}`
                : `${val.toFixed(1)}× · ${raw}`;
            },
          },
        },
      ],
      graphic: [
        {
          type: 'text',
          right: 22,
          bottom: 42,
          silent: true,
          z: 0,
          style: {
            text: String(activeRecord.year),
            fill: watermarkColor,
            font: '700 68px ui-monospace, SFMono-Regular, Menlo, monospace',
            align: 'right',
          },
        },
      ],
    };

    chart.setOption(option, { notMerge: true });
  }, [activeMetrics, activeRecord.year, isDark, isPlaying, maxMultiplier, mode, yearIndex]);

  return (
    <div className="mt-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Animated Racing Bar Chart · Synchronized with Timeline Scrub
          </div>
          <h3 className="mt-0.5 font-serif text-lg font-semibold text-slate-950 dark:text-slate-50 tracking-tight">
            {mode === 'milestonePct'
              ? 'Race to 2026 Milestone (% Achieved)'
              : 'Compound Expansion Race (× vs. 2014 Baseline)'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="tablist"
            aria-label="Racing bar chart scale"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit shrink-0"
          >
            {(
              [
                { id: 'milestonePct', label: '% of 2026 Target' },
                { id: 'multiplier', label: 'Growth Multiplier (×)' },
              ] as const
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(tab.id)}
                  className={`relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'text-slate-950 dark:text-slate-50 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="time-machine-race-mode"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 bg-white dark:bg-slate-700 rounded-md shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleSavePng}
            aria-label="Save racing bar chart as PNG"
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              savedNotice
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500'
            }`}
          >
            {savedNotice ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save PNG</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-3 overflow-x-auto">
        <div
          ref={containerRef}
          className="w-full min-w-[520px] h-[290px] sm:h-[310px]"
          aria-label={`Animated racing bar chart showing Bharat indicators in ${activeRecord.year}`}
        />
      </div>

      <p className="mt-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
        {mode === 'milestonePct'
          ? 'Bars re-rank automatically as you scrub or press Play. Rural Tap Water measures progress toward 100% universal coverage (baseline 16.8%); all others measure progress toward 2026 levels.'
          : 'Compares 2014–2026 growth multiples across the six pre-2014 pillars. UPI is excluded from multiplier mode because it launched in April 2016.'}
      </p>
    </div>
  );
}
