import { motion } from 'framer-motion';
import {
  Accessibility,
  BadgePercent,
  Car,
  CheckCircle2,
  Clock,
  Footprints,
  Sparkles,
  Sun,
} from 'lucide-react';
import React from 'react';
import type { ItineraryOption, OptionRecommendation } from '@shared/types';

interface ComparisonCardsProps {
  options: [ItineraryOption, ItineraryOption];
  recommendation: OptionRecommendation;
  selectedOptionId: 'option-a' | 'option-b';
  onSelectOption: (optionId: 'option-a' | 'option-b') => void;
  isMutating: boolean;
}

export const ComparisonCards: React.FC<ComparisonCardsProps> = ({
  options,
  recommendation,
  selectedOptionId,
  onSelectOption,
  isMutating,
}) => {
  const [optA, optB] = options;
  const costDiff = Math.abs(optA.totalCostPkr - optB.totalCostPkr);
  const cheaperLabel =
    optA.totalCostPkr === optB.totalCostPkr
      ? 'Equal PKR cost'
      : optA.totalCostPkr < optB.totalCostPkr
        ? `Option A saves PKR ${costDiff.toLocaleString()}`
        : `Option B saves PKR ${costDiff.toLocaleString()}`;

  return (
    <section id="compare" className="section-divider scroll-mt-24 py-16 sm:py-20">
      <div className="editorial-rail px-5 sm:px-10">
        {/* Header + Trade-off Strip */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6"
        >
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Dual Itinerary Comparison & Recommendation</span>
            </div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
              Compare two timed{' '}
              <span className="font-serif italic font-normal text-emerald-700 dark:text-emerald-400">
                4-stop routes side by side.
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-[var(--text-secondary)]">
              {cheaperLabel}
            </span>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-[var(--text-secondary)]">
              Transit: {optA.transportVehicle.totalTransitMinutes}m vs {optB.transportVehicle.totalTransitMinutes}m
            </span>
          </div>
        </motion.div>

        {/* AI Recommendation Callout */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="mb-7 rounded-[20px] border border-emerald-600/35 bg-emerald-500/[0.08] dark:bg-emerald-500/[0.1] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{recommendation.headline}</span>
            </div>
            <span className="rounded-full bg-emerald-700 dark:bg-emerald-400 text-warmWhite dark:text-obsidian px-3 py-0.5 text-[11px] font-semibold">
              User Approval Required Below
            </span>
          </div>
          <ul className="mt-2.5 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs text-[var(--text-secondary)]">
            {recommendation.reasons.map((r, i) => (
              <li
                key={i}
                className="rounded-xl bg-[var(--bg-surface)]/80 border border-[var(--border-rail)] px-3 py-2 leading-relaxed"
              >
                {r}
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Two Comparison Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {options.map((opt) => {
            const isSelected = selectedOptionId === opt.id;
            const isRecommended = recommendation.recommendedOptionId === opt.id;
            return (
              <motion.article
                key={opt.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className={`relative rounded-[24px] p-5 sm:p-6 bg-[var(--bg-surface)] border transition-shadow ${
                  isSelected
                    ? 'border-emerald-600 dark:border-emerald-400 shadow-card dark:shadow-cardDark'
                    : 'border-[var(--border-subtle)] hover:border-emerald-600/40'
                }`}
              >
                {isSelected && (
                  <motion.div
                    layoutId="selectedComparisonRing"
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="pointer-events-none absolute -inset-[1px] rounded-[24px] ring-2 ring-emerald-600/60 dark:ring-emerald-400/60"
                  />
                )}

                {/* Media Header */}
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[16px]">
                  <img
                    src={opt.heroImage}
                    alt={opt.title}
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-black/60 backdrop-blur-md border border-white/15 px-3 py-1 text-xs font-semibold text-white">
                      {opt.label}
                    </span>
                    <span className="rounded-full bg-emerald-500/90 px-3 py-1 text-xs font-semibold text-obsidian">
                      {isRecommended ? 'Recommended' : opt.badge}
                    </span>
                  </div>

                  {isSelected && (
                    <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-950/85 border border-emerald-400/50 px-3 py-1 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Active Route</span>
                    </div>
                  )}

                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <h3 className="text-xl sm:text-2xl font-semibold tracking-tight leading-tight">
                      {opt.title}
                    </h3>
                    <p className="mt-1 text-xs text-white/85 line-clamp-2">{opt.tagline}</p>
                  </div>
                </div>

                {/* Key Metric Grid: Cost, Travel, Hours, Accessibility */}
                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <MetricTile
                    label="Net Cost"
                    value={`PKR ${opt.totalCostPkr.toLocaleString()}`}
                    highlight={opt.validation.budgetValid}
                  />
                  <MetricTile
                    label="Travel"
                    value={`${opt.transportVehicle.totalTransitMinutes}m · ${Math.round(opt.transportVehicle.totalDistanceKm)}km`}
                    icon={<Car className="h-3 w-3" />}
                  />
                  <MetricTile
                    label="Walk Load"
                    value={`${opt.walkingDistanceKm} km`}
                    icon={<Footprints className="h-3 w-3" />}
                  />
                  <MetricTile
                    label="Discounts"
                    value={`-PKR ${opt.validation.totalDiscountSavedPkr.toLocaleString()}`}
                    icon={<BadgePercent className="h-3 w-3" />}
                  />
                </div>

                {/* Verification Badges: Opening Hours, Accessibility, Transport, Shelter */}
                <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-medium">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 border ${
                      opt.validation.openingHoursValid
                        ? 'border-emerald-600/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    {opt.validation.openingHoursValid ? 'Opening Hours Valid' : 'Check Hours'}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 border ${
                      opt.validation.accessibilityMatch
                        ? 'border-emerald-600/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    <Accessibility className="h-3 w-3" />
                    Accessibility {opt.accessibilityScore}%
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
                    <Sun className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    Indoor {opt.indoorRatio}%
                  </span>

                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[var(--text-secondary)]">
                    <Car className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    {opt.transportVehicle.name.replace(' (Mock)', '')}
                  </span>
                </div>

                {/* Eligible Discounts List */}
                {opt.validation.appliedOffers.length > 0 && (
                  <div className="mt-3 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-[11px] text-[var(--text-secondary)] border border-[var(--border-rail)]">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      Applied Discounts:{' '}
                    </span>
                    {opt.validation.appliedOffers.join(' · ')}
                  </div>
                )}

                {/* 4-Stop Sequence */}
                <div className="mt-4">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    4-Stop Timed Sequence
                  </span>
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {opt.stops.map((stop) => (
                      <div
                        key={stop.stopNumber}
                        className="flex items-center gap-2.5 rounded-xl border border-[var(--border-rail)] bg-[var(--bg-subtle)]/70 px-2.5 py-2"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-700/15 dark:bg-emerald-400/20 font-mono text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                          0{stop.stopNumber}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {stop.title.replace(' (Fictional)', '')}
                          </p>
                          <p className="truncate text-[10px] text-[var(--text-muted)]">
                            {stop.timeSlot} · PKR {stop.estimatedCostPkr.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Button */}
                <div className="mt-5 pt-4 border-t border-[var(--border-rail)] flex items-center justify-between gap-3">
                  <span className="text-xs text-[var(--text-muted)]">
                    PKR {opt.budget.perPersonPkr.toLocaleString()} / traveler
                  </span>

                  <motion.button
                    type="button"
                    disabled={isSelected || isMutating}
                    whileHover={{ scale: isSelected ? 1 : 1.02 }}
                    whileTap={{ scale: isSelected ? 1 : 0.98 }}
                    onClick={() => onSelectOption(opt.id)}
                    className={`rounded-full px-5 py-2 text-xs font-semibold tracking-tight transition-colors ${
                      isSelected
                        ? 'bg-emerald-600/15 dark:bg-emerald-400/20 text-emerald-800 dark:text-emerald-300 cursor-default'
                        : 'bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-warmWhite dark:text-obsidian shadow-sm'
                    }`}
                  >
                    {isSelected ? 'Currently Active Route' : `Select ${opt.label}`}
                  </motion.button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const MetricTile: React.FC<{
  label: string;
  value: string;
  icon?: React.ReactNode;
  highlight?: boolean;
}> = ({ label, value, icon, highlight }) => (
  <div
    className={`rounded-xl p-2.5 border ${
      highlight
        ? 'border-emerald-600/30 bg-emerald-500/[0.07] dark:bg-emerald-400/10'
        : 'border-[var(--border-rail)] bg-[var(--bg-subtle)]/60'
    }`}
  >
    <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
      {icon}
      <span>{label}</span>
    </div>
    <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)] whitespace-nowrap">
      {value}
    </p>
  </div>
);
