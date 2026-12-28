import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, Compass, MapPin } from 'lucide-react';
import React, { useEffect, useState } from 'react';

const CYCLING_VERBS = ['curate', 'wander', 'adapt', 'discover'];

export const FooterSection: React.FC = () => {
  const [verbIdx, setVerbIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setVerbIdx((prev) => (prev + 1) % CYCLING_VERBS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  const scrollTo = (id: string) => {
    document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#050a08] text-[#f5f2eb] border-t border-emerald-950/60 overflow-hidden">
      <div className="max-w-[1140px] mx-auto px-5 sm:px-10 pt-16 pb-10 border-x border-white/10">
        {/* Two-tone Editorial Headline with Cycling Verb */}
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-400">
            <Compass className="h-3.5 w-3.5" />
            <span>GDG BuildSprint · Category 4: Local Experiences</span>
          </div>

          <h2 className="mt-4 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.03em] leading-[1.02]">
            <span className="text-white/50">Ready to </span>
            <span className="inline-block relative min-w-[170px] sm:min-w-[230px] align-bottom text-emerald-400 font-serif italic font-normal">
              <AnimatePresence mode="wait">
                <motion.span
                  key={CYCLING_VERBS[verbIdx]}
                  initial={{ y: 18, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -18, opacity: 0 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-block"
                >
                  {CYCLING_VERBS[verbIdx]}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="block text-white">Peshawar with confidence?</span>
          </h2>
        </div>

        {/* 3-Column Utility Grid */}
        <div className="mt-12 pt-8 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-8 text-xs">
          <div>
            <p className="font-semibold uppercase tracking-wider text-white/45">
              Curated Districts
            </p>
            <ul className="mt-3 space-y-2 text-white/80">
              <li className="flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-emerald-400" />
                Qissa Khwani & Mohallah Sethian
              </li>
              <li className="flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-emerald-400" />
                Bala Hisar & Ander Shehr Guilds
              </li>
              <li className="flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-emerald-400" />
                Namak Mandi, Saddar & Khyber Pass
              </li>
            </ul>
          </div>

          <div>
            <p className="font-semibold uppercase tracking-wider text-white/45">
              Planner Modules
            </p>
            <div className="mt-3 flex flex-col items-start gap-2 text-white/80">
              <button type="button" onClick={() => scrollTo('#planner')} className="hover:text-emerald-400 transition-colors">
                Trip-Planning Studio
              </button>
              <button type="button" onClick={() => scrollTo('#compare')} className="hover:text-emerald-400 transition-colors">
                Dual Route Comparison
              </button>
              <button type="button" onClick={() => scrollTo('#timeline')} className="hover:text-emerald-400 transition-colors">
                Four-Stop Timeline & Swaps
              </button>
              <button type="button" onClick={() => scrollTo('#approve')} className="hover:text-emerald-400 transition-colors">
                Pass Approval & Replanning
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between items-start sm:items-end">
            <button
              type="button"
              onClick={() => scrollTo('#hero')}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors"
            >
              <span>Back to Top</span>
              <ArrowUp className="h-3.5 w-3.5 text-emerald-400" />
            </button>
            <p className="mt-6 text-[11px] text-white/45 sm:text-right">
              Peshawar AI Planner · Explore smarter.
            </p>
          </div>
        </div>

        {/* Display Architectural Wordmark */}
        <div className="mt-14 pt-6 border-t border-white/10 select-none">
          <p className="text-[clamp(44px,11.5vw,146px)] font-semibold leading-[0.86] tracking-[-0.045em] text-white/[0.08] whitespace-nowrap">
            PESHAWAR AI
          </p>
        </div>
      </div>
    </footer>
  );
};
