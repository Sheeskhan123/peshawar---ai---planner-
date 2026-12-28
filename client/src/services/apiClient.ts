import type {
  FictionalVenue,
  HealthResponse,
  MockTransportVehicle,
  PlannerPreferences,
  PresetScenario,
  ReplanPayload,
  TripChecklist,
  TripSession,
} from '@shared/types';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.message ?? `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const apiClient = {
  getHealth: () => requestJson<HealthResponse>('/api/health'),

  getPlaces: (params?: { category?: string; indoor?: boolean; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set('category', params.category);
    if (params?.indoor !== undefined) qs.set('indoor', String(params.indoor));
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<{
      datasetNotice: string;
      places: FictionalVenue[];
      transportVehicles: MockTransportVehicle[];
    }>(`/api/places${suffix}`);
  },

  getPresets: () =>
    requestJson<{ presets: PresetScenario[]; defaultSession: TripSession }>('/api/presets'),

  generateItinerary: (preferences: PlannerPreferences) =>
    requestJson<{ session: TripSession }>('/api/itineraries/generate', {
      method: 'POST',
      body: JSON.stringify(preferences),
    }),

  runOfficialDemo: () =>
    requestJson<{ session: TripSession }>('/api/official-demo/run', {
      method: 'POST',
    }),

  getTrip: (tripId: string) => requestJson<{ session: TripSession }>(`/api/trips/${tripId}`),

  selectOption: (tripId: string, optionId: 'option-a' | 'option-b') =>
    requestJson<{ session: TripSession }>(`/api/trips/${tripId}/select-option`, {
      method: 'PATCH',
      body: JSON.stringify({ optionId }),
    }),

  completeStop: (tripId: string, stopNumber: number, actualSpentPkr?: number) =>
    requestJson<{ session: TripSession }>(`/api/trips/${tripId}/stops/${stopNumber}/complete`, {
      method: 'PATCH',
      body: JSON.stringify({ actualSpentPkr }),
    }),

  toggleStopLock: (tripId: string, stopNumber: number, locked: boolean) =>
    requestJson<{ session: TripSession }>(`/api/trips/${tripId}/stops/${stopNumber}/lock`, {
      method: 'PATCH',
      body: JSON.stringify({ locked }),
    }),

  swapStop: (tripId: string, stopNumber: number, newPlaceId: string) =>
    requestJson<{ session: TripSession }>(`/api/trips/${tripId}/stops/${stopNumber}/swap`, {
      method: 'PATCH',
      body: JSON.stringify({ newPlaceId }),
    }),

  rebudget: (
    tripId: string,
    action: 'optimize' | 'upgrade' | 'match-target',
    targetBudgetPkr?: number
  ) =>
    requestJson<{ session: TripSession }>(`/api/trips/${tripId}/rebudget`, {
      method: 'POST',
      body: JSON.stringify({ action, targetBudgetPkr }),
    }),

  replan: (tripId: string, payload: ReplanPayload) =>
    requestJson<{ session: TripSession }>(`/api/trips/${tripId}/replan`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  approveTrip: (
    tripId: string,
    payload: { travelerName: string; tripTitle: string; checklist: TripChecklist }
  ) =>
    requestJson<{ session: TripSession }>(`/api/trips/${tripId}/approve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  unlockTrip: (tripId: string) =>
    requestJson<{ session: TripSession }>(`/api/trips/${tripId}/unlock`, {
      method: 'POST',
    }),
};
