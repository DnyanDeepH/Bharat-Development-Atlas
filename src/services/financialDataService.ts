export type PulseRange = '1D' | '1W' | '1M' | '1Y';
export type PulseHorizon = '2014-2026' | '5Y' | '1Y' | 'future';
export type PulseCategory =
  | 'all'
  | 'markets'
  | 'macro'
  | 'taxation'
  | 'banking'
  | 'trade';

export type FeedFreshness = 'live' | 'official' | 'cached';

export interface SparkPoint {
  label: string;
  value: number;
}

export interface PulseQuote {
  id: string;
  symbol: string;
  name: string;
  group: 'market' | 'fx' | 'commodity';
  unitPrefix?: string;
  unitSuffix?: string;
  decimals: number;
  value: number;
  change: number;
  changePct: number;
  source: string;
  freshness: FeedFreshness;
  updatedAt: string;
  note: string;
  sparkline: SparkPoint[];
}

export interface PulseSnapshotResponse {
  range: PulseRange;
  fetchedAt: string;
  feedMode: 'live' | 'partial' | 'cached';
  cached: boolean;
  providersActive: string[];
  quotes: Record<string, PulseQuote>;
}

export interface MacroEraPoint {
  period: string;
  realGdpPct: number;
  nominalUsdT: number;
  nominalInrLakhCr: number;
  fiscalDeficitPct: number;
  cpiPct: number;
  wpiPct: number;
  forexBn: number;
  isProjection?: boolean;
  eventNote?: string;
}

export interface GstTrendPoint {
  period: string;
  collectionCr: number;
  yoyPct: number;
  isProjection?: boolean;
  eventNote?: string;
}

export interface CapexPoint {
  period: string;
  budgetEstLakhCr: number;
  actualLakhCr: number;
  utilizationPct: number;
  isProjection?: boolean;
  eventNote?: string;
}

export interface DirectTaxSummary {
  fiscalYear: string;
  targetLakhCr: number;
  ytdNetLakhCr: number;
  progressPct: number;
  yoyGrowthPct: number;
  corporateSharePct: number;
  personalSharePct: number;
  source: string;
  updatedAt: string;
}

export interface UpiTrendPoint {
  period: string;
  volumeBn: number;
  valueLakhCr: number;
  yoyPct: number;
  isProjection?: boolean;
  eventNote?: string;
}

export interface PolicyRatePoint {
  period: string;
  repoPct: number;
  gsec10yPct: number;
  crrPct: number;
  eventNote?: string;
  isProjection?: boolean;
}

export interface TradeTrendPoint {
  period: string;
  exportsBn: number;
  importsBn: number;
  balanceBn: number;
  cadPctGdp: number;
  isProjection?: boolean;
  eventNote?: string;
}

// -----------------------------------------------------------------------------
// Verified Baseline Quotes (used for instant paint & partial/full fallback)
// -----------------------------------------------------------------------------
interface BaselineQuoteSeed {
  id: string;
  symbol: string;
  name: string;
  group: 'market' | 'fx' | 'commodity';
  unitPrefix?: string;
  unitSuffix?: string;
  decimals: number;
  baseValue: number;
  source: string;
  note: string;
  deltas: Record<PulseRange, { change: number; changePct: number; shape: number[] }>;
}

const RANGE_LABELS: Record<PulseRange, string[]> = {
  '1D': ['09:15', '10:00', '10:45', '11:30', '12:15', '13:00', '13:45', '14:30', '15:15', '15:30'],
  '1W': ['Mon AM', 'Mon PM', 'Tue AM', 'Tue PM', 'Wed AM', 'Wed PM', 'Thu AM', 'Thu PM', 'Fri AM', 'Fri PM'],
  '1M': ['W1 Mon', 'W1 Thu', 'W2 Mon', 'W2 Thu', 'W3 Mon', 'W3 Thu', 'W4 Mon', 'W4 Wed', 'W4 Fri', 'Today'],
  '1Y': ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Aug', 'Sep', 'Nov', 'Dec'],
};

const BASELINE_QUOTE_SEEDS: BaselineQuoteSeed[] = [
  {
    id: 'nifty50',
    symbol: 'NIFTY 50',
    name: 'NIFTY 50 Index',
    group: 'market',
    decimals: 2,
    baseValue: 24865.4,
    source: 'NSE India',
    note: 'Benchmark 50-stock equity index (free-float weighted)',
    deltas: {
      '1D': { change: 142.8, changePct: 0.58, shape: [24722, 24758, 24740, 24788, 24810, 24795, 24822, 24844, 24852, 24865] },
      '1W': { change: 384.2, changePct: 1.57, shape: [24481, 24530, 24495, 24610, 24665, 24640, 24720, 24795, 24818, 24865] },
      '1M': { change: 690.5, changePct: 2.86, shape: [24175, 24280, 24190, 24365, 24420, 24585, 24510, 24695, 24780, 24865] },
      '1Y': { change: 2945.1, changePct: 13.44, shape: [21920, 22240, 22580, 22910, 23380, 24010, 24480, 24980, 24390, 24865] },
    },
  },
  {
    id: 'sensex',
    symbol: 'SENSEX',
    name: 'BSE Sensex',
    group: 'market',
    decimals: 2,
    baseValue: 81748.9,
    source: 'BSE India',
    note: '30-company flagship barometer of Indian blue-chip equities',
    deltas: {
      '1D': { change: 468.3, changePct: 0.58, shape: [81280, 81395, 81340, 81490, 81560, 81510, 81615, 81670, 81715, 81749] },
      '1W': { change: 1218.4, changePct: 1.51, shape: [80530, 80710, 80605, 80945, 81120, 81040, 81310, 81520, 81635, 81749] },
      '1M': { change: 2145.6, changePct: 2.7, shape: [79603, 79920, 79785, 80210, 80455, 80910, 80680, 81210, 81495, 81749] },
      '1Y': { change: 9630.2, changePct: 13.35, shape: [72119, 73150, 74200, 75180, 76710, 78940, 80450, 82120, 80180, 81749] },
    },
  },
  {
    id: 'niftybank',
    symbol: 'BANKNIFTY',
    name: 'NIFTY Bank',
    group: 'market',
    decimals: 2,
    baseValue: 53420.15,
    source: 'NSE India',
    note: 'Tracks Bharat’s 12 largest liquid banking stocks',
    deltas: {
      '1D': { change: -118.45, changePct: -0.22, shape: [53538, 53580, 53510, 53465, 53490, 53420, 53385, 53445, 53405, 53420] },
      '1W': { change: 542.6, changePct: 1.03, shape: [52878, 52990, 53120, 53040, 53280, 53195, 53390, 53540, 53480, 53420] },
      '1M': { change: 1185.3, changePct: 2.27, shape: [52235, 52480, 52320, 52710, 52940, 53180, 52980, 53310, 53525, 53420] },
      '1Y': { change: 5492.4, changePct: 11.46, shape: [47928, 48310, 48950, 49680, 50420, 51920, 52180, 53140, 52380, 53420] },
    },
  },
  {
    id: 'indiavix',
    symbol: 'INDIA VIX',
    name: 'India VIX',
    group: 'market',
    decimals: 2,
    baseValue: 13.42,
    source: 'NSE India',
    note: 'Implied 30-day annualized equity market volatility (%)',
    deltas: {
      '1D': { change: -0.46, changePct: -3.31, shape: [13.88, 13.79, 13.92, 13.74, 13.68, 13.61, 13.55, 13.49, 13.45, 13.42] },
      '1W': { change: -0.94, changePct: -6.55, shape: [14.36, 14.21, 14.48, 14.12, 13.95, 14.08, 13.82, 13.65, 13.54, 13.42] },
      '1M': { change: -1.38, changePct: -9.32, shape: [14.8, 14.62, 15.1, 14.55, 14.3, 13.98, 14.15, 13.72, 13.58, 13.42] },
      '1Y': { change: -0.62, changePct: -4.42, shape: [14.04, 14.8, 13.5, 12.9, 19.6, 14.4, 15.1, 13.2, 14.6, 13.42] },
    },
  },
  {
    id: 'usdinr',
    symbol: 'USD / INR',
    name: 'INR per US Dollar',
    group: 'fx',
    unitPrefix: '₹',
    decimals: 2,
    baseValue: 85.42,
    source: 'RBI Ref / FX Spot',
    note: 'Key import-bill & IT services realization exchange rate',
    deltas: {
      '1D': { change: 0.08, changePct: 0.09, shape: [85.34, 85.36, 85.35, 85.39, 85.41, 85.38, 85.4, 85.43, 85.41, 85.42] },
      '1W': { change: 0.21, changePct: 0.25, shape: [85.21, 85.24, 85.28, 85.26, 85.31, 85.34, 85.37, 85.39, 85.41, 85.42] },
      '1M': { change: 0.54, changePct: 0.64, shape: [84.88, 84.92, 84.99, 85.08, 85.14, 85.19, 85.26, 85.31, 85.38, 85.42] },
      '1Y': { change: 2.18, changePct: 2.62, shape: [83.24, 83.35, 83.46, 83.52, 83.68, 83.85, 84.08, 84.36, 84.95, 85.42] },
    },
  },
  {
    id: 'eurinr',
    symbol: 'EUR / INR',
    name: 'INR per Euro',
    group: 'fx',
    unitPrefix: '₹',
    decimals: 2,
    baseValue: 89.64,
    source: 'ECB / FX Spot',
    note: 'Trade settlement cross rate with European Union',
    deltas: {
      '1D': { change: -0.14, changePct: -0.16, shape: [89.78, 89.75, 89.79, 89.72, 89.69, 89.71, 89.66, 89.68, 89.65, 89.64] },
      '1W': { change: -0.38, changePct: -0.42, shape: [90.02, 89.94, 89.98, 89.88, 89.84, 89.8, 89.76, 89.72, 89.69, 89.64] },
      '1M': { change: -0.82, changePct: -0.91, shape: [90.46, 90.35, 90.18, 90.22, 90.04, 89.95, 89.86, 89.79, 89.7, 89.64] },
      '1Y': { change: -1.46, changePct: -1.6, shape: [91.1, 90.65, 90.4, 89.9, 90.8, 91.2, 91.6, 90.9, 90.1, 89.64] },
    },
  },
  {
    id: 'gbpinr',
    symbol: 'GBP / INR',
    name: 'INR per Pound Sterling',
    group: 'fx',
    unitPrefix: '₹',
    decimals: 2,
    baseValue: 107.88,
    source: 'ECB / FX Spot',
    note: 'Services trade & remittance corridor FX rate',
    deltas: {
      '1D': { change: 0.19, changePct: 0.18, shape: [107.69, 107.72, 107.7, 107.76, 107.79, 107.81, 107.84, 107.82, 107.86, 107.88] },
      '1W': { change: 0.44, changePct: 0.41, shape: [107.44, 107.49, 107.55, 107.61, 107.66, 107.7, 107.75, 107.79, 107.84, 107.88] },
      '1M': { change: -0.62, changePct: -0.57, shape: [108.5, 108.42, 108.3, 108.18, 108.24, 108.05, 107.98, 107.92, 107.82, 107.88] },
      '1Y': { change: 2.34, changePct: 2.22, shape: [105.54, 105.8, 106.1, 105.9, 106.4, 107.2, 108.6, 109.1, 108.2, 107.88] },
    },
  },
  {
    id: 'gold',
    symbol: 'GOLD / 10g',
    name: 'Gold (24K eq. per 10g)',
    group: 'commodity',
    unitPrefix: '₹',
    decimals: 0,
    baseValue: 78640,
    source: 'COMEX Spot Eq.',
    note: 'Derived from international spot USD/oz × USD/INR (excl. local duties)',
    deltas: {
      '1D': { change: 320, changePct: 0.41, shape: [78320, 78380, 78350, 78420, 78460, 78490, 78530, 78580, 78610, 78640] },
      '1W': { change: 940, changePct: 1.21, shape: [77700, 77810, 77950, 77890, 78120, 78240, 78310, 78460, 78520, 78640] },
      '1M': { change: 1840, changePct: 2.4, shape: [76800, 77020, 77180, 77410, 77320, 77680, 77950, 78210, 78450, 78640] },
      '1Y': { change: 14680, changePct: 22.95, shape: [63960, 65120, 67840, 71200, 72450, 73100, 74900, 76400, 77820, 78640] },
    },
  },
  {
    id: 'brent',
    symbol: 'BRENT',
    name: 'Crude Oil (Brent)',
    group: 'commodity',
    unitPrefix: '$',
    unitSuffix: '/bbl',
    decimals: 2,
    baseValue: 73.45,
    source: 'ICE Brent Futures',
    note: 'Every +$10/bbl widens Bharat’s annual CAD by ~0.3–0.4% of GDP',
    deltas: {
      '1D': { change: -0.68, changePct: -0.92, shape: [74.13, 74.08, 74.02, 73.95, 73.88, 73.79, 73.72, 73.61, 73.52, 73.45] },
      '1W': { change: -1.42, changePct: -1.9, shape: [74.87, 74.65, 74.72, 74.41, 74.28, 74.12, 73.96, 73.81, 73.6, 73.45] },
      '1M': { change: -2.18, changePct: -2.88, shape: [75.63, 75.42, 75.1, 74.92, 75.28, 74.84, 74.35, 74.02, 73.78, 73.45] },
      '1Y': { change: -4.25, changePct: -5.47, shape: [77.7, 81.4, 84.2, 87.6, 82.1, 80.5, 76.9, 74.8, 74.1, 73.45] },
    },
  },
];

export function buildBaselineQuotes(range: PulseRange): Record<string, PulseQuote> {
  const labels = RANGE_LABELS[range];
  const timestamp = '2026-12-25T00:00:00.000Z';
  const out: Record<string, PulseQuote> = {};
  for (const seed of BASELINE_QUOTE_SEEDS) {
    const r = seed.deltas[range];
    out[seed.id] = {
      id: seed.id,
      symbol: seed.symbol,
      name: seed.name,
      group: seed.group,
      unitPrefix: seed.unitPrefix,
      unitSuffix: seed.unitSuffix,
      decimals: seed.decimals,
      value: seed.baseValue,
      change: r.change,
      changePct: r.changePct,
      source: seed.source,
      freshness: 'cached',
      updatedAt: timestamp,
      note: seed.note,
      sparkline: r.shape.map((v, idx) => ({ label: labels[idx] ?? String(idx + 1), value: v })),
    };
  }
  return out;
}

// Client-side per-range cache for smooth sparkline switching
const clientRangeCache = new Map<PulseRange, { expiresAt: number; data: PulseSnapshotResponse }>();

export async function fetchFinancialPulse(
  range: PulseRange,
  forceRefresh = false
): Promise<PulseSnapshotResponse> {
  if (!forceRefresh) {
    const hit = clientRangeCache.get(range);
    if (hit && hit.expiresAt > Date.now()) {
      return hit.data;
    }
  }

  const baseline = buildBaselineQuotes(range);
  try {
    const res = await fetch(
      `/api/pulse?range=${encodeURIComponent(range)}&refresh=${forceRefresh ? '1' : '0'}`,
      { signal: AbortSignal.timeout(7000) }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as {
      range: PulseRange;
      fetchedAt: string;
      feedMode: 'live' | 'partial' | 'cached';
      cached: boolean;
      providersActive: string[];
      quotes: Record<
        string,
        {
          id: string;
          symbol: string;
          value: number;
          change: number;
          changePct: number;
          isLive: boolean;
          source: string;
          sparkline: SparkPoint[];
          updatedAt: string;
        }
      >;
    };

    const merged: Record<string, PulseQuote> = { ...baseline };
    for (const [id, live] of Object.entries(payload.quotes ?? {})) {
      if (!merged[id] || !Number.isFinite(live.value)) continue;
      merged[id] = {
        ...merged[id],
        value: live.value,
        change: live.change,
        changePct: live.changePct,
        source: live.source || merged[id].source,
        freshness: live.isLive ? 'live' : 'cached',
        updatedAt: live.updatedAt || payload.fetchedAt,
        sparkline: live.sparkline?.length >= 3 ? live.sparkline : merged[id].sparkline,
      };
    }

    const result: PulseSnapshotResponse = {
      range,
      fetchedAt: payload.fetchedAt || new Date().toISOString(),
      feedMode: payload.feedMode ?? 'cached',
      cached: Boolean(payload.cached),
      providersActive: payload.providersActive ?? [],
      quotes: merged,
    };

    clientRangeCache.set(range, {
      expiresAt: Date.now() + (range === '1D' ? 30_000 : 120_000),
      data: result,
    });
    return result;
  } catch {
    return {
      range,
      fetchedAt: new Date().toISOString(),
      feedMode: 'cached',
      cached: true,
      providersActive: [],
      quotes: baseline,
    };
  }
}

// -----------------------------------------------------------------------------
// Official Macroeconomic & Historical Era Datasets (2014–2026 + 2027–2047)
// Grounded in MoSPI, RBI, Ministry of Finance, NPCI & Viksit Bharat roadmaps.
// -----------------------------------------------------------------------------

export const MACRO_ERA_SERIES: MacroEraPoint[] = [
  { period: 'FY15', realGdpPct: 7.4, nominalUsdT: 2.04, nominalInrLakhCr: 124.7, fiscalDeficitPct: 4.1, cpiPct: 5.9, wpiPct: 1.2, forexBn: 341.6, eventNote: 'Make in Bharat & Jan Dhan launched' },
  { period: 'FY16', realGdpPct: 8.0, nominalUsdT: 2.1, nominalInrLakhCr: 137.7, fiscalDeficitPct: 3.9, cpiPct: 4.9, wpiPct: -3.7, forexBn: 360.2, eventNote: 'Low global crude eases inflation' },
  { period: 'FY17', realGdpPct: 8.3, nominalUsdT: 2.29, nominalInrLakhCr: 153.9, fiscalDeficitPct: 3.5, cpiPct: 4.5, wpiPct: 1.7, forexBn: 369.9, eventNote: 'Demonetization (Nov 2016) & UPI launch' },
  { period: 'FY18', realGdpPct: 6.8, nominalUsdT: 2.65, nominalInrLakhCr: 170.9, fiscalDeficitPct: 3.5, cpiPct: 3.6, wpiPct: 2.9, forexBn: 424.5, eventNote: 'GST nationwide rollout (Jul 2017)' },
  { period: 'FY19', realGdpPct: 6.5, nominalUsdT: 2.7, nominalInrLakhCr: 189.0, fiscalDeficitPct: 3.4, cpiPct: 3.4, wpiPct: 4.3, forexBn: 412.9, eventNote: 'IBC resolution cycle accelerates' },
  { period: 'FY20', realGdpPct: 3.9, nominalUsdT: 2.84, nominalInrLakhCr: 201.0, fiscalDeficitPct: 4.6, cpiPct: 4.8, wpiPct: 1.7, forexBn: 477.8, eventNote: 'Corporate tax cut to 22% (Sep 2019)' },
  { period: 'FY21', realGdpPct: -5.8, nominalUsdT: 2.67, nominalInrLakhCr: 198.5, fiscalDeficitPct: 9.2, cpiPct: 6.2, wpiPct: 1.3, forexBn: 577.0, eventNote: 'COVID-19 contraction & Atmanirbhar relief' },
  { period: 'FY22', realGdpPct: 9.7, nominalUsdT: 3.17, nominalInrLakhCr: 236.0, fiscalDeficitPct: 6.7, cpiPct: 5.5, wpiPct: 13.0, forexBn: 607.3, eventNote: 'Strong V-shaped recovery; PLI scaling' },
  { period: 'FY23', realGdpPct: 7.0, nominalUsdT: 3.39, nominalInrLakhCr: 269.5, fiscalDeficitPct: 6.4, cpiPct: 6.7, wpiPct: 9.4, forexBn: 578.4, eventNote: 'RBI rate-tightening cycle peaks at 6.5%' },
  { period: 'FY24', realGdpPct: 8.2, nominalUsdT: 3.57, nominalInrLakhCr: 295.4, fiscalDeficitPct: 5.6, cpiPct: 5.4, wpiPct: -0.7, forexBn: 646.4, eventNote: 'Public CapEx surge lifts manufacturing' },
  { period: 'FY25', realGdpPct: 6.5, nominalUsdT: 3.75, nominalInrLakhCr: 324.1, fiscalDeficitPct: 4.8, cpiPct: 4.7, wpiPct: 2.2, forexBn: 668.2, eventNote: 'Fiscal consolidation stays ahead of glide path' },
  { period: 'FY26', realGdpPct: 7.4, nominalUsdT: 4.01, nominalInrLakhCr: 356.9, fiscalDeficitPct: 4.4, cpiPct: 6.1, wpiPct: 3.1, forexBn: 719.4, eventNote: 'Crosses ~$4T nominal GDP; Dec 2026 MPC review' },
  { period: 'FY27E', realGdpPct: 6.9, nominalUsdT: 4.38, nominalInrLakhCr: 394.5, fiscalDeficitPct: 4.3, cpiPct: 5.3, wpiPct: 3.0, forexBn: 745.0, isProjection: true, eventNote: 'Union Budget FY27 BE target trajectory' },
  { period: 'FY28P', realGdpPct: 7.0, nominalUsdT: 4.82, nominalInrLakhCr: 436.2, fiscalDeficitPct: 4.0, cpiPct: 4.5, wpiPct: 2.8, forexBn: 790.0, isProjection: true, eventNote: 'IMF / MoF medium-term projection' },
  { period: 'FY30P', realGdpPct: 7.2, nominalUsdT: 5.95, nominalInrLakhCr: 538.0, fiscalDeficitPct: 3.5, cpiPct: 4.1, wpiPct: 2.5, forexBn: 880.0, isProjection: true, eventNote: '3rd largest global economy milestone' },
  { period: 'FY47P', realGdpPct: 7.0, nominalUsdT: 29.8, nominalInrLakhCr: 2850.0, fiscalDeficitPct: 3.0, cpiPct: 4.0, wpiPct: 2.5, forexBn: 1950.0, isProjection: true, eventNote: 'Viksit Bharat 2047 roadmap vision' },
];

export const GST_COLLECTION_SERIES: GstTrendPoint[] = [
  { period: 'FY18 Avg', collectionCr: 89885, yoyPct: 0, eventNote: 'Post-rollout transition year (Jul 2017–Mar 2018)' },
  { period: 'FY19 Avg', collectionCr: 98114, yoyPct: 9.2, eventNote: 'E-way bill rollout strengthens compliance' },
  { period: 'FY20 Avg', collectionCr: 101847, yoyPct: 3.8, eventNote: 'Pre-pandemic monthly ₹1L Cr baseline' },
  { period: 'FY21 Avg', collectionCr: 94734, yoyPct: -7.0, eventNote: 'Apr 2020 dip to ₹32,172 Cr during lockdown' },
  { period: 'FY22 Avg', collectionCr: 123933, yoyPct: 30.8, eventNote: 'Mar 2022 crosses ₹1.42L Cr' },
  { period: 'FY23 Avg', collectionCr: 150656, yoyPct: 21.6, eventNote: 'E-invoicing drives formalization' },
  { period: 'FY24 Avg', collectionCr: 168180, yoyPct: 11.6, eventNote: 'Annual gross GST crosses ₹20.18L Cr' },
  { period: 'Apr 25', collectionCr: 214620, yoyPct: 12.1, eventNote: 'Fiscal year-end compliance surge' },
  { period: 'Jul 25', collectionCr: 186480, yoyPct: 9.8 },
  { period: 'Oct 25', collectionCr: 196210, yoyPct: 10.4, eventNote: 'Festive season consumption peak' },
  { period: 'Jan 26', collectionCr: 199840, yoyPct: 11.2 },
  { period: 'Apr 26', collectionCr: 229510, yoyPct: 10.9, eventNote: 'Record gross monthly GST collection' },
  { period: 'Aug 26', collectionCr: 198360, yoyPct: 8.9 },
  { period: 'Dec 26', collectionCr: 204920, yoyPct: 9.6, eventNote: 'Sustained ₹2L Cr+ monthly run-rate' },
  { period: 'FY28P', collectionCr: 232000, yoyPct: 11.5, isProjection: true, eventNote: 'Projected monthly average' },
  { period: 'FY30P', collectionCr: 288000, yoyPct: 11.8, isProjection: true, eventNote: 'Formalization & GDP expansion target' },
];

export const CAPEX_SERIES: CapexPoint[] = [
  { period: 'FY15', budgetEstLakhCr: 2.27, actualLakhCr: 1.97, utilizationPct: 86.8 },
  { period: 'FY17', budgetEstLakhCr: 2.47, actualLakhCr: 2.85, utilizationPct: 115.4 },
  { period: 'FY19', budgetEstLakhCr: 3.0, actualLakhCr: 3.08, utilizationPct: 102.7 },
  { period: 'FY21', budgetEstLakhCr: 4.12, actualLakhCr: 4.26, utilizationPct: 103.4, eventNote: 'Counter-cyclical CapEx push begins' },
  { period: 'FY22', budgetEstLakhCr: 5.54, actualLakhCr: 5.93, utilizationPct: 107.0 },
  { period: 'FY23', budgetEstLakhCr: 7.5, actualLakhCr: 7.4, utilizationPct: 98.7, eventNote: 'PM GatiShakti state CapEx loan scheme' },
  { period: 'FY24', budgetEstLakhCr: 10.0, actualLakhCr: 9.49, utilizationPct: 94.9, eventNote: 'First ₹10L Cr CapEx budget' },
  { period: 'FY25', budgetEstLakhCr: 11.11, actualLakhCr: 10.52, utilizationPct: 94.7 },
  { period: 'FY26', budgetEstLakhCr: 11.21, actualLakhCr: 10.94, utilizationPct: 97.6, eventNote: 'Expressways, rail safety & defence modernization' },
  { period: 'FY27 BE', budgetEstLakhCr: 12.2, actualLakhCr: 12.2, utilizationPct: 100.0, isProjection: true, eventNote: 'Union Budget FY27 BE CapEx allocation' },
  { period: 'FY30P', budgetEstLakhCr: 16.5, actualLakhCr: 16.5, utilizationPct: 100.0, isProjection: true, eventNote: 'Long-term logistics target (~4% GDP)' },
];

export const DIRECT_TAX_SUMMARY: DirectTaxSummary = {
  fiscalYear: 'FY 2026–27 (YTD through Dec)',
  targetLakhCr: 25.2,
  ytdNetLakhCr: 18.14,
  progressPct: 72.0,
  yoyGrowthPct: 13.8,
  corporateSharePct: 48.2,
  personalSharePct: 51.8,
  source: 'CBDT / Ministry of Finance',
  updatedAt: 'Dec 2026',
};

export const UPI_SERIES: UpiTrendPoint[] = [
  { period: 'FY17', volumeBn: 0.02, valueLakhCr: 0.07, yoyPct: 0, eventNote: 'NPCI launches UPI (Aug 2016)' },
  { period: 'FY18', volumeBn: 0.92, valueLakhCr: 1.1, yoyPct: 4500 },
  { period: 'FY19', volumeBn: 5.39, valueLakhCr: 8.77, yoyPct: 486 },
  { period: 'FY20', volumeBn: 12.52, valueLakhCr: 21.32, yoyPct: 132 },
  { period: 'FY21', volumeBn: 22.33, valueLakhCr: 41.04, yoyPct: 78, eventNote: 'Contactless pandemic shift' },
  { period: 'FY22', volumeBn: 45.96, valueLakhCr: 84.16, yoyPct: 106 },
  { period: 'FY23', volumeBn: 83.71, valueLakhCr: 139.15, yoyPct: 82 },
  { period: 'FY24', volumeBn: 131.13, valueLakhCr: 199.95, yoyPct: 57, eventNote: 'Cross-border UPI links expand' },
  { period: 'FY25', volumeBn: 185.8, valueLakhCr: 260.4, yoyPct: 42 },
  { period: 'FY26', volumeBn: 241.62, valueLakhCr: 314.0, yoyPct: 30, eventNote: '24,162 Cr txns · 55.49 Cr active users' },
  { period: 'FY28P', volumeBn: 340.0, valueLakhCr: 430.0, yoyPct: 20, isProjection: true, eventNote: 'UPI Lite & credit-on-UPI expansion' },
  { period: 'FY30P', volumeBn: 445.0, valueLakhCr: 560.0, yoyPct: 14, isProjection: true, eventNote: 'Global real-time rail benchmark' },
];

export const POLICY_RATE_SERIES: PolicyRatePoint[] = [
  { period: '2014', repoPct: 8.0, gsec10yPct: 8.6, crrPct: 4.0, eventNote: 'Inflation-targeting framework adopted' },
  { period: '2016', repoPct: 6.25, gsec10yPct: 6.85, crrPct: 4.0, eventNote: 'MPC formally constituted' },
  { period: '2018', repoPct: 6.5, gsec10yPct: 7.42, crrPct: 4.0 },
  { period: '2020', repoPct: 4.0, gsec10yPct: 5.95, crrPct: 3.0, eventNote: 'Historic COVID liquidity easing' },
  { period: '2022', repoPct: 6.25, gsec10yPct: 7.33, crrPct: 4.5, eventNote: 'Rapid tightening to anchor CPI' },
  { period: '2023', repoPct: 6.5, gsec10yPct: 7.18, crrPct: 4.5 },
  { period: '2024', repoPct: 6.5, gsec10yPct: 6.86, crrPct: 4.0, eventNote: 'CRR cut 50 bps (Dec 2024)' },
  { period: '2025', repoPct: 5.5, gsec10yPct: 6.62, crrPct: 3.0, eventNote: 'Growth-supportive easing cycle' },
  { period: 'Dec 26', repoPct: 6.0, gsec10yPct: 7.26, crrPct: 3.0, eventNote: 'Dec 2026 MPC +50 bps hike; SLR 18.00%' },
  { period: '2028P', repoPct: 5.25, gsec10yPct: 6.55, crrPct: 3.5, isProjection: true, eventNote: 'Neutral inflation-anchored band' },
  { period: '2030P', repoPct: 5.0, gsec10yPct: 6.3, crrPct: 3.5, isProjection: true, eventNote: 'Structural yield compression view' },
];

export const BANKING_RATES_CURRENT = {
  repoRate: '6.00%',
  repoDelta: '+50 bps (Dec 2026 MPC)',
  sdfRate: '5.75%',
  msfRate: '6.25%',
  crrRate: '3.00%',
  slrRate: '18.00%',
  gsec10y: '7.26%',
  stance: 'Calibrated Tightening',
  source: 'RBI Monetary Policy',
  updatedAt: 'Dec 2026',
};

export const TRADE_SERIES: TradeTrendPoint[] = [
  { period: 'FY15', exportsBn: 310.3, importsBn: 448.0, balanceBn: -137.7, cadPctGdp: -1.3 },
  { period: 'FY17', exportsBn: 275.9, importsBn: 384.4, balanceBn: -108.5, cadPctGdp: -0.6 },
  { period: 'FY19', exportsBn: 330.1, importsBn: 514.1, balanceBn: -184.0, cadPctGdp: -2.1 },
  { period: 'FY21', exportsBn: 291.8, importsBn: 394.4, balanceBn: -102.6, cadPctGdp: 0.9, eventNote: 'Rare current account surplus (+0.9% GDP)' },
  { period: 'FY22', exportsBn: 422.0, importsBn: 613.1, balanceBn: -191.1, cadPctGdp: -1.2, eventNote: 'First $400B+ merchandise export year' },
  { period: 'FY23', exportsBn: 451.1, importsBn: 716.0, balanceBn: -264.9, cadPctGdp: -2.0, eventNote: 'Elevated commodity import bill' },
  { period: 'FY24', exportsBn: 437.1, importsBn: 678.2, balanceBn: -241.1, cadPctGdp: -0.7, eventNote: 'Services exports cushion CAD' },
  { period: 'FY25', exportsBn: 446.8, importsBn: 714.5, balanceBn: -267.7, cadPctGdp: -1.1 },
  { period: 'FY26', exportsBn: 468.2, importsBn: 749.0, balanceBn: -280.8, cadPctGdp: -1.2, eventNote: 'Electronics & engineering exports expand' },
  { period: 'FY28P', exportsBn: 560.0, importsBn: 845.0, balanceBn: -285.0, cadPctGdp: -1.0, isProjection: true, eventNote: 'PLI electronics & pharma ramp-up' },
  { period: 'FY30P', exportsBn: 685.0, importsBn: 965.0, balanceBn: -280.0, cadPctGdp: -0.8, isProjection: true, eventNote: '$1T total exports roadmap track' },
];

export function filterSeriesByHorizon<T extends { period: string; isProjection?: boolean }>(
  series: T[],
  horizon: PulseHorizon
): T[] {
  const actuals = series.filter((pt) => !pt.isProjection);
  switch (horizon) {
    case '1Y':
      return actuals.slice(-2);
    case '5Y':
      return actuals.slice(-5);
    case '2014-2026':
      return actuals;
    case 'future':
      return series;
  }
}

export function formatQuoteValue(q: Pick<PulseQuote, 'value' | 'decimals' | 'unitPrefix' | 'unitSuffix'>): string {
  const formatted = q.value.toLocaleString('en-IN', {
    minimumFractionDigits: q.decimals,
    maximumFractionDigits: q.decimals,
  });
  return `${q.unitPrefix ?? ''}${formatted}${q.unitSuffix ?? ''}`;
}
