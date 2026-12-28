import type {
  BudgetBreakdown,
  BudgetCategory,
  FictionalVenue,
  ItineraryOption,
  OptionRecommendation,
  PeshawarZone,
  PlaceAlternative,
  PlannerPreferences,
  TimelineStop,
} from '../../../shared/types';
import { FICTIONAL_PESHAWAR_VENUES } from '../data/fictionalVenues';
import { computeMockTransportLeg, selectMockTransportVehicle } from '../data/mockTransport';
import {
  computeVenueCostWithOffers,
  evaluateVenueOpeningWindow,
  execCalculateAccurateBudget,
  execQueryMockTransport,
  execSearchFictionalVenues,
  execValidateAccessibilityAndOffers,
  formatTime12h,
  minutesToTime,
  parseTimeToMinutes,
  ToolExecutionCollector,
} from '../agent/tools';

const USD_RATE = 278;

function scoreVenue(
  venue: FictionalVenue,
  prefs: PlannerPreferences,
  requireIndoor: boolean
): number {
  let score = 50;

  if (prefs.mood === 'heritage' && (venue.category === 'heritage' || venue.category === 'museum')) {
    score += 28;
  }
  if (prefs.mood === 'culinary' && (venue.category === 'culinary' || venue.category === 'bazaar')) {
    score += 30;
  }
  if (prefs.mood === 'photography' && venue.tags.includes('photography')) {
    score += 26;
  }
  if (prefs.mood === 'relaxed' && (venue.accessibility.limitedWalkFriendly || venue.category === 'museum' || venue.category === 'park-garden')) {
    score += 26;
  }

  if (prefs.childrenCount > 0 && venue.tags.includes('kids')) score += 18;
  if (prefs.elderlyCount > 0 && venue.accessibility.limitedWalkFriendly) score += 20;
  if (prefs.elderlyCount > 0 && venue.pricingPkr.seniorEntry === 0) score += 10;
  if (venue.dietaryTags.includes(prefs.dietary)) score += 16;
  if (venue.zone === prefs.startingArea) score += 14;
  if (prefs.artisanShopping && venue.category === 'craft-studio') score += 16;
  if (prefs.extraKahwa && venue.tags.includes('kahwa')) score += 16;
  if (requireIndoor && venue.accessibility.indoor) score += 22;

  const estPersonCost = venue.pricingPkr.adultEntry + venue.pricingPkr.avgMealPerAdult;
  if (prefs.budgetPkr <= 8500) {
    // Reward budget-friendly options when total group budget is tight
    score += Math.max(0, 26 - Math.round(estPersonCost / 45));
  }

  return score;
}

function getAlternativesForStop(
  usedIds: Set<string>,
  currentVenueId: string,
  prefs: PlannerPreferences,
  requireIndoor = false
): PlaceAlternative[] {
  return FICTIONAL_PESHAWAR_VENUES.filter((v) => {
    if (v.id === currentVenueId || usedIds.has(v.id)) return false;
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
  })
    .slice(0, 4)
    .map((v) => ({
      id: v.id,
      name: v.name,
      zone: v.zone,
      neighborhood: v.neighborhood,
      category: v.category,
      image: v.image,
      adultCostPkr: v.pricingPkr.adultEntry + v.pricingPkr.avgMealPerAdult,
      indoor: v.accessibility.indoor,
      limitedWalkFriendly: v.accessibility.limitedWalkFriendly,
      wheelchairStepFree: v.accessibility.wheelchairStepFree,
      signatureHighlight: v.signatureHighlight,
    }));
}

function isVenueFeasibleForPreferences(
  venue: FictionalVenue,
  prefs: PlannerPreferences,
  requireIndoor = false
): boolean {
  const hours = venue.openingHours[prefs.dayOfWeek];
  if (!hours || hours.closed) return false;
  if (prefs.mobilityRequirement === 'wheelchair-step-free' && !venue.accessibility.wheelchairStepFree) {
    return false;
  }
  if (prefs.mobilityRequirement === 'limited-walking' && !venue.accessibility.limitedWalkFriendly) {
    return false;
  }
  if (requireIndoor && !venue.accessibility.indoor) return false;
  return true;
}

function buildWhyChosen(venue: FictionalVenue, prefs: PlannerPreferences, appliedOfferLabels: string[]): string {
  const parts: string[] = [];
  if (prefs.elderlyCount > 0 || prefs.mobilityRequirement !== 'standard') {
    parts.push(
      venue.accessibility.wheelchairStepFree
        ? 'step-free accessible'
        : `limited-walk friendly (~${venue.accessibility.maxWalkMeters}m)`
    );
  }
  if (venue.accessibility.indoor) {
    parts.push('weather-sheltered indoors');
  }
  if (appliedOfferLabels.length > 0) {
    parts.push(appliedOfferLabels[0]);
  }
  return `Chosen in ${venue.zone} for ${parts.join(', ') || `${venue.category} authenticity`}.`;
}

export function buildVerifiedItineraryOption(params: {
  id: 'option-a' | 'option-b';
  label: string;
  title: string;
  tagline: string;
  badge: string;
  venues: FictionalVenue[];
  prefs: PlannerPreferences;
  requireWeatherShelter?: boolean;
  existingStops?: TimelineStop[];
  optimization?: BudgetBreakdown['optimizationApplied'];
  costScale?: number;
  collector?: ToolExecutionCollector;
}): ItineraryOption {
  const {
    id,
    label,
    title,
    tagline,
    badge,
    venues,
    prefs,
    requireWeatherShelter = false,
    existingStops = [],
    optimization = 'none',
    costScale = 1,
    collector,
  } = params;

  const vehicle = selectMockTransportVehicle({
    groupSize: prefs.groupSize,
    elderlyCount: prefs.elderlyCount,
    mobilityRequirement: prefs.mobilityRequirement,
    transportPreference: prefs.transportPreference,
    requireWeatherShelter,
  });

  if (collector) {
    collector.runTool(
      'backend-verifier',
      'query_mock_transport',
      {
        startingZone: prefs.startingArea,
        stopVenueIds: venues.map((v) => v.id),
        groupSize: prefs.groupSize,
        elderlyCount: prefs.elderlyCount,
        mobilityRequirement: prefs.mobilityRequirement,
        transportPreference: prefs.transportPreference,
        requireWeatherShelter,
      },
      (a) =>
        execQueryMockTransport({
          startingZone: a.startingZone as PeshawarZone,
          stopVenueIds: a.stopVenueIds as string[],
          groupSize: a.groupSize as number,
          elderlyCount: a.elderlyCount as number,
          mobilityRequirement: a.mobilityRequirement as PlannerPreferences['mobilityRequirement'],
          transportPreference: a.transportPreference as PlannerPreferences['transportPreference'],
          requireWeatherShelter: a.requireWeatherShelter as boolean,
        }),
      (res) =>
        `Selected ${res.vehicle.name} · ${res.totalDistanceKm} km · ${res.totalTransitMinutes} min · PKR ${res.totalFarePkr}`
    );
  }

  const windowStartMins = parseTimeToMinutes(prefs.startTime);
  const windowEndMins = Math.max(windowStartMins + 240, parseTimeToMinutes(prefs.endTime));
  const totalWindowMins = windowEndMins - windowStartMins;

  let currentClockMins = windowStartMins;
  let prevZone: PeshawarZone = prefs.startingArea;
  let prevLabel: string = prefs.startingArea;
  const usedIds = new Set(venues.map((v) => v.id));

  let totalWalkMeters = 0;
  let totalFarePkr = 0;
  let totalDistanceKm = 0;
  let totalTransitMinutes = 0;
  let indoorCount = 0;
  let wheelchairCount = 0;
  let limitedWalkCount = 0;
  let totalDiscountSavedPkr = 0;
  let completedSpendPkr = 0;
  let remainingFutureSpendPkr = 0;
  const allAppliedOffers: string[] = [];
  const warnings: string[] = [];
  let allHoursValid = true;

  // Compute duration compression ratio if available window is tight
  const rawTransitEstimate = venues.length * 16;
  const rawStaySum = venues.reduce((sum, v) => sum + v.recommendedDurationMinutes, 0);
  const stayScale =
    rawStaySum + rawTransitEstimate > totalWindowMins
      ? Math.max(0.68, (totalWindowMins - rawTransitEstimate) / Math.max(1, rawStaySum))
      : 1;

  let foodCategoryPkr = 0;
  let heritageCategoryPkr = 0;
  let craftCategoryPkr = 0;

  const stops: TimelineStop[] = venues.map((venue, idx) => {
    const stopNumber = (idx + 1) as 1 | 2 | 3 | 4;
    const prevExisting = existingStops.find((s) => s.stopNumber === stopNumber);

    // Retain completed stops verbatim (including actual spent & timestamps)
    if (prevExisting && prevExisting.status === 'completed') {
      prevZone = prevExisting.zone;
      prevLabel = prevExisting.title;
      currentClockMins = parseTimeToMinutes(prevExisting.endTime);

      totalWalkMeters += 70;
      totalFarePkr += prevExisting.transitFromPrev.farePkr;
      totalDistanceKm += prevExisting.transitFromPrev.distanceKm;
      totalTransitMinutes += prevExisting.transitFromPrev.minutes;
      if (prevExisting.indoor) indoorCount += 1;
      if (prevExisting.wheelchairStepFree) wheelchairCount += 1;
      if (prevExisting.limitedWalkFriendly) limitedWalkCount += 1;
      totalDiscountSavedPkr += prevExisting.discountSavedPkr;
      allAppliedOffers.push(...prevExisting.appliedOfferLabels);

      const retainedSpend = prevExisting.actualSpentPkr ?? prevExisting.estimatedCostPkr;
      completedSpendPkr += retainedSpend;

      if (prevExisting.category === 'culinary') foodCategoryPkr += retainedSpend;
      else if (prevExisting.category === 'craft-studio' || prevExisting.category === 'bazaar') {
        craftCategoryPkr += Math.round(retainedSpend * 0.5);
        foodCategoryPkr += retainedSpend - Math.round(retainedSpend * 0.5);
      } else heritageCategoryPkr += retainedSpend;

      return { ...prevExisting, justReplaced: false };
    }

    const leg = computeMockTransportLeg(prevZone, venue.zone, vehicle, requireWeatherShelter);
    totalFarePkr += leg.farePkr;
    totalDistanceKm += leg.distanceKm;
    totalTransitMinutes += leg.minutes;

    let arrivalMins = currentClockMins + leg.minutes;
    let stayMins = Math.max(40, Math.round((venue.recommendedDurationMinutes * stayScale) / 5) * 5);

    const hours = venue.openingHours[prefs.dayOfWeek];
    if (hours && !hours.closed) {
      const openMins = parseTimeToMinutes(hours.open);
      const closeMins = parseTimeToMinutes(hours.close);
      if (arrivalMins < openMins) arrivalMins = openMins;
      if (hours.prayerBreak) {
        const bStart = parseTimeToMinutes(hours.prayerBreak[0]);
        const bEnd = parseTimeToMinutes(hours.prayerBreak[1]);
        if (arrivalMins < bEnd && arrivalMins + stayMins > bStart) {
          arrivalMins = bEnd;
        }
      }
      if (arrivalMins + stayMins > closeMins && closeMins - arrivalMins >= 35) {
        stayMins = Math.max(35, Math.floor((closeMins - arrivalMins) / 5) * 5);
      }
    }

    const departureMins = arrivalMins + stayMins;
    const startTime = minutesToTime(arrivalMins);
    const endTime = minutesToTime(departureMins);

    const hoursEval = evaluateVenueOpeningWindow(venue, prefs.dayOfWeek, startTime, endTime);
    if (!hoursEval.valid) {
      allHoursValid = false;
      warnings.push(`Stop 0${stopNumber} (${venue.name}): ${hoursEval.reason}`);
    }
    if (departureMins > windowEndMins) {
      warnings.push(`Stop 0${stopNumber} finishes slightly after ${formatTime12h(prefs.endTime)}.`);
    }

    const pricing = computeVenueCostWithOffers({
      venue,
      groupSize: prefs.groupSize,
      childrenCount: prefs.childrenCount,
      elderlyCount: prefs.elderlyCount,
      dayOfWeek: prefs.dayOfWeek,
      arrivalTime: startTime,
    });

    if (collector) {
      collector.runTool(
        'backend-verifier',
        'validate_accessibility_and_offers',
        {
          venueId: venue.id,
          dayOfWeek: prefs.dayOfWeek,
          arrivalTime: startTime,
          departureTime: endTime,
          groupSize: prefs.groupSize,
          childrenCount: prefs.childrenCount,
          elderlyCount: prefs.elderlyCount,
          mobilityRequirement: prefs.mobilityRequirement,
          requireIndoor: requireWeatherShelter,
        },
        (a) =>
          execValidateAccessibilityAndOffers({
            venueId: a.venueId as string,
            dayOfWeek: a.dayOfWeek as PlannerPreferences['dayOfWeek'],
            arrivalTime: a.arrivalTime as string,
            departureTime: a.departureTime as string,
            groupSize: a.groupSize as number,
            childrenCount: a.childrenCount as number,
            elderlyCount: a.elderlyCount as number,
            mobilityRequirement: a.mobilityRequirement as PlannerPreferences['mobilityRequirement'],
            requireIndoor: a.requireIndoor as boolean,
          }),
        (res) =>
          `${res.venueName}: hoursValid=${res.hoursValid}, net=PKR ${res.netCostPkr}, saved=PKR ${res.discountSavedPkr}`
      );
    }

    const scaledNetPkr = Math.round((pricing.netCostPkr * costScale) / 10) * 10;
    totalDiscountSavedPkr += pricing.discountSavedPkr;
    allAppliedOffers.push(...pricing.appliedOfferLabels);
    remainingFutureSpendPkr += scaledNetPkr;

    if (venue.category === 'culinary') {
      foodCategoryPkr += scaledNetPkr;
    } else if (venue.category === 'craft-studio' || venue.category === 'bazaar') {
      const half = Math.round(scaledNetPkr * 0.5);
      craftCategoryPkr += half;
      foodCategoryPkr += scaledNetPkr - half;
    } else {
      heritageCategoryPkr += scaledNetPkr;
    }

    if (venue.accessibility.indoor) indoorCount += 1;
    if (venue.accessibility.wheelchairStepFree) wheelchairCount += 1;
    if (venue.accessibility.limitedWalkFriendly) limitedWalkCount += 1;
    totalWalkMeters += venue.accessibility.maxWalkMeters;

    const justReplaced =
      Boolean(prevExisting) && prevExisting!.placeId !== venue.id;

    const stop: TimelineStop = {
      stopNumber,
      status: 'upcoming',
      completedAt: null,
      actualSpentPkr: null,
      justReplaced,
      previousPlaceTitle: justReplaced ? prevExisting!.title : undefined,
      replacementReason: justReplaced
        ? requireWeatherShelter
          ? 'Shifted to indoor accessible venue'
          : 'Adapted for new constraints'
        : undefined,
      placeId: venue.id,
      title: venue.name,
      isFictional: true,
      subtitle: venue.subtitle,
      zone: venue.zone,
      neighborhood: venue.neighborhood,
      category: venue.category,
      image: venue.image,
      startTime,
      endTime,
      timeSlot: `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`,
      openingHoursToday: hoursEval.hoursLabel,
      hoursValid: hoursEval.valid,
      durationMinutes: stayMins,
      durationLabel: `${stayMins} min`,
      transitFromPrev: {
        fromLabel: prevLabel,
        vehicleName: vehicle.name,
        distanceKm: leg.distanceKm,
        minutes: leg.minutes,
        farePkr: leg.farePkr,
      },
      estimatedCostPkr: scaledNetPkr,
      discountSavedPkr: pricing.discountSavedPkr,
      appliedOfferLabels: pricing.appliedOfferLabels,
      indoor: venue.accessibility.indoor,
      shelterType: venue.accessibility.shelterType,
      wheelchairStepFree: venue.accessibility.wheelchairStepFree,
      limitedWalkFriendly: venue.accessibility.limitedWalkFriendly,
      whyChosen: buildWhyChosen(venue, prefs, pricing.appliedOfferLabels),
      insiderTip: venue.insiderTip,
      signatureHighlight: venue.signatureHighlight,
      etiquetteNote: venue.etiquetteNote,
      coordinates: venue.coordinates,
      locked: prevExisting?.locked ?? false,
      alternatives: getAlternativesForStop(usedIds, venue.id, prefs, requireWeatherShelter),
    };

    prevZone = venue.zone;
    prevLabel = venue.name;
    currentClockMins = departureMins;
    return stop;
  });

  // Optional small artisan buffer if requested and budget comfortably allows
  const prelimTotal = completedSpendPkr + remainingFutureSpendPkr + totalFarePkr;
  const artisanBufferPkr =
    prefs.artisanShopping && prelimTotal + 450 <= prefs.budgetPkr ? 450 : 0;
  craftCategoryPkr += artisanBufferPkr;

  const totalPkr = prelimTotal + artisanBufferPkr;
  const withinBudget = totalPkr <= prefs.budgetPkr;
  const targetBudgetPkr = prefs.budgetPkr;
  const savingsDeltaPkr = targetBudgetPkr - totalPkr;
  const perPersonPkr = Math.round(totalPkr / Math.max(1, prefs.groupSize));

  if (collector) {
    collector.runTool(
      'backend-verifier',
      'calculate_accurate_budget',
      {
        venueCostsPkr: stops.map((s) => s.actualSpentPkr ?? s.estimatedCostPkr),
        discountSavingsPkr: stops.map((s) => s.discountSavedPkr),
        transportTotalFarePkr: totalFarePkr,
        artisanBufferPkr,
        targetBudgetPkr,
        groupSize: prefs.groupSize,
      },
      (a) =>
        execCalculateAccurateBudget({
          venueCostsPkr: a.venueCostsPkr as number[],
          discountSavingsPkr: a.discountSavingsPkr as number[],
          transportTotalFarePkr: a.transportTotalFarePkr as number,
          artisanBufferPkr: a.artisanBufferPkr as number,
          targetBudgetPkr: a.targetBudgetPkr as number,
          groupSize: a.groupSize as number,
        }),
      (res) =>
        `Total PKR ${res.totalPkr} (target PKR ${res.targetBudgetPkr}, saved PKR ${res.totalDiscountSavedPkr}, withinBudget=${res.withinBudget})`
    );
  }

  const safeTotal = Math.max(1, totalPkr);
  const foodPct = Math.round((foodCategoryPkr / safeTotal) * 100);
  const heritagePct = Math.round((heritageCategoryPkr / safeTotal) * 100);
  const transportPct = Math.round((totalFarePkr / safeTotal) * 100);
  const craftsPct = Math.max(0, 100 - foodPct - heritagePct - transportPct);

  const categories: BudgetCategory[] = [
    {
      id: 'food',
      label: 'Family Dining & Kahwa',
      amountPkr: foodCategoryPkr,
      percentage: foodPct,
      items: ['Venue meals & snacks', `Dietary: ${prefs.dietary}`],
    },
    {
      id: 'heritage',
      label: 'Tickets, Museums & Parks',
      amountPkr: heritageCategoryPkr,
      percentage: heritagePct,
      items: ['Adult/Child/Senior entry passes', 'Eligible family discounts applied'],
    },
    {
      id: 'transport',
      label: vehicle.name,
      amountPkr: totalFarePkr,
      percentage: transportPct,
      items: [`${stops.length} zone hops (${totalDistanceKm.toFixed(1)} km)`, `${totalTransitMinutes} min transit`],
    },
    {
      id: 'crafts',
      label: 'Artisan Crafts & Buffer',
      amountPkr: craftCategoryPkr,
      percentage: craftsPct,
      items: ['Workshop demos & cultural goods', 'Emergency water / tea buffer'],
    },
  ];

  const budget: BudgetBreakdown = {
    totalPkr,
    completedSpendPkr,
    remainingFutureSpendPkr: remainingFutureSpendPkr + totalFarePkr + artisanBufferPkr,
    totalDiscountSavedPkr,
    perPersonPkr,
    targetBudgetPkr,
    savingsDeltaPkr,
    withinBudget,
    usdRate: USD_RATE,
    optimizationApplied: optimization,
    categories,
  };

  const walkingDistanceKm = Number((totalWalkMeters / 1000).toFixed(2));
  const totalSpanHours = Number(
    (
      Math.max(
        60,
        parseTimeToMinutes(stops[stops.length - 1]?.endTime ?? prefs.endTime) -
          parseTimeToMinutes(prefs.startTime)
      ) / 60
    ).toFixed(1)
  );
  const indoorRatio = Math.round((indoorCount / stops.length) * 100);
  const accessibilityMatch =
    prefs.mobilityRequirement === 'wheelchair-step-free'
      ? wheelchairCount === stops.length
      : prefs.mobilityRequirement === 'limited-walking'
        ? limitedWalkCount === stops.length
        : true;
  const accessibilityScore =
    prefs.mobilityRequirement === 'wheelchair-step-free'
      ? Math.round((wheelchairCount / stops.length) * 100)
      : Math.round((limitedWalkCount / stops.length) * 100);

  const comfortScore = Math.min(
    99,
    Math.round(
      66 +
        (vehicle.weatherProtected ? 12 : 2) +
        (accessibilityScore >= 100 ? 12 : 4) +
        (indoorRatio >= 75 ? 8 : 3)
    )
  );
  const authenticityScore = Math.min(
    99,
    Math.round(84 + (allAppliedOffers.length > 0 ? 6 : 2) + (prefs.extraKahwa ? 4 : 0))
  );

  return {
    id,
    label,
    title,
    tagline,
    badge,
    heroImage: stops[0]?.image ?? '/images/peshawar-museum.jpg',
    totalCostPkr: totalPkr,
    totalDurationHours: totalSpanHours,
    walkingDistanceKm,
    comfortScore,
    authenticityScore,
    indoorRatio,
    accessibilityScore,
    transportVehicle: {
      id: vehicle.id,
      name: vehicle.name,
      weatherProtected: vehicle.weatherProtected,
      wheelchairAccessible: vehicle.wheelchairAccessible,
      elderlyStepFriendly: vehicle.elderlyStepFriendly,
      totalFarePkr,
      totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
      totalTransitMinutes,
    },
    validation: {
      openingHoursValid: allHoursValid,
      accessibilityMatch,
      budgetValid: withinBudget,
      totalDiscountSavedPkr,
      appliedOffers: Array.from(new Set(allAppliedOffers)),
      warnings,
    },
    highlights: Array.from(new Set(stops.map((s) => s.zone))),
    stops,
    budget,
  };
}

function selectFourDistinctVenues(
  candidates: FictionalVenue[],
  prefs: PlannerPreferences,
  excludeIds: Set<string>,
  preferBudgetStrict: boolean
): FictionalVenue[] {
  const pool = candidates.filter((v) => !excludeIds.has(v.id));

  // Ensure a well-paced day includes at least 1 culinary/tea stop + varied categories
  const sorted = [...pool].sort((a, b) => {
    const scoreA = scoreVenue(a, prefs, false) - (preferBudgetStrict ? (a.pricingPkr.adultEntry + a.pricingPkr.avgMealPerAdult) * 0.03 : 0);
    const scoreB = scoreVenue(b, prefs, false) - (preferBudgetStrict ? (b.pricingPkr.adultEntry + b.pricingPkr.avgMealPerAdult) * 0.03 : 0);
    return scoreB - scoreA;
  });

  const chosen: FictionalVenue[] = [];
  const chosenIds = new Set<string>();
  const isLateSchedule =
    parseTimeToMinutes(prefs.endTime) >= parseTimeToMinutes('18:00') ||
    prefs.dayOfWeek === 'Friday';
  let earlyCloseCount = 0;

  const isEarlyClose = (v: FictionalVenue) => {
    const h = v.openingHours[prefs.dayOfWeek];
    return Boolean(h && parseTimeToMinutes(h.close) <= parseTimeToMinutes('17:30'));
  };

  // Guarantee a midday culinary venue when possible
  const culinary = sorted.find((v) => v.category === 'culinary');
  const others = sorted.filter((v) => v.id !== culinary?.id);

  for (const v of others) {
    if (chosen.length >= (culinary ? 3 : 4)) break;
    if (isLateSchedule && isEarlyClose(v) && earlyCloseCount >= 2) continue;
    if (!chosenIds.has(v.id)) {
      chosen.push(v);
      chosenIds.add(v.id);
      if (isEarlyClose(v)) earlyCloseCount += 1;
    }
  }

  if (culinary) {
    chosen.splice(Math.min(2, chosen.length), 0, culinary);
  }

  // Fallback fill if pool is tight
  for (const v of sorted) {
    if (chosen.length >= 4) break;
    if (!chosenIds.has(v.id)) {
      chosen.push(v);
      chosenIds.add(v.id);
    }
  }

  // Order with earlier-closing venues placed early and close zones clustered together
  const startZone = prefs.startingArea;
  const ordered: FictionalVenue[] = [];
  const remaining = [...chosen];
  let currZone: PeshawarZone = startZone;
  const vehicle = selectMockTransportVehicle({
    groupSize: prefs.groupSize,
    elderlyCount: prefs.elderlyCount,
    mobilityRequirement: prefs.mobilityRequirement,
    transportPreference: prefs.transportPreference,
  });

  while (remaining.length > 0) {
    remaining.sort((a, b) => {
      if (isLateSchedule) {
        const closeA = parseTimeToMinutes(a.openingHours[prefs.dayOfWeek]?.close ?? '22:00');
        const closeB = parseTimeToMinutes(b.openingHours[prefs.dayOfWeek]?.close ?? '22:00');
        const earlyBucketA = closeA <= 1050 ? 0 : 1; // <= 17:30 placed in morning/early afternoon
        const earlyBucketB = closeB <= 1050 ? 0 : 1;
        if (earlyBucketA !== earlyBucketB) return earlyBucketA - earlyBucketB;
      }

      const distA = computeMockTransportLeg(currZone, a.zone, vehicle).distanceKm;
      const distB = computeMockTransportLeg(currZone, b.zone, vehicle).distanceKm;
      return distA - distB;
    });
    const next = remaining.shift()!;
    ordered.push(next);
    currZone = next.zone;
  }

  return ordered.slice(0, 4);
}

export function buildDeterministicDualOptions(
  prefs: PlannerPreferences,
  collector: ToolExecutionCollector
): { options: [ItineraryOption, ItineraryOption]; recommendation: OptionRecommendation } {
  const searchResult = collector.runTool(
    'tool-pipeline',
    'search_fictional_venues',
    {
      dayOfWeek: prefs.dayOfWeek,
      mobilityRequirement: prefs.mobilityRequirement,
      dietary: prefs.dietary,
      preferredZone: prefs.startingArea,
    },
    (a) =>
      execSearchFictionalVenues({
        dayOfWeek: a.dayOfWeek as PlannerPreferences['dayOfWeek'],
        mobilityRequirement: a.mobilityRequirement as PlannerPreferences['mobilityRequirement'],
        dietary: a.dietary as PlannerPreferences['dietary'],
        preferredZone: a.preferredZone as PeshawarZone,
      }),
    (res) => `Matched ${res.totalFound} fictional venues valid for ${prefs.dayOfWeek} & ${prefs.mobilityRequirement}`
  );

  const feasibleIds = new Set(searchResult.venues.map((v) => v.id));
  const feasibleVenues = FICTIONAL_PESHAWAR_VENUES.filter((v) => feasibleIds.has(v.id));
  const fallbackPool =
    feasibleVenues.length >= 4
      ? feasibleVenues
      : FICTIONAL_PESHAWAR_VENUES.filter((v) => isVenueFeasibleForPreferences(v, prefs));

  const optAVenues = selectFourDistinctVenues(fallbackPool, prefs, new Set(), true);
  const optBVenues = selectFourDistinctVenues(
    fallbackPool,
    prefs,
    new Set(optAVenues.map((v) => v.id)),
    false
  );

  const optionA = buildVerifiedItineraryOption({
    id: 'option-a',
    label: 'Option A',
    title: `${prefs.startingArea} Heritage & Comfort Loop`,
    tagline: `Accessible 4-stop flow anchored near ${prefs.startingArea} with maximum family discounts.`,
    badge: 'Value & Comfort',
    venues: optAVenues,
    prefs,
    collector,
  });

  const optionB = buildVerifiedItineraryOption({
    id: 'option-b',
    label: 'Option B',
    title: 'Cross-City Culture & Craft Explorer',
    tagline: 'Contrasting 4-stop sequence spanning Peshawar heritage museums, crafts, and dining.',
    badge: 'Discovery Route',
    venues: optBVenues,
    prefs,
    collector,
  });

  const recommendation = computeOptionRecommendation(optionA, optionB, prefs);
  return { options: [optionA, optionB], recommendation };
}

export function computeOptionRecommendation(
  optA: ItineraryOption,
  optB: ItineraryOption,
  prefs: PlannerPreferences
): OptionRecommendation {
  const score = (opt: ItineraryOption) =>
    (opt.validation.budgetValid ? 40 : 0) +
    (opt.validation.openingHoursValid ? 25 : 0) +
    (opt.validation.accessibilityMatch ? 20 : 0) +
    Math.round(opt.validation.totalDiscountSavedPkr / 120) +
    Math.round((prefs.budgetPkr - opt.totalCostPkr) / 250) -
    Math.round(opt.transportVehicle.totalTransitMinutes / 10);

  const aScore = score(optA);
  const bScore = score(optB);
  const recommendedId: 'option-a' | 'option-b' = aScore >= bScore ? 'option-a' : 'option-b';
  const winner = recommendedId === 'option-a' ? optA : optB;
  const runnerUp = recommendedId === 'option-a' ? optB : optA;

  const reasons: string[] = [
    winner.validation.budgetValid
      ? `Fits within your PKR ${prefs.budgetPkr.toLocaleString()} ceiling at PKR ${winner.totalCostPkr.toLocaleString()} (saving PKR ${winner.validation.totalDiscountSavedPkr.toLocaleString()} via child/senior/group offers).`
      : `Closer to your PKR ${prefs.budgetPkr.toLocaleString()} target at PKR ${winner.totalCostPkr.toLocaleString()}.`,
    `Matches ${prefs.mobilityRequirement} mobility (${winner.accessibilityScore}% compliant stops, ${winner.walkingDistanceKm} km total walk) using ${winner.transportVehicle.name}.`,
    `Saves ${Math.max(0, runnerUp.transportVehicle.totalTransitMinutes - winner.transportVehicle.totalTransitMinutes)} min transit vs ${runnerUp.label} with ${winner.indoorRatio}% indoor shelter.`,
  ];

  return {
    recommendedOptionId: recommendedId,
    headline: `Recommended: ${winner.label} (${winner.title})`,
    reasons,
  };
}
