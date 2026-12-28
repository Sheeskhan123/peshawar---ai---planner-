import { motion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  BadgePercent,
  CheckCircle2,
  Coins,
  RefreshCw,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import React, { useState } from 'react';
import type { BudgetBreakdown as BudgetBreakdownType } from '@shared/types';

interface BudgetBreakdownProps {
  budget: BudgetBreakdownType;
  groupSize: number;
  isMutating: boolean;
  onRebudget: (
    action: 'optimize' | 'upgrade' | 'match-target',
    targetBudgetPkr?: number
  ) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  food: '#059669',
  heritage: '#047857',
  transport: '#10B981',
  crafts: '#6EE7B7',
};

export const BudgetBreakdown: React.FC<BudgetBreakdownProps> = ({
  budget,
  groupSize,
  isMutating,
  onRebudget,
}) => {
  const [currency, setCurrency] = useState<'PKR' | 'USD'>('PKR');

  const formatMoney = (pkr: number) => {
    if (currency === 'USD') {
      return `$${Math.max(1, Math.round(pkr / budget.usdRate)).toLocaleString()}`;
    }
    return `PKR ${pkr.toLocaleString()}`;
  };

  const underBudget = budget.withinBudget;
  const varianceAbs = Math.abs(budget.savingsDeltaPkr);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-7 shadow-sm"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[var(--border-rail)]">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-400">
            <Coins className="h-3.5 w-3.5" />
            <span>Accurate Tool-Calculated Budget Breakdown</span>
          </div>
          <h3 className="mt-1.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {formatMoney(budget.totalPkr)}
            <span className="ml-2 text-sm font-normal text-[var(--text-muted)]">
              ({formatMoney(budget.perPersonPkr)} / person · {groupSize}{' '}
              {groupSize === 1 ? 'traveler' : 'travelers'})
            </span>
          </h3>
        </div>

        {/* Currency Switcher */}
        <div className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
          {(['PKR', 'USD'] as const).map((unit) => (
            <button
              key={unit}
              type="button"
              onClick={() => setCurrency(unit)}
              className={`rounded-full px-3 py-1 text-xs font-mono font-semibold transition-colors ${
                currency === unit
                  ? 'bg-emerald-800 dark:bg-emerald-500 text-warmWhite dark:text-obsidian shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {unit}
            </button>
          ))}
        </div>
      </div>

      {/* Budget Status + Completed vs Remaining + Discounts */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-3 border text-xs font-medium ${
            underBudget
              ? 'border-emerald-600/30 bg-emerald-500/[0.08] text-emerald-900 dark:text-emerald-200'
              : 'border-amber-500/40 bg-amber-500/[0.08] text-amber-900 dark:text-amber-200'
          }`}
        >
          {underBudget ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <TrendingDown className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
          <span>
            {underBudget
              ? `${formatMoney(varianceAbs)} under target (${formatMoney(budget.targetBudgetPkr)})`
              : `${formatMoney(varianceAbs)} above target (${formatMoney(budget.targetBudgetPkr)})`}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl px-4 py-3 border border-[var(--border-rail)] bg-[var(--bg-subtle)] text-xs">
          <span className="text-[var(--text-secondary)]">Spent / Future</span>
          <span className="font-mono font-semibold text-[var(--text-primary)]">
            {formatMoney(budget.completedSpendPkr)} / {formatMoney(budget.remainingFutureSpendPkr)}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl px-4 py-3 border border-[var(--border-rail)] bg-[var(--bg-subtle)] text-xs">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <BadgePercent className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Offers Saved
          </span>
          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
            -{formatMoney(budget.totalDiscountSavedPkr)}
          </span>
        </div>
      </div>

      {/* Chart + Category Bars */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 flex flex-col items-center justify-center">
          <div className="relative h-40 w-40">
            <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
              <circle
                cx="65"
                cy="65"
                r={radius}
                fill="none"
                stroke="var(--border-rail)"
                strokeWidth="13"
              />
              {budget.categories.map((cat) => {
                const segLen = (cat.percentage / 100) * circumference;
                const dashOffset = -runningOffset;
                runningOffset += segLen;
                return (
                  <motion.circle
                    key={cat.id}
                    cx="65"
                    cy="65"
                    r={radius}
                    fill="none"
                    stroke={CATEGORY_COLORS[cat.id] ?? '#059669'}
                    strokeWidth="13"
                    strokeLinecap="butt"
                    initial={{ strokeDasharray: `0 ${circumference}` }}
                    animate={{
                      strokeDasharray: `${Math.max(4, segLen - 3)} ${circumference}`,
                      strokeDashoffset: dashOffset,
                    }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  />
                );
              })}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Total Est.
              </span>
              <span className="font-mono text-sm font-bold text-[var(--text-primary)]">
                {formatMoney(budget.totalPkr)}
              </span>
            </div>
          </div>
        </div>

        <div className="md:col-span-8 space-y-4">
          {budget.categories.map((cat) => (
            <div key={cat.id}>
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: CATEGORY_COLORS[cat.id] ?? '#059669' }}
                  />
                  <span className="font-semibold text-[var(--text-primary)] truncate">
                    {cat.label}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 font-mono">
                  <span className="text-[var(--text-muted)]">{cat.percentage}%</span>
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatMoney(cat.amountPkr)}
                  </span>
                </div>
              </div>

              <div className="mt-1.5 h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${cat.percentage}%` }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[cat.id] ?? '#059669' }}
                />
              </div>

              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                {cat.items.join(' · ')}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Rebudget Action Buttons */}
      <div className="mt-6 pt-5 border-t border-[var(--border-rail)] flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={isMutating}
          onClick={() => onRebudget('optimize')}
          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/40 bg-emerald-500/10 hover:bg-emerald-500/20 px-4 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 transition-colors disabled:opacity-60"
        >
          <ArrowDownRight className="h-3.5 w-3.5" />
          <span>Optimize Future Stops (-20%)</span>
        </button>

        <button
          type="button"
          disabled={isMutating}
          onClick={() => onRebudget('upgrade')}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-bento)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors disabled:opacity-60"
        >
          <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Upgrade Future Experience</span>
        </button>

        {!underBudget && (
          <button
            type="button"
            disabled={isMutating}
            onClick={() => onRebudget('match-target', budget.targetBudgetPkr)}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-warmWhite dark:text-obsidian px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Calibrate to {formatMoney(budget.targetBudgetPkr)}</span>
          </button>
        )}

        <span className="ml-auto hidden sm:inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
          <Sparkles className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
          1 USD = PKR {budget.usdRate}
        </span>
      </div>
    </motion.div>
  );
};
