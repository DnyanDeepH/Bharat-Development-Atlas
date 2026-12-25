import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import {
  BANKING_RATES_CURRENT,
  GST_COLLECTION_SERIES,
  MACRO_ERA_SERIES,
  formatQuoteValue,
  type PulseQuote,
} from '../services/financialDataService';

interface TickerItem {
  id: string;
  label: string;
  value: string;
  deltaText: string;
  isPositive: boolean;
}

interface PulseTickerBarProps {
  quotes: Record<string, PulseQuote>;
  feedMode: 'live' | 'partial' | 'cached';
}

export default function PulseTickerBar({ quotes, feedMode }: PulseTickerBarProps) {
  const sensex = quotes.sensex;
  const nifty = quotes.nifty50;
  const usdinr = quotes.usdinr;

  const latestMacro = MACRO_ERA_SERIES.filter((d) => !d.isProjection).slice(-1)[0];
  const latestGst = GST_COLLECTION_SERIES.filter((d) => !d.isProjection).slice(-1)[0];

  const items: TickerItem[] = [
    {
      id: 'sensex',
      label: 'BSE Sensex',
      value: sensex ? formatQuoteValue(sensex) : '81,748.90',
      deltaText: sensex
        ? `${sensex.changePct >= 0 ? '+' : ''}${sensex.changePct.toFixed(2)}%`
        : '+0.58%',
      isPositive: sensex ? sensex.changePct >= 0 : true,
    },
    {
      id: 'nifty50',
      label: 'NIFTY 50',
      value: nifty ? formatQuoteValue(nifty) : '24,865.40',
      deltaText: nifty
        ? `${nifty.changePct >= 0 ? '+' : ''}${nifty.changePct.toFixed(2)}%`
        : '+0.58%',
      isPositive: nifty ? nifty.changePct >= 0 : true,
    },
    {
      id: 'usdinr',
      label: 'USD / INR',
      value: usdinr ? formatQuoteValue(usdinr) : '₹85.42',
      deltaText: usdinr
        ? `${usdinr.changePct >= 0 ? '+' : ''}${usdinr.changePct.toFixed(2)}%`
        : '+0.09%',
      isPositive: usdinr ? usdinr.changePct <= 0 : false, // Stronger rupee = positive
    },
    {
      id: 'repo',
      label: 'RBI Repo Rate',
      value: BANKING_RATES_CURRENT.repoRate,
      deltaText: BANKING_RATES_CURRENT.repoDelta,
      isPositive: false,
    },
    {
      id: 'forex',
      label: 'Forex Reserves',
      value: `$${latestMacro.forexBn.toFixed(1)}B`,
      deltaText: '+7.7% YoY',
      isPositive: true,
    },
    {
      id: 'gst',
      label: 'GST Collection',
      value: `₹${(latestGst.collectionCr / 100000).toFixed(2)}L Cr`,
      deltaText: `+${latestGst.yoyPct.toFixed(1)}% YoY`,
      isPositive: true,
    },
  ];

  const renderSequence = (suffix: string) => (
    <div key={suffix} className="flex items-center shrink-0" aria-hidden={suffix === 'dup'}>
      {items.map((item) => (
        <div
          key={`${item.id}-${suffix}`}
          className="inline-flex items-center gap-2 px-5 py-2 border-r border-slate-200 dark:border-slate-800 whitespace-nowrap"
        >
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {item.label}
          </span>
          <span className="font-mono text-xs font-semibold text-slate-950 dark:text-slate-50 tabular-nums">
            {item.value}
          </span>
          <span
            className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold tabular-nums ${
              item.isPositive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {item.isPositive ? (
              <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDownRight className="w-3 h-3 shrink-0" aria-hidden="true" />
            )}
            <span>{item.deltaText}</span>
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <div
      role="region"
      aria-label="Live financial market and macro ticker tape"
      className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex items-center"
    >
      <div className="shrink-0 px-3.5 py-2 border-r border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#162033] text-[11px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
        {feedMode === 'live'
          ? 'Live Pulse'
          : feedMode === 'partial'
            ? 'Partial Live'
            : 'Snapshot'}
      </div>

      <div className="pulse-marquee-wrapper relative flex-1 min-w-0 overflow-hidden">
        <div className="animate-pulse-marquee">
          {renderSequence('primary')}
          {renderSequence('dup')}
        </div>
      </div>
    </div>
  );
}
