import type {
  MockTransportVehicle,
  MobilityRequirement,
  PeshawarZone,
  TransportPreference,
  TransportVehicleId,
} from '../../../shared/types';

export const MOCK_TRANSPORT_DATASET_LABEL = 'Mock Transport Matrix · Peshawar Demo';

export const MOCK_TRANSPORT_VEHICLES: MockTransportVehicle[] = [
  {
    id: 'e-rickshaw-qingqi',
    name: 'Covered E-Rickshaw Hop (Mock)',
    isMockDataset: true,
    datasetLabel: MOCK_TRANSPORT_DATASET_LABEL,
    maxPassengers: 3,
    wheelchairAccessible: false,
    elderlyStepFriendly: false,
    weatherProtected: false,
    baseFarePkr: 140,
    perKmRatePkr: 35,
    notes: 'Agile for narrow Old City lanes; max 3 passengers and open sides during rain.',
  },
  {
    id: 'rideshare-sedan',
    name: 'City Ride-Share Sedan (Mock)',
    isMockDataset: true,
    datasetLabel: MOCK_TRANSPORT_DATASET_LABEL,
    maxPassengers: 4,
    wheelchairAccessible: false,
    elderlyStepFriendly: true,
    weatherProtected: true,
    baseFarePkr: 240,
    perKmRatePkr: 48,
    notes: 'AC enclosed cabin up to 4 guests; low sedan sill suitable for light mobility needs.',
  },
  {
    id: 'family-ac-van',
    name: 'Family Mini-MPV AC Van (Mock)',
    isMockDataset: true,
    datasetLabel: MOCK_TRANSPORT_DATASET_LABEL,
    maxPassengers: 7,
    wheelchairAccessible: false,
    elderlyStepFriendly: true,
    weatherProtected: true,
    baseFarePkr: 340,
    perKmRatePkr: 55,
    notes: 'Sliding low-step doors, 7-seat spacious cabin, rain-sealed for multi-generation families.',
  },
  {
    id: 'accessible-low-floor-cab',
    name: 'Step-Free Ramp MPV Cab (Mock)',
    isMockDataset: true,
    datasetLabel: MOCK_TRANSPORT_DATASET_LABEL,
    maxPassengers: 6,
    wheelchairAccessible: true,
    elderlyStepFriendly: true,
    weatherProtected: true,
    baseFarePkr: 410,
    perKmRatePkr: 62,
    notes: 'Dedicated fold-out ramp, wheelchair anchor locks, and weather-protected cabin.',
  },
];

// Symmetric approximate road distance (km) between Peshawar zones in mock transport dataset
const ZONE_DISTANCE_KM: Record<PeshawarZone, Record<PeshawarZone, number>> = {
  'University Town': {
    'University Town': 1.4,
    Hayatabad: 5.8,
    Saddar: 4.5,
    Cantonment: 4.1,
    'Qissa Khwani / Old City': 7.4,
    'Namak Mandi': 6.6,
    'Khyber Road': 9.8,
  },
  Hayatabad: {
    'University Town': 5.8,
    Hayatabad: 1.8,
    Saddar: 9.6,
    Cantonment: 9.1,
    'Qissa Khwani / Old City': 12.2,
    'Namak Mandi': 11.4,
    'Khyber Road': 7.2,
  },
  Saddar: {
    'University Town': 4.5,
    Hayatabad: 9.6,
    Saddar: 1.2,
    Cantonment: 1.7,
    'Qissa Khwani / Old City': 3.1,
    'Namak Mandi': 2.4,
    'Khyber Road': 13.0,
  },
  Cantonment: {
    'University Town': 4.1,
    Hayatabad: 9.1,
    Saddar: 1.7,
    Cantonment: 1.3,
    'Qissa Khwani / Old City': 3.8,
    'Namak Mandi': 3.1,
    'Khyber Road': 12.4,
  },
  'Qissa Khwani / Old City': {
    'University Town': 7.4,
    Hayatabad: 12.2,
    Saddar: 3.1,
    Cantonment: 3.8,
    'Qissa Khwani / Old City': 0.9,
    'Namak Mandi': 1.5,
    'Khyber Road': 15.2,
  },
  'Namak Mandi': {
    'University Town': 6.6,
    Hayatabad: 11.4,
    Saddar: 2.4,
    Cantonment: 3.1,
    'Qissa Khwani / Old City': 1.5,
    'Namak Mandi': 0.8,
    'Khyber Road': 14.3,
  },
  'Khyber Road': {
    'University Town': 9.8,
    Hayatabad: 7.2,
    Saddar: 13.0,
    Cantonment: 12.4,
    'Qissa Khwani / Old City': 15.2,
    'Namak Mandi': 14.3,
    'Khyber Road': 2.0,
  },
};

export function selectMockTransportVehicle(params: {
  groupSize: number;
  mobilityRequirement: MobilityRequirement;
  transportPreference: TransportPreference;
  requireWeatherShelter?: boolean;
  elderlyCount?: number;
}): MockTransportVehicle {
  const needsStepFree = params.mobilityRequirement === 'wheelchair-step-free';
  const needsElderlyFriendly =
    params.mobilityRequirement === 'limited-walking' || (params.elderlyCount ?? 0) > 0;

  if (params.transportPreference !== 'auto') {
    const chosen = MOCK_TRANSPORT_VEHICLES.find((v) => v.id === params.transportPreference);
    if (
      chosen &&
      chosen.maxPassengers >= params.groupSize &&
      (!needsStepFree || chosen.wheelchairAccessible) &&
      (!params.requireWeatherShelter || chosen.weatherProtected)
    ) {
      return chosen;
    }
  }

  // Deterministic capability filter from mock transport dataset
  const eligible = MOCK_TRANSPORT_VEHICLES.filter((v) => {
    if (v.maxPassengers < params.groupSize) return false;
    if (needsStepFree && !v.wheelchairAccessible) return false;
    if (needsElderlyFriendly && !v.elderlyStepFriendly) return false;
    if (params.requireWeatherShelter && !v.weatherProtected) return false;
    return true;
  });

  if (eligible.length > 0) {
    // Pick most cost-effective eligible vehicle
    return eligible.sort((a, b) => a.baseFarePkr - b.baseFarePkr)[0];
  }

  return MOCK_TRANSPORT_VEHICLES.find((v) => v.id === 'accessible-low-floor-cab')!;
}

export function computeMockTransportLeg(
  fromZone: PeshawarZone,
  toZone: PeshawarZone,
  vehicle: MockTransportVehicle,
  isRainy = false
): { distanceKm: number; minutes: number; farePkr: number } {
  const distanceKm = ZONE_DISTANCE_KM[fromZone]?.[toZone] ?? 4.0;
  const speedKmPerMin = vehicle.id === 'e-rickshaw-qingqi' ? 0.36 : 0.48;
  const rainDelay = isRainy ? 5 : 0;
  const minutes = Math.max(8, Math.round(distanceKm / speedKmPerMin) + 4 + rainDelay);
  const rawFare = vehicle.baseFarePkr + distanceKm * vehicle.perKmRatePkr;
  const farePkr = Math.round(rawFare / 10) * 10;
  return { distanceKm, minutes, farePkr };
}

export function getAllMockVehicles(): MockTransportVehicle[] {
  return MOCK_TRANSPORT_VEHICLES;
}
