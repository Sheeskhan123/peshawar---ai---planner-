import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Bot,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Database,
  Wrench,
} from 'lucide-react';
import React, { useState } from 'react';
import type { AgentExecutionSummary, ToolName } from '@shared/types';

interface AgentToolActivityProps {
  agentExecution: AgentExecutionSummary;
}

const TOOL_LABELS: Record<ToolName, string> = {
  search_fictional_venues: 'Venue Search (26)',
  validate_accessibility_and_offers: 'Hours, Mobility & Offers',
  query_mock_transport: 'Mock Transport Matrix',
  calculate_accurate_budget: 'PKR Budget Math',
};

export const AgentToolActivity: React.FC<AgentToolActivityProps> = ({ agentExecution }) => {
  const [traceOpen, setTraceOpen] = useState(true);
  const [expandedToolId, setExpandedToolId] = useState<string | null>(null);
  const isLiveAi =
    agentExecution.mode === 'gemini-live' || agentExecution.mode === 'vertex-agent-platform';

  const distinctTools = Array.from(new Set(agentExecution.toolTrace.map((t) => t.toolName)));

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-7"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--border-rail)]">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700 dark:text-emerald-400">
            <Activity className="h-3.5 w-3.5" />
            <span>Verified Concierge Tool Pipeline</span>
          </div>
          <h3 className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {agentExecution.providerLabel}
          </h3>
          <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed max-w-2xl">
            {agentExecution.summary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold border ${
              isLiveAi
                ? 'border-emerald-600/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isLiveAi ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-600/60'
              }`}
            />
            {isLiveAi ? <Bot className="h-3.5 w-3.5" /> : <Cpu className="h-3.5 w-3.5" />}
            <span>
              {isLiveAi ? `AI Connected · ${agentExecution.model}` : 'Verified Rules Engine'}
            </span>
          </span>

          <button
            type="button"
            onClick={() => setTraceOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-bento)] px-3 py-1 text-xs font-mono text-[var(--text-primary)] transition-colors"
          >
            <Database className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
            <span>{agentExecution.toolTrace.length} Verified Calls</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${traceOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Tool Coverage Badges */}
      <div className="mt-4 flex flex-wrap gap-2">
        {distinctTools.map((toolName) => (
          <span
            key={toolName}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-500/[0.07] px-3 py-1 text-[11px] font-medium text-emerald-900 dark:text-emerald-200"
          >
            <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
            <span>{TOOL_LABELS[toolName] ?? toolName}</span>
          </span>
        ))}
      </div>

      {/* Collapsible Real Tool Call Trace List */}
      <AnimatePresence initial={false}>
        {traceOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-4 space-y-2 max-h-[320px] overflow-y-auto pr-1"
          >
            {agentExecution.toolTrace.map((rec) => {
              const isOpen = expandedToolId === rec.id;
              return (
                <div
                  key={rec.id}
                  className="rounded-2xl border border-[var(--border-rail)] bg-[var(--bg-subtle)]/70 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedToolId(isOpen ? null : rec.id)}
                    className="w-full flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left hover:bg-[var(--bg-bento)]/60 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600/15 dark:bg-emerald-400/20 font-mono text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                        {rec.step}
                      </span>
                      <Wrench className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span className="font-mono text-xs font-semibold text-[var(--text-primary)] truncate">
                        {rec.toolName}
                      </span>
                      <span className="rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                        {rec.caller}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)] shrink-0">
                      <span className="text-emerald-700 dark:text-emerald-400">verified</span>
                      <span>{rec.durationMs}ms</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </div>
                  </button>

                  <div className="px-3.5 pb-2.5 text-xs text-[var(--text-secondary)]">
                    {rec.resultSummary}
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-[var(--border-rail)] bg-[var(--bg-surface)] px-3.5 py-3 text-[11px] font-mono text-[var(--text-secondary)]"
                      >
                        <p className="font-semibold text-[var(--text-primary)] mb-1">Arguments:</p>
                        <pre className="whitespace-pre-wrap break-all text-[10px] opacity-85 mb-2">
                          {rec.argumentsSummary}
                        </pre>
                        <p className="font-semibold text-[var(--text-primary)] mb-1">
                          Verified Tool Output:
                        </p>
                        <pre className="whitespace-pre-wrap break-all text-[10px] opacity-85 max-h-40 overflow-y-auto">
                          {JSON.stringify(rec.verifiedDataPreview, null, 2)}
                        </pre>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
