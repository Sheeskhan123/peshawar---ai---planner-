import {
  createPartFromFunctionResponse,
  GoogleGenAI,
  ThinkingLevel,
  type Content,
  type Part,
} from '@google/genai';
import type {
  AgentExecutionSummary,
  FictionalVenue,
  ItineraryOption,
  OptionRecommendation,
  PeshawarZone,
  PlannerPreferences,
  ToolName,
} from '../../../shared/types';
import { getGeminiRuntimeConfig } from '../config/env';
import { FICTIONAL_PESHAWAR_VENUES } from '../data/fictionalVenues';
import {
  buildDeterministicDualOptions,
  buildVerifiedItineraryOption,
  computeOptionRecommendation,
} from '../services/itineraryEngine';
import {
  execCalculateAccurateBudget,
  execQueryMockTransport,
  execSearchFictionalVenues,
  execValidateAccessibilityAndOffers,
  GEMINI_TOOL_DECLARATIONS,
  ToolExecutionCollector,
} from './tools';

interface GeminiAgentJsonOutput {
  optionATitle?: string;
  optionATagline?: string;
  optionAVenueIds?: string[];
  optionBTitle?: string;
  optionBTagline?: string;
  optionBVenueIds?: string[];
  recommendedOptionId?: 'option-a' | 'option-b';
  recommendationHeadline?: string;
  recommendationReasons?: string[];
  agentSummary?: string;
}

function createGenAIClient(): {
  client: GoogleGenAI | null;
  mode: AgentExecutionSummary['mode'];
  providerLabel: string;
  model: string | null;
  keyConfigured: boolean;
  noticeIfUnavailable: string;
} {
  const cfg = getGeminiRuntimeConfig();

  if (cfg.vertexConfigured) {
    return {
      client: new GoogleGenAI({
        vertexai: true,
        project: cfg.gcpProject,
        location: cfg.gcpLocation,
      }),
      mode: 'vertex-agent-platform',
      providerLabel: 'Cloud AI Travel Concierge',
      model: cfg.modelName,
      keyConfigured: true,
      noticeIfUnavailable: '',
    };
  }

  if (cfg.geminiConfigured) {
    return {
      client: new GoogleGenAI({ apiKey: cfg.geminiApiKey }),
      mode: 'gemini-live',
      providerLabel: 'Gemini AI Travel Concierge',
      model: cfg.modelName,
      keyConfigured: true,
      noticeIfUnavailable: '',
    };
  }

  return {
    client: null,
    mode: 'deterministic-tools-only',
    providerLabel: 'Verified Concierge Tool Pipeline',
    model: null,
    keyConfigured: false,
    noticeIfUnavailable: 'Verified planning tools active for schedule, mobility, and PKR validation.',
  };
}

function invokeServerTool(
  name: string,
  rawArgs: Record<string, unknown>,
  collector: ToolExecutionCollector
): Record<string, unknown> {
  if (name === 'search_fictional_venues') {
    return collector.runTool(
      'gemini-agent',
      'search_fictional_venues',
      rawArgs,
      (a) =>
        execSearchFictionalVenues({
          dayOfWeek: a.dayOfWeek as PlannerPreferences['dayOfWeek'],
          mobilityRequirement: a.mobilityRequirement as PlannerPreferences['mobilityRequirement'],
          dietary: a.dietary as PlannerPreferences['dietary'],
          requireIndoor: Boolean(a.requireIndoor),
          excludedVenueIds: Array.isArray(a.excludedVenueIds)
            ? (a.excludedVenueIds as string[])
            : undefined,
          preferredZone: a.preferredZone as PeshawarZone | undefined,
        }),
      (res) => `Found ${res.totalFound} feasible fictional Peshawar venues`
    );
  }

  if (name === 'validate_accessibility_and_offers') {
    return collector.runTool(
      'gemini-agent',
      'validate_accessibility_and_offers',
      rawArgs,
      (a) =>
        execValidateAccessibilityAndOffers({
          venueId: String(a.venueId ?? ''),
          dayOfWeek: a.dayOfWeek as PlannerPreferences['dayOfWeek'],
          arrivalTime: String(a.arrivalTime ?? '09:30'),
          departureTime: String(a.departureTime ?? '10:45'),
          groupSize: Number(a.groupSize ?? 1),
          childrenCount: Number(a.childrenCount ?? 0),
          elderlyCount: Number(a.elderlyCount ?? 0),
          mobilityRequirement: a.mobilityRequirement as PlannerPreferences['mobilityRequirement'],
          requireIndoor: Boolean(a.requireIndoor),
        }),
      (res) =>
        `${String(res.venueName ?? res.venueId)}: valid=${String(res.valid)}, net=PKR ${String(res.netCostPkr ?? 0)}`
    );
  }

  if (name === 'query_mock_transport') {
    return collector.runTool(
      'gemini-agent',
      'query_mock_transport',
      rawArgs,
      (a) =>
        execQueryMockTransport({
          startingZone: (a.startingZone as PeshawarZone) ?? 'Saddar',
          stopVenueIds: Array.isArray(a.stopVenueIds) ? (a.stopVenueIds as string[]) : [],
          groupSize: Number(a.groupSize ?? 1),
          elderlyCount: Number(a.elderlyCount ?? 0),
          mobilityRequirement: a.mobilityRequirement as PlannerPreferences['mobilityRequirement'],
          transportPreference:
            (a.transportPreference as PlannerPreferences['transportPreference']) ?? 'auto',
          requireWeatherShelter: Boolean(a.requireWeatherShelter),
        }),
      (res) =>
        `${res.vehicle.name} · ${res.totalDistanceKm} km · ${res.totalTransitMinutes} min · PKR ${res.totalFarePkr}`
    );
  }

  if (name === 'calculate_accurate_budget') {
    return collector.runTool(
      'gemini-agent',
      'calculate_accurate_budget',
      rawArgs,
      (a) =>
        execCalculateAccurateBudget({
          venueCostsPkr: Array.isArray(a.venueCostsPkr) ? (a.venueCostsPkr as number[]) : [],
          discountSavingsPkr: Array.isArray(a.discountSavingsPkr)
            ? (a.discountSavingsPkr as number[])
            : [],
          transportTotalFarePkr: Number(a.transportTotalFarePkr ?? 0),
          artisanBufferPkr: Number(a.artisanBufferPkr ?? 0),
          targetBudgetPkr: Number(a.targetBudgetPkr ?? 8000),
          groupSize: Number(a.groupSize ?? 1),
        }),
      (res) =>
        `PKR ${res.totalPkr} vs target PKR ${res.targetBudgetPkr} (withinBudget=${res.withinBudget})`
    );
  }

  return { error: `Unknown tool ${name}` };
}

function resolveFourValidVenues(
  proposedIds: string[] | undefined,
  fallbackVenues: FictionalVenue[],
  prefs: PlannerPreferences
): FictionalVenue[] {
  const seen = new Set<string>();
  const resolved: FictionalVenue[] = [];

  for (const id of proposedIds ?? []) {
    const found = FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === id);
    if (!found || seen.has(found.id)) continue;
    const hours = found.openingHours[prefs.dayOfWeek];
    if (!hours || hours.closed) continue;
    if (
      prefs.mobilityRequirement === 'wheelchair-step-free' &&
      !found.accessibility.wheelchairStepFree
    ) {
      continue;
    }
    if (
      prefs.mobilityRequirement === 'limited-walking' &&
      !found.accessibility.limitedWalkFriendly
    ) {
      continue;
    }
    resolved.push(found);
    seen.add(found.id);
    if (resolved.length === 4) break;
  }

  for (const fb of fallbackVenues) {
    if (resolved.length === 4) break;
    if (!seen.has(fb.id)) {
      resolved.push(fb);
      seen.add(fb.id);
    }
  }

  return resolved.slice(0, 4);
}

function extractJsonObject(text: string): GeminiAgentJsonOutput | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as GeminiAgentJsonOutput;
  } catch {
    return null;
  }
}

export async function runItineraryPlannerAgent(
  prefs: PlannerPreferences,
  options?: { forceDeterministic?: boolean }
): Promise<{
  options: [ItineraryOption, ItineraryOption];
  recommendation: OptionRecommendation;
  agentExecution: AgentExecutionSummary;
}> {
  const collector = new ToolExecutionCollector();
  const setup = createGenAIClient();

  // Deterministic mode when no credentials exist or when unit tests request offline execution
  if (options?.forceDeterministic || !setup.client || !setup.model) {
    const baseline = buildDeterministicDualOptions(prefs, collector);
    return {
      options: baseline.options,
      recommendation: baseline.recommendation,
      agentExecution: {
        mode: 'deterministic-tools-only',
        providerLabel: setup.providerLabel,
        model: null,
        keyConfigured: setup.keyConfigured,
        notice: setup.noticeIfUnavailable || 'Executed verified deterministic tools directly.',
        summary: `Verified 2 routes from ${FICTIONAL_PESHAWAR_VENUES.length} fictional Peshawar venues & separate mock transport data using ${collector.getTrace().length} deterministic tool calls.`,
        toolTrace: collector.getTrace(),
        timestamp: new Date().toISOString(),
      },
    };
  }

  const systemPrompt = `You are the Peshawar AI Planner multi-step itinerary agent for GDG BuildSprint (Local Experiences).
You MUST use the provided function tools to inspect the fictional Peshawar venue dataset, validate opening hours/accessibility/discounts, query the separate mock transport dataset, and verify accurate PKR budget arithmetic.
Never invent venues, opening hours, discounts, fares, or live information outside tool outputs.

Batch tool calls cleanly across turns for speed:
- Turn 1: Call search_fictional_venues once for ${prefs.dayOfWeek}, ${prefs.mobilityRequirement}, ${prefs.dietary}, and ${prefs.startingArea}.
- Turn 2: Pick 8 feasible venue IDs (4 for Option A, 4 distinct for Option B) and call query_mock_transport (twice, once per option) AND validate_accessibility_and_offers for key stops in parallel.
- Turn 3: Call calculate_accurate_budget (for Option A and Option B) to verify total PKR <= ${prefs.budgetPkr} whenever feasible.
- Turn 4: Return ONLY valid JSON (no markdown fences needed):
{
  "optionATitle": "string",
  "optionATagline": "string",
  "optionAVenueIds": ["id1","id2","id3","id4"],
  "optionBTitle": "string",
  "optionBTagline": "string",
  "optionBVenueIds": ["id5","id6","id7","id8"],
  "recommendedOptionId": "option-a" | "option-b",
  "recommendationHeadline": "string",
  "recommendationReasons": ["reason1","reason2","reason3"],
  "agentSummary": "concise summary of verified constraints & discounts"
}`;

  const userPrompt = `Plan two timed 4-stop Peshawar itineraries for:
- Group size: ${prefs.groupSize} (Children: ${prefs.childrenCount}, Elderly: ${prefs.elderlyCount})
- Target Budget: PKR ${prefs.budgetPkr}
- Mobility requirement: ${prefs.mobilityRequirement}
- Dietary preference: ${prefs.dietary}
- Starting area: ${prefs.startingArea}
- Day & Time window: ${prefs.dayOfWeek}, ${prefs.startTime} to ${prefs.endTime}
- Experience mood: ${prefs.mood}
- Transport preference: ${prefs.transportPreference}
- Artisan shopping: ${prefs.artisanShopping}, Extra Kahwa: ${prefs.extraKahwa}`;

  try {
    const contents: Content[] = [{ role: 'user', parts: [{ text: userPrompt }] }];
    let finalText = '';

    for (let turn = 0; turn < 5; turn += 1) {
      const response = await setup.client.models.generateContent({
        model: setup.model,
        contents,
        config: {
          systemInstruction: systemPrompt,
          tools: turn < 4 ? [{ functionDeclarations: GEMINI_TOOL_DECLARATIONS }] : undefined,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          temperature: 0.2,
        },
      });

      const candidateContent = response.candidates?.[0]?.content;
      if (candidateContent) {
        contents.push(candidateContent);
      }

      const calls = response.functionCalls;
      if (!calls || calls.length === 0) {
        finalText = response.text ?? '';
        break;
      }

      const toolResponseParts: Part[] = calls.map((call, idx) => {
        const toolName = (call.name ?? 'search_fictional_venues') as ToolName;
        const args = (call.args ?? {}) as Record<string, unknown>;
        const result = invokeServerTool(toolName, args, collector);
        return createPartFromFunctionResponse(
          call.id ?? `call-${turn}-${idx}`,
          toolName,
          result
        );
      });

      contents.push({ role: 'user', parts: toolResponseParts });
    }

    const parsed = extractJsonObject(finalText);
    const baseline = buildDeterministicDualOptions(prefs, new ToolExecutionCollector());

    if (!parsed) {
      return {
        options: baseline.options,
        recommendation: baseline.recommendation,
        agentExecution: {
          mode: setup.mode,
          providerLabel: setup.providerLabel,
          model: setup.model,
          keyConfigured: true,
          notice:
            'Gemini executed tool calls; structured verifier assembled final dual options from verified tool outputs.',
          summary:
            finalText.slice(0, 220) ||
            `Completed ${collector.getTrace().length} tool steps and verified both 4-stop routes.`,
          toolTrace: collector.getTrace(),
          timestamp: new Date().toISOString(),
        },
      };
    }

    const fallbackAVenues = baseline.options[0].stops.map(
      (s) => FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === s.placeId)!
    );
    const fallbackBVenues = baseline.options[1].stops.map(
      (s) => FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === s.placeId)!
    );

    const optAVenues = resolveFourValidVenues(parsed.optionAVenueIds, fallbackAVenues, prefs);
    const optBVenues = resolveFourValidVenues(parsed.optionBVenueIds, fallbackBVenues, prefs);

    const optionA = buildVerifiedItineraryOption({
      id: 'option-a',
      label: 'Option A',
      title: parsed.optionATitle || baseline.options[0].title,
      tagline: parsed.optionATagline || baseline.options[0].tagline,
      badge: 'Gemini Primary',
      venues: optAVenues,
      prefs,
      collector,
    });

    const optionB = buildVerifiedItineraryOption({
      id: 'option-b',
      label: 'Option B',
      title: parsed.optionBTitle || baseline.options[1].title,
      tagline: parsed.optionBTagline || baseline.options[1].tagline,
      badge: 'Gemini Alternative',
      venues: optBVenues,
      prefs,
      collector,
    });

    const computedRec = computeOptionRecommendation(optionA, optionB, prefs);
    const recommendation: OptionRecommendation = {
      recommendedOptionId:
        parsed.recommendedOptionId === 'option-b' && optionB.validation.budgetValid
          ? 'option-b'
          : computedRec.recommendedOptionId,
      headline: parsed.recommendationHeadline || computedRec.headline,
      reasons:
        Array.isArray(parsed.recommendationReasons) && parsed.recommendationReasons.length >= 2
          ? parsed.recommendationReasons.slice(0, 4)
          : computedRec.reasons,
    };

    return {
      options: [optionA, optionB],
      recommendation,
      agentExecution: {
        mode: setup.mode,
        providerLabel: setup.providerLabel,
        model: setup.model,
        keyConfigured: true,
        notice: 'Live Gemini multi-step agent executed callable tools and verified every constraint.',
        summary:
          parsed.agentSummary ||
          `Gemini invoked ${collector.getTrace().length} tool steps to validate opening hours, mobility, mock transport, and PKR budgets.`,
        toolTrace: collector.getTrace(),
        timestamp: new Date().toISOString(),
      },
    };
  } catch (err) {
    console.warn('[GeminiAgentFallback]', err instanceof Error ? err.message : 'Gemini call failed');
    const fallbackCollector = new ToolExecutionCollector();
    const baseline = buildDeterministicDualOptions(prefs, fallbackCollector);

    return {
      options: baseline.options,
      recommendation: baseline.recommendation,
      agentExecution: {
        mode: 'deterministic-tools-only',
        providerLabel: 'Verified Concierge Tool Pipeline',
        model: setup.model,
        keyConfigured: setup.keyConfigured,
        notice: 'Switched cleanly to verified planning tools for instant schedule and budget checks.',
        summary: `Verified both 4-stop routes across ${fallbackCollector.getTrace().length} tool steps.`,
        toolTrace: fallbackCollector.getTrace(),
        timestamp: new Date().toISOString(),
      },
    };
  }
}
