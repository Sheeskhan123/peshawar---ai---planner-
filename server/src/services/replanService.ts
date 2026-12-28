import type {
  FictionalVenue,
  ItineraryOption,
  PeshawarZone,
  PlannerPreferences,
  ReplanDiff,
  ReplanPayload,
  TimelineStop,
  TripSession,
} from '../../../shared/types';
import { ToolExecutionCollector, execSearchFictionalVenues } from '../agent/tools';
import { FICTIONAL_PESHAWAR_VENUES, PESHAWAR_PRESETS } from '../data/fictionalVenues';
import {
  buildVerifiedItineraryOption,
  computeOptionRecommendation,
} from './itineraryEngine';
import { runItineraryPlannerAgent } from '../agent/geminiPlannerAgent';

export function completeStopInSession(
  session: TripSession,
  stopNumber: number,
  actualSpentPkr?: number
): TripSession {
  const activeIdx = session.selectedOptionId === 'option-a' ? 0 : 1;
  const activeOpt = session.options[activeIdx];
  const targetStop = activeOpt.stops.find((s) => s.stopNumber === stopNumber);
  if (!targetStop) {
    throw new Error(`Stop 0${stopNumber} not found.`);
  }

  const spent =
    actualSpentPkr !== undefined && Number.isFinite(actualSpentPkr) && actualSpentPkr >= 0
      ? Math.round(actualSpentPkr)
      : targetStop.estimatedCostPkr;

  const updatedStops: TimelineStop[] = activeOpt.stops.map((s) =>
    s.stopNumber === stopNumber
      ? {
          ...s,
          status: 'completed',
          completedAt: new Date().toISOString(),
          actualSpentPkr: spent,
          locked: true,
        }
      : s
  );

  const venues = updatedStops.map(
    (s) => FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === s.placeId) ?? FICTIONAL_PESHAWAR_VENUES[0]
  );

  const rebuilt = buildVerifiedItineraryOption({
    id: activeOpt.id,
    label: activeOpt.label,
    title: activeOpt.title,
    tagline: activeOpt.tagline,
    badge: activeOpt.badge,
    venues,
    prefs: session.preferences,
    existingStops: updatedStops,
    optimization: activeOpt.budget.optimizationApplied,
  });

  const options: [ItineraryOption, ItineraryOption] =
    activeIdx === 0 ? [rebuilt, session.options[1]] : [session.options[0], rebuilt];

  return {
    ...session,
    options,
    recommendation: computeOptionRecommendation(options[0], options[1], session.preferences),
  };
}

function findBudgetFriendlyReplacement(params: {
  prefs: PlannerPreferences;
  excludeIds: Set<string>;
  requireIndoor: boolean;
  maxTargetStopSpendPkr: number;
}): FictionalVenue | null {
  const { prefs, excludeIds, requireIndoor, maxTargetStopSpendPkr } = params;

  const pool = FICTIONAL_PESHAWAR_VENUES.filter((v) => {
    if (excludeIds.has(v.id)) return false;
    const hours = v.openingHours[prefs.dayOfWeek];
    if (!hours || hours.closed) return false;
    if (prefs.mobilityRequirement === 'wheelchair-step-free' && !v.accessibility.wheelchairStepFree) {
      return false;
    }
    if (prefs.mobilityRequirement === 'limited-walking' && !v.accessibility.limitedWalkFriendly) {
      return false;
    }
    if (requireIndoor && !v.accessibility.indoor) return false;
    return true;
  });

  if (pool.length === 0) return null;

  // Score balancing dietary fit + affordability so budget remains valid
  const sorted = [...pool].sort((a, b) => {
    const costA =
      (a.pricingPkr.adultEntry + a.pricingPkr.avgMealPerAdult) *
      Math.max(1, prefs.groupSize - prefs.childrenCount);
    const costB =
      (b.pricingPkr.adultEntry + b.pricingPkr.avgMealPerAdult) *
      Math.max(1, prefs.groupSize - prefs.childrenCount);

    const withinA = costA <= maxTargetStopSpendPkr ? 1 : 0;
    const withinB = costB <= maxTargetStopSpendPkr ? 1 : 0;
    if (withinA !== withinB) return withinB - withinA;

    const dietA = a.dietaryTags.includes(prefs.dietary) ? 1 : 0;
    const dietB = b.dietaryTags.includes(prefs.dietary) ? 1 : 0;
    if (dietA !== dietB) return dietB - dietA;

    return costA - costB;
  });

  return sorted[0];
}

export function applyDynamicReplan(
  session: TripSession,
  payload: ReplanPayload
): TripSession {
  const collector = new ToolExecutionCollector();
  const activeIdx = session.selectedOptionId === 'option-a' ? 0 : 1;
  const activeOpt = session.options[activeIdx];
  const previousCostPkr = activeOpt.totalCostPkr;

  const updatedPrefs: PlannerPreferences = { ...session.preferences };
  let requireWeatherShelter = payload.triggerType === 'rain' || payload.triggerType === 'rain-and-closure';

  if (payload.triggerType === 'extra-guests') {
    const addAdults = Math.max(0, payload.extraAdults ?? 1);
    const addChildren = Math.max(0, payload.extraChildren ?? 0);
    updatedPrefs.groupSize = Math.min(12, updatedPrefs.groupSize + addAdults + addChildren);
    updatedPrefs.childrenCount = Math.min(updatedPrefs.groupSize, updatedPrefs.childrenCount + addChildren);
  }

  if (payload.triggerType === 'budget-change' && payload.newBudgetPkr) {
    updatedPrefs.budgetPkr = Math.max(2000, Math.round(payload.newBudgetPkr));
  }

  if (payload.triggerType === 'custom' && payload.customInstruction) {
    const text = payload.customInstruction.toLowerCase();
    if (/rain|storm|indoor|shade|wet/.test(text)) requireWeatherShelter = true;
    if (/budget|cheap|save|less|lower/.test(text)) {
      updatedPrefs.budgetPkr = Math.max(2500, Math.round(updatedPrefs.budgetPkr * 0.85));
    }
    if (/guest|extra|person|child/.test(text)) {
      updatedPrefs.groupSize = Math.min(12, updatedPrefs.groupSize + 1);
    }
  }

  // Run real venue search tool first
  collector.runTool(
    'tool-pipeline',
    'search_fictional_venues',
    {
      dayOfWeek: updatedPrefs.dayOfWeek,
      mobilityRequirement: updatedPrefs.mobilityRequirement,
      requireIndoor: requireWeatherShelter,
      preferredZone: updatedPrefs.startingArea,
    },
    (a) =>
      execSearchFictionalVenues({
        dayOfWeek: a.dayOfWeek as PlannerPreferences['dayOfWeek'],
        mobilityRequirement: a.mobilityRequirement as PlannerPreferences['mobilityRequirement'],
        requireIndoor: Boolean(a.requireIndoor),
        preferredZone: a.preferredZone as PeshawarZone,
      }),
    (res) => `Located ${res.totalFound} eligible replacement venues (requireIndoor=${requireWeatherShelter})`
  );

  const preservedCompletedStops = activeOpt.stops
    .filter((s) => s.status === 'completed')
    .map((s) => s.stopNumber);

  const completedSpendRetainedPkr = activeOpt.stops
    .filter((s) => s.status === 'completed')
    .reduce((sum, s) => sum + (s.actualSpentPkr ?? s.estimatedCostPkr), 0);

  const currentVenues: FictionalVenue[] = activeOpt.stops.map(
    (s) => FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === s.placeId) ?? FICTIONAL_PESHAWAR_VENUES[0]
  );

  const usedIds = new Set(currentVenues.map((v) => v.id));
  const changedStopNumbers: number[] = [];

  const remainingBudgetForFuture = Math.max(
    1200,
    updatedPrefs.budgetPkr - completedSpendRetainedPkr - activeOpt.transportVehicle.totalFarePkr
  );
  const perFutureStopBudget = Math.round(
    remainingBudgetForFuture / Math.max(1, 4 - preservedCompletedStops.length)
  );

  // Determine which future stops must be replaced
  const defaultClosedStop =
    activeOpt.stops.find((s) => s.status === 'upcoming')?.stopNumber ?? 3;
  const closedTargetStop = payload.closedStopNumber ?? defaultClosedStop;

  activeOpt.stops.forEach((stop, idx) => {
    if (stop.status === 'completed') return; // Never overwrite completed stops!

    const isClosed =
      (payload.triggerType === 'closure' || payload.triggerType === 'rain-and-closure') &&
      stop.stopNumber === closedTargetStop;
    const exposedToRain = requireWeatherShelter && !stop.indoor;
    const needsBudgetCut =
      (payload.triggerType === 'budget-change' || payload.triggerType === 'extra-guests') &&
      stop.estimatedCostPkr > perFutureStopBudget * 1.15;

    if (isClosed || exposedToRain || needsBudgetCut) {
      const replacement = findBudgetFriendlyReplacement({
        prefs: updatedPrefs,
        excludeIds: usedIds,
        requireIndoor: requireWeatherShelter,
        maxTargetStopSpendPkr: perFutureStopBudget,
      });

      if (replacement) {
        usedIds.delete(currentVenues[idx].id);
        usedIds.add(replacement.id);
        currentVenues[idx] = replacement;
        changedStopNumbers.push(stop.stopNumber);
      }
    }
  });

  // First pass rebuild
  let costScale = activeOpt.budget.optimizationApplied === 'savings' ? 0.85 : 1;
  let rebuilt = buildVerifiedItineraryOption({
    id: activeOpt.id,
    label: activeOpt.label,
    title: activeOpt.title,
    tagline: activeOpt.tagline,
    badge: activeOpt.badge,
    venues: currentVenues,
    prefs: updatedPrefs,
    requireWeatherShelter,
    existingStops: activeOpt.stops,
    optimization: activeOpt.budget.optimizationApplied,
    costScale,
    collector,
  });

  // Guarantee budget compliance across future stops if total exceeds budgetPkr
  if (!rebuilt.validation.budgetValid) {
    // Try swapping remaining highest-cost upcoming stop(s) to budget-friendly indoor alternatives
    const upcomingIndices = activeOpt.stops
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => s.status === 'upcoming')
      .sort((a, b) => b.s.estimatedCostPkr - a.s.estimatedCostPkr);

    for (const { s, i } of upcomingIndices) {
      if (rebuilt.validation.budgetValid) break;
      const cheaper = findBudgetFriendlyReplacement({
        prefs: updatedPrefs,
        excludeIds: usedIds,
        requireIndoor: requireWeatherShelter,
        maxTargetStopSpendPkr: Math.max(500, Math.round(perFutureStopBudget * 0.7)),
      });
      if (cheaper && cheaper.id !== currentVenues[i].id) {
        usedIds.delete(currentVenues[i].id);
        usedIds.add(cheaper.id);
        currentVenues[i] = cheaper;
        if (!changedStopNumbers.includes(s.stopNumber)) {
          changedStopNumbers.push(s.stopNumber);
        }
        rebuilt = buildVerifiedItineraryOption({
          id: activeOpt.id,
          label: activeOpt.label,
          title: activeOpt.title,
          tagline: activeOpt.tagline,
          badge: activeOpt.badge,
          venues: currentVenues,
          prefs: updatedPrefs,
          requireWeatherShelter,
          existingStops: activeOpt.stops,
          optimization: 'savings',
          costScale,
          collector,
        });
      }
    }
  }

  // Ensure replacement reason badge is populated cleanly on replaced stops
  const reasonLabel =
    payload.triggerType === 'rain-and-closure'
      ? 'Replaced due to rain + venue closure'
      : payload.triggerType === 'rain'
        ? 'Shifted indoors due to rain'
        : payload.triggerType === 'closure'
          ? 'Replaced due to unexpected closure'
          : payload.triggerType === 'extra-guests'
            ? 'Adjusted for extra guests within budget'
            : payload.triggerType === 'budget-change'
              ? 'Optimized to fit updated PKR budget'
              : 'Adapted to custom traveler update';

  rebuilt = {
    ...rebuilt,
    stops: rebuilt.stops.map((s) =>
      changedStopNumbers.includes(s.stopNumber)
        ? { ...s, justReplaced: true, replacementReason: reasonLabel }
        : s
    ),
  };

  const options: [ItineraryOption, ItineraryOption] =
    activeIdx === 0 ? [rebuilt, session.options[1]] : [session.options[0], rebuilt];

  const diffSummary =
    payload.triggerType === 'rain-and-closure'
      ? `Retained ${preservedCompletedStops.length} completed stop(s) (PKR ${completedSpendRetainedPkr.toLocaleString()} spent). Replaced affected future stop(s) ${changedStopNumbers.map((n) => `0${n}`).join(', ') || 'none'} with sheltered, accessible alternatives under PKR ${updatedPrefs.budgetPkr.toLocaleString()}.`
      : `Retained ${preservedCompletedStops.length} completed stop(s) & PKR ${completedSpendRetainedPkr.toLocaleString()} spent; updated ${changedStopNumbers.length} upcoming stop(s) via ${rebuilt.transportVehicle.name}.`;

  const diff: ReplanDiff = {
    summary: diffSummary,
    triggerType: payload.triggerType,
    changedStopNumbers,
    preservedCompletedStops,
    completedSpendRetainedPkr,
    costDeltaPkr: rebuilt.totalCostPkr - previousCostPkr,
    previousCostPkr,
    newCostPkr: rebuilt.totalCostPkr,
    withinBudgetAfterReplan: rebuilt.validation.budgetValid,
    timestamp: new Date().toISOString(),
  };

  return {
    ...session,
    preferences: updatedPrefs,
    options,
    recommendation: computeOptionRecommendation(options[0], options[1], updatedPrefs),
    agentExecution: {
      ...session.agentExecution,
      summary: diffSummary,
      toolTrace: [...session.agentExecution.toolTrace, ...collector.getTrace()].slice(-40),
      timestamp: new Date().toISOString(),
    },
    lastReplanDiff: diff,
    approval: {
      ...session.approval,
      approved: false,
      approvalCode: null,
      approvedAt: null,
    },
  };
}

export async function simulateOfficialDemoFlow(createSessionFn: (prefs: PlannerPreferences) => Promise<TripSession>): Promise<TripSession> {
  const officialPreset = PESHAWAR_PRESETS[0];
  // 1. Generate itinerary with official demo constraints (5 guests, 2 children, 1 elderly limited-walk, Rs 8,000)
  let session = await createSessionFn(officialPreset.preferences);

  // Select recommended option
  session = {
    ...session,
    selectedOptionId: session.recommendation.recommendedOptionId,
  };

  // 2. Mark Stop 1 and Stop 2 as completed, preserving exact spending
  session = completeStopInSession(session, 1);
  session = completeStopInSession(session, 2);

  // 3. Report Rain + Closure on Stop 3
  session = applyDynamicReplan(session, {
    triggerType: 'rain-and-closure',
    closedStopNumber: 3,
  });

  return session;
}
