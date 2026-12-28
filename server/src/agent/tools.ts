import { Type, type FunctionDeclaration } from '@google/genai';
import crypto from 'crypto';
import type {
  DayOfWeek,
  DietaryType,
  FictionalVenue,
  MobilityRequirement,
  PeshawarZone,
  ToolExecutionRecord,
  ToolName,
  TransportPreference,
} from '../../../shared/types';
import { FICTIONAL_PESHAWAR_VENUES } from '../data/fictionalVenues';
import { computeMockTransportLeg, selectMockTransportVehicle } from '../data/mockTransport';

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 540;
  return h * 60 + m;
}

export function minutesToTime(totalMins: number): string {
  const clamped = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function evaluateVenueOpeningWindow(
  venue: FictionalVenue,
  dayOfWeek: DayOfWeek,
  arrivalTime: string,
  departureTime: string
): { valid: boolean; reason: string; hoursLabel: string } {
  const hours = venue.openingHours[dayOfWeek];
  if (!hours || hours.closed) {
    return {
      valid: false,
      reason: `Closed on ${dayOfWeek}`,
      hoursLabel: `Closed ${dayOfWeek}`,
    };
  }

  const openMins = parseTimeToMinutes(hours.open);
  const closeMins = parseTimeToMinutes(hours.close);
  const arrMins = parseTimeToMinutes(arrivalTime);
  const depMins = parseTimeToMinutes(departureTime);
  const hoursLabel = `${formatTime12h(hours.open)} – ${formatTime12h(hours.close)}`;

  if (arrMins < openMins || depMins > closeMins) {
    return {
      valid: false,
      reason: `Slot ${arrivalTime}–${departureTime} falls outside ${hours.open}–${hours.close}`,
      hoursLabel,
    };
  }

  if (hours.prayerBreak) {
    const breakStart = parseTimeToMinutes(hours.prayerBreak[0]);
    const breakEnd = parseTimeToMinutes(hours.prayerBreak[1]);
    if (arrMins < breakEnd && depMins > breakStart) {
      return {
        valid: false,
        reason: `Overlaps Friday break (${hours.prayerBreak[0]}–${hours.prayerBreak[1]})`,
        hoursLabel: `${hoursLabel} (Break ${hours.prayerBreak[0]}–${hours.prayerBreak[1]})`,
      };
    }
  }

  return { valid: true, reason: 'Open throughout visit window', hoursLabel };
}

export function computeVenueCostWithOffers(params: {
  venue: FictionalVenue;
  groupSize: number;
  childrenCount: number;
  elderlyCount: number;
  dayOfWeek: DayOfWeek;
  arrivalTime: string;
}): {
  grossCostPkr: number;
  discountSavedPkr: number;
  netCostPkr: number;
  appliedOfferLabels: string[];
} {
  const { venue, groupSize, childrenCount, elderlyCount, dayOfWeek, arrivalTime } = params;
  const adults = Math.max(0, groupSize - childrenCount - elderlyCount);

  const entryGross =
    adults * venue.pricingPkr.adultEntry +
    childrenCount * venue.pricingPkr.childEntry +
    elderlyCount * venue.pricingPkr.seniorEntry;

  const mealAdultsAndElders = adults + elderlyCount;
  const mealGross =
    mealAdultsAndElders * venue.pricingPkr.avgMealPerAdult +
    childrenCount * venue.pricingPkr.avgMealPerChild;

  const grossCostPkr = entryGross + mealGross;

  let bestDiscount = 0;
  let bestLabel: string | null = null;

  for (const offer of venue.offers) {
    if (offer.minGroupSize && groupSize < offer.minGroupSize) continue;
    if (offer.requiresChildren && childrenCount <= 0) continue;
    if (offer.requiresElderly && elderlyCount <= 0) continue;
    if (offer.validDays && !offer.validDays.includes(dayOfWeek)) continue;
    if (
      offer.validBeforeHour &&
      parseTimeToMinutes(arrivalTime) >= parseTimeToMinutes(offer.validBeforeHour)
    ) {
      continue;
    }

    const base =
      offer.appliesTo === 'entry'
        ? entryGross
        : offer.appliesTo === 'meal'
          ? mealGross
          : grossCostPkr;

    const saved = Math.round((base * offer.discountPercent) / 100);
    if (saved > bestDiscount) {
      bestDiscount = saved;
      bestLabel = offer.title;
    }
  }

  const netCostPkr = Math.max(0, grossCostPkr - bestDiscount);
  return {
    grossCostPkr,
    discountSavedPkr: bestDiscount,
    netCostPkr,
    appliedOfferLabels: bestLabel ? [bestLabel] : [],
  };
}

export class ToolExecutionCollector {
  private records: ToolExecutionRecord[] = [];
  private stepCounter = 0;

  runTool<TArgs extends Record<string, unknown>, TResult extends Record<string, unknown>>(
    caller: ToolExecutionRecord['caller'],
    toolName: ToolName,
    args: TArgs,
    executor: (a: TArgs) => TResult,
    summarizeResult: (r: TResult) => string
  ): TResult {
    const start = Date.now();
    const result = executor(args);
    const durationMs = Math.max(1, Date.now() - start);
    this.stepCounter += 1;

    this.records.push({
      id: `tool-${crypto.randomBytes(3).toString('hex')}`,
      step: this.stepCounter,
      caller,
      toolName,
      argumentsSummary: JSON.stringify(args),
      resultSummary: summarizeResult(result),
      verifiedDataPreview: result,
      durationMs,
      verified: true,
      timestamp: new Date().toISOString(),
    });

    return result;
  }

  getTrace(): ToolExecutionRecord[] {
    return [...this.records];
  }
}

// ---------- Callable Tool Implementations ----------

export function execSearchFictionalVenues(args: {
  dayOfWeek: DayOfWeek;
  mobilityRequirement: MobilityRequirement;
  dietary?: DietaryType;
  requireIndoor?: boolean;
  excludedVenueIds?: string[];
  preferredZone?: PeshawarZone;
  category?: string;
}) {
  const excluded = new Set(args.excludedVenueIds ?? []);
  const matches = FICTIONAL_PESHAWAR_VENUES.filter((v) => {
    if (excluded.has(v.id)) return false;
    const hours = v.openingHours[args.dayOfWeek];
    if (!hours || hours.closed) return false;
    if (args.mobilityRequirement === 'wheelchair-step-free' && !v.accessibility.wheelchairStepFree) {
      return false;
    }
    if (args.mobilityRequirement === 'limited-walking' && !v.accessibility.limitedWalkFriendly) {
      return false;
    }
    if (args.requireIndoor && !v.accessibility.indoor) {
      return false;
    }
    if (args.category && v.category !== args.category) {
      return false;
    }
    if (args.dietary && v.category === 'culinary' && !v.dietaryTags.includes(args.dietary)) {
      return false;
    }
    return true;
  });

  // Sort preferred zone first, then affordable & well-accessible
  const sorted = [...matches].sort((a, b) => {
    const aZone = args.preferredZone && a.zone === args.preferredZone ? 1 : 0;
    const bZone = args.preferredZone && b.zone === args.preferredZone ? 1 : 0;
    if (aZone !== bZone) return bZone - aZone;
    return (
      a.pricingPkr.adultEntry +
      a.pricingPkr.avgMealPerAdult -
      (b.pricingPkr.adultEntry + b.pricingPkr.avgMealPerAdult)
    );
  });

  return {
    datasetNotice: 'All 26 venue records are clearly labeled fictional demo data.',
    totalFound: sorted.length,
    venues: sorted.map((v) => ({
      id: v.id,
      name: v.name,
      zone: v.zone,
      category: v.category,
      indoor: v.accessibility.indoor,
      shelterType: v.accessibility.shelterType,
      wheelchairStepFree: v.accessibility.wheelchairStepFree,
      limitedWalkFriendly: v.accessibility.limitedWalkFriendly,
      maxWalkMeters: v.accessibility.maxWalkMeters,
      adultEntry: v.pricingPkr.adultEntry,
      avgMealPerAdult: v.pricingPkr.avgMealPerAdult,
      childEntry: v.pricingPkr.childEntry,
      avgMealPerChild: v.pricingPkr.avgMealPerChild,
      seniorEntry: v.pricingPkr.seniorEntry,
      hoursToday: v.openingHours[args.dayOfWeek],
      dietaryTags: v.dietaryTags,
      offersCount: v.offers.length,
    })),
  };
}

export function execValidateAccessibilityAndOffers(args: {
  venueId: string;
  dayOfWeek: DayOfWeek;
  arrivalTime: string;
  departureTime: string;
  groupSize: number;
  childrenCount: number;
  elderlyCount: number;
  mobilityRequirement: MobilityRequirement;
  requireIndoor?: boolean;
}) {
  const venue = FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === args.venueId);
  if (!venue) {
    return { valid: false, error: `Unknown fictional venue id: ${args.venueId}` };
  }

  const hoursEval = evaluateVenueOpeningWindow(
    venue,
    args.dayOfWeek,
    args.arrivalTime,
    args.departureTime
  );
  const mobilityOk =
    args.mobilityRequirement === 'wheelchair-step-free'
      ? venue.accessibility.wheelchairStepFree
      : args.mobilityRequirement === 'limited-walking'
        ? venue.accessibility.limitedWalkFriendly
        : true;

  const shelterOk = args.requireIndoor ? venue.accessibility.indoor : true;
  const pricing = computeVenueCostWithOffers({
    venue,
    groupSize: args.groupSize,
    childrenCount: args.childrenCount,
    elderlyCount: args.elderlyCount,
    dayOfWeek: args.dayOfWeek,
    arrivalTime: args.arrivalTime,
  });

  return {
    venueId: venue.id,
    venueName: venue.name,
    valid: hoursEval.valid && mobilityOk && shelterOk,
    hoursValid: hoursEval.valid,
    hoursReason: hoursEval.reason,
    hoursLabel: hoursEval.hoursLabel,
    mobilityOk,
    shelterOk,
    indoor: venue.accessibility.indoor,
    maxWalkMeters: venue.accessibility.maxWalkMeters,
    grossCostPkr: pricing.grossCostPkr,
    discountSavedPkr: pricing.discountSavedPkr,
    netCostPkr: pricing.netCostPkr,
    appliedOffers: pricing.appliedOfferLabels,
  };
}

export function execQueryMockTransport(args: {
  startingZone: PeshawarZone;
  stopVenueIds: string[];
  groupSize: number;
  elderlyCount: number;
  mobilityRequirement: MobilityRequirement;
  transportPreference: TransportPreference;
  requireWeatherShelter?: boolean;
}) {
  const vehicle = selectMockTransportVehicle({
    groupSize: args.groupSize,
    elderlyCount: args.elderlyCount,
    mobilityRequirement: args.mobilityRequirement,
    transportPreference: args.transportPreference,
    requireWeatherShelter: args.requireWeatherShelter,
  });

  let prevZone: PeshawarZone = args.startingZone;
  let totalDistanceKm = 0;
  let totalTransitMinutes = 0;
  let totalFarePkr = 0;

  const legs = args.stopVenueIds.map((vid, idx) => {
    const venue = FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === vid);
    const toZone = venue?.zone ?? args.startingZone;
    const leg = computeMockTransportLeg(prevZone, toZone, vehicle, args.requireWeatherShelter);
    totalDistanceKm += leg.distanceKm;
    totalTransitMinutes += leg.minutes;
    totalFarePkr += leg.farePkr;
    const out = {
      legNumber: idx + 1,
      fromZone: prevZone,
      toZone,
      toVenueName: venue?.name ?? vid,
      distanceKm: leg.distanceKm,
      minutes: leg.minutes,
      farePkr: leg.farePkr,
    };
    prevZone = toZone;
    return out;
  });

  return {
    datasetNotice: 'Separate Mock Transport Dataset used for fares and travel times.',
    vehicle: {
      id: vehicle.id,
      name: vehicle.name,
      maxPassengers: vehicle.maxPassengers,
      wheelchairAccessible: vehicle.wheelchairAccessible,
      elderlyStepFriendly: vehicle.elderlyStepFriendly,
      weatherProtected: vehicle.weatherProtected,
    },
    totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
    totalTransitMinutes,
    totalFarePkr,
    legs,
  };
}

export function execCalculateAccurateBudget(args: {
  venueCostsPkr: number[];
  discountSavingsPkr: number[];
  transportTotalFarePkr: number;
  artisanBufferPkr?: number;
  targetBudgetPkr: number;
  groupSize: number;
}) {
  const stopsTotal = args.venueCostsPkr.reduce((acc, v) => acc + v, 0);
  const totalDiscounts = args.discountSavingsPkr.reduce((acc, v) => acc + v, 0);
  const artisanBuffer = Math.max(0, args.artisanBufferPkr ?? 0);
  const totalPkr = stopsTotal + args.transportTotalFarePkr + artisanBuffer;
  const perPersonPkr = Math.round(totalPkr / Math.max(1, args.groupSize));
  const savingsDeltaPkr = args.targetBudgetPkr - totalPkr;

  return {
    stopsNetPkr: stopsTotal,
    transportTotalFarePkr: args.transportTotalFarePkr,
    artisanBufferPkr: artisanBuffer,
    totalPkr,
    totalDiscountSavedPkr: totalDiscounts,
    perPersonPkr,
    targetBudgetPkr: args.targetBudgetPkr,
    savingsDeltaPkr,
    withinBudget: totalPkr <= args.targetBudgetPkr,
  };
}

// ---------- Gemini Function Declarations ----------

export const GEMINI_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'search_fictional_venues',
    description:
      'Search the 26 clearly labeled fictional Peshawar venues by day of week, mobility requirement, dietary preference, indoor shelter requirement, and optional excluded venue IDs.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        dayOfWeek: { type: Type.STRING, description: 'Day of week, e.g. Saturday' },
        mobilityRequirement: {
          type: Type.STRING,
          description: 'standard | limited-walking | wheelchair-step-free',
        },
        dietary: {
          type: Type.STRING,
          description: 'halal-street | family-mild | vegetarian-friendly | tea-sweets',
        },
        requireIndoor: { type: Type.BOOLEAN },
        excludedVenueIds: { type: Type.ARRAY, items: { type: Type.STRING } },
        preferredZone: { type: Type.STRING },
      },
      required: ['dayOfWeek', 'mobilityRequirement'],
    },
  },
  {
    name: 'validate_accessibility_and_offers',
    description:
      'Verify exact opening hours, Friday prayer break conflicts, mobility/weather compliance, and calculate exact net PKR cost after child/senior/family discounts for a candidate venue at a specific visit window.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        venueId: { type: Type.STRING },
        dayOfWeek: { type: Type.STRING },
        arrivalTime: { type: Type.STRING, description: '24h HH:MM e.g. 09:45' },
        departureTime: { type: Type.STRING, description: '24h HH:MM e.g. 11:00' },
        groupSize: { type: Type.INTEGER },
        childrenCount: { type: Type.INTEGER },
        elderlyCount: { type: Type.INTEGER },
        mobilityRequirement: { type: Type.STRING },
        requireIndoor: { type: Type.BOOLEAN },
      },
      required: [
        'venueId',
        'dayOfWeek',
        'arrivalTime',
        'departureTime',
        'groupSize',
        'childrenCount',
        'elderlyCount',
        'mobilityRequirement',
      ],
    },
  },
  {
    name: 'query_mock_transport',
    description:
      'Query the separate mock Peshawar transport dataset to choose an eligible vehicle for group size, mobility, and weather protection, and compute leg-by-leg km, minutes, and fares.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        startingZone: { type: Type.STRING },
        stopVenueIds: { type: Type.ARRAY, items: { type: Type.STRING } },
        groupSize: { type: Type.INTEGER },
        elderlyCount: { type: Type.INTEGER },
        mobilityRequirement: { type: Type.STRING },
        transportPreference: { type: Type.STRING },
        requireWeatherShelter: { type: Type.BOOLEAN },
      },
      required: [
        'startingZone',
        'stopVenueIds',
        'groupSize',
        'elderlyCount',
        'mobilityRequirement',
        'transportPreference',
      ],
    },
  },
  {
    name: 'calculate_accurate_budget',
    description:
      'Run deterministic arithmetic across stop net costs, applied discounts, mock transport fares, and artisan buffers against target budget PKR.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        venueCostsPkr: { type: Type.ARRAY, items: { type: Type.INTEGER } },
        discountSavingsPkr: { type: Type.ARRAY, items: { type: Type.INTEGER } },
        transportTotalFarePkr: { type: Type.INTEGER },
        artisanBufferPkr: { type: Type.INTEGER },
        targetBudgetPkr: { type: Type.INTEGER },
        groupSize: { type: Type.INTEGER },
      },
      required: [
        'venueCostsPkr',
        'discountSavingsPkr',
        'transportTotalFarePkr',
        'targetBudgetPkr',
        'groupSize',
      ],
    },
  },
];
