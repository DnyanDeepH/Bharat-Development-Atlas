import { useMemo } from 'react';
import { Download, Printer, Shield, Plane, Anchor, Sun, Satellite, X } from 'lucide-react';
import { STATE_PROFILES, type StateProfile } from '../data/extendedModulesData';
import { NATIONAL_SDG_AVERAGE, STATE_SDG_SCORES } from '../data/advancedModulesData';
import {
  DEFENCE_BASES_3D,
  INFRA_HUBS_3D,
  ISRO_GROUND_STATIONS,
  PARLIAMENT_SEATS_BY_ID,
} from '../utils/bharatGeo3D';
import { downloadDataUrl } from '../utils/downloadSnapshot';

interface StateReportCardModalProps {
  stateId: string;
  onClose: () => void;
}

function resolveSdgScore(stateId: string): number | null {
  if (stateId === 'dnh-dd') return STATE_SDG_SCORES['dadra-nagar-haveli-daman-diu'] ?? null;
  return STATE_SDG_SCORES[stateId] ?? null;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(' ');
  let line = '';
  let drawn = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && i > 0) {
      drawn += 1;
      if (drawn >= maxLines) {
        ctx.fillText(`${line.trim()}…`, x, y);
        return y + lineHeight;
      }
      ctx.fillText(line, x, y);
      line = words[i];
      y += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

function generateStateReportPng(
  state: StateProfile,
  sdgScore: number | null,
  seats: { lokSabha: number; rajyaSabha: number; total: number } | undefined,
  hubNames: string[],
  defenceNames: string[]
): string {
  const W = 1240;
  const H = 1754; // A4 portrait proportion at 150 DPI
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Clean broadsheet white paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Subtle top navy bar
  ctx.fillStyle = '#1E3A8A';
  ctx.fillRect(0, 0, W, 18);

  // Masthead
  ctx.fillStyle = '#64748B';
  ctx.font = '600 20px "IBM Plex Mono", monospace';
  ctx.fillText('BHARAT DEVELOPMENT ATLAS  ·  ONE-PAGE STATE DOSSIER', 84, 92);

  ctx.fillStyle = '#1E3A8A';
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${state.region.toUpperCase()} REGION`, W - 84, 92);
  ctx.textAlign = 'left';

  // Thin divider
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(84, 118);
  ctx.lineTo(W - 84, 118);
  ctx.stroke();

  // State Title
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 78px "Fraunces", Georgia, serif';
  ctx.fillText(state.name, 84, 224);

  // Focus narrative
  ctx.fillStyle = '#475569';
  ctx.font = '400 27px "Plus Jakarta Sans", system-ui, sans-serif';
  const afterFocusY = wrapLines(ctx, state.keyFocus, 84, 286, W - 168, 40, 3);

  // 6-Cell KPI Grid (2 cols x 3 rows)
  const kpis: Array<{ label: string; value: string; sub: string; accent?: string }> = [
    { label: 'PER-CAPITA NSDP', value: state.perCapitaDisplay, sub: 'Current Prices (MoSPI / RBI)' },
    { label: 'RURAL TAP WATER', value: state.tapWaterDisplay, sub: 'Jal Jeevan Mission Coverage' },
    { label: 'RENEWABLE CAPACITY', value: `${state.renewableGw} GW`, sub: 'Installed RE (MNRE)' },
    { label: 'NATIONAL HIGHWAYS', value: `${state.highwaysKm.toLocaleString('en-IN')} km`, sub: 'Highway Network (MoRTH)' },
    { label: 'LITERACY RATE', value: `${state.literacyPct}%`, sub: 'NSO / PLFS Survey' },
    {
      label: 'PARLIAMENT SEATS',
      value: seats ? `${seats.lokSabha} LS · ${seats.rajyaSabha} RS` : '—',
      sub: seats ? `${seats.total} Total Elected MPs` : 'Sansad Representation',
      accent: '#6D28D9',
    },
  ];

  const gridTop = Math.max(afterFocusY + 34, 410);
  const colGap = 28;
  const rowGap = 24;
  const cardW = (W - 168 - colGap) / 2;
  const cardH = 166;

  kpis.forEach((k, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 84 + col * (cardW + colGap);
    const y = gridTop + row * (cardH + rowGap);

    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '600 18px "IBM Plex Mono", monospace';
    ctx.fillText(k.label, x + 28, y + 46);

    ctx.fillStyle = k.accent ?? '#1E3A8A';
    ctx.font = '600 44px "IBM Plex Mono", monospace';
    ctx.fillText(k.value, x + 28, y + 104);

    ctx.fillStyle = '#64748B';
    ctx.font = '400 19px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(k.sub, x + 28, y + 140);
  });

  // NITI Aayog SDG Composite Score Section
  const sdgTop = gridTop + 3 * cardH + 2 * rowGap + 56;
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 30px "Fraunces", Georgia, serif';
  ctx.fillText('NITI Aayog SDG India Index (2023–24)', 84, sdgTop);

  const barW = W - 168;
  const barY = sdgTop + 38;
  const scoreVal = sdgScore ?? NATIONAL_SDG_AVERAGE;

  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.roundRect(84, barY, barW, 34, 10);
  ctx.fill();

  ctx.fillStyle = scoreVal >= NATIONAL_SDG_AVERAGE ? '#059669' : '#D97706';
  ctx.beginPath();
  ctx.roundRect(84, barY, Math.max(24, (Math.min(100, scoreVal) / 100) * barW), 34, 10);
  ctx.fill();

  // National average marker line
  const natX = 84 + (NATIONAL_SDG_AVERAGE / 100) * barW;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(natX, barY - 10);
  ctx.lineTo(natX, barY + 44);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.fillText(`State Score: ${sdgScore ?? 'N/A'} / 100`, 84, barY + 72);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#475569';
  ctx.fillText(`National Average: ${NATIONAL_SDG_AVERAGE} / 100`, W - 84, barY + 72);
  ctx.textAlign = 'left';

  // Strategic Assets Box
  const assetTop = barY + 132;
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 30px "Fraunces", Georgia, serif';
  ctx.fillText('Key Strategic Infrastructure & Defence Footprint', 84, assetTop);

  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.roundRect(84, assetTop + 26, W - 168, 250, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1E3A8A';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('AVIATION, PORTS & CLEAN ENERGY PARKS', 112, assetTop + 68);
  ctx.fillStyle = '#334155';
  ctx.font = '400 23px "Plus Jakarta Sans", system-ui, sans-serif';
  wrapLines(
    ctx,
    hubNames.length > 0 ? hubNames.join('  ·  ') : 'State-wide regional airports, highways & renewable projects tracked in portal.',
    112,
    assetTop + 106,
    W - 224,
    34,
    2
  );

  ctx.fillStyle = '#BE123C';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('DEFENCE COMMANDS, AIRBASES & NAVAL INSTALLATIONS', 112, assetTop + 190);
  ctx.fillStyle = '#334155';
  ctx.font = '400 23px "Plus Jakarta Sans", system-ui, sans-serif';
  wrapLines(
    ctx,
    defenceNames.length > 0 ? defenceNames.join('  ·  ') : 'Protected under integrated regional Army, Air Force & Naval commands.',
    112,
    assetTop + 228,
    W - 224,
    34,
    2
  );

  // Footer Attribution
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, H - 122);
  ctx.lineTo(W - 84, H - 122);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '500 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Sources: ${state.officialNote} · NITI Aayog SDG Index 2023–24 · Sansad`, 84, H - 80);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`Generated ${new Date().toLocaleDateString('en-IN')}`, W - 84, H - 80);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}

export default function StateReportCardModal({
  stateId,
  onClose,
}: StateReportCardModalProps) {
  const state = useMemo(
    () => STATE_PROFILES.find((s) => s.id === stateId) ?? STATE_PROFILES[0],
    [stateId]
  );

  const seats = PARLIAMENT_SEATS_BY_ID[state.id];
  const sdgScore = resolveSdgScore(state.id);

  const stateHubs = useMemo(
    () => INFRA_HUBS_3D.filter((h) => h.stateId === state.id),
    [state.id]
  );

  const stateDefence = useMemo(
    () => DEFENCE_BASES_3D.filter((d) => d.stateId === state.id),
    [state.id]
  );

  const stateIsro = useMemo(() => {
    const idMap: Record<string, string> = {
      shar: 'andhra-pradesh',
      istrac: 'karnataka',
      vssc: 'kerala',
      sac: 'gujarat',
      mcf: 'madhya-pradesh',
      iprc: 'tamil-nadu',
    };
    return ISRO_GROUND_STATIONS.filter((st) => idMap[st.id] === state.id);
  }, [state.id]);

  const handleDownloadPng = () => {
    const dataUrl = generateStateReportPng(
      state,
      sdgScore,
      seats,
      stateHubs.map((h) => `${h.name} (${h.spec})`),
      stateDefence.map((d) => `${d.name} (${d.spec})`)
    );
    downloadDataUrl(dataUrl, `bharat-state-report-${state.id}.png`);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${state.name} printable one-page report card`}
      className="fixed inset-0 z-[70] bg-slate-950/75 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="relative w-full max-w-3xl bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-auto">
        {/* Action Bar (hidden on print) */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 bg-slate-50 dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              One-Page Printable Dossier · A4 Ready
            </div>
            <div className="text-sm font-semibold text-slate-950 dark:text-slate-50 truncate">
              {state.name} State Report Card
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1E3A8A] dark:bg-[#2563EB] text-white hover:bg-[#172E6E] dark:hover:bg-[#1D4ED8] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save PNG</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close state report card"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet */}
        <article
          id="printable-state-report"
          className="bg-white text-slate-900 p-6 sm:p-8 max-h-[78vh] overflow-y-auto print:max-h-none print:overflow-visible"
        >
          <div className="h-1.5 w-full bg-[#1E3A8A] rounded-full mb-5" />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 border-b border-slate-200 pb-3">
            <span>BHARAT DEVELOPMENT ATLAS · OFFICIAL STATE DOSSIER</span>
            <span className="font-semibold text-[#1E3A8A]">{state.region.toUpperCase()} REGION</span>
          </div>

          <header className="mt-4">
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-slate-950 tracking-tight">
              {state.name}
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">
              {state.keyFocus}
            </p>
          </header>

          {/* 6 KPI Summary Grid */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[10px] font-mono text-slate-500">PER-CAPITA NSDP</div>
              <div className="mt-1 font-mono text-lg sm:text-xl font-semibold text-[#1E3A8A] tabular-nums">
                {state.perCapitaDisplay}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">MoSPI / RBI</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[10px] font-mono text-slate-500">RURAL TAP WATER</div>
              <div className="mt-1 font-mono text-lg sm:text-xl font-semibold text-[#0284C7] tabular-nums">
                {state.tapWaterDisplay}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">Jal Jeevan Mission</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[10px] font-mono text-slate-500">RENEWABLE ENERGY</div>
              <div className="mt-1 font-mono text-lg sm:text-xl font-semibold text-emerald-700 tabular-nums">
                {state.renewableGw} GW
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">Installed RE (MNRE)</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[10px] font-mono text-slate-500">NATIONAL HIGHWAYS</div>
              <div className="mt-1 font-mono text-lg sm:text-xl font-semibold text-amber-700 tabular-nums">
                {state.highwaysKm.toLocaleString('en-IN')} km
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">MoRTH Network</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[10px] font-mono text-slate-500">LITERACY RATE</div>
              <div className="mt-1 font-mono text-lg sm:text-xl font-semibold text-slate-900 tabular-nums">
                {state.literacyPct}%
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">NSO / PLFS</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-[10px] font-mono text-slate-500">PARLIAMENT SEATS</div>
              <div className="mt-1 font-mono text-lg sm:text-xl font-semibold text-violet-700 tabular-nums">
                {seats ? `${seats.lokSabha} LS · ${seats.rajyaSabha} RS` : '—'}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                {seats ? `${seats.total} Total Elected MPs` : 'Sansad'}
              </div>
            </div>
          </div>

          {/* NITI Aayog SDG Benchmark Bar */}
          {sdgScore !== null && (
            <div className="mt-6 rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-serif text-base font-semibold text-slate-950">
                  NITI Aayog SDG India Index (2023–24)
                </span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {sdgScore} / 100
                  <span className="ml-2 font-normal text-slate-500">
                    (National Avg: {NATIONAL_SDG_AVERAGE})
                  </span>
                </span>
              </div>
              <div className="relative mt-3 h-3 w-full bg-slate-200 rounded-full overflow-visible">
                <div
                  className={`h-full rounded-full ${
                    sdgScore >= NATIONAL_SDG_AVERAGE ? 'bg-emerald-600' : 'bg-amber-500'
                  }`}
                  style={{ width: `${Math.min(100, sdgScore)}%` }}
                />
                <div
                  title={`National Avg: ${NATIONAL_SDG_AVERAGE}`}
                  className="absolute top-[-3px] bottom-[-3px] w-0.5 bg-slate-950"
                  style={{ left: `${NATIONAL_SDG_AVERAGE}%` }}
                />
              </div>
            </div>
          )}

          {/* Strategic Infrastructure, Defence & ISRO Installations */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/70">
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#1E3A8A]">
                <Plane className="w-3.5 h-3.5" aria-hidden="true" />
                <Anchor className="w-3.5 h-3.5" aria-hidden="true" />
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span>STRATEGIC HUBS</span>
              </div>
              {stateHubs.length > 0 ? (
                <ul className="mt-2 space-y-1.5 text-slate-700">
                  {stateHubs.map((h) => (
                    <li key={h.id} className="leading-snug">
                      <span className="font-semibold text-slate-900">{h.shortName}</span>
                      <span className="text-slate-500"> · {h.spec}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-slate-500 leading-relaxed">
                  Served by regional airports, national highway corridors &amp; clean energy projects tracked across the atlas.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/70">
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-rose-700">
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>DEFENCE &amp; AEROSPACE</span>
              </div>
              {stateDefence.length > 0 || stateIsro.length > 0 ? (
                <ul className="mt-2 space-y-1.5 text-slate-700">
                  {stateDefence.map((d) => (
                    <li key={d.id} className="leading-snug">
                      <span className="font-semibold text-slate-900">{d.shortName}</span>
                      <span className="text-slate-500"> · {d.spec}</span>
                    </li>
                  ))}
                  {stateIsro.map((s) => (
                    <li key={s.id} className="leading-snug inline-flex items-center gap-1">
                      <Satellite className="w-3 h-3 text-amber-600 shrink-0" aria-hidden="true" />
                      <span className="font-semibold text-slate-900">{s.shortName}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-slate-500 leading-relaxed">
                  Protected under Bharat’s integrated regional Army, Air Force &amp; Naval commands and national satellite network.
                </p>
              )}
            </div>
          </div>

          <footer className="mt-6 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Sources: {state.officialNote} · NITI Aayog · Sansad</span>
            <span className="font-mono">Printed {new Date().toLocaleDateString('en-IN')}</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
