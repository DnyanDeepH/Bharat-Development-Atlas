// Verified official datasets for:
// 1. 2014–2026 Interactive Time-Machine Slider (MoSPI / MoRTH / MoCA / MoHUA / MNRE / JJM / NPCI)
// 2. "Design Your Own Union Budget" Simulator (Union Budget FY 2026–27 BE Baseline, Ministry of Finance)
// 3. How Parliament & Policy Work (Election Commission / Sansad / Constitution of Bharat / PRS)

// --- 1. 2014 → 2026 TIME-MACHINE SLIDER ---
export interface TimeMachineYearRecord {
  year: number;
  fiscalLabel: string;
  nominalGdpUsdTn: number; // $ Trillion (MoSPI / IMF)
  highwaysKm: number; // National Highways length in km (MoRTH)
  airports: number; // Operational Airports (MoCA / AAI)
  metroCities: number; // Cities with Operational Metro (MoHUA)
  metroKm: number; // Operational Metro km (MoHUA)
  solarGw: number; // Installed Solar Power GW (MNRE)
  ruralTapWaterPct: number; // Rural households with FHTC tap water % (JJM)
  upiAnnualCr: number; // Annual UPI Transactions in Crore (NPCI)
  yearHeadline: string;
  keyMilestone: string;
}

export const TIME_MACHINE_YEARS: TimeMachineYearRecord[] = [
  {
    year: 2014,
    fiscalLabel: 'FY 2014–15',
    nominalGdpUsdTn: 2.04,
    highwaysKm: 91287,
    airports: 74,
    metroCities: 5,
    metroKm: 248,
    solarGw: 2.6,
    ruralTapWaterPct: 16.8,
    upiAnnualCr: 0,
    yearHeadline: 'Baseline Year · Financial Inclusion & Make in Bharat Launch',
    keyMilestone:
      'Pradhan Mantri Jan Dhan Yojana and Swachh Bharat Mission launched; Bharat ranks 10th largest global economy at $2.04 Trillion.',
  },
  {
    year: 2015,
    fiscalLabel: 'FY 2015–16',
    nominalGdpUsdTn: 2.1,
    highwaysKm: 97991,
    airports: 75,
    metroCities: 6,
    metroKm: 280,
    solarGw: 6.8,
    ruralTapWaterPct: 17.0,
    upiAnnualCr: 0,
    yearHeadline: 'Digital Bharat, DigiLocker & Smart Cities Rollout',
    keyMilestone:
      'Digital Bharat programme, DigiLocker, MUDRA micro-credit, and Direct Benefit Transfer (DBT) expansion begin scaling nationwide.',
  },
  {
    year: 2016,
    fiscalLabel: 'FY 2016–17',
    nominalGdpUsdTn: 2.29,
    highwaysKm: 101011,
    airports: 78,
    metroCities: 7,
    metroKm: 330,
    solarGw: 12.3,
    ruralTapWaterPct: 17.2,
    upiAnnualCr: 1.8,
    yearHeadline: 'UPI Payments Rail, IBC & Ujjwala LPG Launch',
    keyMilestone:
      'NPCI launches Unified Payments Interface (UPI); Parliament passes Insolvency & Bankruptcy Code (IBC) and RERA; UDAN regional aviation begins.',
  },
  {
    year: 2017,
    fiscalLabel: 'FY 2017–18',
    nominalGdpUsdTn: 2.65,
    highwaysKm: 114158,
    airports: 86,
    metroCities: 10,
    metroKm: 425,
    solarGw: 21.7,
    ruralTapWaterPct: 17.5,
    upiAnnualCr: 91.5,
    yearHeadline: 'One Nation One Tax (GST) & Saubhagya Electrification',
    keyMilestone:
      'Goods & Services Tax replaces fragmented central/state indirect levies; Bharatmala highway programme accelerates corridor construction.',
  },
  {
    year: 2018,
    fiscalLabel: 'FY 2018–19',
    nominalGdpUsdTn: 2.7,
    highwaysKm: 126350,
    airports: 100,
    metroCities: 12,
    metroKm: 540,
    solarGw: 28.2,
    ruralTapWaterPct: 17.8,
    upiAnnualCr: 539,
    yearHeadline: 'Ayushman Bharat PM-JAY & 100 Operational Airports',
    keyMilestone:
      'World’s largest government-funded ₹5 Lakh health assurance scheme launches; Bharat crosses 100 operational airports and 28 GW solar.',
  },
  {
    year: 2019,
    fiscalLabel: 'FY 2019–20',
    nominalGdpUsdTn: 2.84,
    highwaysKm: 132499,
    airports: 115,
    metroCities: 15,
    metroKm: 657,
    solarGw: 34.6,
    ruralTapWaterPct: 18.6,
    upiAnnualCr: 1252,
    yearHeadline: 'Jal Jeevan Mission, PM-KISAN & First Vande Bharat',
    keyMilestone:
      'Har Ghar Jal rural piped water mission begins from 3.23 Cr baseline connections; UPI crosses 1,250 Cr annual transactions.',
  },
  {
    year: 2020,
    fiscalLabel: 'FY 2020–21',
    nominalGdpUsdTn: 2.67,
    highwaysKm: 136440,
    airports: 125,
    metroCities: 17,
    metroKm: 702,
    solarGw: 40.1,
    ruralTapWaterPct: 37.5,
    upiAnnualCr: 2233,
    yearHeadline: 'Pandemic Relief, NEP 2020 & PLI Manufacturing',
    keyMilestone:
      'PMGKAY free foodgrains support ~81 Cr citizens; National Education Policy 2020 and Production-Linked Incentive (PLI) schemes introduced.',
  },
  {
    year: 2021,
    fiscalLabel: 'FY 2021–22',
    nominalGdpUsdTn: 3.17,
    highwaysKm: 140995,
    airports: 137,
    metroCities: 18,
    metroKm: 745,
    solarGw: 54.0,
    ruralTapWaterPct: 48.2,
    upiAnnualCr: 4596,
    yearHeadline: 'PM GatiShakti Master Plan & CoWIN Scale Vaccination',
    keyMilestone:
      'Multi-modal GatiShakti logistics platform launched; GDP rebounds past $3 Trillion; FASTag becomes universal across national toll plazas.',
  },
  {
    year: 2022,
    fiscalLabel: 'FY 2022–23',
    nominalGdpUsdTn: 3.35,
    highwaysKm: 144955,
    airports: 147,
    metroCities: 20,
    metroKm: 810,
    solarGw: 66.8,
    ruralTapWaterPct: 59.8,
    upiAnnualCr: 8375,
    yearHeadline: '5th Largest Global Economy & Fastest 5G Rollout',
    keyMilestone:
      'Bharat overtakes the UK in nominal GDP; 5G launches nationwide; ONDC open commerce network goes live; UPI passes 8,300 Cr txns.',
  },
  {
    year: 2023,
    fiscalLabel: 'FY 2023–24',
    nominalGdpUsdTn: 3.57,
    highwaysKm: 146145,
    airports: 151,
    metroCities: 20,
    metroKm: 895,
    solarGw: 81.8,
    ruralTapWaterPct: 75.4,
    upiAnnualCr: 13116,
    yearHeadline: 'Chandrayaan-3 South Pole Landing & G20 Presidency',
    keyMilestone:
      'ISRO achieves historic lunar south-pole touchdown; Women’s Reservation Act passed; Delhi–Meerut Namo Bharat RRTS begins service.',
  },
  {
    year: 2024,
    fiscalLabel: 'FY 2024–25',
    nominalGdpUsdTn: 3.89,
    highwaysKm: 146204,
    airports: 157,
    metroCities: 21,
    metroKm: 945,
    solarGw: 105.6,
    ruralTapWaterPct: 79.1,
    upiAnnualCr: 18587,
    yearHeadline: 'Semicon Fabs Approved, 100+ GW Solar & Vizhinjam Port',
    keyMilestone:
      'Commercial silicon fab in Dholera and ATMP units in Sanand & Assam break ground; solar passes 100 GW; rural tap water nears 80%.',
  },
  {
    year: 2025,
    fiscalLabel: 'FY 2025–26',
    nominalGdpUsdTn: 4.02,
    highwaysKm: 146410,
    airports: 160,
    metroCities: 23,
    metroKm: 1000,
    solarGw: 121.0,
    ruralTapWaterPct: 80.4,
    upiAnnualCr: 21800,
    yearHeadline: '1,000 km Metro Milestone, Chenab Rail Link & ₹12L Tax Rebate',
    keyMilestone:
      'Bharat becomes the world’s 3rd largest metro network (1,000+ km across 23 cities); USBRL connects Kashmir by rail; Budget raises zero-tax limit to ₹12L.',
  },
  {
    year: 2026,
    fiscalLabel: 'FY 2026–27 Est.',
    nominalGdpUsdTn: 4.19,
    highwaysKm: 146572,
    airports: 163,
    metroCities: 23,
    metroKm: 1036,
    solarGw: 132.0,
    ruralTapWaterPct: 81.4,
    upiAnnualCr: 24162,
    yearHeadline: '>$4 Trillion Scale, >50% Clean Capacity & 24,162 Cr UPI Txns',
    keyMilestone:
      'Non-fossil electricity crosses 50% installed share (256 GW); UPI processes ₹314 Lakh Cr annually; FY27 fiscal deficit targets 4.3% of GDP.',
  },
];

// --- 2. "DESIGN YOUR OWN UNION BUDGET" SIMULATOR (FY 2026–27 BE BASELINE) ---
export interface BudgetSimSector {
  id: string;
  label: string;
  shortLabel: string;
  baselineLakhCr: number;
  minLakhCr: number;
  maxLakhCr: number;
  capexRatio: number; // Fraction of allocation that is capital asset creation
  tradeoffNote: string;
}

// Baseline totals match official Union Budget FY 2026–27 BE:
// Total Expenditure = ₹53.47L Cr | Non-Debt Receipts = ₹36.52L Cr
// Fiscal Deficit = ₹16.95L Cr (4.30% of ₹394.2L Cr Nominal GDP)
// Fixed non-discretionary base (Interest ₹13.20L Cr + States/Grants/Pensions/Admin ₹13.86L Cr) = ₹27.06L Cr
// Adjustable 7 portfolios sum to ₹26.41L Cr -> 27.06 + 26.41 = ₹53.47L Cr exact.
export const BUDGET_SIM_CONSTANTS = {
  fiscalYear: 'FY 2026–27 (BE Baseline)',
  nominalGdpLakhCr: 394.2,
  baselineReceiptsLakhCr: 36.52,
  fixedNonDiscretionaryLakhCr: 27.06,
  fixedCapexBaseLakhCr: 1.78, // Non-portfolio capital transfers & state capex loans
  frbmTargetPct: 3.0,
  baselineDeficitPct: 4.3,
};

export const BUDGET_SIM_SECTORS: BudgetSimSector[] = [
  {
    id: 'defence',
    label: 'Defence & Border Modernization',
    shortLabel: 'Defence',
    baselineLakhCr: 7.85,
    minLakhCr: 5.5,
    maxLakhCr: 11.5,
    capexRatio: 0.34,
    tradeoffNote: 'Covers armed forces salaries, pensions, indigenous weapons procurement, and border roads.',
  },
  {
    id: 'infrastructure',
    label: 'Highways, Railways & Urban CapEx',
    shortLabel: 'Infrastructure',
    baselineLakhCr: 7.15,
    minLakhCr: 3.5,
    maxLakhCr: 12.0,
    capexRatio: 0.92,
    tradeoffNote: 'High GDP multiplier (~2.5×); funds MoRTH expressways, Railways rolling stock, and metro rail.',
  },
  {
    id: 'subsidies',
    label: 'Food, Fertilizer & LPG Subsidies',
    shortLabel: 'Subsidies',
    baselineLakhCr: 4.1,
    minLakhCr: 1.8,
    maxLakhCr: 6.8,
    capexRatio: 0.0,
    tradeoffNote: 'Funds PMGKAY free foodgrains (~81 Cr citizens), urea/nutrient subsidies, and Ujjwala LPG DBT.',
  },
  {
    id: 'agriculture',
    label: 'Agriculture & Rural Development',
    shortLabel: 'Agri & Rural',
    baselineLakhCr: 3.48,
    minLakhCr: 2.0,
    maxLakhCr: 6.2,
    capexRatio: 0.24,
    tradeoffNote: 'Includes PM-KISAN, MGNREGA rural jobs, PMAY-Gramin housing, and irrigation infrastructure.',
  },
  {
    id: 'education',
    label: 'Education, Research & Skilling',
    shortLabel: 'Education',
    baselineLakhCr: 1.39,
    minLakhCr: 0.8,
    maxLakhCr: 4.2,
    capexRatio: 0.16,
    tradeoffNote: 'Supports Samagra Shiksha, IITs/Central Universities, NEP implementation, and Skill Bharat.',
  },
  {
    id: 'cleanTech',
    label: 'Clean Energy, Space & Semicon Tech',
    shortLabel: 'Energy & Tech',
    baselineLakhCr: 1.38,
    minLakhCr: 0.5,
    maxLakhCr: 3.8,
    capexRatio: 0.68,
    tradeoffNote: 'Funds PM Surya Ghar solar, Bharat Semiconductor Mission, ISRO, and green hydrogen.',
  },
  {
    id: 'health',
    label: 'Health, AIIMS & Family Welfare',
    shortLabel: 'Health',
    baselineLakhCr: 1.06,
    minLakhCr: 0.6,
    maxLakhCr: 3.8,
    capexRatio: 0.2,
    tradeoffNote: 'Funds National Health Mission, Ayushman Bharat PM-JAY, and new AIIMS tertiary hospitals.',
  },
];

export interface BudgetSimPreset {
  id: string;
  label: string;
  description: string;
  allocations: Record<string, number>;
  revenueShiftLakhCr: number;
}

export const BUDGET_SIM_PRESETS: BudgetSimPreset[] = [
  {
    id: 'official',
    label: 'Official FY 2026–27 BE',
    description: 'Exact Ministry of Finance baseline (4.30% fiscal deficit).',
    allocations: {
      defence: 7.85,
      infrastructure: 7.15,
      subsidies: 4.1,
      agriculture: 3.48,
      education: 1.39,
      cleanTech: 1.38,
      health: 1.06,
    },
    revenueShiftLakhCr: 0,
  },
  {
    id: 'capex-push',
    label: 'High Infrastructure & Tech Push',
    description: 'Boosts transport CapEx and semicon/clean energy; raises borrowing unless offset.',
    allocations: {
      defence: 8.1,
      infrastructure: 9.6,
      subsidies: 3.6,
      agriculture: 3.4,
      education: 1.6,
      cleanTech: 2.4,
      health: 1.2,
    },
    revenueShiftLakhCr: 0.5,
  },
  {
    id: 'human-capital',
    label: 'Human Capital (Health & Education)',
    description: 'Doubles central health & education outlays while moderating subsidies & roads.',
    allocations: {
      defence: 7.6,
      infrastructure: 6.0,
      subsidies: 3.5,
      agriculture: 3.8,
      education: 2.8,
      cleanTech: 1.5,
      health: 2.4,
    },
    revenueShiftLakhCr: 0.4,
  },
  {
    id: 'frbm-strict',
    label: 'Strict Fiscal Consolidation (<3.5%)',
    description: 'Combines stronger non-tax/disinvestment receipts with disciplined revenue spend.',
    allocations: {
      defence: 7.5,
      infrastructure: 6.8,
      subsidies: 3.1,
      agriculture: 3.1,
      education: 1.4,
      cleanTech: 1.3,
      health: 1.1,
    },
    revenueShiftLakhCr: 1.4,
  },
];

// --- 3. HOW PARLIAMENT & POLICY WORK ---
export interface ParliamentSeatRecord {
  state: string;
  region: 'North' | 'South' | 'West' | 'East' | 'Northeast' | 'Central' | 'UT';
  lokSabha: number;
  rajyaSabha: number;
}

// Official constitutional allocation: 543 elected Lok Sabha + 233 elected Rajya Sabha (+ 12 nominated RS = 245)
export const PARLIAMENT_SEATS: ParliamentSeatRecord[] = [
  { state: 'Uttar Pradesh', region: 'North', lokSabha: 80, rajyaSabha: 31 },
  { state: 'Maharashtra', region: 'West', lokSabha: 48, rajyaSabha: 19 },
  { state: 'West Bengal', region: 'East', lokSabha: 42, rajyaSabha: 16 },
  { state: 'Bihar', region: 'East', lokSabha: 40, rajyaSabha: 16 },
  { state: 'Tamil Nadu', region: 'South', lokSabha: 39, rajyaSabha: 18 },
  { state: 'Madhya Pradesh', region: 'Central', lokSabha: 29, rajyaSabha: 11 },
  { state: 'Karnataka', region: 'South', lokSabha: 28, rajyaSabha: 12 },
  { state: 'Gujarat', region: 'West', lokSabha: 26, rajyaSabha: 11 },
  { state: 'Andhra Pradesh', region: 'South', lokSabha: 25, rajyaSabha: 11 },
  { state: 'Rajasthan', region: 'West', lokSabha: 25, rajyaSabha: 10 },
  { state: 'Odisha', region: 'East', lokSabha: 21, rajyaSabha: 10 },
  { state: 'Kerala', region: 'South', lokSabha: 20, rajyaSabha: 9 },
  { state: 'Telangana', region: 'South', lokSabha: 17, rajyaSabha: 7 },
  { state: 'Assam', region: 'Northeast', lokSabha: 14, rajyaSabha: 7 },
  { state: 'Jharkhand', region: 'East', lokSabha: 14, rajyaSabha: 6 },
  { state: 'Punjab', region: 'North', lokSabha: 13, rajyaSabha: 7 },
  { state: 'Chhattisgarh', region: 'Central', lokSabha: 11, rajyaSabha: 5 },
  { state: 'Haryana', region: 'North', lokSabha: 10, rajyaSabha: 5 },
  { state: 'Delhi (NCT)', region: 'UT', lokSabha: 7, rajyaSabha: 3 },
  { state: 'Jammu & Kashmir', region: 'UT', lokSabha: 5, rajyaSabha: 4 },
  { state: 'Uttarakhand', region: 'North', lokSabha: 5, rajyaSabha: 3 },
  { state: 'Himachal Pradesh', region: 'North', lokSabha: 4, rajyaSabha: 3 },
  { state: 'Arunachal Pradesh', region: 'Northeast', lokSabha: 2, rajyaSabha: 1 },
  { state: 'Goa', region: 'West', lokSabha: 2, rajyaSabha: 1 },
  { state: 'Manipur', region: 'Northeast', lokSabha: 2, rajyaSabha: 1 },
  { state: 'Meghalaya', region: 'Northeast', lokSabha: 2, rajyaSabha: 1 },
  { state: 'Tripura', region: 'Northeast', lokSabha: 2, rajyaSabha: 1 },
  { state: 'Dadra & Nagar Haveli and Daman & Diu', region: 'UT', lokSabha: 2, rajyaSabha: 0 },
  { state: 'Mizoram', region: 'Northeast', lokSabha: 1, rajyaSabha: 1 },
  { state: 'Nagaland', region: 'Northeast', lokSabha: 1, rajyaSabha: 1 },
  { state: 'Puducherry', region: 'UT', lokSabha: 1, rajyaSabha: 1 },
  { state: 'Sikkim', region: 'Northeast', lokSabha: 1, rajyaSabha: 1 },
  { state: 'Andaman & Nicobar Islands', region: 'UT', lokSabha: 1, rajyaSabha: 0 },
  { state: 'Chandigarh', region: 'UT', lokSabha: 1, rajyaSabha: 0 },
  { state: 'Ladakh', region: 'UT', lokSabha: 1, rajyaSabha: 0 },
  { state: 'Lakshadweep', region: 'UT', lokSabha: 1, rajyaSabha: 0 },
];

export interface BillStageRecord {
  step: string;
  title: string;
  articleRef: string;
  summary: string;
  citizenTouchpoint: string;
}

export const BILL_TO_ACT_STAGES: BillStageRecord[] = [
  {
    step: '01',
    title: 'Ministry Drafting & Public Consultation (PLCP)',
    articleRef: 'Pre-Legislative Policy (2014)',
    summary:
      'The sponsoring ministry drafts the proposed law, consults state governments and legal experts, and publishes the draft bill online for at least 30 days for public feedback before Union Cabinet approval.',
    citizenTouchpoint:
      'Citizens, industry bodies, and researchers can submit written comments directly to the ministry or on MyGov.',
  },
  {
    step: '02',
    title: 'First Reading (Introduction in Parliament)',
    articleRef: 'Articles 107 & 109',
    summary:
      'A Minister (Government Bill) or any MP (Private Member’s Bill) introduces the bill in Lok Sabha or Rajya Sabha (Money Bills can only originate in Lok Sabha). The bill is published in the Official Gazette.',
    citizenTouchpoint:
      'Full bill text and Statement of Objects & Reasons become publicly readable on sansad.in and PRS India.',
  },
  {
    step: '03',
    title: 'Parliamentary Standing / Select Committee Scrutiny',
    articleRef: 'Rules of Procedure (DRSC)',
    summary:
      'The Speaker or Chairman may refer the bill to a cross-party Department-Related Standing Committee (31 MPs) or Joint Parliamentary Committee for detailed clause-by-clause examination and expert witness testimony.',
    citizenTouchpoint:
      'Committees publish public notices inviting citizen memoranda and oral evidence from civil society and domain experts.',
  },
  {
    step: '04',
    title: 'Second & Third Reading (Debate, Amendments & Vote)',
    articleRef: 'Article 100',
    summary:
      'The House debates the bill’s core principles, votes on every individual clause and MP-proposed amendment, and finally votes to pass the bill in the originating House.',
    citizenTouchpoint:
      'Live telecast on Sansad TV and verbatim daily debates archived online so voters can inspect their MP’s position.',
  },
  {
    step: '05',
    title: 'Consideration by the Second House',
    articleRef: 'Articles 107, 108 & 110',
    summary:
      'The passed bill moves to the other House (Rajya Sabha or Lok Sabha), which may pass it, suggest amendments, or reject it. For Money Bills, Rajya Sabha may only recommend changes within 14 days.',
    citizenTouchpoint:
      'State-level federal concerns are raised in Rajya Sabha (Council of States) before national enactment.',
  },
  {
    step: '06',
    title: 'Presidential Assent & Gazette Notification',
    articleRef: 'Article 111',
    summary:
      'Once passed by both Houses (or a Joint Sitting under Article 108 for ordinary bill deadlocks), the bill goes to the President of Bharat. Upon assent, it becomes an Act of Parliament and takes effect via Gazette notification.',
    citizenTouchpoint:
      'Final enforceable statute and subordinate ministry rules are published on India Code (indiacode.nic.in).',
  },
];

export const BILL_TYPE_RULES = [
  {
    id: 'ordinary',
    name: 'Ordinary Bill',
    article: 'Articles 107–108',
    origin: 'Either Lok Sabha or Rajya Sabha',
    majority: 'Simple majority (>50% of members present & voting)',
    rajyaSabhaPower: 'Equal power to amend or reject (up to 6 months delay)',
    jointSitting: 'Yes — President can summon a Joint Sitting (Art. 108) to resolve deadlocks',
    examples: 'Bharatiya Nyaya Sanhita, DPDP Act 2023, RERA 2016',
  },
  {
    id: 'money',
    name: 'Money Bill',
    article: 'Article 110',
    origin: 'Lok Sabha ONLY (requires President’s prior recommendation & Speaker’s certification)',
    majority: 'Simple majority in Lok Sabha',
    rajyaSabhaPower: 'Cannot reject or amend; must return within 14 days with recommendations',
    jointSitting: 'No — Lok Sabha’s decision is final',
    examples: 'Annual Finance Bill, Appropriation Bills, Aadhaar Act 2016',
  },
  {
    id: 'constitutional',
    name: 'Constitutional Amendment Bill',
    article: 'Article 368',
    origin: 'Either Lok Sabha or Rajya Sabha',
    majority: 'Special majority (≥2/3 present & voting AND >50% of total House strength)',
    rajyaSabhaPower: 'Equal power; federal amendments also require ≥50% of State Legislatures to ratify',
    jointSitting: 'No — Must pass both Houses independently',
    examples: '101st Amendment (GST), 106th Amendment (Nari Shakti Vandan / Women’s Reservation)',
  },
];

export const ANNUAL_BUDGET_STAGES = [
  {
    month: 'Sep – Dec',
    stage: '01. Ministry Estimates & Pre-Budget Consultations',
    detail: 'Ministry of Finance collects spending demands from all Union ministries and holds consultations with farmers, industry, economists, and State Finance Ministers.',
  },
  {
    month: 'Jan 31',
    stage: '02. President’s Address & Economic Survey',
    detail: 'Budget Session opens; Chief Economic Adviser tables the annual Economic Survey reviewing macroeconomic performance and structural reforms.',
  },
  {
    month: 'Feb 1',
    stage: '03. Union Budget Presentation (Article 112)',
    detail: 'Finance Minister presents the Annual Financial Statement, Demand for Grants, and Finance Bill (tax proposals) in Lok Sabha.',
  },
  {
    month: 'Feb – Mar',
    stage: '04. Standing Committee Ministry Scrutiny',
    detail: 'Parliament goes into recess while 24 cross-party Standing Committees scrutinize ministry-wise spending proposals and publish audit reports.',
  },
  {
    month: 'Mar – Apr',
    stage: '05. Voting on Demands, Appropriation & Finance Bill',
    detail: 'Lok Sabha debates ministry grants, passes the Appropriation Bill (authorizing withdrawals from the Consolidated Fund of Bharat), and enacts the Finance Act.',
  },
  {
    month: 'Apr 1',
    stage: '06. New Financial Year Execution & CAG Audit',
    detail: 'Approved tax rates and ministry budgets take effect on April 1; spending is later audited independently by the Comptroller & Auditor General (CAG).',
  },
];

export const CITIZEN_PARTICIPATION_PORTALS = [
  {
    name: 'MyGov Open Policy Consultations',
    agency: 'MeitY / Government of Bharat',
    action: 'Comment on live draft policies, national missions, and citizen surveys',
    url: 'https://www.mygov.in/',
  },
  {
    name: 'Digital Sansad (Parliament of Bharat)',
    agency: 'Lok Sabha & Rajya Sabha Secretariats',
    action: 'Read live Bills, Standing Committee reports, MP questions, and daily debates',
    url: 'https://sansad.in/',
  },
  {
    name: 'India Code Digital Statute Repository',
    agency: 'Ministry of Law & Justice',
    action: 'Search official up-to-date full text of all Central & State Acts and Rules',
    url: 'https://www.indiacode.nic.in/',
  },
  {
    name: 'PRS Legislative Research Bill Track',
    agency: 'Independent Non-Partisan Research',
    action: 'Plain-language summaries of pending Bills, committee comparisons, and MP trackers',
    url: 'https://prsindia.org/billtrack',
  },
];
