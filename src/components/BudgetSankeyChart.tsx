import { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { Check, Download } from 'lucide-react';
import type { BudgetYearData } from '../data/extendedModulesData';
import { useTheme } from '../context/ThemeContext';
import { downloadDataUrl } from '../utils/downloadSnapshot';

interface BudgetSankeyChartProps {
  budget: BudgetYearData;
  selectedLabel?: string;
  onSelectSlice?: (flow: 'comesFrom' | 'goesTo', label: string) => void;
}

const HUB_NAME = 'Union Budget Pool';

function shortLabel(text: string): string {
  return text
    .replace(' (incl. STT)', '')
    .replace('Non-Debt Capital Receipts', 'Non-Debt Capital')
    .replace('Centrally Sponsored Schemes', 'Sponsored Schemes')
    .replace('Finance Commission Transfers', 'Fin. Comm. Grants')
    .replace('States’ Share of Taxes', 'States’ Tax Share')
    .replace('Borrowings & Liabilities', 'Borrowings')
    .replace('GST & Indirect Taxes', 'GST & Indirect')
    .replace('Union Excise Duties', 'Union Excise')
    .replace('Central Sector Schemes', 'Central Schemes');
}

export default function BudgetSankeyChart({
  budget,
  selectedLabel,
  onSelectSlice,
}: BudgetSankeyChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const onSelectRef = useRef(onSelectSlice);
  onSelectRef.current = onSelectSlice;

  const { isDark } = useTheme();
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSavePng = () => {
    const chart = chartRef.current;
    if (!chart) return;
    const dataUrl = chart.getDataURL({
      type: 'png',
      pixelRatio: 2,
      backgroundColor: isDark ? '#162033' : '#F8FAFC',
    });
    const slug = budget.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadDataUrl(dataUrl, `bharat-budget-sankey-${slug}.png`);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chartRef.current = chart;

    const handleResize = () => {
      chart.resize();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(el);

    chart.on('click', (params: { dataType?: string; name?: string }) => {
      if (params.dataType !== 'node' || !params.name) return;
      const raw = params.name;
      if (raw === HUB_NAME) return;
      if (raw.startsWith('IN:')) {
        onSelectRef.current?.('comesFrom', raw.slice(3));
      } else if (raw.startsWith('OUT:')) {
        onSelectRef.current?.('goesTo', raw.slice(4));
      }
    });

    return () => {
      ro.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    const totalLakhCr = budget.totalExpenditureLakhCr;
    const isNarrow = (containerRef.current?.clientWidth ?? 800) < 620;

    const nodes: Array<{
      name: string;
      depth: number;
      itemStyle: { color: string; borderColor?: string; borderWidth?: number };
    }> = [];

    const links: Array<{
      source: string;
      target: string;
      value: number;
      lineStyle: { color: string; opacity: number };
    }> = [];

    // Left column: Revenue Sources
    for (const src of budget.rupeeComesFrom) {
      const nodeColor =
        isDark && src.color === '#1E3A8A' ? '#3B82F6' : src.color;
      const isSelected = selectedLabel === src.label;
      nodes.push({
        name: `IN:${src.label}`,
        depth: 0,
        itemStyle: {
          color: nodeColor,
          borderColor: isSelected ? (isDark ? '#F8FAFC' : '#0F172A') : undefined,
          borderWidth: isSelected ? 2 : 0,
        },
      });
      links.push({
        source: `IN:${src.label}`,
        target: HUB_NAME,
        value: src.paise,
        lineStyle: {
          color: nodeColor,
          opacity: isSelected ? 0.65 : isDark ? 0.34 : 0.3,
        },
      });
    }

    // Center hub: Total Consolidated Fund Pool
    nodes.push({
      name: HUB_NAME,
      depth: 1,
      itemStyle: {
        color: isDark ? '#60A5FA' : '#1E3A8A',
      },
    });

    // Right column: Expenditure Allocations
    for (const dst of budget.rupeeGoesTo) {
      const nodeColor =
        isDark && dst.color === '#1E3A8A' ? '#3B82F6' : dst.color;
      const isSelected = selectedLabel === dst.label;
      nodes.push({
        name: `OUT:${dst.label}`,
        depth: 2,
        itemStyle: {
          color: nodeColor,
          borderColor: isSelected ? (isDark ? '#F8FAFC' : '#0F172A') : undefined,
          borderWidth: isSelected ? 2 : 0,
        },
      });
      links.push({
        source: HUB_NAME,
        target: `OUT:${dst.label}`,
        value: dst.paise,
        lineStyle: {
          color: nodeColor,
          opacity: isSelected ? 0.65 : isDark ? 0.34 : 0.3,
        },
      });
    }

    const labelColor = isDark ? '#E2E8F0' : '#1E293B';
    const subText = isDark ? '#94A3B8' : '#475569';

    chart.setOption(
      {
        animationDuration: 650,
        animationEasing: 'cubicOut',
        tooltip: {
          trigger: 'item',
          triggerOn: 'mousemove',
          backgroundColor: '#0F172A',
          borderColor: '#334155',
          borderWidth: 1,
          textStyle: {
            color: '#F8FAFC',
            fontSize: 12,
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          },
          formatter: (params: {
            dataType?: string;
            name?: string;
            value?: number;
            data?: { source?: string; target?: string; value?: number };
          }) => {
            if (params.dataType === 'edge' && params.data) {
              const p = Number(params.data.value ?? 0);
              const lakhCr = ((p / 100) * totalLakhCr).toFixed(2);
              const from = (params.data.source ?? '').replace(/^(IN|OUT):/, '');
              const to = (params.data.target ?? '').replace(/^(IN|OUT):/, '');
              return `<div style="font-weight:600;margin-bottom:4px">${from} → ${to}</div>
                <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:#93C5FD">
                  ${p} paise per ₹1 (${p}%) · ~₹${lakhCr} Lakh Cr
                </div>`;
            }
            const rawName = (params.name ?? '').replace(/^(IN|OUT):/, '');
            if (rawName === HUB_NAME) {
              return `<div style="font-weight:600;margin-bottom:3px">${budget.label}</div>
                <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:#93C5FD">
                  Total Outlay: ₹${totalLakhCr.toFixed(2)} Lakh Cr (100p)
                </div>`;
            }
            const p = Number(params.value ?? 0);
            const lakhCr = ((p / 100) * totalLakhCr).toFixed(2);
            const direction = (params.name ?? '').startsWith('IN:')
              ? 'Revenue Source'
              : 'Spending Allocation';
            return `<div style="font-size:10px;color:#94A3B8;margin-bottom:2px">${direction}</div>
              <div style="font-weight:600;margin-bottom:3px">${rawName}</div>
              <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:#93C5FD">
                ${p} paise per ₹1 (${p}%) · ~₹${lakhCr} Lakh Cr
              </div>`;
          },
        },
        series: [
          {
            type: 'sankey',
            left: isNarrow ? 6 : 12,
            right: isNarrow ? 6 : 12,
            top: 14,
            bottom: 14,
            nodeWidth: isNarrow ? 10 : 14,
            nodeGap: isNarrow ? 8 : 11,
            draggable: false,
            layoutIterations: 32,
            emphasis: {
              focus: 'adjacency',
            },
            lineStyle: {
              curveness: 0.48,
            },
            label: {
              color: labelColor,
              fontSize: isNarrow ? 10 : 11,
              fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
              formatter: (params: { name?: string; value?: number }) => {
                const raw = params.name ?? '';
                if (raw === HUB_NAME) {
                  return isNarrow
                    ? `₹${totalLakhCr.toFixed(1)}L Cr`
                    : `Union Budget\n₹${totalLakhCr.toFixed(2)}L Cr`;
                }
                const clean = shortLabel(raw.replace(/^(IN|OUT):/, ''));
                const p = Number(params.value ?? 0);
                return isNarrow ? `${clean} (${p}p)` : `${clean}  {val|${p}p}`;
              },
              rich: {
                val: {
                  color: subText,
                  fontFamily: '"IBM Plex Mono", monospace',
                  fontSize: 10,
                  fontWeight: 600,
                },
              },
            },
            data: nodes,
            links,
          },
        ],
      },
      true
    );
  }, [budget, isDark, selectedLabel]);

  return (
    <div className="relative">
      <div className="flex justify-end mb-1">
        <button
          type="button"
          onClick={handleSavePng}
          aria-label="Save budget Sankey flow as PNG"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
            savedNotice
              ? 'bg-emerald-600 border-emerald-600 text-white'
              : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500'
          }`}
        >
          {savedNotice ? (
            <>
              <Check className="w-3 h-3" aria-hidden="true" />
              <span>Saved PNG</span>
            </>
          ) : (
            <>
              <Download className="w-3 h-3" aria-hidden="true" />
              <span>Save PNG</span>
            </>
          )}
        </button>
      </div>
      <div
        ref={containerRef}
        role="img"
        aria-label={`Interactive Sankey flow diagram of Bharat's ${budget.label} showing revenue sources flowing into the Union Budget pool and out to expenditure categories.`}
        className="w-full h-[360px] sm:h-[420px] lg:h-[450px]"
      />
    </div>
  );
}
