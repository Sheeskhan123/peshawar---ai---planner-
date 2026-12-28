import type {
  DayOfWeek,
  DietaryType,
  MobilityRequirement,
  MoodType,
  PlannerPreferences,
  ReplanPayload,
  ReplanTriggerType,
  StartingArea,
  TransportPreference,
  TripChecklist,
} from '../../../shared/types';

const VALID_MOODS = new Set<MoodType>(['heritage', 'culinary', 'photography', 'relaxed']);
const VALID_MOBILITIES = new Set<MobilityRequirement>([
  'standard',
  'limited-walking',
  'wheelchair-step-free',
]);
const VALID_DIETARY = new Set<DietaryType>([
  'halal-street',
  'family-mild',
  'vegetarian-friendly',
  'tea-sweets',
]);
const VALID_AREAS = new Set<StartingArea>([
  'University Town',
  'Hayatabad',
  'Saddar',
  'Qissa Khwani / Old City',
  'Cantonment',
]);
const VALID_DAYS = new Set<DayOfWeek>([
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]);
const VALID_TRANSPORTS = new Set<TransportPreference>([
  'auto',
  'e-rickshaw-qingqi',
  'rideshare-sedan',
  'family-ac-van',
  'accessible-low-floor-cab',
]);
const VALID_REPLANS = new Set<ReplanTriggerType>([
  'rain',
  'closure',
  'rain-and-closure',
  'extra-guests',
  'budget-change',
  'custom',
]);

export class ValidationError extends Error {
  statusCode = 400;
  code = 'VALIDATION_ERROR';
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

function isHHMM(val: unknown): val is string {
  return typeof val === 'string' && /^\d{2}:\d{2}$/.test(val);
}

export function validatePreferences(body: unknown): PlannerPreferences {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Preferences payload must be a JSON object.');
  }
  const input = body as Record<string, unknown>;

  const mood = (input.mood ?? 'heritage') as MoodType;
  const mobilityRequirement = (input.mobilityRequirement ?? 'standard') as MobilityRequirement;
  const dietary = (input.dietary ?? 'family-mild') as DietaryType;
  const startingArea = (input.startingArea ?? 'Saddar') as StartingArea;
  const dayOfWeek = (input.dayOfWeek ?? 'Saturday') as DayOfWeek;
  const transportPreference = (input.transportPreference ?? 'auto') as TransportPreference;

  if (!VALID_MOODS.has(mood)) throw new ValidationError('Invalid mood selection.');
  if (!VALID_MOBILITIES.has(mobilityRequirement)) {
    throw new ValidationError('Invalid mobilityRequirement selection.');
  }
  if (!VALID_DIETARY.has(dietary)) throw new ValidationError('Invalid dietary selection.');
  if (!VALID_AREAS.has(startingArea)) throw new ValidationError('Invalid startingArea selection.');
  if (!VALID_DAYS.has(dayOfWeek)) throw new ValidationError('Invalid dayOfWeek selection.');
  if (!VALID_TRANSPORTS.has(transportPreference)) {
    throw new ValidationError('Invalid transportPreference selection.');
  }

  const groupSize = Number(input.groupSize);
  const childrenCount = Number(input.childrenCount ?? 0);
  const elderlyCount = Number(input.elderlyCount ?? 0);
  const budgetPkr = Number(input.budgetPkr);

  if (!Number.isInteger(groupSize) || groupSize < 1 || groupSize > 12) {
    throw new ValidationError('groupSize must be an integer between 1 and 12.');
  }
  if (!Number.isInteger(childrenCount) || childrenCount < 0 || childrenCount > groupSize) {
    throw new ValidationError('childrenCount cannot exceed groupSize.');
  }
  if (!Number.isInteger(elderlyCount) || elderlyCount < 0 || childrenCount + elderlyCount > groupSize) {
    throw new ValidationError('childrenCount + elderlyCount cannot exceed groupSize.');
  }
  if (!Number.isFinite(budgetPkr) || budgetPkr < 1500 || budgetPkr > 100000) {
    throw new ValidationError('budgetPkr must be between 1,500 and 100,000 PKR.');
  }

  const startTime = isHHMM(input.startTime) ? input.startTime : '09:30';
  const endTime = isHHMM(input.endTime) ? input.endTime : '17:30';

  return {
    mood,
    groupSize,
    childrenCount,
    elderlyCount,
    budgetPkr: Math.round(budgetPkr),
    mobilityRequirement,
    dietary,
    startingArea,
    dayOfWeek,
    startTime,
    endTime,
    transportPreference,
    artisanShopping: Boolean(input.artisanShopping),
    extraKahwa: Boolean(input.extraKahwa),
    presetId: typeof input.presetId === 'string' ? input.presetId : undefined,
  };
}

export function validateReplanPayload(body: unknown): ReplanPayload {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Replan payload must be an object.');
  }
  const input = body as Record<string, unknown>;
  const triggerType = input.triggerType as ReplanTriggerType;
  if (!VALID_REPLANS.has(triggerType)) {
    throw new ValidationError('Unsupported replan triggerType.');
  }
  const customInstruction =
    typeof input.customInstruction === 'string'
      ? input.customInstruction.trim().slice(0, 260)
      : undefined;
  if (triggerType === 'custom' && !customInstruction) {
    throw new ValidationError('Please provide a custom replanning instruction.');
  }

  return {
    triggerType,
    closedStopNumber:
      input.closedStopNumber !== undefined ? Number(input.closedStopNumber) : undefined,
    extraAdults: input.extraAdults !== undefined ? Number(input.extraAdults) : undefined,
    extraChildren: input.extraChildren !== undefined ? Number(input.extraChildren) : undefined,
    newBudgetPkr: input.newBudgetPkr !== undefined ? Number(input.newBudgetPkr) : undefined,
    customInstruction,
  };
}

export function validateApprovalPayload(body: unknown): {
  travelerName: string;
  tripTitle: string;
  checklist: TripChecklist;
} {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Approval payload must be an object.');
  }
  const input = body as Record<string, unknown>;
  const travelerName =
    typeof input.travelerName === 'string' && input.travelerName.trim()
      ? input.travelerName.trim().slice(0, 80)
      : 'Peshawar Explorer';
  const tripTitle =
    typeof input.tripTitle === 'string' && input.tripTitle.trim()
      ? input.tripTitle.trim().slice(0, 100)
      : 'Peshawar Curated Day Experience';

  const rawList = (input.checklist ?? {}) as Record<string, unknown>;
  const checklist: TripChecklist = {
    timingVerified: Boolean(rawList.timingVerified),
    budgetAligned: Boolean(rawList.budgetAligned),
    etiquetteNoted: Boolean(rawList.etiquetteNoted),
  };

  if (!checklist.timingVerified || !checklist.budgetAligned || !checklist.etiquetteNoted) {
    throw new ValidationError('Please confirm all three readiness checks before approving.');
  }

  return { travelerName, tripTitle, checklist };
}
