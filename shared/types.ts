export type MoodType = 'heritage' | 'culinary' | 'photography' | 'relaxed';
export type MobilityRequirement = 'standard' | 'limited-walking' | 'wheelchair-step-free';
export type DietaryType =
  | 'halal-street'
  | 'family-mild'
  | 'vegetarian-friendly'
  | 'tea-sweets';
export type StartingArea =
  | 'University Town'
  | 'Hayatabad'
  | 'Saddar'
  | 'Qissa Khwani / Old City'
  | 'Cantonment';
export type PeshawarZone =
  | StartingArea
  | 'Namak Mandi'
  | 'Khyber Road';
export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';
export type PlaceCategory =
  | 'heritage'
  | 'culinary'
  | 'bazaar'
  | 'museum'
  | 'park-garden'
  | 'craft-studio';
export type TransportVehicleId =
  | 'e-rickshaw-qingqi'
  | 'rideshare-sedan'
  | 'family-ac-van'
  | 'accessible-low-floor-cab';
export type TransportPreference = 'auto' | TransportVehicleId;

export type ReplanTriggerType =
  | 'rain'
  | 'closure'
  | 'rain-and-closure'
  | 'extra-guests'
  | 'budget-change'
  | 'custom';

export interface PlannerPreferences {
  mood: MoodType;
  groupSize: number;
  childrenCount: number;
  elderlyCount: number;
  budgetPkr: number;
  mobilityRequirement: MobilityRequirement;
  dietary: DietaryType;
  startingArea: StartingArea;
  dayOfWeek: DayOfWeek;
  startTime: string; // HH:MM 24h
  endTime: string; // HH:MM 24h
  transportPreference: TransportPreference;
  artisanShopping: boolean;
  extraKahwa: boolean;
  presetId?: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface DailyHours {
  open: string;
  close: string;
  closed?: boolean;
  prayerBreak?: [string, string];
}

export interface VenueOffer {
  id: string;
  title: string;
  description: string;
  discountPercent: number;
  appliesTo: 'entry' | 'meal' | 'total';
  minGroupSize?: number;
  requiresChildren?: boolean;
  requiresElderly?: boolean;
  validBeforeHour?: string;
  validDays?: DayOfWeek[];
}

export interface FictionalVenue {
  id: string;
  name: string;
  isFictional: true;
  datasetLabel: string;
  subtitle: string;
  zone: PeshawarZone;
  neighborhood: string;
  category: PlaceCategory;
  image: string;
  recommendedDurationMinutes: number;
  openingHours: Record<DayOfWeek, DailyHours>;
  accessibility: {
    wheelchairStepFree: boolean;
    limitedWalkFriendly: boolean;
    seatingAvailable: boolean;
    indoor: boolean;
    shelterType: 'indoor' | 'covered-arcade' | 'open-air';
    maxWalkMeters: number;
  };
  dietaryTags: DietaryType[];
  pricingPkr: {
    adultEntry: number;
    childEntry: number;
    seniorEntry: number;
    avgMealPerAdult: number;
    avgMealPerChild: number;
  };
  offers: VenueOffer[];
  signatureHighlight: string;
  insiderTip: string;
  etiquetteNote: string;
  coordinates: Coordinates;
  tags: string[];
}

export interface MockTransportVehicle {
  id: TransportVehicleId;
  name: string;
  isMockDataset: true;
  datasetLabel: string;
  maxPassengers: number;
  wheelchairAccessible: boolean;
  elderlyStepFriendly: boolean;
  weatherProtected: boolean;
  baseFarePkr: number;
  perKmRatePkr: number;
  notes: string;
}

export interface PlaceAlternative {
  id: string;
  name: string;
  zone: PeshawarZone;
  neighborhood: string;
  category: PlaceCategory;
  image: string;
  adultCostPkr: number;
  indoor: boolean;
  limitedWalkFriendly: boolean;
  wheelchairStepFree: boolean;
  signatureHighlight: string;
}

export interface TimelineStop {
  stopNumber: 1 | 2 | 3 | 4;
  status: 'upcoming' | 'completed';
  completedAt: string | null;
  actualSpentPkr: number | null;
  justReplaced?: boolean;
  previousPlaceTitle?: string;
  replacementReason?: string;
  placeId: string;
  title: string;
  isFictional: true;
  subtitle: string;
  zone: PeshawarZone;
  neighborhood: string;
  category: PlaceCategory;
  image: string;
  startTime: string;
  endTime: string;
  timeSlot: string;
  openingHoursToday: string;
  hoursValid: boolean;
  durationMinutes: number;
  durationLabel: string;
  transitFromPrev: {
    fromLabel: string;
    vehicleName: string;
    distanceKm: number;
    minutes: number;
    farePkr: number;
  };
  estimatedCostPkr: number;
  discountSavedPkr: number;
  appliedOfferLabels: string[];
  indoor: boolean;
  shelterType: 'indoor' | 'covered-arcade' | 'open-air';
  wheelchairStepFree: boolean;
  limitedWalkFriendly: boolean;
  whyChosen: string;
  insiderTip: string;
  signatureHighlight: string;
  etiquetteNote: string;
  coordinates: Coordinates;
  locked: boolean;
  alternatives: PlaceAlternative[];
}

export interface BudgetCategory {
  id: 'food' | 'heritage' | 'transport' | 'crafts';
  label: string;
  amountPkr: number;
  percentage: number;
  items: string[];
}

export interface BudgetBreakdown {
  totalPkr: number;
  completedSpendPkr: number;
  remainingFutureSpendPkr: number;
  totalDiscountSavedPkr: number;
  perPersonPkr: number;
  targetBudgetPkr: number;
  savingsDeltaPkr: number;
  withinBudget: boolean;
  usdRate: number;
  optimizationApplied: 'none' | 'savings' | 'artisan-upgrade' | 'target-matched';
  categories: BudgetCategory[];
}

export interface ItineraryOption {
  id: 'option-a' | 'option-b';
  label: string;
  title: string;
  tagline: string;
  badge: string;
  heroImage: string;
  totalCostPkr: number;
  totalDurationHours: number;
  walkingDistanceKm: number;
  comfortScore: number;
  authenticityScore: number;
  indoorRatio: number;
  accessibilityScore: number;
  transportVehicle: {
    id: TransportVehicleId;
    name: string;
    weatherProtected: boolean;
    wheelchairAccessible: boolean;
    elderlyStepFriendly: boolean;
    totalFarePkr: number;
    totalDistanceKm: number;
    totalTransitMinutes: number;
  };
  validation: {
    openingHoursValid: boolean;
    accessibilityMatch: boolean;
    budgetValid: boolean;
    totalDiscountSavedPkr: number;
    appliedOffers: string[];
    warnings: string[];
  };
  highlights: string[];
  stops: TimelineStop[];
  budget: BudgetBreakdown;
}

export interface OptionRecommendation {
  recommendedOptionId: 'option-a' | 'option-b';
  headline: string;
  reasons: string[];
}

export type ToolName =
  | 'search_fictional_venues'
  | 'validate_accessibility_and_offers'
  | 'query_mock_transport'
  | 'calculate_accurate_budget';

export interface ToolExecutionRecord {
  id: string;
  step: number;
  caller: 'gemini-agent' | 'tool-pipeline' | 'backend-verifier';
  toolName: ToolName;
  argumentsSummary: string;
  resultSummary: string;
  verifiedDataPreview: Record<string, unknown>;
  durationMs: number;
  verified: boolean;
  timestamp: string;
}

export interface AgentExecutionSummary {
  mode: 'gemini-live' | 'vertex-agent-platform' | 'deterministic-tools-only';
  providerLabel: string;
  model: string | null;
  keyConfigured: boolean;
  notice: string;
  summary: string;
  toolTrace: ToolExecutionRecord[];
  timestamp: string;
}

export interface ReplanPayload {
  triggerType: ReplanTriggerType;
  closedStopNumber?: number;
  extraAdults?: number;
  extraChildren?: number;
  newBudgetPkr?: number;
  customInstruction?: string;
}

export interface ReplanDiff {
  summary: string;
  triggerType: ReplanTriggerType;
  changedStopNumbers: number[];
  preservedCompletedStops: number[];
  completedSpendRetainedPkr: number;
  costDeltaPkr: number;
  previousCostPkr: number;
  newCostPkr: number;
  withinBudgetAfterReplan: boolean;
  timestamp: string;
}

export interface TripChecklist {
  timingVerified: boolean;
  budgetAligned: boolean;
  etiquetteNoted: boolean;
}

export interface TripApproval {
  approved: boolean;
  approvalCode: string | null;
  travelerName: string;
  tripTitle: string;
  approvedAt: string | null;
  checklist: TripChecklist;
}

export interface TripSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  preferences: PlannerPreferences;
  selectedOptionId: 'option-a' | 'option-b';
  options: [ItineraryOption, ItineraryOption];
  recommendation: OptionRecommendation;
  agentExecution: AgentExecutionSummary;
  lastReplanDiff: ReplanDiff | null;
  approval: TripApproval;
}

export interface PresetScenario {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  isOfficialDemo?: boolean;
  preferences: PlannerPreferences;
}

export interface HealthResponse {
  ok: boolean;
  service: string;
  version: string;
  placesCount: number;
  transportVehiclesCount: number;
  datasetNotice: string;
  agentMode: 'gemini-live' | 'vertex-agent-platform' | 'deterministic-tools-only';
  geminiConfigured: boolean;
  vertexConfigured: boolean;
  modelName: string;
  timestamp: string;
}
