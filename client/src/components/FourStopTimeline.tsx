import { AnimatePresence, motion } from 'framer-motion';
import {
  Accessibility,
  ArrowRightLeft,
  BadgePercent,
  Car,
  CheckCircle2,
  ChevronDown,
  Clock,
  Info,
  Lock,
  MapPin,
  Navigation,
  ShieldAlert,
  Sparkles,
  Sun,
  Umbrella,
  Unlock,
} from 'lucide-react';
import React, { useState } from 'react';
import type { FictionalVenue, ItineraryOption, TimelineStop } from '@shared/types';

interface FourStopTimelineProps {
  option: ItineraryOption;
  allPlaces: FictionalVenue[];
  isMutating: boolean;
  onCompleteStop: (stopNumber: number, actualSpentPkr?: number) => void;
  onToggleLock: (stopNumber: number, locked: boolean) => void;
  onSwapStop: (stopNumber: number, newPlaceId: string) => void;
}

export const FourStopTimeline: React.FC<FourStopTimelineProps> = ({
  option,
  allPlaces,
  isMutating,
  onCompleteStop,
  onToggleLock,
  onSwapStop,
}) => {
  const [expandedStops, setExpandedStops] = useState<Record<number, boolean>>({ 1: true });
  const [swapOpenFor, setSwapOpenFor] = useState<number | null>(null);

  const toggleDetails = (stopNum: number) => {
    setExpandedStops((prev) => ({ ...prev, [stopNum]: !prev[stopNum] }));
  };

  const activePlaceIds = new Set(option.stops.map((s) => s.placeId));
  const completedCount = option.stops.filter((s) => s.status === 'completed').length;

  return (
    <section id="timeline" className="section-divider scroll-mt-24 py-16 sm:py-20">
      <div className="editorial-rail px-5 sm:px-10">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8"
        >
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              <Navigation className="h-3.5 w-3.5" />
              <span>Four-Stop Chronological Timeline</span>
            </div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
              {option.title}{' '}
              <span className="font-serif italic font-normal text-emerald-700 dark:text-emerald-400">
                step by step.
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 font-medium">
              {completedCount}/4 Completed · Fictional Demo Venues
            </span>
          </div>
        </motion.div>

        {/* Vertical Timeline Rail */}
        <div className="relative pl-4 sm:pl-8 space-y-6">
          <div
            aria-hidden="true"
            className="absolute left-[23px] sm:left-[39px] top-6 bottom-6 w-[2px] bg-gradient-to-b from-emerald-600 via-emerald-500/40 to-emerald-700/15"
          />

          <AnimatePresence mode="popLayout">
            {option.stops.map((stop, idx) => (
              <TimelineCard
                key={`${option.id}-${stop.stopNumber}-${stop.placeId}-${stop.status}`}
                stop={stop}
                index={idx}
                isExpanded={Boolean(expandedStops[stop.stopNumber])}
                isSwapOpen={swapOpenFor === stop.stopNumber}
                swapChoices={allPlaces.filter((p) => !activePlaceIds.has(p.id)).slice(0, 4)}
                isMutating={isMutating}
                onComplete={() => onCompleteStop(stop.stopNumber, stop.estimatedCostPkr)}
                onToggleDetails={() => toggleDetails(stop.stopNumber)}
                onToggleLock={() => onToggleLock(stop.stopNumber, !stop.locked)}
                onToggleSwapMenu={() =>
                  setSwapOpenFor((prev) => (prev === stop.stopNumber ? null : stop.stopNumber))
                }
                onConfirmSwap={(placeId) => {
                  setSwapOpenFor(null);
                  onSwapStop(stop.stopNumber, placeId);
                }}
              />
            ))}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};

interface TimelineCardProps {
  stop: TimelineStop;
  index: number;
  isExpanded: boolean;
  isSwapOpen: boolean;
  swapChoices: FictionalVenue[];
  isMutating: boolean;
  onComplete: () => void;
  onToggleDetails: () => void;
  onToggleLock: () => void;
  onToggleSwapMenu: () => void;
  onConfirmSwap: (placeId: string) => void;
}

const TimelineCard: React.FC<TimelineCardProps> = ({
  stop,
  index,
  isExpanded,
  isSwapOpen,
  swapChoices,
  isMutating,
  onComplete,
  onToggleDetails,
  onToggleLock,
  onToggleSwapMenu,
  onConfirmSwap,
}) => {
  const isCompleted = stop.status === 'completed';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: stop.justReplaced ? 26 : 0, y: 18, scale: stop.justReplaced ? 0.97 : 1 }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -20, scale: 0.97 }}
      transition={{ duration: 0.45, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
      className="relative pl-6 sm:pl-9"
    >
      {/* Stop Node Marker */}
      <div
        className={`absolute left-0 top-6 flex h-9 w-9 items-center justify-center rounded-full font-mono text-xs font-bold ring-4 ring-[var(--bg-page)] transition-colors ${
          isCompleted
            ? 'bg-emerald-600 text-warmWhite'
            : stop.locked
              ? 'bg-emerald-800 dark:bg-emerald-400 text-warmWhite dark:text-obsidian'
              : 'bg-[var(--bg-surface)] text-emerald-800 dark:text-emerald-300 border-2 border-emerald-600/60'
        }`}
      >
        {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : `0${stop.stopNumber}`}
      </div>

      {/* Main Stop Card */}
      <div
        className={`rounded-[22px] bg-[var(--bg-surface)] border p-4 sm:p-5 transition-all ${
          stop.justReplaced
            ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-card'
            : isCompleted
              ? 'border-emerald-600/50 bg-emerald-500/[0.04]'
              : stop.locked
                ? 'border-emerald-600/60 dark:border-emerald-400/60 shadow-sm'
                : 'border-[var(--border-subtle)]'
        }`}
      >
        {/* Replacement Animation Banner */}
        {stop.justReplaced && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-600/15 dark:bg-emerald-400/15 border border-emerald-600/30 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200"
          >
            <span className="font-semibold">
              Replanned Stop: {stop.replacementReason ?? 'Updated for new constraints'}
            </span>
            {stop.previousPlaceTitle && (
              <span className="text-[11px] opacity-80">
                Replaced: {stop.previousPlaceTitle.replace(' (Fictional)', '')}
              </span>
            )}
          </motion.div>
        )}

        <div className="flex flex-col md:flex-row gap-4 sm:gap-5">
          {/* Thumbnail */}
          <div className="relative w-full md:w-48 shrink-0 aspect-[4/3] overflow-hidden rounded-[14px]">
            <img
              src={stop.image}
              alt={stop.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <span className="absolute top-2 left-2 rounded-full bg-black/65 backdrop-blur-md px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-200 border border-white/15">
              Fictional Demo
            </span>
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/65 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-medium text-white border border-white/15">
              {stop.indoor ? (
                <>
                  <Umbrella className="h-2.5 w-2.5 text-emerald-300" />
                  <span>{stop.shelterType}</span>
                </>
              ) : (
                <>
                  <Sun className="h-2.5 w-2.5 text-amber-300" />
                  <span>Open-Air</span>
                </>
              )}
            </span>
          </div>

          {/* Primary Metadata */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 dark:bg-emerald-400/15 px-2.5 py-0.5 font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                  <Clock className="h-3 w-3" />
                  {stop.timeSlot}
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                  <MapPin className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  {stop.zone}
                </span>
                {isCompleted && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 text-warmWhite px-2.5 py-0.5 text-[10px] font-semibold">
                    <CheckCircle2 className="h-3 w-3" />
                    Completed · Spend Retained
                  </span>
                )}
              </div>

              <div className="text-right">
                <span className="font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                  PKR {(stop.actualSpentPkr ?? stop.estimatedCostPkr).toLocaleString()}
                </span>
                {stop.discountSavedPkr > 0 && (
                  <span className="ml-2 inline-flex items-center gap-0.5 text-[10px] font-mono text-emerald-700 dark:text-emerald-400">
                    <BadgePercent className="h-3 w-3" />
                    -{stop.discountSavedPkr}
                  </span>
                )}
              </div>
            </div>

            <h3 className="mt-2 text-lg sm:text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              {stop.title}
            </h3>

            {/* Transit + Opening Hours Strip */}
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <Car className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                {stop.transitFromPrev.vehicleName.replace(' (Mock)', '')}: {stop.transitFromPrev.distanceKm} km (
                {stop.transitFromPrev.minutes} min · PKR {stop.transitFromPrev.farePkr})
              </span>
              <span>·</span>
              <span className={stop.hoursValid ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-600'}>
                Hours: {stop.openingHoursToday}
              </span>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 mr-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Why selected:
              </span>
              {stop.whyChosen}
            </p>

            {/* Stop Action Controls */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {!isCompleted && (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={onComplete}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-warmWhite dark:text-obsidian px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Complete Stop</span>
                </button>
              )}

              {!isCompleted && (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={onToggleLock}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                    stop.locked
                      ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 border-emerald-600/50'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-emerald-600/50'
                  }`}
                >
                  {stop.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                  <span>{stop.locked ? 'Pinned' : 'Pin Stop'}</span>
                </button>
              )}

              {!isCompleted && (
                <button
                  type="button"
                  disabled={isMutating || swapChoices.length === 0}
                  onClick={onToggleSwapMenu}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                    isSwapOpen
                      ? 'border-emerald-600 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-emerald-600/50'
                  }`}
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  <span>Swap Stop</span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleDetails}
                aria-expanded={isExpanded}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors ml-auto"
              >
                <span>{isExpanded ? 'Hide Brief' : 'Details & Offers'}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Inline Stop Swapper Drawer */}
        <AnimatePresence initial={false}>
          {isSwapOpen && !isCompleted && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-[var(--border-rail)]">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] mb-2.5">
                  Choose an accessible fictional Peshawar alternative for Stop 0{stop.stopNumber}:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {swapChoices.map((alt) => (
                    <button
                      key={alt.id}
                      type="button"
                      disabled={isMutating}
                      onClick={() => onConfirmSwap(alt.id)}
                      className="group flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-emerald-600 p-2 text-left transition-colors"
                    >
                      <img
                        src={alt.image}
                        alt={alt.name}
                        className="h-11 w-11 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                          {alt.name.replace(' (Fictional)', '')}
                        </p>
                        <p className="truncate text-[10px] text-[var(--text-muted)]">
                          {alt.zone} · {alt.accessibility.indoor ? 'Indoor' : 'Open-Air'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expandable Insider Brief */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-[var(--border-rail)] grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-[var(--bg-subtle)] p-3 border border-[var(--border-rail)]">
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Highlight & Offers</span>
                  </div>
                  <p className="mt-1 text-[var(--text-secondary)] leading-relaxed">
                    {stop.signatureHighlight}
                  </p>
                  {stop.appliedOfferLabels.length > 0 && (
                    <p className="mt-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                      Offer: {stop.appliedOfferLabels.join(', ')}
                    </p>
                  )}
                </div>

                <div className="rounded-xl bg-[var(--bg-subtle)] p-3 border border-[var(--border-rail)]">
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <Info className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Local Tip</span>
                  </div>
                  <p className="mt-1 text-[var(--text-secondary)] leading-relaxed">
                    {stop.insiderTip}
                  </p>
                </div>

                <div className="rounded-xl bg-[var(--bg-subtle)] p-3 border border-[var(--border-rail)]">
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <Accessibility className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Accessibility & Etiquette</span>
                  </div>
                  <p className="mt-1 text-[var(--text-secondary)] leading-relaxed">
                    {stop.etiquetteNote}
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                    Step-free: {stop.wheelchairStepFree ? 'Yes' : 'No'} · Limited-walk:{' '}
                    {stop.limitedWalkFriendly ? 'Yes' : 'No'}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
