import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import React from 'react';
import type { MoodType } from '@shared/types';
import { AgentToolActivity } from './components/AgentToolActivity';
import { ApprovalPanel } from './components/ApprovalPanel';
import { BudgetBreakdown } from './components/BudgetBreakdown';
import { ComparisonCards } from './components/ComparisonCards';
import { FloatingNav } from './components/FloatingNav';
import { FooterSection } from './components/FooterSection';
import { FourStopTimeline } from './components/FourStopTimeline';
import { HeroSection } from './components/HeroSection';
import { PlannerDashboard } from './components/PlannerDashboard';
import { ReplanningPanel } from './components/ReplanningPanel';
import { useTheme } from './hooks/useTheme';
import { useTripPlanner } from './hooks/useTripPlanner';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    session,
    activeOption,
    presets,
    places,
    preferences,
    setPreferences,
    health,
    isInitialLoading,
    isGenerating,
    isMutating,
    errorMessage,
    clearError,
    toastMessage,
    generatePlan,
    runOfficialDemo,
    applyPreset,
    selectOption,
    completeStop,
    toggleStopLock,
    swapStop,
    rebudget,
    replan,
    approveTrip,
    unlockTrip,
  } = useTripPlanner();

  const scrollToPlanner = () => {
    document.querySelector('#planner')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleHeroExploreMood = (mood: MoodType) => {
    const nextPrefs = { ...preferences, mood, presetId: undefined };
    setPreferences(nextPrefs);
    scrollToPlanner();
    void generatePlan(nextPrefs);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-primary)]">
      <FloatingNav
        theme={theme}
        onToggleTheme={toggleTheme}
        onPlanClick={scrollToPlanner}
      />

      <main className="flex-1">
        <HeroSection
          onPlanMyDay={scrollToPlanner}
          onExploreMood={handleHeroExploreMood}
        />

        <PlannerDashboard
          preferences={preferences}
          onChangePreferences={setPreferences}
          presets={presets}
          health={health}
          isGenerating={isGenerating}
          onGenerate={() => void generatePlan()}
          onSelectPreset={(preset) => void applyPreset(preset)}
          onRunOfficialDemo={() => void runOfficialDemo()}
        />

        {/* Error Alert Banner */}
        <AnimatePresence>
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="editorial-rail px-5 sm:px-10 pb-6"
            >
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
                <span className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </span>
                <button
                  type="button"
                  onClick={clearError}
                  aria-label="Dismiss error"
                  className="rounded-full p-1 hover:bg-rose-500/20"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading State for Initial Hydration */}
        {isInitialLoading && (
          <div className="editorial-rail px-5 sm:px-10 py-20 flex flex-col items-center justify-center gap-3 text-sm text-[var(--text-secondary)]">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600 dark:text-emerald-400" />
            <span>Loading Peshawar Local Experiences engine...</span>
          </div>
        )}

        {/* Active Trip Dashboard Modules */}
        {session && activeOption && (
          <>
            <ComparisonCards
              options={session.options}
              recommendation={session.recommendation}
              selectedOptionId={session.selectedOptionId}
              onSelectOption={(id) => void selectOption(id)}
              isMutating={isMutating}
            />

            <section className="section-divider py-16 sm:py-20">
              <div className="editorial-rail px-5 sm:px-10 space-y-6">
                <BudgetBreakdown
                  budget={activeOption.budget}
                  groupSize={session.preferences.groupSize}
                  isMutating={isMutating}
                  onRebudget={(action, target) => void rebudget(action, target)}
                />

                <AgentToolActivity agentExecution={session.agentExecution} />
              </div>
            </section>

            <FourStopTimeline
              option={activeOption}
              allPlaces={places}
              isMutating={isMutating}
              onCompleteStop={(stopNum, spent) => void completeStop(stopNum, spent)}
              onToggleLock={(stopNum, locked) => void toggleStopLock(stopNum, locked)}
              onSwapStop={(stopNum, placeId) => void swapStop(stopNum, placeId)}
            />

            {/* Replanning + Approval Executive Row */}
            <section className="section-divider py-16 sm:py-20">
              <div className="editorial-rail px-5 sm:px-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <ReplanningPanel
                    stops={activeOption.stops}
                    currentBudgetPkr={session.preferences.budgetPkr}
                    lastReplanDiff={session.lastReplanDiff}
                    isMutating={isMutating}
                    onReplan={(payload) => void replan(payload)}
                    onRunOfficialDemo={() => void runOfficialDemo()}
                  />

                  <ApprovalPanel
                    option={activeOption}
                    approval={session.approval}
                    isMutating={isMutating}
                    onApprove={(name, title, checklist) =>
                      void approveTrip(name, title, checklist)
                    }
                    onUnlock={() => void unlockTrip()}
                  />
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <FooterSection />

      {/* Live Toast Feedback Pill */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 glass-pill shadow-card rounded-full px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] max-w-[92vw]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="truncate">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
