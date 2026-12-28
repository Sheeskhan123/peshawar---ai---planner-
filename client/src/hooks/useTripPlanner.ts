import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  FictionalVenue,
  HealthResponse,
  ItineraryOption,
  PlannerPreferences,
  PresetScenario,
  ReplanPayload,
  TripChecklist,
  TripSession,
} from '@shared/types';
import { apiClient } from '../services/apiClient';

const DEFAULT_PREFERENCES: PlannerPreferences = {
  mood: 'heritage',
  groupSize: 5,
  childrenCount: 2,
  elderlyCount: 1,
  budgetPkr: 8000,
  mobilityRequirement: 'limited-walking',
  dietary: 'family-mild',
  startingArea: 'Saddar',
  dayOfWeek: 'Saturday',
  startTime: '09:30',
  endTime: '17:30',
  transportPreference: 'auto',
  artisanShopping: true,
  extraKahwa: true,
  presetId: 'official-demo-family',
};

const STORAGE_KEY = 'peshawar_active_trip_id_v2';

export function useTripPlanner() {
  const [session, setSession] = useState<TripSession | null>(null);
  const [presets, setPresets] = useState<PresetScenario[]>([]);
  const [places, setPlaces] = useState<FictionalVenue[]>([]);
  const [preferences, setPreferences] = useState<PlannerPreferences>(DEFAULT_PREFERENCES);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3800);
  }, []);

  const syncSession = useCallback((next: TripSession) => {
    setSession(next);
    setPreferences(next.preferences);
    window.localStorage.setItem(STORAGE_KEY, next.id);
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const h = await apiClient.getHealth();
      setHealth(h);
    } catch {
      // ignore transient refresh errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      setIsInitialLoading(true);
      setErrorMessage(null);
      try {
        const [healthRes, presetsRes, placesRes] = await Promise.all([
          apiClient.getHealth(),
          apiClient.getPresets(),
          apiClient.getPlaces(),
        ]);

        if (!active) return;
        setHealth(healthRes);
        setPresets(presetsRes.presets);
        setPlaces(placesRes.places);

        const savedId = window.localStorage.getItem(STORAGE_KEY);
        if (savedId) {
          try {
            const tripRes = await apiClient.getTrip(savedId);
            if (!active) return;
            syncSession(tripRes.session);
            return;
          } catch {
            // Fall back to official demo default session
          }
        }
        syncSession(presetsRes.defaultSession);
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to reach Peshawar AI Planner backend API.'
        );
      } finally {
        if (active) setIsInitialLoading(false);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, [syncSession]);

  const generatePlan = useCallback(
    async (customPrefs?: PlannerPreferences) => {
      const targetPrefs = customPrefs ?? preferences;
      setIsGenerating(true);
      setErrorMessage(null);
      try {
        const { session: created } = await apiClient.generateItinerary(targetPrefs);
        syncSession(created);
        void refreshHealth();
        showToast(
          created.agentExecution.mode === 'deterministic-tools-only'
            ? 'Verified 2 custom Peshawar routes across all constraints.'
            : 'Gemini AI verified 2 custom 4-stop routes!'
        );
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Failed to generate itinerary.');
      } finally {
        setIsGenerating(false);
      }
    },
    [preferences, refreshHealth, showToast, syncSession]
  );

  const runOfficialDemo = useCallback(async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    try {
      const { session: demoSession } = await apiClient.runOfficialDemo();
      syncSession(demoSession);
      void refreshHealth();
      showToast(
        'Official Demo Complete: 2 stops completed + Rain & Closure replanned within Rs. 8,000!'
      );
      document.querySelector('#timeline')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to run Official Demo.');
    } finally {
      setIsGenerating(false);
    }
  }, [refreshHealth, showToast, syncSession]);

  const applyPreset = useCallback(
    async (preset: PresetScenario) => {
      setPreferences(preset.preferences);
      await generatePlan(preset.preferences);
    },
    [generatePlan]
  );

  const selectOption = useCallback(
    async (optionId: 'option-a' | 'option-b') => {
      if (!session || session.selectedOptionId === optionId) return;
      setIsMutating(true);
      setErrorMessage(null);
      try {
        const { session: updated } = await apiClient.selectOption(session.id, optionId);
        syncSession(updated);
        showToast(
          `Switched active itinerary to ${optionId === 'option-a' ? 'Option A' : 'Option B'}.`
        );
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Could not switch itinerary option.');
      } finally {
        setIsMutating(false);
      }
    },
    [session, showToast, syncSession]
  );

  const completeStop = useCallback(
    async (stopNumber: number, actualSpentPkr?: number) => {
      if (!session) return;
      setIsMutating(true);
      setErrorMessage(null);
      try {
        const { session: updated } = await apiClient.completeStop(
          session.id,
          stopNumber,
          actualSpentPkr
        );
        syncSession(updated);
        showToast(`Stop 0${stopNumber} marked completed — spend locked in.`);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Could not complete stop.');
      } finally {
        setIsMutating(false);
      }
    },
    [session, showToast, syncSession]
  );

  const toggleStopLock = useCallback(
    async (stopNumber: number, locked: boolean) => {
      if (!session) return;
      setIsMutating(true);
      try {
        const { session: updated } = await apiClient.toggleStopLock(session.id, stopNumber, locked);
        syncSession(updated);
        showToast(
          locked
            ? `Stop 0${stopNumber} pinned — protected during replanning.`
            : `Stop 0${stopNumber} unpinned.`
        );
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Could not update stop pin.');
      } finally {
        setIsMutating(false);
      }
    },
    [session, showToast, syncSession]
  );

  const swapStop = useCallback(
    async (stopNumber: number, newPlaceId: string) => {
      if (!session) return;
      setIsMutating(true);
      try {
        const { session: updated } = await apiClient.swapStop(session.id, stopNumber, newPlaceId);
        syncSession(updated);
        showToast(`Stop 0${stopNumber} updated & verified against opening hours & budget.`);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Could not swap stop.');
      } finally {
        setIsMutating(false);
      }
    },
    [session, showToast, syncSession]
  );

  const rebudget = useCallback(
    async (action: 'optimize' | 'upgrade' | 'match-target', targetBudgetPkr?: number) => {
      if (!session) return;
      setIsMutating(true);
      try {
        const { session: updated } = await apiClient.rebudget(session.id, action, targetBudgetPkr);
        syncSession(updated);
        showToast(
          action === 'optimize'
            ? 'Applied ~20% smart local savings across upcoming stops.'
            : action === 'upgrade'
              ? 'Upgraded upcoming stops.'
              : 'Calibrated costs to target PKR budget.'
        );
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Could not recalculate budget.');
      } finally {
        setIsMutating(false);
      }
    },
    [session, showToast, syncSession]
  );

  const replan = useCallback(
    async (payload: ReplanPayload) => {
      if (!session) return;
      setIsMutating(true);
      setErrorMessage(null);
      try {
        const { session: updated } = await apiClient.replan(session.id, payload);
        syncSession(updated);
        showToast(updated.lastReplanDiff?.summary ?? 'Future stops replanned cleanly.');
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Replan failed.');
      } finally {
        setIsMutating(false);
      }
    },
    [session, showToast, syncSession]
  );

  const approveTrip = useCallback(
    async (travelerName: string, tripTitle: string, checklist: TripChecklist) => {
      if (!session) return;
      setIsMutating(true);
      setErrorMessage(null);
      try {
        const { session: updated } = await apiClient.approveTrip(session.id, {
          travelerName,
          tripTitle,
          checklist,
        });
        syncSession(updated);
        showToast(`Pass ${updated.approval.approvalCode} confirmed!`);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Approval validation failed.');
      } finally {
        setIsMutating(false);
      }
    },
    [session, showToast, syncSession]
  );

  const unlockTrip = useCallback(async () => {
    if (!session) return;
    setIsMutating(true);
    try {
      const { session: updated } = await apiClient.unlockTrip(session.id);
      syncSession(updated);
      showToast('Itinerary unlocked for further customization.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not unlock itinerary.');
    } finally {
      setIsMutating(false);
    }
  }, [session, showToast, syncSession]);

  const activeOption: ItineraryOption | null = useMemo(() => {
    if (!session) return null;
    return session.options.find((o) => o.id === session.selectedOptionId) ?? session.options[0];
  }, [session]);

  return {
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
    clearError: () => setErrorMessage(null),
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
  };
}
