import { motion } from 'framer-motion';
import {
  Accessibility,
  Calendar,
  Camera,
  Car,
  Clock,
  Coffee,
  Compass,
  Loader2,
  MapPin,
  Minus,
  Play,
  Plus,
  ShoppingBag,
  Sparkles,
  Users,
  Utensils,
  Wind,
} from 'lucide-react';
import React from 'react';
import type {
  DayOfWeek,
  DietaryType,
  HealthResponse,
  MobilityRequirement,
  MoodType,
  PlannerPreferences,
  PresetScenario,
  StartingArea,
  TransportPreference,
} from '@shared/types';

interface PlannerDashboardProps {
  preferences: PlannerPreferences;
  onChangePreferences: React.Dispatch<React.SetStateAction<PlannerPreferences>>;
  presets: PresetScenario[];
  health: HealthResponse | null;
  isGenerating: boolean;
  onGenerate: () => void;
  onSelectPreset: (preset: PresetScenario) => void;
  onRunOfficialDemo: () => void;
}

const MOOD_OPTIONS: Array<{ id: MoodType; label: string; desc: string; icon: React.ReactNode }> = [
  { id: 'heritage', label: 'Heritage', desc: 'Forts & havelis', icon: <Compass className="h-4 w-4" /> },
  { id: 'culinary', label: 'Culinary', desc: 'Karahi & Kahwa', icon: <Utensils className="h-4 w-4" /> },
  { id: 'photography', label: 'Architecture', desc: 'Golden light spots', icon: <Camera className="h-4 w-4" /> },
  { id: 'relaxed', label: 'Relaxed', desc: 'Galleries & views', icon: <Wind className="h-4 w-4" /> },
];

const MOBILITY_OPTIONS: Array<{ id: MobilityRequirement; label: string }> = [
  { id: 'standard', label: 'Standard' },
  { id: 'limited-walking', label: 'Limited Walk' },
  { id: 'wheelchair-step-free', label: 'Step-Free' },
];

const DIETARY_OPTIONS: Array<{ id: DietaryType; label: string }> = [
  { id: 'family-mild', label: 'Family Mild & Halal' },
  { id: 'halal-street', label: 'Charcoal & Street' },
  { id: 'vegetarian-friendly', label: 'Vegetarian Friendly' },
  { id: 'tea-sweets', label: 'Kahwa & Sweets' },
];

const STARTING_AREAS: StartingArea[] = [
  'Saddar',
  'University Town',
  'Hayatabad',
  'Qissa Khwani / Old City',
  'Cantonment',
];

const DAYS_OF_WEEK: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const TRANSPORT_PREFS: Array<{ id: TransportPreference; label: string }> = [
  { id: 'auto', label: 'Auto Match' },
  { id: 'family-ac-van', label: 'Family AC Van' },
  { id: 'accessible-low-floor-cab', label: 'Step-Free Cab' },
  { id: 'rideshare-sedan', label: 'Sedan' },
  { id: 'e-rickshaw-qingqi', label: 'E-Rickshaw' },
];

export const PlannerDashboard: React.FC<PlannerDashboardProps> = ({
  preferences,
  onChangePreferences,
  presets,
  health,
  isGenerating,
  onGenerate,
  onSelectPreset,
  onRunOfficialDemo,
}) => {
  const budgetTier =
    preferences.budgetPkr <= 6000
      ? 'Smart Local'
      : preferences.budgetPkr <= 11500
        ? 'Balanced Family'
        : 'Boutique Heritage';

  const usdEstimate = Math.round(preferences.budgetPkr / 278);

  const updateGroupSize = (nextGroup: number) => {
    const clampedGroup = Math.max(1, Math.min(12, nextGroup));
    onChangePreferences((prev) => {
      const children = Math.min(prev.childrenCount, clampedGroup);
      const elderly = Math.min(prev.elderlyCount, clampedGroup - children);
      return {
        ...prev,
        groupSize: clampedGroup,
        childrenCount: children,
        elderlyCount: elderly,
        presetId: undefined,
      };
    });
  };

  return (
    <section id="planner" className="section-divider scroll-mt-24 py-16 sm:py-20">
      <div className="editorial-rail px-5 sm:px-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--border-rail)]"
        >
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
              <span>Interactive Trip-Planning Studio</span>
            </div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
              Shape your Peshawar day{' '}
              <span className="font-serif italic font-normal text-emerald-700 dark:text-emerald-400">
                in seconds.
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.ok ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
              />
              {health?.ok
                ? `${health.placesCount} Fictional Venues · ${health.transportVehiclesCount} Mock Vehicles`
                : 'Connecting to API...'}
            </span>
            {health && (
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    health.agentMode === 'gemini-live' || health.agentMode === 'vertex-agent-platform'
                      ? 'bg-emerald-500 animate-pulse'
                      : 'bg-emerald-600/60'
                  }`}
                />
                <span>
                  {health.agentMode === 'gemini-live'
                    ? `AI Concierge Connected · ${health.modelName}`
                    : health.agentMode === 'vertex-agent-platform'
                      ? `Cloud AI Connected · ${health.modelName}`
                      : 'Verified Rules Engine'}
                </span>
              </span>
            )}
          </div>
        </motion.div>

        {/* Starter Scenarios + Official Demo Runner */}
        <div className="pt-6 pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
              Curated Scenarios & Official Demo Preset
            </span>

            <motion.button
              type="button"
              disabled={isGenerating}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onRunOfficialDemo}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-warmWhite dark:text-obsidian px-4 py-1.5 text-xs font-semibold shadow-sm transition-colors disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Run Official Demo (2 Completed + Rain & Closure)</span>
            </motion.button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {presets.map((preset) => {
              const active = preferences.presetId === preset.id;
              return (
                <motion.button
                  key={preset.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => onSelectPreset(preset)}
                  className={`text-left rounded-2xl p-4 border transition-all ${
                    active
                      ? 'border-emerald-600/70 dark:border-emerald-400/70 bg-emerald-50/70 dark:bg-emerald-950/35 shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                      {preset.title}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${
                        preset.isOfficialDemo
                          ? 'bg-emerald-700 text-warmWhite dark:bg-emerald-400 dark:text-obsidian'
                          : 'bg-emerald-600/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      {preset.badge}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {preset.subtitle}
                  </p>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Main Bento Control Console */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-[24px] bg-[var(--bg-bento)] p-2 sm:p-3 border border-[var(--border-subtle)]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
            {/* Column 1: Group Composition, Mobility, Mood */}
            <div className="lg:col-span-4 rounded-[18px] bg-[var(--bg-surface)] p-5 border border-[var(--border-rail)] space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)] flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>01 · Group Composition</span>
                </label>

                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  <NumberStepper
                    label="Group"
                    value={preferences.groupSize}
                    min={1}
                    max={12}
                    onChange={updateGroupSize}
                  />
                  <NumberStepper
                    label="Children"
                    value={preferences.childrenCount}
                    min={0}
                    max={Math.max(0, preferences.groupSize - preferences.elderlyCount)}
                    onChange={(v) =>
                      onChangePreferences((prev) => ({
                        ...prev,
                        childrenCount: v,
                        presetId: undefined,
                      }))
                    }
                  />
                  <NumberStepper
                    label="Elderly"
                    value={preferences.elderlyCount}
                    min={0}
                    max={Math.max(0, preferences.groupSize - preferences.childrenCount)}
                    onChange={(v) =>
                      onChangePreferences((prev) => ({
                        ...prev,
                        elderlyCount: v,
                        presetId: undefined,
                      }))
                    }
                  />
                </div>
              </div>

              {/* Mobility */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)] flex items-center gap-1.5">
                  <Accessibility className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>02 · Mobility Requirement</span>
                </label>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {MOBILITY_OPTIONS.map((m) => {
                    const selected = preferences.mobilityRequirement === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onChangePreferences((prev) => ({
                            ...prev,
                            mobilityRequirement: m.id,
                            presetId: undefined,
                          }))
                        }
                        className={`rounded-xl py-2 px-2 text-[11px] font-semibold border transition-colors ${
                          selected
                            ? 'bg-emerald-800 dark:bg-emerald-500 text-warmWhite dark:text-obsidian border-transparent'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Experience Mood */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                  03 · Experience Mood
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {MOOD_OPTIONS.map((opt) => {
                    const selected = preferences.mood === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangePreferences((prev) => ({
                            ...prev,
                            mood: opt.id,
                            presetId: undefined,
                          }))
                        }
                        className={`relative rounded-xl p-2.5 text-left border transition-colors ${
                          selected
                            ? 'border-emerald-600/60 dark:border-emerald-400/60 text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {selected && (
                          <motion.span
                            layoutId="activeMoodBg"
                            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                            className="absolute inset-0 rounded-xl bg-emerald-500/10 dark:bg-emerald-400/15"
                          />
                        )}
                        <div className="relative flex items-center gap-1.5 font-semibold text-xs">
                          <span className="text-emerald-700 dark:text-emerald-400">{opt.icon}</span>
                          <span>{opt.label}</span>
                        </div>
                        <p className="relative mt-0.5 text-[10px] text-[var(--text-muted)]">
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Column 2: Budget, Starting Area, Day & Time Window, Dietary */}
            <div className="lg:col-span-5 rounded-[18px] bg-[var(--bg-surface)] p-5 border border-[var(--border-rail)] flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                    04 · Target Budget (PKR)
                  </label>
                  <span className="rounded-full bg-emerald-600/10 dark:bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                    {budgetTier}
                  </span>
                </div>

                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-semibold font-mono tabular-nums tracking-tight text-[var(--text-primary)]">
                    PKR {preferences.budgetPkr.toLocaleString()}
                  </span>
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    ≈ ${usdEstimate} USD
                  </span>
                </div>

                <input
                  type="range"
                  min={2500}
                  max={25000}
                  step={500}
                  value={preferences.budgetPkr}
                  onChange={(e) =>
                    onChangePreferences((prev) => ({
                      ...prev,
                      budgetPkr: Number(e.target.value),
                      presetId: undefined,
                    }))
                  }
                  aria-label="Target budget in PKR"
                  className="emerald-slider mt-2.5 w-full"
                />
                <div className="mt-1 flex justify-between text-[10px] font-mono text-[var(--text-muted)]">
                  <span>PKR 2,500</span>
                  <span>PKR 8,000 (Demo)</span>
                  <span>PKR 25,000</span>
                </div>
              </div>

              {/* Starting Area + Dietary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="starting-area-select"
                    className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1"
                  >
                    <MapPin className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Starting Area</span>
                  </label>
                  <select
                    id="starting-area-select"
                    value={preferences.startingArea}
                    onChange={(e) =>
                      onChangePreferences((prev) => ({
                        ...prev,
                        startingArea: e.target.value as StartingArea,
                        presetId: undefined,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-emerald-600"
                  >
                    {STARTING_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="dietary-select"
                    className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1"
                  >
                    <Utensils className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Dietary Preference</span>
                  </label>
                  <select
                    id="dietary-select"
                    value={preferences.dietary}
                    onChange={(e) =>
                      onChangePreferences((prev) => ({
                        ...prev,
                        dietary: e.target.value as DietaryType,
                        presetId: undefined,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-emerald-600"
                  >
                    {DIETARY_OPTIONS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Day of Week & Available Time Window */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label
                    htmlFor="day-of-week-select"
                    className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1"
                  >
                    <Calendar className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Day</span>
                  </label>
                  <select
                    id="day-of-week-select"
                    value={preferences.dayOfWeek}
                    onChange={(e) =>
                      onChangePreferences((prev) => ({
                        ...prev,
                        dayOfWeek: e.target.value as DayOfWeek,
                        presetId: undefined,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-emerald-600"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="start-time-input"
                    className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1"
                  >
                    <Clock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    <span>From</span>
                  </label>
                  <input
                    id="start-time-input"
                    type="time"
                    value={preferences.startTime}
                    onChange={(e) =>
                      onChangePreferences((prev) => ({
                        ...prev,
                        startTime: e.target.value,
                        presetId: undefined,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-xs font-mono font-semibold text-[var(--text-primary)] outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="end-time-input"
                    className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1"
                  >
                    <Clock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Until</span>
                  </label>
                  <input
                    id="end-time-input"
                    type="time"
                    value={preferences.endTime}
                    onChange={(e) =>
                      onChangePreferences((prev) => ({
                        ...prev,
                        endTime: e.target.value,
                        presetId: undefined,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-2 text-xs font-mono font-semibold text-[var(--text-primary)] outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              {/* Transport */}
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1.5">
                  <Car className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  <span>Mock Transport Dataset Selection</span>
                </label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {TRANSPORT_PREFS.map((t) => {
                    const active = preferences.transportPreference === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          onChangePreferences((prev) => ({
                            ...prev,
                            transportPreference: t.id,
                            presetId: undefined,
                          }))
                        }
                        className={`rounded-full px-3 py-1 text-[11px] font-medium border transition-colors ${
                          active
                            ? 'bg-emerald-800 dark:bg-emerald-500 text-warmWhite dark:text-obsidian border-transparent'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Column 3: Priorities + Primary Generate CTA */}
            <div className="lg:col-span-3 rounded-[18px] bg-emeraldDeep text-warmWhite p-5 flex flex-col justify-between relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-emerald-400/20 blur-2xl"
              />

              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-emerald-300">
                  05 · Extras & Agent Run
                </span>
                <div className="mt-3.5 space-y-2.5">
                  <ToggleRow
                    icon={<ShoppingBag className="h-3.5 w-3.5" />}
                    label="Artisan Craft Buffer"
                    checked={preferences.artisanShopping}
                    onChange={(v) =>
                      onChangePreferences((prev) => ({ ...prev, artisanShopping: v }))
                    }
                  />
                  <ToggleRow
                    icon={<Coffee className="h-3.5 w-3.5" />}
                    label="Extra Samovar Kahwa"
                    checked={preferences.extraKahwa}
                    onChange={(v) =>
                      onChangePreferences((prev) => ({ ...prev, extraKahwa: v }))
                    }
                  />
                </div>

                <div className="mt-4 rounded-xl bg-white/5 border border-white/10 p-3 text-[11px] text-emerald-100/85 space-y-1">
                  <p className="font-semibold text-emerald-300">Active Constraint Summary</p>
                  <p>
                    {preferences.groupSize} guests ({preferences.childrenCount} kids,{' '}
                    {preferences.elderlyCount} elderly)
                  </p>
                  <p>
                    {preferences.dayOfWeek} · {preferences.startTime}–{preferences.endTime} ·{' '}
                    {preferences.startingArea}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <motion.button
                  type="button"
                  disabled={isGenerating}
                  whileHover={{ scale: isGenerating ? 1 : 1.02 }}
                  whileTap={{ scale: isGenerating ? 1 : 0.98 }}
                  onClick={onGenerate}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-emerald-400 hover:bg-emerald-300 disabled:opacity-70 text-emeraldDeep px-5 py-3 text-sm font-semibold tracking-tight shadow-lg transition-colors"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Running Tools...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Generate Custom Plan</span>
                    </>
                  )}
                </motion.button>
                <p className="mt-2.5 text-center text-[11px] leading-snug text-emerald-200/80">
                  Compares 2 timed 4-stop plans & recommends best fit
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

const NumberStepper: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
}> = ({ label, value, min, max, onChange }) => (
  <div>
    <span className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
      {label}
    </span>
    <div className="mt-1 flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-1">
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] disabled:opacity-40"
      >
        <Minus className="h-3 w-3" />
      </button>
      <span className="font-mono text-xs font-semibold tabular-nums">{value}</span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] disabled:opacity-40"
      >
        <Plus className="h-3 w-3" />
      </button>
    </div>
  </div>
);

interface ToggleRowProps {
  icon: React.ReactNode;
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ icon, label, checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between gap-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2.5 text-left transition-colors"
  >
    <span className="flex items-center gap-2 text-xs font-medium leading-snug text-warmWhite">
      <span className="text-emerald-300 shrink-0">{icon}</span>
      <span>{label}</span>
    </span>
    <span
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
        checked ? 'bg-emerald-400' : 'bg-white/20'
      }`}
    >
      <motion.span
        initial={false}
        animate={{ x: checked ? 18 : 3 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className="inline-block h-3.5 w-3.5 rounded-full bg-emeraldDeep shadow-sm"
      />
    </span>
  </button>
);
