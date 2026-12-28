import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CloudRain,
  Loader2,
  Lock,
  Play,
  RefreshCw,
  Send,
  UserPlus,
  Wallet,
} from 'lucide-react';
import React, { useState } from 'react';
import type { ReplanDiff, ReplanPayload, TimelineStop } from '@shared/types';

interface ReplanningPanelProps {
  stops: TimelineStop[];
  currentBudgetPkr: number;
  lastReplanDiff: ReplanDiff | null;
  isMutating: boolean;
  onReplan: (payload: ReplanPayload) => void;
  onRunOfficialDemo: () => void;
}

export const ReplanningPanel: React.FC<ReplanningPanelProps> = ({
  stops,
  currentBudgetPkr,
  lastReplanDiff,
  isMutating,
  onReplan,
  onRunOfficialDemo,
}) => {
  const [customPrompt, setCustomPrompt] = useState('');
  const [budgetInput, setBudgetInput] = useState(String(Math.max(4000, currentBudgetPkr - 1000)));
  const [closedStopNum, setClosedStopNum] = useState<number>(
    stops.find((s) => s.status === 'upcoming')?.stopNumber ?? 3
  );

  const completedCount = stops.filter((s) => s.status === 'completed').length;
  const upcomingStops = stops.filter((s) => s.status === 'upcoming');

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customPrompt.trim();
    if (!trimmed || isMutating) return;
    onReplan({ triggerType: 'custom', customInstruction: trimmed });
    setCustomPrompt('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-7 flex flex-col justify-between"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border-rail)]">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-400">
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Live Disruption & Adaptive Replanning</span>
            </div>
            <h3 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              Report changes mid-trip
            </h3>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
            <Lock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
            <span>{completedCount} completed stop{completedCount === 1 ? '' : 's'} retained</span>
          </span>
        </div>

        <p className="mt-4 text-xs text-[var(--text-secondary)]">
          Report rain, venue closure, extra guests, or budget cuts. Only affected future stops are
          replanned — completed stops and spend remain locked.
        </p>

        {/* Quick Disruption Triggers */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isMutating}
            onClick={() => onReplan({ triggerType: 'rain' })}
            className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 hover:border-emerald-600/60 p-3 text-left transition-colors disabled:opacity-60"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-600/10 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300">
              <CloudRain className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">Report Rain</p>
              <p className="text-[11px] text-[var(--text-muted)]">Shifts open-air stops indoors</p>
            </div>
          </button>

          <button
            type="button"
            disabled={isMutating || upcomingStops.length === 0}
            onClick={() => onReplan({ triggerType: 'closure', closedStopNumber: closedStopNum })}
            className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 hover:border-emerald-600/60 p-3 text-left transition-colors disabled:opacity-60"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-600/10 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300">
              <AlertTriangle className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Report Closure (Stop 0{closedStopNum})
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Replaces closed stop seamlessly</p>
            </div>
          </button>

          <button
            type="button"
            disabled={isMutating}
            onClick={() =>
              onReplan({
                triggerType: 'rain-and-closure',
                closedStopNumber: closedStopNum,
              })
            }
            className="flex items-start gap-2.5 rounded-2xl border border-emerald-600/40 bg-emerald-500/[0.07] hover:bg-emerald-500/15 p-3 text-left transition-colors disabled:opacity-60"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-warmWhite">
              <CloudRain className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Report Rain + Closure
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Combined weather & closure pivot</p>
            </div>
          </button>

          <button
            type="button"
            disabled={isMutating}
            onClick={() => onReplan({ triggerType: 'extra-guests', extraAdults: 1, extraChildren: 0 })}
            className="flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 hover:border-emerald-600/60 p-3 text-left transition-colors disabled:opacity-60"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-600/10 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300">
              <UserPlus className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                +1 Extra Guest Joined
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Re-fits vehicle & PKR budget</p>
            </div>
          </button>
        </div>

        {/* Closure target selector + Budget Change + Official Demo Quick Trigger */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {upcomingStops.length > 0 && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-rail)] bg-[var(--bg-subtle)] px-3 py-2">
              <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                Closure stop:
              </span>
              <select
                value={closedStopNum}
                onChange={(e) => setClosedStopNum(Number(e.target.value))}
                aria-label="Select stop to mark closed"
                className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1 text-xs font-mono font-semibold text-[var(--text-primary)]"
              >
                {upcomingStops.map((s) => (
                  <option key={s.stopNumber} value={s.stopNumber}>
                    Stop 0{s.stopNumber}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-rail)] bg-[var(--bg-subtle)] px-2.5 py-1.5">
            <Wallet className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <input
              type="number"
              min={2500}
              max={50000}
              step={500}
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              aria-label="Updated budget in PKR"
              className="w-20 bg-transparent text-xs font-mono font-semibold text-[var(--text-primary)] outline-none"
            />
            <button
              type="button"
              disabled={isMutating}
              onClick={() =>
                onReplan({ triggerType: 'budget-change', newBudgetPkr: Number(budgetInput) })
              }
              className="ml-auto rounded-full bg-emerald-800 dark:bg-emerald-500 text-warmWhite dark:text-obsidian px-2.5 py-1 text-[11px] font-semibold"
            >
              Set PKR
            </button>
          </div>
        </div>

        {/* Official Demo Scenario One-Click Button */}
        <div className="mt-4">
          <button
            type="button"
            disabled={isMutating}
            onClick={onRunOfficialDemo}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-600/40 bg-emerald-500/[0.08] hover:bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 transition-colors"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Official Demo: Family of 5 · Rs. 8,000 · Complete 2 Stops · Rain + Closure</span>
          </button>
        </div>

        {/* Custom Instruction Form */}
        <form onSubmit={handleSubmitCustom} className="mt-4">
          <label
            htmlFor="custom-replan-input"
            className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]"
          >
            Or describe a custom mid-day change
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              id="custom-replan-input"
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder='e.g. "Heavy rain started and cut budget by 15%"'
              className="flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              disabled={!customPrompt.trim() || isMutating}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-500 dark:hover:bg-emerald-400 disabled:opacity-50 text-warmWhite dark:text-obsidian px-4 py-2.5 text-xs font-semibold transition-colors shrink-0"
            >
              {isMutating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>Replan</span>
            </button>
          </div>
        </form>
      </div>

      {/* Live Replan Diff Feed */}
      <AnimatePresence mode="wait">
        {lastReplanDiff && (
          <motion.div
            key={lastReplanDiff.timestamp}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="mt-5 rounded-2xl border border-emerald-600/35 bg-emerald-500/[0.08] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              <span>Latest Replan Verified</span>
              <span className="font-mono">
                {lastReplanDiff.withinBudgetAfterReplan ? 'Budget Valid' : 'Over Target'} ·{' '}
                PKR {lastReplanDiff.newCostPkr.toLocaleString()}
              </span>
            </div>
            <p className="mt-1.5 text-xs font-medium text-[var(--text-primary)] leading-relaxed">
              {lastReplanDiff.summary}
            </p>
            <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-mono text-[var(--text-muted)]">
              <span>
                Replaced stops:{' '}
                {lastReplanDiff.changedStopNumbers.length > 0
                  ? lastReplanDiff.changedStopNumbers.map((n) => `0${n}`).join(', ')
                  : 'None'}
              </span>
              <span>·</span>
              <span>
                Retained completed: {lastReplanDiff.preservedCompletedStops.length} (PKR{' '}
                {lastReplanDiff.completedSpendRetainedPkr.toLocaleString()})
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
