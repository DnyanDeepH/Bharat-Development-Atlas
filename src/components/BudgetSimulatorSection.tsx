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
import { RotateCcw } from 'lucide-react';
import {
  BUDGET_SIM_CONSTANTS,
  BUDGET_SIM_PRESETS,
  BUDGET_SIM_SECTORS,
} from '../data/interactiveModulesData';
import { useTheme } from '../context/ThemeContext';

const EASE_OUT = [0.16, 1, 0.3, 1] as const;
const PRESET_SPRING = { type: 'spring' as const, stiffness: 430, damping: 34 };

function buildDefaultAllocations(): Record<string, number> {
  const map: Record<string, number> = {};
  for (const s of BUDGET_SIM_SECTORS) {
    map[s.id] = s.baselineLakhCr;
  }
  return map;
}

export default function BudgetSimulatorSection() {
  const { isDark } = useTheme();
  const [allocations, setAllocations] = useState<Record<string, number>>(
    buildDefaultAllocations
  );
  const [revenueShift, setRevenueShift] = useState<number>(0);
  const [activePresetId, setActivePresetId] = useState<string>('official');
  const [scenarioTransitionKey, setScenarioTransitionKey] = useState<number>(0);

  const applyPreset = (presetId: string) => {
    const preset = BUDGET_SIM_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setAllocations({ ...preset.allocations });
    setRevenueShift(preset.revenueShiftLakhCr);
    setActivePresetId(presetId);
    setScenarioTransitionKey((prev) => prev + 1);
  };

  const handleSliderChange = (sectorId: string, val: number) => {
    setActivePresetId('custom');
    setAllocations((prev) => ({ ...prev, [sectorId]: val }));
  };

  const sim = useMemo(() => {
    const portfolioSpend = BUDGET_SIM_SECTORS.reduce(
      (sum, s) => sum + (allocations[s.id] ?? s.baselineLakhCr),
      0
    );
    const totalExpenditure = Number(
      (BUDGET_SIM_CONSTANTS.fixedNonDiscretionaryLakhCr + portfolioSpend).toFixed(
        2
      )
    );
    const totalReceipts = Number(
      (BUDGET_SIM_CONSTANTS.baselineReceiptsLakhCr + revenueShift).toFixed(2)
    );
    const fiscalDeficitLakhCr = Number(
      Math.max(0, totalExpenditure - totalReceipts).toFixed(2)
    );
    const fiscalDeficitPct = Number(
      (
        (fiscalDeficitLakhCr / BUDGET_SIM_CONSTANTS.nominalGdpLakhCr) *
        100
      ).toFixed(2)
    );
    const baselineDeficitLakhCr = Number(
      (
        BUDGET_SIM_CONSTANTS.fixedNonDiscretionaryLakhCr +
        BUDGET_SIM_SECTORS.reduce((a, b) => a + b.baselineLakhCr, 0) -
        BUDGET_SIM_CONSTANTS.baselineReceiptsLakhCr
      ).toFixed(2)
    );
    const borrowingDelta = Number(
      (fiscalDeficitLakhCr - baselineDeficitLakhCr).toFixed(2)
    );

    const portfolioCapex = BUDGET_SIM_SECTORS.reduce(
      (sum, s) => sum + (allocations[s.id] ?? s.baselineLakhCr) * s.capexRatio,
      0
    );
    const totalCapex = Number(
      (BUDGET_SIM_CONSTANTS.fixedCapexBaseLakhCr + portfolioCapex).toFixed(2)
    );
    const capexSharePct = Number(
      ((totalCapex / totalExpenditure) * 100).toFixed(1)
    );
    const capexGdpPct = Number(
      ((totalCapex / BUDGET_SIM_CONSTANTS.nominalGdpLakhCr) * 100).toFixed(2)
    );

    // Explicit semantic status (never color alone)
    let fiscalStatusLabel = 'On Consolidation Track';
    let fiscalStatusClass = 'text-[#1E3A8A] dark:text-[#60A5FA]';
    if (fiscalDeficitPct <= 3.5) {
      fiscalStatusLabel = 'FRBM Disciplined (<3.5%)';
      fiscalStatusClass = 'text-emerald-700 dark:text-emerald-400';
    } else if (fiscalDeficitPct > 4.6 && fiscalDeficitPct <= 5.5) {
      fiscalStatusLabel = 'Elevated Borrowing';
      fiscalStatusClass = 'text-amber-700 dark:text-amber-400';
    } else if (fiscalDeficitPct > 5.5) {
      fiscalStatusLabel = 'High Fiscal Stress';
      fiscalStatusClass = 'text-rose-700 dark:text-rose-400';
    }

    // Dynamic plain-language trade-off commentary
    const notes: string[] = [];
    if (borrowingDelta > 0.5) {
      notes.push(
        `Your plan adds ₹${borrowingDelta.toFixed(2)} Lakh Cr in extra market borrowing, which raises future interest servicing costs and can tighten bond yields.`
      );
    } else if (borrowingDelta < -0.5) {
      notes.push(
        `Your plan reduces annual borrowing by ₹${Math.abs(borrowingDelta).toFixed(2)} Lakh Cr compared to FY27 BE, lowering Bharat’s debt-to-GDP trajectory faster.`
      );
    } else {
      notes.push(
        'Your borrowing stays closely aligned with the official FY 2026–27 fiscal consolidation glide path (4.3% of GDP).'
      );
    }

    if (capexGdpPct >= 3.3) {
      notes.push(
        `Strong capital asset creation (${capexGdpPct}% of GDP) boosts multi-year logistics and GDP multipliers.`
      );
    } else if (capexGdpPct < 2.6) {
      notes.push(
        `Lower capital outlay (${capexGdpPct}% of GDP) slows highway, rail, and industrial asset creation.`
      );
    }

    if ((allocations.health ?? 1.06) + (allocations.education ?? 1.39) >= 3.8) {
      notes.push(
        'Expanded central health and education funding strengthens long-term workforce productivity and reduces out-of-pocket medical burden.'
      );
    }

    if ((allocations.subsidies ?? 4.1) < 3.0) {
      notes.push(
        'Sharp subsidy cuts save revenue expenditure quickly, but require tighter targeting to protect vulnerable rural and low-income households.'
      );
    }

    return {
      totalExpenditure,
      totalReceipts,
      fiscalDeficitLakhCr,
      fiscalDeficitPct,
      borrowingDelta,
      totalCapex,
      capexSharePct,
      capexGdpPct,
      fiscalStatusLabel,
      fiscalStatusClass,
      notes,
    };
  }, [allocations, revenueShift]);

  const chartData = useMemo(() => {
    return BUDGET_SIM_SECTORS.map((s) => ({
      sector: s.shortLabel,
      official: s.baselineLakhCr,
      yours: Number((allocations[s.id] ?? s.baselineLakhCr).toFixed(2)),
    }));
  }, [allocations]);

  // Thermometer bar ratio (scaled 0% to 8% GDP) for GPU scaleX
  const deficitScaleX = Math.min(1, Math.max(0.04, sim.fiscalDeficitPct / 8));

  return (
    <section
      id="budget-simulator"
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
            Interactive Public Finance Sandbox · Baseline:{' '}
            {BUDGET_SIM_CONSTANTS.fiscalYear} (₹53.47L Cr Spend · ₹394.2L Cr
            GDP)
          </div>
          <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-slate-950 dark:text-slate-50 tracking-tight">
            Design Your Own Union Budget
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            Step into the Finance Minister’s seat. Adjust ministry spending
            sliders and revenue efficiency to experience real-world fiscal
            trade-offs between Defence, Infrastructure CapEx, Health, Education,
            Agriculture, Subsidies, and Bharat’s Fiscal Deficit %.
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => applyPreset('official')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 hover:border-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap self-start lg:self-auto cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset to Official FY27 BE</span>
        </motion.button>
      </motion.div>

      {/* Strategy Presets with sliding active highlight */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.05, ease: EASE_OUT }}
        className="mt-5 flex flex-wrap items-center gap-2"
      >
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Budget scenarios:
        </span>
        {BUDGET_SIM_PRESETS.map((preset) => {
          const isSelected = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              title={preset.description}
              className={`relative px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                isSelected
                  ? 'text-white border-[#1E3A8A] dark:border-[#2563EB]'
                  : 'bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#1E3A8A]'
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="budget-sim-preset-active"
                  transition={PRESET_SPRING}
                  className="absolute inset-0 bg-[#1E3A8A] dark:bg-[#2563EB] rounded-[7px]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{preset.label}</span>
            </button>
          );
        })}
      </motion.div>

      {/* Live Fiscal Impact KPI Strip with Staggered Entry */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.06, ease: EASE_OUT }}
          className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Simulated Fiscal Deficit
          </div>
          <div
            className={`mt-1 font-mono text-2xl font-bold tabular-nums transition-colors duration-200 ${sim.fiscalStatusClass}`}
          >
            {sim.fiscalDeficitPct.toFixed(2)}% of GDP
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={sim.fiscalStatusLabel}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EASE_OUT }}
              className={`mt-0.5 text-xs font-semibold ${sim.fiscalStatusClass}`}
            >
              {sim.fiscalStatusLabel}
            </motion.div>
          </AnimatePresence>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.11, ease: EASE_OUT }}
          className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Total Union Expenditure
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-950 dark:text-slate-50 tabular-nums">
            ₹{sim.totalExpenditure.toFixed(2)}L Cr
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Baseline FY27 BE: ₹53.47L Cr
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.16, ease: EASE_OUT }}
          className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Annual Borrowing Required
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-950 dark:text-slate-50 tabular-nums">
            ₹{sim.fiscalDeficitLakhCr.toFixed(2)}L Cr
          </div>
          <div
            className={`mt-0.5 text-xs font-mono font-semibold tabular-nums transition-colors duration-200 ${
              sim.borrowingDelta > 0
                ? 'text-amber-700 dark:text-amber-400'
                : sim.borrowingDelta < 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {sim.borrowingDelta > 0
              ? `+₹${sim.borrowingDelta.toFixed(2)}L Cr vs BE`
              : sim.borrowingDelta < 0
                ? `-₹${Math.abs(sim.borrowingDelta).toFixed(2)}L Cr vs BE`
                : 'Matches FY27 BE'}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.21, ease: EASE_OUT }}
          className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Capital Expenditure (CapEx)
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
            ₹{sim.totalCapex.toFixed(2)}L Cr
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {sim.capexSharePct}% of budget · {sim.capexGdpPct}% GDP
          </div>
        </motion.div>
      </div>

      {/* Main 2-Column Interactive Workspace */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Ministry Sliders & Revenue Lever (6 cols) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.14, ease: EASE_OUT }}
          className="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-base font-semibold text-slate-950 dark:text-slate-50">
                Ministry Allocation Sliders (₹ Lakh Crore)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Fixed non-discretionary base (Debt Interest, State Devolution &
                Pensions): ₹27.06L Cr
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {BUDGET_SIM_SECTORS.map((sector) => {
              const val = allocations[sector.id] ?? sector.baselineLakhCr;
              const diff = Number((val - sector.baselineLakhCr).toFixed(2));
              return (
                <div
                  key={sector.id}
                  className="pb-3.5 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor={`sim-${sector.id}`}
                      className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {sector.label}
                    </label>
                    <div className="flex items-baseline gap-2 shrink-0 font-mono tabular-nums">
                      <span className="text-sm font-bold text-[#1E3A8A] dark:text-[#60A5FA]">
                        ₹{val.toFixed(2)}L Cr
                      </span>
                      <AnimatePresence initial={false}>
                        {diff !== 0 && (
                          <motion.span
                            key={diff > 0 ? 'pos' : 'neg'}
                            initial={{ opacity: 0, y: 3 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -3 }}
                            transition={{ duration: 0.15 }}
                            className={`text-[11px] font-semibold ${
                              diff > 0
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            ({diff > 0 ? '+' : ''}
                            {diff.toFixed(2)})
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  <input
                    id={`sim-${sector.id}`}
                    type="range"
                    min={sector.minLakhCr}
                    max={sector.maxLakhCr}
                    step={0.05}
                    value={val}
                    onChange={(e) =>
                      handleSliderChange(sector.id, Number(e.target.value))
                    }
                    className="mt-2 w-full accent-[#1E3A8A] dark:accent-[#3B82F6] cursor-pointer"
                  />
                  <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">{sector.tradeoffNote}</span>
                    <span className="font-mono shrink-0">
                      BE: ₹{sector.baselineLakhCr}L Cr
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Optional Revenue Side Lever */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="sim-revenue-lever"
                className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Tax Buoyancy & Disinvestment Receipts Lever
              </label>
              <span className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                ₹{sim.totalReceipts.toFixed(2)}L Cr (
                {revenueShift >= 0 ? '+' : ''}
                {revenueShift.toFixed(1)})
              </span>
            </div>
            <input
              id="sim-revenue-lever"
              type="range"
              min={-1.5}
              max={2.5}
              step={0.1}
              value={revenueShift}
              onChange={(e) => {
                setActivePresetId('custom');
                setRevenueShift(Number(e.target.value));
              }}
              className="mt-2 w-full accent-emerald-600 dark:accent-emerald-500 cursor-pointer"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Tax Cuts (−₹1.5L Cr)</span>
              <span>Baseline ₹36.52L Cr</span>
              <span>Higher Tax/Asset Sales (+₹2.5L Cr)</span>
            </div>
          </div>
        </motion.div>

        {/* Right: Deficit Gauge, Visual Comparison Chart & Trade-off Verdict (6 cols) */}
        <div className="lg:col-span-6 space-y-6">
          {/* Fiscal Deficit Benchmark Thermometer */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.18, ease: EASE_OUT }}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-950 dark:text-slate-50">
                Fiscal Deficit Benchmark vs. FRBM Act Target
              </h3>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                0% — 8% GDP scale
              </span>
            </div>

            <div className="mt-4 relative h-4 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: deficitScaleX }}
                transition={{
                  type: 'spring',
                  stiffness: 240,
                  damping: 28,
                }}
                style={{ transformOrigin: 'left center' }}
                className={`h-full w-full rounded-full transition-colors duration-200 ${
                  sim.fiscalDeficitPct <= 3.5
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : sim.fiscalDeficitPct <= 4.6
                      ? 'bg-[#1E3A8A] dark:bg-[#3B82F6]'
                      : sim.fiscalDeficitPct <= 5.5
                        ? 'bg-amber-600 dark:bg-amber-500'
                        : 'bg-rose-600 dark:bg-rose-500'
                }`}
              />
              {/* 3.0% FRBM marker */}
              <motion.div
                initial={{ opacity: 0, scaleY: 0 }}
                animate={{ opacity: 1, scaleY: 1 }}
                transition={{ duration: 0.3, delay: 0.26, ease: EASE_OUT }}
                title="FRBM Statutory Target: 3.0% of GDP"
                className="absolute top-0 bottom-0 w-0.5 bg-emerald-900 dark:bg-emerald-300"
                style={{ left: `${(3.0 / 8) * 100}%` }}
              />
              {/* 4.3% Official FY27 BE marker */}
              <motion.div
                initial={{ opacity: 0, scaleY: 0 }}
                animate={{ opacity: 1, scaleY: 1 }}
                transition={{ duration: 0.3, delay: 0.32, ease: EASE_OUT }}
                title="Official FY 2026–27 BE: 4.3% of GDP"
                className="absolute top-0 bottom-0 w-0.5 bg-slate-950 dark:bg-white"
                style={{ left: `${(4.3 / 8) * 100}%` }}
              />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400 font-mono">
              <span>FRBM Target: 3.0%</span>
              <span>Official FY27 BE: 4.30%</span>
              <span>Your Budget: {sim.fiscalDeficitPct.toFixed(2)}%</span>
            </div>
          </motion.div>

          {/* Official vs. Custom Allocation Bar Chart */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.24, ease: EASE_OUT }}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6"
          >
            <div className="mb-3">
              <h3 className="text-base font-semibold text-slate-950 dark:text-slate-50">
                Official FY27 BE vs. Your Simulated Allocations
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Values in ₹ Lakh Crore across the 7 adjustable policy sectors
              </p>
            </div>
            <div className="w-full h-[270px]">
              <motion.div
                key={scenarioTransitionKey}
                initial={{ opacity: 0.55, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: EASE_OUT }}
                className="w-full h-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 12 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isDark ? '#1E293B' : '#E2E8F0'}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="sector"
                      tick={{
                        fill: isDark ? '#94A3B8' : '#334155',
                        fontSize: 11,
                      }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{
                        fill: isDark ? '#94A3B8' : '#475569',
                        fontSize: 11,
                      }}
                      tickLine={false}
                      axisLine={false}
                      width={40}
                    />
                    <Tooltip
                      formatter={(val) => [`₹${val}L Cr`]}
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
                      dataKey="official"
                      name="Official FY27 BE"
                      fill={isDark ? '#475569' : '#94A3B8'}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={22}
                      isAnimationActive={true}
                      animationDuration={460}
                      animationEasing="ease-out"
                    />
                    <Bar
                      dataKey="yours"
                      name="Your Budget"
                      fill={isDark ? '#3B82F6' : '#1E3A8A'}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={22}
                      isAnimationActive={true}
                      animationDuration={480}
                      animationEasing="ease-out"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </motion.div>
            </div>
          </motion.div>

          {/* Real-Time Policy Trade-Off Analysis */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.3, ease: EASE_OUT }}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6"
          >
            <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-50">
              Live Economic & Fiscal Trade-Off Assessment
            </h3>
            <ul className="mt-3 space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-4">
              <AnimatePresence initial={false} mode="popLayout">
                {sim.notes.map((note) => (
                  <motion.li
                    key={note}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                  >
                    {note}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
