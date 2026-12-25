import { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { Check, Download } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { downloadDataUrl } from '../utils/downloadSnapshot';

interface PulseEChartsPanelProps {
  title: string;
  subtitle: string;
  sourceMeta: string;
  updatedAt: string;
  freshnessLabel: string;
  exportSlug: string;
  ariaLabel: string;
  option: echarts.EChartsOption;
  heightClass?: string;
}

export default function PulseEChartsPanel({
  title,
  subtitle,
  sourceMeta,
  updatedAt,
  freshnessLabel,
  exportSlug,
  ariaLabel,
  option,
  heightClass = 'h-[280px] sm:h-[310px]',
}: PulseEChartsPanelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const { isDark } = useTheme();
  const [savedNotice, setSavedNotice] = useState(false);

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
    chart.setOption(option, { notMerge: true, lazyUpdate: true });
  }, [option]);

  const handleSavePng = () => {
    const chart = chartRef.current;
    if (!chart) return;
    const dataUrl = chart.getDataURL({
      type: 'png',
      pixelRatio: 2,
      backgroundColor: isDark ? '#111827' : '#FFFFFF',
    });
    downloadDataUrl(dataUrl, `bharat-pulse-${exportSlug}.png`);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <article className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="min-w-0">
          <h3 className="font-serif text-base sm:text-lg font-semibold text-slate-950 dark:text-slate-50 leading-snug">
            {title}
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSavePng}
          aria-label={`Download ${title} chart as PNG`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-700 hover:border-[#1E3A8A]/45 dark:hover:border-[#60A5FA]/45 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {savedNotice ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Saved</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>PNG</span>
            </>
          )}
        </button>
      </div>

      <div
        ref={containerRef}
        role="img"
        aria-label={ariaLabel}
        className={`mt-4 w-full ${heightClass}`}
      />

      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          Source: <strong className="font-medium text-slate-700 dark:text-slate-300">{sourceMeta}</strong>
        </span>
        <span className="font-mono tabular-nums">
          {freshnessLabel} · Updated {updatedAt}
        </span>
      </div>
    </article>
  );
}
