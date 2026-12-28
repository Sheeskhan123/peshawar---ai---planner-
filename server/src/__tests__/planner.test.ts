import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlannerPreferences, TripSession } from '../../../shared/types';
import { runItineraryPlannerAgent } from '../agent/geminiPlannerAgent';
import {
  computeVenueCostWithOffers,
  evaluateVenueOpeningWindow,
  execCalculateAccurateBudget,
  execQueryMockTransport,
  execSearchFictionalVenues,
  execValidateAccessibilityAndOffers,
  ToolExecutionCollector,
} from '../agent/tools';
import { FICTIONAL_PESHAWAR_VENUES, PESHAWAR_PRESETS } from '../data/fictionalVenues';
import {
  computeMockTransportLeg,
  MOCK_TRANSPORT_VEHICLES,
  selectMockTransportVehicle,
} from '../data/mockTransport';
import { buildDeterministicDualOptions } from '../services/itineraryEngine';
import {
  applyDynamicReplan,
  completeStopInSession,
  simulateOfficialDemoFlow,
} from '../services/replanService';
import { validateApprovalPayload, validatePreferences, ValidationError } from '../validation/schemas';

test('Datasets: 26 clearly labeled fictional venues and separate mock transport dataset', () => {
  assert.equal(FICTIONAL_PESHAWAR_VENUES.length, 26);
  for (const venue of FICTIONAL_PESHAWAR_VENUES) {
    assert.equal(venue.isFictional, true);
    assert.ok(venue.datasetLabel.toLowerCase().includes('fictional'));
    assert.ok(venue.name.toLowerCase().includes('fictional'));
    assert.ok(venue.openingHours.Saturday.open);
    assert.ok(venue.openingHours.Friday.prayerBreak);
  }

  assert.equal(MOCK_TRANSPORT_VEHICLES.length, 4);
  for (const v of MOCK_TRANSPORT_VEHICLES) {
    assert.equal(v.isMockDataset, true);
    assert.ok(v.datasetLabel.toLowerCase().includes('mock'));
  }
});

test('Opening Hours Validation: rejects closed day, out-of-hours, and Friday prayer overlaps', () => {
  const sethi = FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === 'fv-sethi-cedar-archive')!;
  const closedCheck = evaluateVenueOpeningWindow(sethi, 'Monday', '10:00', '11:00');
  assert.equal(closedCheck.valid, false);
  assert.match(closedCheck.reason, /Closed on Monday/);

  const lateCheck = evaluateVenueOpeningWindow(sethi, 'Saturday', '16:30', '17:30');
  assert.equal(lateCheck.valid, false);

  const fridayPrayer = evaluateVenueOpeningWindow(sethi, 'Friday', '12:30', '13:30');
  assert.equal(fridayPrayer.valid, false);
  assert.match(fridayPrayer.reason, /Friday break/);

  const validSat = evaluateVenueOpeningWindow(sethi, 'Saturday', '10:00', '11:10');
  assert.equal(validSat.valid, true);
});

test('Accessibility & Offer Validation: enforces mobility constraints and calculates child/senior discounts', () => {
  const rampart = FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === 'fv-bala-view-gallery')!;
  const result = execValidateAccessibilityAndOffers({
    venueId: rampart.id,
    dayOfWeek: 'Saturday',
    arrivalTime: '10:00',
    departureTime: '11:00',
    groupSize: 5,
    childrenCount: 2,
    elderlyCount: 1,
    mobilityRequirement: 'limited-walking',
  });
  assert.equal(result.mobilityOk, false);
  assert.equal(result.valid, false);

  const gandhara = FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === 'fv-gandhara-heritage-hall')!;
  const pricing = computeVenueCostWithOffers({
    venue: gandhara,
    groupSize: 5,
    childrenCount: 2,
    elderlyCount: 1,
    dayOfWeek: 'Saturday',
    arrivalTime: '09:30',
  });
  // 2 adults * 300 + 2 kids * 100 + 1 senior * 0 = 800 entry; 20% family entry discount = 160 saved
  assert.ok(pricing.discountSavedPkr > 0);
  assert.ok(pricing.appliedOfferLabels.length > 0);
  assert.equal(pricing.netCostPkr, pricing.grossCostPkr - pricing.discountSavedPkr);
});

test('Mock Transport Selection & Budget Tool Math: chooses capable vehicle and matches arithmetic', () => {
  const van = selectMockTransportVehicle({
    groupSize: 5,
    elderlyCount: 1,
    mobilityRequirement: 'limited-walking',
    transportPreference: 'auto',
    requireWeatherShelter: true,
  });
  assert.ok(van.maxPassengers >= 5);
  assert.equal(van.elderlyStepFriendly, true);
  assert.equal(van.weatherProtected, true);

  const cab = selectMockTransportVehicle({
    groupSize: 4,
    elderlyCount: 1,
    mobilityRequirement: 'wheelchair-step-free',
    transportPreference: 'auto',
  });
  assert.equal(cab.wheelchairAccessible, true);

  const leg = computeMockTransportLeg('Saddar', 'Qissa Khwani / Old City', van, true);
  assert.ok(leg.distanceKm > 0);
  assert.ok(leg.minutes >= 8);
  assert.ok(leg.farePkr >= van.baseFarePkr);

  const budgetCheck = execCalculateAccurateBudget({
    venueCostsPkr: [1200, 1400, 1000, 1100],
    discountSavingsPkr: [200, 150, 100, 50],
    transportTotalFarePkr: 1800,
    artisanBufferPkr: 450,
    targetBudgetPkr: 8000,
    groupSize: 5,
  });
  assert.equal(budgetCheck.totalPkr, 6950);
  assert.equal(budgetCheck.totalDiscountSavedPkr, 500);
  assert.equal(budgetCheck.withinBudget, true);
});

test('Dual Itinerary Generation & Recommendation: returns two valid distinct 4-stop options including Friday prayer windows', () => {
  const officialPrefs = PESHAWAR_PRESETS[0].preferences;
  const collector = new ToolExecutionCollector();
  const { options, recommendation } = buildDeterministicDualOptions(officialPrefs, collector);

  assert.equal(options.length, 2);
  assert.equal(options[0].stops.length, 4);
  assert.equal(options[1].stops.length, 4);
  assert.equal(options[0].validation.openingHoursValid, true);
  assert.equal(options[1].validation.openingHoursValid, true);
  assert.equal(options[0].validation.accessibilityMatch, true);
  assert.equal(options[1].validation.accessibilityMatch, true);
  assert.equal(options[0].validation.budgetValid, true);
  assert.ok(recommendation.reasons.length >= 2);
  assert.ok(collector.getTrace().length >= 8);

  // Also test Friday 10:00–18:00 wheelchair-step-free schedule
  const fridayPrefs: PlannerPreferences = {
    mood: 'photography',
    groupSize: 4,
    childrenCount: 1,
    elderlyCount: 1,
    budgetPkr: 7500,
    mobilityRequirement: 'wheelchair-step-free',
    dietary: 'vegetarian-friendly',
    startingArea: 'University Town',
    dayOfWeek: 'Friday',
    startTime: '10:00',
    endTime: '18:00',
    transportPreference: 'auto',
    artisanShopping: false,
    extraKahwa: true,
  };
  const fridayCollector = new ToolExecutionCollector();
  const fridayRes = buildDeterministicDualOptions(fridayPrefs, fridayCollector);
  assert.equal(fridayRes.options[0].validation.openingHoursValid, true);
  assert.equal(fridayRes.options[1].validation.openingHoursValid, true);
  assert.equal(fridayRes.options[0].validation.accessibilityMatch, true);
  assert.equal(fridayRes.options[1].validation.accessibilityMatch, true);
});

test('Official Demo Flow: Family of 5 (2 kids, 1 elderly limited walk, Rs 8,000) + 2 completed stops + rain & closure', async () => {
  const createSession = async (prefs: PlannerPreferences): Promise<TripSession> => {
    const { options, recommendation, agentExecution } = await runItineraryPlannerAgent(prefs, {
      forceDeterministic: true,
    });
    const now = new Date().toISOString();
    return {
      id: 'test-official-demo',
      createdAt: now,
      updatedAt: now,
      preferences: prefs,
      selectedOptionId: recommendation.recommendedOptionId,
      options,
      recommendation,
      agentExecution,
      lastReplanDiff: null,
      approval: {
        approved: false,
        approvalCode: null,
        travelerName: 'Demo Family',
        tripTitle: 'Official Demo',
        approvedAt: null,
        checklist: { timingVerified: true, budgetAligned: true, etiquetteNoted: true },
      },
    };
  };

  const session = await simulateOfficialDemoFlow(createSession);
  const activeOpt = session.options.find((o) => o.id === session.selectedOptionId)!;

  assert.equal(session.preferences.groupSize, 5);
  assert.equal(session.preferences.childrenCount, 2);
  assert.equal(session.preferences.elderlyCount, 1);
  assert.equal(session.preferences.mobilityRequirement, 'limited-walking');
  assert.equal(session.preferences.budgetPkr, 8000);

  // Completed stops 1 & 2 retained with exact spend
  assert.equal(activeOpt.stops[0].status, 'completed');
  assert.equal(activeOpt.stops[1].status, 'completed');
  assert.ok(activeOpt.budget.completedSpendPkr > 0);

  // Stop 3 or 4 replanned cleanly, indoor, accessible, and total remains <= 8000
  assert.ok(session.lastReplanDiff);
  assert.deepEqual(session.lastReplanDiff.preservedCompletedStops, [1, 2]);
  assert.ok(session.lastReplanDiff.changedStopNumbers.includes(3));
  assert.equal(activeOpt.stops[2].indoor, true);
  assert.equal(activeOpt.stops[3].indoor, true);
  assert.equal(activeOpt.validation.accessibilityMatch, true);
  assert.equal(activeOpt.validation.budgetValid, true);
  assert.ok(activeOpt.totalCostPkr <= 8000);
});

test('Dynamic Replan: Stop completion + extra guest + budget change preserve completed spend', () => {
  const prefs = PESHAWAR_PRESETS[0].preferences;
  const collector = new ToolExecutionCollector();
  const { options, recommendation } = buildDeterministicDualOptions(prefs, collector);

  let session: TripSession = {
    id: 'test-replan',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    preferences: prefs,
    selectedOptionId: 'option-a',
    options,
    recommendation,
    agentExecution: {
      mode: 'deterministic-tools-only',
      providerLabel: 'Test',
      model: null,
      keyConfigured: false,
      notice: 'Test',
      summary: 'Test',
      toolTrace: collector.getTrace(),
      timestamp: new Date().toISOString(),
    },
    lastReplanDiff: null,
    approval: {
      approved: false,
      approvalCode: null,
      travelerName: 'Test',
      tripTitle: 'Test',
      approvedAt: null,
      checklist: { timingVerified: true, budgetAligned: true, etiquetteNoted: true },
    },
  };

  session = completeStopInSession(session, 1, 1150);
  const afterExtra = applyDynamicReplan(session, {
    triggerType: 'extra-guests',
    extraAdults: 1,
  });
  assert.equal(afterExtra.preferences.groupSize, 6);
  assert.equal(afterExtra.options[0].stops[0].actualSpentPkr, 1150);

  const afterBudgetCut = applyDynamicReplan(afterExtra, {
    triggerType: 'budget-change',
    newBudgetPkr: 7000,
  });
  assert.equal(afterBudgetCut.preferences.budgetPkr, 7000);
  assert.equal(afterBudgetCut.options[0].stops[0].actualSpentPkr, 1150);
});

test('Validation Schemas & Tool Search: enforce constraints cleanly', () => {
  assert.throws(
    () =>
      validatePreferences({
        groupSize: 2,
        childrenCount: 3,
        elderlyCount: 0,
        budgetPkr: 5000,
      }),
    ValidationError
  );

  assert.throws(
    () =>
      validateApprovalPayload({
        travelerName: 'Ali',
        tripTitle: 'Day',
        checklist: { timingVerified: true, budgetAligned: false, etiquetteNoted: true },
      }),
    ValidationError
  );

  const indoorStepFree = execSearchFictionalVenues({
    dayOfWeek: 'Saturday',
    mobilityRequirement: 'wheelchair-step-free',
    requireIndoor: true,
  });
  assert.ok(indoorStepFree.totalFound >= 10);
  assert.ok(indoorStepFree.venues.every((v) => v.indoor && v.wheelchairStepFree));
});

test('Mock Transport query tool outputs valid leg distances and fares', () => {
  const res = execQueryMockTransport({
    startingZone: 'University Town',
    stopVenueIds: [
      'fv-university-botanical-dome',
      'fv-chinar-town-bistro',
      'fv-gandhara-heritage-hall',
      'fv-victoria-veranda-bistro',
    ],
    groupSize: 4,
    elderlyCount: 1,
    mobilityRequirement: 'wheelchair-step-free',
    transportPreference: 'auto',
    requireWeatherShelter: true,
  });
  assert.equal(res.legs.length, 4);
  assert.equal(res.vehicle.wheelchairAccessible, true);
  assert.ok(res.totalFarePkr > 0);
});
