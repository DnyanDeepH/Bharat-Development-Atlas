import { useCallback, useEffect, useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import {
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import {
  BANKING_RATES_CURRENT,
  CAPEX_SERIES,
  DIRECT_TAX_SUMMARY,
  GST_COLLECTION_SERIES,
  MACRO_ERA_SERIES,
  POLICY_RATE_SERIES,
  TRADE_SERIES,
  UPI_SERIES,
  buildBaselineQuotes,
  fetchFinancialPulse,
  filterSeriesByHorizon,
  formatQuoteValue,
  type PulseCategory,
  type PulseHorizon,
  type PulseQuote,
  type PulseRange,
} from '../services/financialDataService';
import PulseTickerBar from './PulseTickerBar';
import PulseEChartsPanel from './PulseEChartsPanel';

const SPARK_RANGES: PulseRange[] = ['1D', '1W', '1M', '1Y'];

const HORIZON_OPTIONS: Array<{ id: PulseHorizon; label: string }> = [
  { id: '2014-2026', label: '2014–2026' },
  { id: '5Y', label: 'Last 5 Years' },
  { id: '1Y', label: '1 Year' },
  { id: 'future', label: '2027–2047 Target' },
];

const CATEGORY_TABS: Array<{ id: PulseCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'markets', label: 'Markets' },
  { id: 'macro', label: 'Macro' },
  { id: 'taxation', label: 'Taxation' },
  { id: 'banking', label: 'Banking' },
  { id: 'trade', label: 'Trade' },
];

const REFRESH_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 0, label: 'Auto: Off' },
  { value: 30_000, label: 'Every 30s' },
  { value: 60_000, label: 'Every 1m' },
  { value: 300_000, label: 'Every 5m' },
];

function formatIstTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return 'Latest';
  return `${new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(dt)} IST`;
}

function MarketSparkCard({
  quote,
  range,
  loading,
}: {
  quote: PulseQuote;
  range: PulseRange;
  loading: boolean;
}) {
  const isVix = quote.id === 'indiavix';
  const isPositive = isVix ? quote.changePct <= 0 : quote.changePct >= 0;
  const strokeColor = isPositive ? '#059669' : '#E11D48';
  const gradId = `spark-grad-${quote.id}`;

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="h-3.5 w-24 rounded bg-slate-200/80 dark:bg-slate-800" />
        <div className="h-7 w-32 rounded bg-slate-200/80 dark:bg-slate-800" />
        <div className="h-14 w-full rounded bg-slate-100 dark:bg-slate-800/60" />
        <div className="h-3 w-40 rounded bg-slate-200/60 dark:bg-slate-800" />
      </div>
    );
  }

  return (
    <article className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
            {quote.name}
          </div>
          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
            {quote.symbol}
          </span>
        </div>

        <div className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold text-slate-950 dark:text-slate-50 tabular-nums tracking-tight">
          {formatQuoteValue(quote)}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span
            className={`inline-flex items-center gap-0.5 font-mono text-xs font-semibold tabular-nums ${
              isPositive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {quote.change >= 0 ? (
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>
              {quote.change >= 0 ? '+' : ''}
              {quote.change.toLocaleString('en-IN', {
                minimumFractionDigits: quote.decimals,
                maximumFractionDigits: quote.decimals,
              })}{' '}
              ({quote.changePct >= 0 ? '+' : ''}
              {quote.changePct.toFixed(2)}%)
            </span>
          </span>
          <span className="text-[11px] font-mono text-slate-400">{range}</span>
        </div>
      </div>

      <div
        role="img"
        aria-label={`${quote.name} ${range} sparkline trend`}
        className="h-14 w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={quote.sparkline} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity={0.22} />
                <stop offset="100%" stopColor={strokeColor} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <YAxis hide domain={['dataMin', 'dataMax']} />
            <RechartsTooltip
              cursor={{ stroke: '#94A3B8', strokeWidth: 1, strokeDasharray: '2 2' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const pt = payload[0].payload as { label: string; value: number };
                return (
                  <div className="rounded-md bg-slate-950 text-white px-2 py-1 text-[10px] font-mono tabular-nums border border-slate-700 shadow-lg">
                    <div className="text-slate-400">{pt.label}</div>
                    <div className="font-semibold">
                      {quote.unitPrefix ?? ''}
                      {pt.value.toLocaleString('en-IN', {
                        minimumFractionDigits: quote.decimals,
                        maximumFractionDigits: quote.decimals,
                      })}
                      {quote.unitSuffix ?? ''}
                    </div>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={strokeColor}
              strokeWidth={1.75}
              fill={`url(#${gradId})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-1 text-[10.5px] text-slate-500 dark:text-slate-400">
        <span className="truncate">{quote.source}</span>
        <span className="font-mono tabular-nums whitespace-nowrap">
          {quote.freshness === 'live' ? 'Live Feed' : 'Cached'} · {formatIstTime(quote.updatedAt)}
        </span>
      </div>
    </article>
  );
}

export default function FinancialPulseSection() {
  const { isDark } = useTheme();
  const [range, setRange] = useState<PulseRange>('1M');
  const [horizon, setHorizon] = useState<PulseHorizon>('2014-2026');
  const [category, setCategory] = useState<PulseCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoRefreshMs, setAutoRefreshMs] = useState<number>(0);

  const [quotes, setQuotes] = useState<Record<string, PulseQuote>>(() =>
    buildBaselineQuotes('1M')
  );
  const [feedMode, setFeedMode] = useState<'live' | 'partial' | 'cached'>('cached');
  const [fetchedAt, setFetchedAt] = useState<string>(new Date().toISOString());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const loadPulse = useCallback(
    async (targetRange: PulseRange, force = false, quiet = false) => {
      if (!quiet) {
        if (force) setIsRefreshing(true);
        else setIsLoading(true);
      }
      try {
        const res = await fetchFinancialPulse(targetRange, force);
        setQuotes(res.quotes);
        setFeedMode(res.feedMode);
        setFetchedAt(res.fetchedAt);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadPulse(range, false, false);
  }, [range, loadPulse]);

  useEffect(() => {
    if (autoRefreshMs <= 0) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadPulse(range, true, true);
      }
    }, autoRefreshMs);
    return () => window.clearInterval(id);
  }, [autoRefreshMs, range, loadPulse]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesSearch = useCallback(
    (keywords: string) => {
      if (!normalizedQuery) return true;
      return keywords.toLowerCase().includes(normalizedQuery);
    },
    [normalizedQuery]
  );

  const showMarkets =
    (category === 'all' || category === 'markets') &&
    matchesSearch(
      'nifty sensex banknifty india vix equities stocks markets currency inr usd eur gbp gold brent crude oil commodities fx'
    );
  const showMacro =
    (category === 'all' || category === 'macro') &&
    matchesSearch('macro gdp nominal real fiscal deficit cpi wpi inflation forex reserves mospi rbi');
  const showTaxation =
    (category === 'all' || category === 'taxation') &&
    matchesSearch('tax gst direct tax cbdt corporate personal capex budget finance utilization');
  const showBanking =
    (category === 'all' || category === 'banking') &&
    matchesSearch('banking upi npci rbi repo rate crr slr sdf msf g-sec bond yield monetary');
  const showTrade =
    (category === 'all' || category === 'trade') &&
    matchesSearch('trade exports imports balance cad current account deficit external');

  const noMatches =
    !showMarkets && !showMacro && !showTaxation && !showBanking && !showTrade;

  // Filtered series per active time horizon
  const macroData = useMemo(
    () => filterSeriesByHorizon(MACRO_ERA_SERIES, horizon),
    [horizon]
  );
  const gstData = useMemo(
    () => filterSeriesByHorizon(GST_COLLECTION_SERIES, horizon),
    [horizon]
  );
  const capexData = useMemo(
    () => filterSeriesByHorizon(CAPEX_SERIES, horizon),
    [horizon]
  );
  const upiData = useMemo(
    () => filterSeriesByHorizon(UPI_SERIES, horizon),
    [horizon]
  );
  const rateData = useMemo(
    () => filterSeriesByHorizon(POLICY_RATE_SERIES, horizon),
    [horizon]
  );
  const tradeData = useMemo(
    () => filterSeriesByHorizon(TRADE_SERIES, horizon),
    [horizon]
  );

  const latestMacro = MACRO_ERA_SERIES.filter((d) => !d.isProjection).slice(-1)[0];
  const latestTrade = TRADE_SERIES.filter((d) => !d.isProjection).slice(-1)[0];

  // Shared ECharts styling tokens matching dual light/dark theme
  const chartColors = useMemo(
    () => ({
      text: isDark ? '#CBD5E1' : '#334155',
      muted: isDark ? '#94A3B8' : '#64748B',
      grid: isDark ? '#1E293B' : '#E2E8F0',
      tooltipBg: '#0F172A',
      tooltipBorder: '#334155',
      navy: isDark ? '#60A5FA' : '#1E3A8A',
      amber: '#D97706',
      teal: isDark ? '#2DD4BF' : '#0F766E',
      rose: isDark ? '#FB7185' : '#E11D48',
      emerald: isDark ? '#34D399' : '#059669',
      violet: isDark ? '#A78BFA' : '#6D28D9',
    }),
    [isDark]
  );

  // 1. GDP Growth vs Fiscal Deficit ECharts Option
  const gdpFiscalOption = useMemo<echarts.EChartsOption>(() => {
    const periods = macroData.map((d) => d.period);
    return {
      grid: { top: 36, right: 48, bottom: 32, left: 46 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: chartColors.tooltipBg,
        borderColor: chartColors.tooltipBorder,
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          if (!list.length) return '';
          const idx = (list[0] as { dataIndex?: number }).dataIndex ?? 0;
          const pt = macroData[idx];
          const proj = pt?.isProjection ? ' (Projection)' : '';
          return [
            `<div style="font-weight:600;margin-bottom:4px">${pt?.period ?? ''}${proj}</div>`,
            `<div>Real GDP Growth: <b>${pt?.realGdpPct.toFixed(1)}%</b></div>`,
            `<div>Nominal GDP: <b>$${pt?.nominalUsdT.toFixed(2)}T</b> (₹${pt?.nominalInrLakhCr.toFixed(1)}L Cr)</div>`,
            `<div>Fiscal Deficit: <b>${pt?.fiscalDeficitPct.toFixed(1)}% of GDP</b></div>`,
            pt?.eventNote ? `<div style="color:#94A3B8;font-size:11px;margin-top:4px">${pt.eventNote}</div>` : '',
          ].join('');
        },
      },
      legend: {
        top: 0,
        textStyle: { color: chartColors.muted, fontSize: 11 },
      },
      xAxis: {
        type: 'category',
        data: periods,
        axisLabel: { color: chartColors.muted, fontSize: 11 },
        axisLine: { lineStyle: { color: chartColors.grid } },
      },
      yAxis: [
        {
          type: 'value',
          name: 'GDP %',
          nameTextStyle: { color: chartColors.muted, fontSize: 10 },
          axisLabel: { color: chartColors.muted, fontSize: 11, formatter: '{value}%' },
          splitLine: { lineStyle: { color: chartColors.grid, type: 'dashed' } },
        },
        {
          type: 'value',
          name: 'Deficit %',
          nameTextStyle: { color: chartColors.muted, fontSize: 10 },
          axisLabel: { color: chartColors.muted, fontSize: 11, formatter: '{value}%' },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: 'Real GDP Growth (%)',
          type: 'bar',
          barMaxWidth: 26,
          data: macroData.map((d) => ({
            value: d.realGdpPct,
            itemStyle: {
              color: d.realGdpPct < 0 ? chartColors.rose : chartColors.navy,
              opacity: d.isProjection ? 0.58 : 0.92,
              borderRadius: d.realGdpPct < 0 ? [0, 0, 4, 4] : [4, 4, 0, 0],
            },
          })),
        },
        {
          name: 'Fiscal Deficit (% GDP)',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbolSize: 6,
          lineStyle: { color: chartColors.amber, width: 2.2 },
          itemStyle: { color: chartColors.amber },
          data: macroData.map((d) => d.fiscalDeficitPct),
        },
      ],
    };
  }, [macroData, chartColors]);

  // 2. CPI / WPI vs Forex Reserves ECharts Option
  const inflationForexOption = useMemo<echarts.EChartsOption>(() => {
    return {
      grid: { top: 36, right: 54, bottom: 32, left: 46 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: chartColors.tooltipBg,
        borderColor: chartColors.tooltipBorder,
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          if (!list.length) return '';
          const idx = (list[0] as { dataIndex?: number }).dataIndex ?? 0;
          const pt = macroData[idx];
          return [
            `<div style="font-weight:600;margin-bottom:4px">${pt?.period ?? ''}</div>`,
            `<div>CPI Inflation: <b>${pt?.cpiPct.toFixed(1)}%</b></div>`,
            `<div>WPI Inflation: <b>${pt?.wpiPct.toFixed(1)}%</b></div>`,
            `<div>Forex Reserves: <b>$${pt?.forexBn.toFixed(1)}B</b></div>`,
            pt?.eventNote ? `<div style="color:#94A3B8;font-size:11px;margin-top:4px">${pt.eventNote}</div>` : '',
          ].join('');
        },
      },
      legend: { top: 0, textStyle: { color: chartColors.muted, fontSize: 11 } },
      xAxis: {
        type: 'category',
        data: macroData.map((d) => d.period),
        axisLabel: { color: chartColors.muted, fontSize: 11 },
        axisLine: { lineStyle: { color: chartColors.grid } },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Inflation %',
          nameTextStyle: { color: chartColors.muted, fontSize: 10 },
          axisLabel: { color: chartColors.muted, fontSize: 11, formatter: '{value}%' },
          splitLine: { lineStyle: { color: chartColors.grid, type: 'dashed' } },
        },
        {
          type: 'value',
          name: 'Forex $B',
          nameTextStyle: { color: chartColors.muted, fontSize: 10 },
          axisLabel: { color: chartColors.muted, fontSize: 11, formatter: '${value}B' },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: 'CPI Retail (%)',
          type: 'line',
          smooth: true,
          symbolSize: 5,
          lineStyle: { color: chartColors.rose, width: 2.2 },
          itemStyle: { color: chartColors.rose },
          data: macroData.map((d) => d.cpiPct),
        },
        {
          name: 'WPI Wholesale (%)',
          type: 'line',
          smooth: true,
          symbolSize: 4,
          lineStyle: { color: chartColors.violet, width: 1.8, type: 'dashed' },
          itemStyle: { color: chartColors.violet },
          data: macroData.map((d) => d.wpiPct),
        },
        {
          name: 'Forex Reserves ($B)',
          type: 'bar',
          yAxisIndex: 1,
          barMaxWidth: 22,
          data: macroData.map((d) => ({
            value: d.forexBn,
            itemStyle: {
              color: chartColors.teal,
              opacity: d.isProjection ? 0.35 : 0.45,
              borderRadius: [3, 3, 0, 0],
            },
          })),
        },
      ],
    };
  }, [macroData, chartColors]);

  // 3. GST Collection Trend ECharts Option
  const gstOption = useMemo<echarts.EChartsOption>(() => {
    return {
      grid: { top: 36, right: 48, bottom: 36, left: 60 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: chartColors.tooltipBg,
        borderColor: chartColors.tooltipBorder,
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          if (!list.length) return '';
          const idx = (list[0] as { dataIndex?: number }).dataIndex ?? 0;
          const pt = gstData[idx];
          return [
            `<div style="font-weight:600;margin-bottom:4px">${pt?.period ?? ''}</div>`,
            `<div>Gross GST: <b>₹${pt?.collectionCr.toLocaleString('en-IN')} Cr</b></div>`,
            `<div>YoY Growth: <b>${pt && pt.yoyPct >= 0 ? '+' : ''}${pt?.yoyPct.toFixed(1)}%</b></div>`,
            pt?.eventNote ? `<div style="color:#94A3B8;font-size:11px;margin-top:4px">${pt.eventNote}</div>` : '',
          ].join('');
        },
      },
      legend: { top: 0, textStyle: { color: chartColors.muted, fontSize: 11 } },
      xAxis: {
        type: 'category',
        data: gstData.map((d) => d.period),
        axisLabel: { color: chartColors.muted, fontSize: 10.5, rotate: gstData.length > 8 ? 22 : 0 },
        axisLine: { lineStyle: { color: chartColors.grid } },
      },
      yAxis: [
        {
          type: 'value',
          name: '₹ Cr',
          nameTextStyle: { color: chartColors.muted, fontSize: 10 },
          axisLabel: {
            color: chartColors.muted,
            fontSize: 10.5,
            formatter: (v: number) => `${(v / 1000).toFixed(0)}k`,
          },
          splitLine: { lineStyle: { color: chartColors.grid, type: 'dashed' } },
        },
        {
          type: 'value',
          name: 'YoY %',
          nameTextStyle: { color: chartColors.muted, fontSize: 10 },
          axisLabel: { color: chartColors.muted, fontSize: 10.5, formatter: '{value}%' },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: 'Monthly Gross GST (₹ Cr)',
          type: 'bar',
          barMaxWidth: 26,
          data: gstData.map((d) => ({
            value: d.collectionCr,
            itemStyle: {
              color: chartColors.navy,
              opacity: d.isProjection ? 0.55 : 0.9,
              borderRadius: [4, 4, 0, 0],
            },
          })),
        },
        {
          name: 'YoY Growth (%)',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbolSize: 5,
          lineStyle: { color: chartColors.emerald, width: 2 },
          itemStyle: { color: chartColors.emerald },
          data: gstData.map((d) => d.yoyPct),
        },
      ],
    };
  }, [gstData, chartColors]);

  // 4. Union Budget CapEx Allocation vs Actual ECharts Option
  const capexOption = useMemo<echarts.EChartsOption>(() => {
    return {
      grid: { top: 36, right: 20, bottom: 32, left: 50 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: chartColors.tooltipBg,
        borderColor: chartColors.tooltipBorder,
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          if (!list.length) return '';
          const idx = (list[0] as { dataIndex?: number }).dataIndex ?? 0;
          const pt = capexData[idx];
          return [
            `<div style="font-weight:600;margin-bottom:4px">${pt?.period ?? ''}</div>`,
            `<div>Budget Estimate: <b>₹${pt?.budgetEstLakhCr.toFixed(2)}L Cr</b></div>`,
            `<div>Actual / RE: <b>₹${pt?.actualLakhCr.toFixed(2)}L Cr</b></div>`,
            `<div>Utilization: <b>${pt?.utilizationPct.toFixed(1)}%</b></div>`,
            pt?.eventNote ? `<div style="color:#94A3B8;font-size:11px;margin-top:4px">${pt.eventNote}</div>` : '',
          ].join('');
        },
      },
      legend: { top: 0, textStyle: { color: chartColors.muted, fontSize: 11 } },
      xAxis: {
        type: 'category',
        data: capexData.map((d) => d.period),
        axisLabel: { color: chartColors.muted, fontSize: 11 },
        axisLine: { lineStyle: { color: chartColors.grid } },
      },
      yAxis: {
        type: 'value',
        name: '₹L Cr',
        nameTextStyle: { color: chartColors.muted, fontSize: 10 },
        axisLabel: { color: chartColors.muted, fontSize: 11, formatter: '₹{value}L' },
        splitLine: { lineStyle: { color: chartColors.grid, type: 'dashed' } },
      },
      series: [
        {
          name: 'Budget Allocation (BE)',
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: { color: isDark ? '#334155' : '#94A3B8', borderRadius: [3, 3, 0, 0] },
          data: capexData.map((d) => d.budgetEstLakhCr),
        },
        {
          name: 'Actual Utilization',
          type: 'bar',
          barMaxWidth: 20,
          data: capexData.map((d) => ({
            value: d.actualLakhCr,
            itemStyle: {
              color: chartColors.amber,
              opacity: d.isProjection ? 0.55 : 0.95,
              borderRadius: [3, 3, 0, 0],
            },
          })),
        },
      ],
    };
  }, [capexData, chartColors, isDark]);

  // 5. UPI Volume & Value ECharts Option
  const upiOption = useMemo<echarts.EChartsOption>(() => {
    return {
      grid: { top: 36, right: 54, bottom: 32, left: 48 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: chartColors.tooltipBg,
        borderColor: chartColors.tooltipBorder,
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          if (!list.length) return '';
          const idx = (list[0] as { dataIndex?: number }).dataIndex ?? 0;
          const pt = upiData[idx];
          return [
            `<div style="font-weight:600;margin-bottom:4px">${pt?.period ?? ''}</div>`,
            `<div>Transaction Volume: <b>${pt?.volumeBn.toFixed(1)}B txns</b></div>`,
            `<div>Settlement Value: <b>₹${pt?.valueLakhCr.toFixed(1)}L Cr</b></div>`,
            `<div>YoY Volume Growth: <b>+${pt?.yoyPct.toFixed(0)}%</b></div>`,
            pt?.eventNote ? `<div style="color:#94A3B8;font-size:11px;margin-top:4px">${pt.eventNote}</div>` : '',
          ].join('');
        },
      },
      legend: { top: 0, textStyle: { color: chartColors.muted, fontSize: 11 } },
      xAxis: {
        type: 'category',
        data: upiData.map((d) => d.period),
        axisLabel: { color: chartColors.muted, fontSize: 11 },
        axisLine: { lineStyle: { color: chartColors.grid } },
      },
      yAxis: [
        {
          type: 'value',
          name: 'Bn Txns',
          nameTextStyle: { color: chartColors.muted, fontSize: 10 },
          axisLabel: { color: chartColors.muted, fontSize: 11 },
          splitLine: { lineStyle: { color: chartColors.grid, type: 'dashed' } },
        },
        {
          type: 'value',
          name: '₹L Cr',
          nameTextStyle: { color: chartColors.muted, fontSize: 10 },
          axisLabel: { color: chartColors.muted, fontSize: 11, formatter: '₹{value}L' },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: 'Volume (Billion Txns)',
          type: 'bar',
          barMaxWidth: 26,
          data: upiData.map((d) => ({
            value: d.volumeBn,
            itemStyle: {
              color: chartColors.teal,
              opacity: d.isProjection ? 0.52 : 0.92,
              borderRadius: [4, 4, 0, 0],
            },
          })),
        },
        {
          name: 'Value (₹ Lakh Crore)',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbolSize: 6,
          lineStyle: { color: chartColors.navy, width: 2.2 },
          itemStyle: { color: chartColors.navy },
          data: upiData.map((d) => d.valueLakhCr),
        },
      ],
    };
  }, [upiData, chartColors]);

  // 6. RBI Repo Rate vs 10Y G-Sec Yield ECharts Option
  const ratesOption = useMemo<echarts.EChartsOption>(() => {
    return {
      grid: { top: 36, right: 24, bottom: 32, left: 46 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: chartColors.tooltipBg,
        borderColor: chartColors.tooltipBorder,
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          if (!list.length) return '';
          const idx = (list[0] as { dataIndex?: number }).dataIndex ?? 0;
          const pt = rateData[idx];
          return [
            `<div style="font-weight:600;margin-bottom:4px">${pt?.period ?? ''}</div>`,
            `<div>RBI Repo Rate: <b>${pt?.repoPct.toFixed(2)}%</b></div>`,
            `<div>10-Year G-Sec Yield: <b>${pt?.gsec10yPct.toFixed(2)}%</b></div>`,
            `<div>CRR: <b>${pt?.crrPct.toFixed(2)}%</b></div>`,
            pt?.eventNote ? `<div style="color:#94A3B8;font-size:11px;margin-top:4px">${pt.eventNote}</div>` : '',
          ].join('');
        },
      },
      legend: { top: 0, textStyle: { color: chartColors.muted, fontSize: 11 } },
      xAxis: {
        type: 'category',
        data: rateData.map((d) => d.period),
        axisLabel: { color: chartColors.muted, fontSize: 11 },
        axisLine: { lineStyle: { color: chartColors.grid } },
      },
      yAxis: {
        type: 'value',
        min: 2,
        max: 10,
        axisLabel: { color: chartColors.muted, fontSize: 11, formatter: '{value}%' },
        splitLine: { lineStyle: { color: chartColors.grid, type: 'dashed' } },
      },
      series: [
        {
          name: 'RBI Repo Rate (%)',
          type: 'line',
          step: 'end',
          symbolSize: 6,
          lineStyle: { color: chartColors.navy, width: 2.4 },
          itemStyle: { color: chartColors.navy },
          data: rateData.map((d) => d.repoPct),
        },
        {
          name: '10Y G-Sec Yield (%)',
          type: 'line',
          smooth: true,
          symbolSize: 5,
          lineStyle: { color: chartColors.amber, width: 2.2 },
          itemStyle: { color: chartColors.amber },
          data: rateData.map((d) => d.gsec10yPct),
        },
        {
          name: 'CRR (%)',
          type: 'line',
          smooth: false,
          symbolSize: 4,
          lineStyle: { color: chartColors.muted, width: 1.6, type: 'dashed' },
          itemStyle: { color: chartColors.muted },
          data: rateData.map((d) => d.crrPct),
        },
      ],
    };
  }, [rateData, chartColors]);

  // 7. External Trade: Exports vs Imports & CAD ECharts Option
  const tradeOption = useMemo<echarts.EChartsOption>(() => {
    return {
      grid: { top: 38, right: 54, bottom: 32, left: 54 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: chartColors.tooltipBg,
        borderColor: chartColors.tooltipBorder,
        textStyle: { color: '#F8FAFC', fontSize: 12 },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [];
          if (!list.length) return '';
          const idx = (list[0] as { dataIndex?: number }).dataIndex ?? 0;
          const pt = tradeData[idx];
          return [
            `<div style="font-weight:600;margin-bottom:4px">${pt?.period ?? ''}</div>`,
            `<div>Merchandise Exports: <b>$${pt?.exportsBn.toFixed(1)}B</b></div>`,
            `<div>Merchandise Imports: <b>$${pt?.importsBn.toFixed(1)}B</b></div>`,
            `<div>Trade Balance: <b>$${pt?.balanceBn.toFixed(1)}B</b></div>`,
            `<div>CAD (% of GDP): <b>${pt && pt.cadPctGdp >= 0 ? '+' : ''}${pt?.cadPctGdp.toFixed(1)}%</b></div>`,
            pt?.eventNote ? `<div style="color:#94A3B8;font-size:11px;margin-top:4px">${pt.eventNote}</div>` : '',
          ].join('');
        },
      },
      legend: { top: 0, textStyle: { color: chartColors.muted, fontSize: 11 } },
      xAxis: {
        type: 'category',
        data: tradeData.map((d) => d.period),
        axisLabel: { color: chartColors.muted, fontSize: 11 },
        axisLine: { lineStyle: { color: chartColors.grid } },
      },
      yAxis: [
        {
          type: 'value',
          name: 'USD Bn',
          nameTextStyle: { color: chartColors.muted, fontSize: 10 },
          axisLabel: { color: chartColors.muted, fontSize: 11, formatter: '${value}B' },
          splitLine: { lineStyle: { color: chartColors.grid, type: 'dashed' } },
        },
        {
          type: 'value',
          name: 'CAD % GDP',
          nameTextStyle: { color: chartColors.muted, fontSize: 10 },
          axisLabel: { color: chartColors.muted, fontSize: 11, formatter: '{value}%' },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: 'Merchandise Exports ($B)',
          type: 'bar',
          barMaxWidth: 24,
          itemStyle: { color: chartColors.emerald, borderRadius: [3, 3, 0, 0] },
          data: tradeData.map((d) => d.exportsBn),
        },
        {
          name: 'Merchandise Imports ($B)',
          type: 'bar',
          barMaxWidth: 24,
          itemStyle: { color: chartColors.rose, opacity: 0.78, borderRadius: [3, 3, 0, 0] },
          data: tradeData.map((d) => d.importsBn),
        },
        {
          name: 'CAD (% of GDP)',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbolSize: 6,
          lineStyle: { color: chartColors.navy, width: 2.2 },
          itemStyle: { color: chartColors.navy },
          data: tradeData.map((d) => d.cadPctGdp),
        },
      ],
    };
  }, [tradeData, chartColors]);

  const marketQuotes = ['nifty50', 'sensex', 'niftybank', 'indiavix']
    .map((id) => quotes[id])
    .filter(Boolean);
  const fxCommodityQuotes = ['usdinr', 'eurinr', 'gbpinr', 'gold', 'brent']
    .map((id) => quotes[id])
    .filter(Boolean);

  const directTaxChartData = [
    { name: 'YTD Collected', value: DIRECT_TAX_SUMMARY.ytdNetLakhCr },
    { name: 'FY27 BE Target', value: DIRECT_TAX_SUMMARY.targetLakhCr },
  ];

  const feedStatusText =
    feedMode === 'live'
      ? 'Live Feed Connected'
      : feedMode === 'partial'
        ? 'Partial Live · Cached Backfill'
        : 'Demo / Cached Snapshot';

  return (
    <section
      id="financial-pulse"
      className="py-8 sm:py-12 lg:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Financial &amp; Economic Pulse · Markets, Macro, Taxation, Banking &amp; External Trade
          </div>
          <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-slate-50 tracking-tight">
            Live Financial &amp; Economic Pulse
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            Real-time market indicators paired with Bharat’s 2014–2026 official fiscal, monetary, digital-payment, and trade trajectories — with seamless cached fallback if live feeds are delayed.
          </p>
        </div>

        {/* Feed Freshness + Refresh Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 tabular-nums">
            {feedStatusText} · {formatIstTime(fetchedAt)}
          </span>

          <label htmlFor="pulse-autorefresh-select" className="sr-only">
            Auto-refresh interval
          </label>
          <select
            id="pulse-autorefresh-select"
            value={autoRefreshMs}
            onChange={(e) => setAutoRefreshMs(Number(e.target.value))}
            className="px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] dark:focus:ring-[#60A5FA]"
          >
            {REFRESH_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void loadPulse(range, true, false)}
            disabled={isRefreshing}
            aria-label="Refresh financial market data now"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1E3A8A] dark:bg-[#2563EB] hover:bg-[#172E6E] dark:hover:bg-[#1D4ED8] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isRefreshing ? 'Refreshing…' : 'Refresh Now'}</span>
          </button>
        </div>
      </div>

      {/* Slim Auto-Scrolling Marquee Ticker (strictly inside Pulse section) */}
      <PulseTickerBar quotes={quotes} feedMode={feedMode} />

      {/* Category Filter, Search & Time-Horizon Control Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filter financial categories"
            className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-slate-50 shadow-xs font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-56">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter metrics (e.g. GST, UPI)"
              aria-label="Search financial metrics and charts"
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] dark:focus:ring-[#60A5FA]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear metric search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Historical Trend Horizon Selector */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Trend horizon:
          </span>
          <div
            role="tablist"
            aria-label="Select historical trend chart horizon"
            className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto max-w-full"
          >
            {HORIZON_OPTIONS.map((opt) => {
              const active = horizon === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setHorizon(opt.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1E3A8A] dark:bg-[#2563EB] text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Empty Search Recovery State */}
      {noMatches && (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No financial indicators match &ldquo;{searchQuery}&rdquo; in this category.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try terms like NIFTY, Forex, GDP, GST, CapEx, UPI, Repo Rate, or Exports.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setSearchQuery('');
            }}
            className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E3A8A] dark:bg-[#2563EB] text-white hover:bg-[#172E6E] cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      )}

      {/* 1. Capital Markets + Currency & Commodities */}
      {showMarkets && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-lg sm:text-xl font-semibold text-slate-950 dark:text-slate-50">
                Capital Markets, Currency &amp; Commodities
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live server-proxied quotes with compact sparklines · NSE, BSE, FX Spot, ICE Brent &amp; COMEX Gold
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Sparkline time range"
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg"
            >
              {SPARK_RANGES.map((r) => {
                const active = range === r;
                return (
                  <button
                    key={r}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRange(r)}
                    className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-slate-700 text-slate-950 dark:text-slate-50 shadow-xs font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Flagship Indian Equity Index Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {marketQuotes.map((q) => (
              <MarketSparkCard key={q.id} quote={q} range={range} loading={isLoading} />
            ))}
          </div>

          {/* 5 Currency & Commodity Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {fxCommodityQuotes.map((q) => (
              <MarketSparkCard key={q.id} quote={q} range={range} loading={isLoading} />
            ))}
          </div>
        </div>
      )}

      {/* 2. Macroeconomic Indicators (Official Govt Data) */}
      {showMacro && (
        <div className="space-y-5">
          <div>
            <h3 className="font-serif text-lg sm:text-xl font-semibold text-slate-950 dark:text-slate-50">
              Macroeconomic Indicators
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Official Government of Bharat &amp; RBI macroeconomic releases · Latest Official Release
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                label: 'Real GDP Growth',
                value: `${latestMacro.realGdpPct.toFixed(1)}%`,
                sub: 'FY 2025–26 Prov. Est.',
                source: 'MoSPI',
              },
              {
                label: 'Nominal GDP Scale',
                value: `$${latestMacro.nominalUsdT.toFixed(2)}T`,
                sub: `₹${latestMacro.nominalInrLakhCr.toFixed(1)} Lakh Cr`,
                source: 'MoF / IMF',
              },
              {
                label: 'Fiscal Deficit',
                value: `${latestMacro.fiscalDeficitPct.toFixed(1)}%`,
                sub: 'of GDP · FY27 BE: 4.3%',
                source: 'Union Budget',
              },
              {
                label: 'CPI / WPI Inflation',
                value: `${latestMacro.cpiPct.toFixed(1)}% / ${latestMacro.wpiPct.toFixed(1)}%`,
                sub: 'Retail CPI · Wholesale WPI',
                source: 'MoSPI / DPIIT',
              },
              {
                label: 'Forex Reserves',
                value: `$${latestMacro.forexBn.toFixed(1)}B`,
                sub: '~11+ months import cover',
                source: 'RBI',
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {kpi.label}
                  </div>
                  <div className="mt-1.5 font-mono text-xl font-semibold text-slate-950 dark:text-slate-50 tabular-nums tracking-tight">
                    {kpi.value}
                  </div>
                  <div className="mt-1 text-[11.5px] text-slate-600 dark:text-slate-300">
                    {kpi.sub}
                  </div>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-[10.5px] text-slate-500 dark:text-slate-400 font-mono">
                  {kpi.source} · Official Release
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PulseEChartsPanel
              title="Real GDP Growth vs. Fiscal Deficit"
              subtitle="Annual GDP growth alongside central fiscal consolidation path (% of GDP)."
              sourceMeta="MoSPI · Ministry of Finance"
              updatedAt="Dec 2026"
              freshnessLabel="Latest Official Release"
              exportSlug="gdp-fiscal"
              ariaLabel="Bar and line chart comparing Real GDP Growth and Fiscal Deficit percentage of GDP across the selected horizon"
              option={gdpFiscalOption}
            />
            <PulseEChartsPanel
              title="Inflation (CPI / WPI) & Forex Reserves"
              subtitle="Consumer and wholesale inflation overlaid with RBI foreign exchange buffers."
              sourceMeta="MoSPI · DPIIT · RBI"
              updatedAt="Dec 2026"
              freshnessLabel="Latest Official Release"
              exportSlug="inflation-forex"
              ariaLabel="Dual axis chart showing CPI retail inflation, WPI wholesale inflation, and Forex reserves in USD billion"
              option={inflationForexOption}
            />
          </div>
        </div>
      )}

      {/* 3. Public Finance & Taxation */}
      {showTaxation && (
        <div className="space-y-5">
          <div>
            <h3 className="font-serif text-lg sm:text-xl font-semibold text-slate-950 dark:text-slate-50">
              Public Finance &amp; Taxation
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              GST formalization run-rate, Direct Tax FY-to-date progress, and Union CapEx utilization
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Direct Tax Collection · {DIRECT_TAX_SUMMARY.fiscalYear}
                </div>
                <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-slate-50 tabular-nums">
                  ₹{DIRECT_TAX_SUMMARY.ytdNetLakhCr.toFixed(2)}L Cr
                </div>
                <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-mono font-semibold tabular-nums">
                  {DIRECT_TAX_SUMMARY.progressPct.toFixed(1)}% of ₹{DIRECT_TAX_SUMMARY.targetLakhCr.toFixed(2)}L Cr target · +{DIRECT_TAX_SUMMARY.yoyGrowthPct}% YoY
                </div>
                <div className="mt-4 h-2.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1E3A8A] dark:bg-[#3B82F6] rounded-full"
                    style={{ width: `${DIRECT_TAX_SUMMARY.progressPct}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  <span>Corporate: {DIRECT_TAX_SUMMARY.corporateSharePct}%</span>
                  <span>Personal/STT: {DIRECT_TAX_SUMMARY.personalSharePct}%</span>
                </div>
              </div>

              <div className="h-32 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={directTaxChartData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
                  >
                    <XAxis type="number" hide domain={[0, 28]} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={96}
                      tick={{ fill: isDark ? '#CBD5E1' : '#334155', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <RechartsTooltip
                      cursor={{ fill: isDark ? '#1E293B' : '#F1F5F9' }}
                      formatter={(val) => [`₹${Number(val ?? 0).toFixed(2)} Lakh Cr`, 'Direct Tax']}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="value"
                      fill={isDark ? '#3B82F6' : '#1E3A8A'}
                      radius={[0, 4, 4, 0]}
                      barSize={22}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                {DIRECT_TAX_SUMMARY.source} · Latest Official Release · {DIRECT_TAX_SUMMARY.updatedAt}
              </div>
            </div>

            <div className="lg:col-span-8">
              <PulseEChartsPanel
                title="Gross Monthly GST Collection (2017–2026)"
                subtitle="Average and milestone monthly collections (₹ Crore) with YoY growth trajectory."
                sourceMeta="Ministry of Finance · GST Council"
                updatedAt="Dec 2026"
                freshnessLabel="Latest Official Release"
                exportSlug="gst-collections"
                ariaLabel="Bar and line chart of gross monthly GST collection in crore rupees and year-over-year growth percentage"
                option={gstOption}
                heightClass="h-[300px]"
              />
            </div>
          </div>

          <PulseEChartsPanel
            title="Union Budget Capital Expenditure: Estimate vs. Actual Utilization"
            subtitle="Central government asset-creating capital spending (₹ Lakh Crore) from FY15 through FY27 BE."
            sourceMeta="Ministry of Finance · Union Budget"
            updatedAt="Dec 2026"
            freshnessLabel="Latest Official Release"
            exportSlug="capex-utilization"
            ariaLabel="Grouped bar chart comparing Union Budget CapEx estimates versus actual utilization in lakh crore rupees"
            option={capexOption}
            heightClass="h-[260px]"
          />
        </div>
      )}

      {/* 4. Digital Payments & Banking */}
      {showBanking && (
        <div className="space-y-5">
          <div>
            <h3 className="font-serif text-lg sm:text-xl font-semibold text-slate-950 dark:text-slate-50">
              Digital Payments &amp; Banking
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              NPCI real-time UPI adoption alongside current RBI policy corridor &amp; sovereign yields
            </p>
          </div>

          {/* RBI Policy Corridor Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Repo Rate', value: BANKING_RATES_CURRENT.repoRate, note: BANKING_RATES_CURRENT.repoDelta },
              { label: 'SDF Rate', value: BANKING_RATES_CURRENT.sdfRate, note: 'Liquidity floor' },
              { label: 'MSF / Bank Rate', value: BANKING_RATES_CURRENT.msfRate, note: 'Liquidity ceiling' },
              { label: 'CRR', value: BANKING_RATES_CURRENT.crrRate, note: '% of NDTL' },
              { label: 'SLR', value: BANKING_RATES_CURRENT.slrRate, note: '% of NDTL' },
              { label: '10Y G-Sec Yield', value: BANKING_RATES_CURRENT.gsec10y, note: BANKING_RATES_CURRENT.stance },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5"
              >
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {item.label}
                </div>
                <div className="mt-1 font-mono text-lg font-semibold text-slate-950 dark:text-slate-50 tabular-nums">
                  {item.value}
                </div>
                <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                  {item.note}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PulseEChartsPanel
              title="UPI Transaction Volume & Settlement Value"
              subtitle="Annual expansion of Unified Payments Interface across Bharat (billion txns & ₹ Lakh Crore)."
              sourceMeta="NPCI · RBI"
              updatedAt="FY 2025–26"
              freshnessLabel="Latest Official Release"
              exportSlug="upi-growth"
              ariaLabel="Dual axis bar and line chart displaying UPI volume in billions and value in lakh crore rupees"
              option={upiOption}
            />
            <PulseEChartsPanel
              title="RBI Repo Rate, 10-Year G-Sec Yield & CRR"
              subtitle="Monetary tightening and easing cycles shaping domestic borrowing costs (2014–2026)."
              sourceMeta="RBI Monetary Policy · CCIL"
              updatedAt="Dec 2026"
              freshnessLabel="Latest Official Release"
              exportSlug="policy-rates"
              ariaLabel="Multi-line chart tracking RBI Repo rate, 10-year G-Sec bond yield, and CRR percentage"
              option={ratesOption}
            />
          </div>
        </div>
      )}

      {/* 5. External Trade */}
      {showTrade && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="font-serif text-lg sm:text-xl font-semibold text-slate-950 dark:text-slate-50">
                External Trade &amp; Current Account
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Merchandise exports vs. imports (USD Billion), trade deficit, and CAD (% of GDP)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              <span>Exports: <strong>${latestTrade.exportsBn.toFixed(1)}B</strong></span>
              <span>·</span>
              <span>Imports: <strong>${latestTrade.importsBn.toFixed(1)}B</strong></span>
              <span>·</span>
              <span>Balance: <strong className="text-rose-600 dark:text-rose-400">${latestTrade.balanceBn.toFixed(1)}B</strong></span>
              <span>·</span>
              <span>CAD: <strong>{latestTrade.cadPctGdp.toFixed(1)}% GDP</strong></span>
            </div>
          </div>

          <PulseEChartsPanel
            title="Merchandise Exports, Imports & CAD (% of GDP)"
            subtitle="Annual goods trade flows alongside Current Account Deficit cushioned by services exports."
            sourceMeta="Ministry of Commerce · RBI"
            updatedAt="FY 2025–26"
            freshnessLabel="Latest Official Release"
            exportSlug="external-trade"
            ariaLabel="Bar and line chart showing merchandise exports, imports in USD billion, and current account deficit percentage of GDP"
            option={tradeOption}
            heightClass="h-[310px]"
          />
        </div>
      )}

      {/* Quiet inline source & delay disclaimer */}
      <p className="pt-4 border-t border-slate-200 dark:border-slate-800 text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
        Disclaimer: Capital market, FX, and commodity quotes are retrieved via server-side public market feeds and may be delayed by 15 minutes or display verified cached snapshots when upstream providers are rate-limited. Macroeconomic, GST, CapEx, banking, and trade figures reflect official Government of Bharat, MoSPI, NPCI, Ministry of Finance, and RBI publications; 2027–2047 points represent Union Budget BE or Viksit Bharat roadmap projections.
      </p>
    </section>
  );
}
