import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Lock,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { ItineraryOption, TripApproval, TripChecklist } from '@shared/types';

interface ApprovalPanelProps {
  option: ItineraryOption;
  approval: TripApproval;
  isMutating: boolean;
  onApprove: (travelerName: string, tripTitle: string, checklist: TripChecklist) => void;
  onUnlock: () => void;
}

export const ApprovalPanel: React.FC<ApprovalPanelProps> = ({
  option,
  approval,
  isMutating,
  onApprove,
  onUnlock,
}) => {
  const [travelerName, setTravelerName] = useState(approval.travelerName);
  const [tripTitle, setTripTitle] = useState(approval.tripTitle || option.title);
  const [checklist, setChecklist] = useState<TripChecklist>(approval.checklist);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setTravelerName(approval.travelerName);
    setTripTitle(approval.tripTitle || option.title);
    setChecklist(approval.checklist);
  }, [approval, option.title]);

  const allChecked =
    checklist.timingVerified && checklist.budgetAligned && checklist.etiquetteNoted;

  const handleCopySummary = async () => {
    const lines = [
      `PESHAWAR AI PLANNER — ${tripTitle}`,
      approval.approvalCode ? `Pass Code: ${approval.approvalCode}` : 'Draft Route',
      `Traveler: ${travelerName}`,
      `Total Est: PKR ${option.totalCostPkr.toLocaleString()} (${option.totalDurationHours} hrs · ${option.walkingDistanceKm} km walk)`,
      '',
      ...option.stops.map(
        (s) =>
          `Stop 0${s.stopNumber}: ${s.title} (${s.timeSlot}) — ${s.neighborhood} | PKR ${s.estimatedCostPkr.toLocaleString()}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  const handleDownloadJson = () => {
    const payload = {
      application: 'Peshawar AI Planner',
      track: 'GDG BuildSprint Category 4: Local Experiences',
      approvalCode: approval.approvalCode ?? 'DRAFT',
      travelerName,
      tripTitle,
      selectedRoute: option,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `peshawar-itinerary-${approval.approvalCode ?? 'draft'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      id="approve"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="scroll-mt-24 rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-7 flex flex-col justify-between"
    >
      <AnimatePresence mode="wait">
        {approval.approved && approval.approvalCode ? (
          <motion.div
            key="approved-pass"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col justify-between h-full"
          >
            <div>
              {/* Digital Confirmation Pass */}
              <div className="rounded-[20px] bg-emeraldDeep text-warmWhite p-5 sm:p-6 relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -bottom-12 h-44 w-44 rounded-full bg-emerald-400/20 blur-2xl"
                />

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 border border-emerald-400/40 px-3 py-1 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Itinerary Approved & Locked</span>
                  </span>
                  <span className="font-mono text-xs font-bold tracking-wider text-emerald-300">
                    {approval.approvalCode}
                  </span>
                </div>

                <h3 className="mt-4 text-2xl font-semibold tracking-tight">{approval.tripTitle}</h3>
                <p className="mt-1 text-xs text-emerald-200/85">
                  Prepared for <strong className="text-white">{approval.travelerName}</strong> ·{' '}
                  {option.stops.length} curated Peshawar stops · PKR{' '}
                  {option.totalCostPkr.toLocaleString()}
                </p>

                <div className="mt-5 grid grid-cols-2 gap-2 text-[11px] border-t border-white/10 pt-4">
                  {option.stops.map((s) => (
                    <div key={s.stopNumber} className="truncate text-emerald-100/90">
                      <span className="font-mono text-emerald-300 mr-1.5">0{s.stopNumber}</span>
                      {s.title}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-bento)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? 'Copied Summary!' : 'Copy Shareable Plan'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-bento)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export JSON Pass</span>
                </button>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--border-rail)] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--text-muted)]">
                Need to tweak stops or budget?
              </span>
              <button
                type="button"
                disabled={isMutating}
                onClick={onUnlock}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <Unlock className="h-3.5 w-3.5" />
                <span>Unlock for Editing</span>
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="approval-form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col justify-between h-full"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border-rail)]">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Approval & Sign-Off Panel</span>
                  </div>
                  <h3 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                    Finalize your Peshawar pass
                  </h3>
                </div>
                <span className="font-mono text-xs font-semibold rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] px-3 py-1 text-[var(--text-primary)]">
                  PKR {option.totalCostPkr.toLocaleString()}
                </span>
              </div>

              {/* Traveler + Title Inputs */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="traveler-name"
                    className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]"
                  >
                    Traveler Name
                  </label>
                  <input
                    id="traveler-name"
                    type="text"
                    value={travelerName}
                    onChange={(e) => setTravelerName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="trip-title"
                    className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]"
                  >
                    Itinerary Title
                  </label>
                  <input
                    id="trip-title"
                    type="text"
                    value={tripTitle}
                    onChange={(e) => setTripTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              {/* Readiness Checklist */}
              <div className="mt-4 space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Pre-Departure Readiness Checks
                </span>
                <ChecklistItem
                  label="4-stop timing window & transit transfers verified"
                  checked={checklist.timingVerified}
                  onToggle={() =>
                    setChecklist((c) => ({ ...c, timingVerified: !c.timingVerified }))
                  }
                />
                <ChecklistItem
                  label={`Budget aligned at PKR ${option.totalCostPkr.toLocaleString()} total`}
                  checked={checklist.budgetAligned}
                  onToggle={() =>
                    setChecklist((c) => ({ ...c, budgetAligned: !c.budgetAligned }))
                  }
                />
                <ChecklistItem
                  label="CNIC, modest attire & local etiquette notes reviewed"
                  checked={checklist.etiquetteNoted}
                  onToggle={() =>
                    setChecklist((c) => ({ ...c, etiquetteNoted: !c.etiquetteNoted }))
                  }
                />
              </div>
            </div>

            {/* Approve & Export Bar */}
            <div className="mt-6 pt-4 border-t border-[var(--border-rail)] flex flex-wrap items-center gap-2.5">
              <motion.button
                type="button"
                disabled={!allChecked || isMutating}
                whileHover={{ scale: allChecked ? 1.015 : 1 }}
                whileTap={{ scale: allChecked ? 0.985 : 1 }}
                onClick={() => onApprove(travelerName, tripTitle, checklist)}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-500 dark:hover:bg-emerald-400 disabled:opacity-45 text-warmWhite dark:text-obsidian px-5 py-2.5 text-xs font-semibold tracking-tight shadow-sm transition-colors"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Approve & Lock Itinerary</span>
              </motion.button>

              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-bento)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <ClipboardCheck className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Draft'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-bento)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const ChecklistItem: React.FC<{
  label: string;
  checked: boolean;
  onToggle: () => void;
}> = ({ label, checked, onToggle }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    onClick={onToggle}
    className={`w-full flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
      checked
        ? 'border-emerald-600/40 bg-emerald-500/[0.06] text-[var(--text-primary)]'
        : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-[var(--text-secondary)]'
    }`}
  >
    <span
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
        checked
          ? 'bg-emerald-700 dark:bg-emerald-400 border-transparent text-warmWhite dark:text-obsidian'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
      }`}
    >
      {checked && <Check className="h-3 w-3 stroke-[3]" />}
    </span>
    <span className="font-medium">{label}</span>
  </button>
);
