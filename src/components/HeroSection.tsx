import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDownRight, ArrowRight } from 'lucide-react';
import heroPanoramaImg from '../assets/images/hero_bharat_panorama_1797678262839.jpg';
import { HERO_TRACKS, MACRO_PROOF_STRIP } from '../data/developmentData';
import { useLanguage } from '../i18n/LanguageContext';
import type { WorkspaceView } from './WorkspaceBar';

interface HeroSectionProps {
  onNavigateView: (view: WorkspaceView, subModuleId?: string) => void;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;
const TRACK_SPRING = { type: 'spring' as const, stiffness: 440, damping: 34 };

export default function HeroSection({ onNavigateView }: HeroSectionProps) {
  const [selectedTrackId, setSelectedTrackId] = useState(HERO_TRACKS[0].id);
  const { t } = useLanguage();
  const activeTrack =
    HERO_TRACKS.find((track) => track.id === selectedTrackId) ?? HERO_TRACKS[0];

  return (
    <section className="bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8 sm:pt-6 sm:pb-10 lg:pt-8 lg:pb-12 space-y-6 sm:space-y-8">
        {/* Two-column editorial split with equal stretched height */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left: Authoritative Editorial Framing */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: EASE_OUT }}
            className="lg:col-span-7 flex flex-col justify-between"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-4">
                <span>{t.hero.kicker1}</span>
                <span aria-hidden="true">·</span>
                <span>{t.hero.kicker2}</span>
                <span aria-hidden="true">·</span>
                <span>{t.hero.kicker3}</span>
              </div>

              <h1 className="font-serif text-[1.95rem] sm:text-4xl lg:text-[3.05rem] font-semibold tracking-tight text-slate-950 dark:text-slate-50 leading-[1.13] max-w-2xl text-balance">
                {t.hero.headline}
              </h1>

              <p className="mt-5 text-base sm:text-[17px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {t.hero.deck}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigateView('indicators', 'time-machine')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] dark:bg-[#2563EB] hover:bg-[#172E6E] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E3A8A] dark:focus-visible:ring-offset-[#111827]"
              >
                <span>{t.actions.exploreIndicators}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() =>
                  onNavigateView('fiscal-sources', 'context-sources')
                }
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-[#1E3A8A] dark:hover:text-[#60A5FA] transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded-lg"
              >
                <span>{t.actions.readContext}</span>
                <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>

          {/* Right: Interactive Decade Snapshot Comparator */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.08, ease: EASE_OUT }}
            className="lg:col-span-5 flex flex-col"
          >
            <div className="h-full bg-[#F8FAFC] dark:bg-[#162033] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="font-sans text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t.hero.comparatorTitle}
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    2014 vs. 2025–26
                  </span>
                </div>

                {/* Interactive Segmented Control with sliding layoutId highlight */}
                <div
                  role="tablist"
                  aria-label="Headline growth sectors"
                  className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg mb-6"
                >
                  {HERO_TRACKS.map((track) => {
                    const isActive = track.id === activeTrack.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setSelectedTrackId(track.id)}
                        className={`relative px-2.5 py-2 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] dark:focus-visible:ring-[#60A5FA] ${
                          isActive
                            ? 'text-slate-950 dark:text-slate-50'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="hero-track-active-bg"
                            transition={TRACK_SPRING}
                            className="absolute inset-0 bg-white dark:bg-slate-700 rounded-md shadow-xs"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10">{track.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Track Comparison Bars with AnimatePresence */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTrack.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE_OUT }}
                    className="space-y-4"
                  >
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        {activeTrack.metricTitle}
                      </div>
                      <div className="mt-1 font-mono text-lg sm:text-xl font-semibold text-[#1E3A8A] dark:text-[#60A5FA] tabular-nums">
                        {activeTrack.highlightStat}
                      </div>
                    </div>

                    {/* Baseline Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          Baseline ({activeTrack.baselineYear})
                        </span>
                        <span className="font-mono font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                          {activeTrack.baselineValue}
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-slate-200 dark:bg-slate-700/80 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: activeTrack.baselineRatio / 100 }}
                          transition={{
                            type: 'spring',
                            stiffness: 240,
                            damping: 28,
                          }}
                          className="h-full w-full bg-slate-400 dark:bg-slate-500 rounded-full origin-left"
                        />
                      </div>
                    </div>

                    {/* Latest Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="text-slate-900 dark:text-slate-100 font-semibold">
                          Latest ({activeTrack.latestYear})
                        </span>
                        <span className="font-mono font-semibold text-slate-950 dark:text-slate-50 tabular-nums">
                          {activeTrack.latestValue}
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-slate-200 dark:bg-slate-700/80 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: activeTrack.latestRatio / 100 }}
                          transition={{
                            type: 'spring',
                            stiffness: 220,
                            damping: 26,
                            delay: 0.05,
                          }}
                          className="h-full w-full bg-[#1E3A8A] dark:bg-[#3B82F6] rounded-full origin-left"
                        />
                      </div>
                    </div>

                    <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      {activeTrack.summary}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                Source:{' '}
                <span className="text-slate-700 dark:text-slate-200">
                  {activeTrack.source}
                </span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-Width Bespoke Architectural Editorial Panorama Illustration */}
        <motion.figure
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.14, ease: EASE_OUT }}
          className="relative"
        >
          <div className="relative h-44 sm:h-56 lg:h-[268px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-[#E2E8F0] via-[#F1F5F9] to-[#E2E8F0] dark:from-[#0F172A] dark:via-[#1E293B] dark:to-[#0F172A]">
            <img
              src={heroPanoramaImg}
              alt="Editorial architectural vector illustration of contemporary Bharat showing a cable-stayed highway bridge, aerodynamic high-speed passenger train, solar farm arrays, wind turbines, and circular parliament dome"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-[center_28%] dark:brightness-[0.84] dark:contrast-[1.06] transition-transform duration-700 ease-out hover:scale-[1.015]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/12 to-transparent"
            />
            <div className="absolute bottom-3.5 left-4 right-4 sm:bottom-4 sm:left-6 sm:right-6 flex flex-wrap items-end justify-between gap-3">
              <div className="max-w-xl">
                <div className="text-[11px] font-mono tracking-wider uppercase text-amber-200/95">
                  Fig. 00 · Architectural Panorama
                </div>
                <p className="mt-0.5 font-serif text-sm sm:text-base font-medium text-white leading-snug">
                  Mobility corridors, clean energy parks, digital public rails &amp; federal institutions tracked side-by-side.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateView('defence-roadmap', 'mega-projects')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-950/65 hover:bg-[#1E3A8A] backdrop-blur-sm border border-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explore Mega Projects</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.figure>
      </div>

      {/* Full-width 4-column Macro Proof Strip below hero split */}
      <div className="border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
            {MACRO_PROOF_STRIP.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.34,
                  delay: 0.16 + idx * 0.05,
                  ease: EASE_OUT,
                }}
                className="py-4 sm:py-5 sm:px-6 first:sm:pl-0 last:sm:pr-0"
              >
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {item.label}
                </div>
                <div className="mt-1 font-mono text-2xl sm:text-[26px] font-semibold text-slate-950 dark:text-slate-50 tabular-nums tracking-tight">
                  {item.value}
                </div>
                <div className="mt-1 text-xs text-slate-700 dark:text-slate-300 font-medium">
                  {item.delta}
                </div>
                <div className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Source: {item.source}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
