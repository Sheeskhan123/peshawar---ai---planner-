import crypto from 'crypto';
import express from 'express';
import type { HealthResponse, PlannerPreferences, TripSession } from '../../../shared/types';
import { runItineraryPlannerAgent } from '../agent/geminiPlannerAgent';
import { ToolExecutionCollector } from '../agent/tools';
import { getGeminiRuntimeConfig } from '../config/env';
import { FICTIONAL_PESHAWAR_VENUES, PESHAWAR_PRESETS } from '../data/fictionalVenues';
import { getAllMockVehicles } from '../data/mockTransport';
import {
  buildDeterministicDualOptions,
  buildVerifiedItineraryOption,
  computeOptionRecommendation,
} from '../services/itineraryEngine';
import {
  applyDynamicReplan,
  completeStopInSession,
  simulateOfficialDemoFlow,
} from '../services/replanService';
import { tripStore } from '../services/storeService';
import {
  ValidationError,
  validateApprovalPayload,
  validatePreferences,
  validateReplanPayload,
} from '../validation/schemas';

export const apiRouter = express.Router();

async function createSessionFromPreferences(preferences: PlannerPreferences): Promise<TripSession> {
  const now = new Date().toISOString();
  const id = `psh-${crypto.randomBytes(4).toString('hex')}`;
  const { options, recommendation, agentExecution } =
    await runItineraryPlannerAgent(preferences);
  const preset = PESHAWAR_PRESETS.find((p) => p.id === preferences.presetId);

  const session: TripSession = {
    id,
    createdAt: now,
    updatedAt: now,
    preferences,
    selectedOptionId: recommendation.recommendedOptionId,
    options,
    recommendation,
    agentExecution,
    lastReplanDiff: null,
    approval: {
      approved: false,
      approvalCode: null,
      travelerName: 'Peshawar Explorer',
      tripTitle: preset ? preset.title : options[0].title,
      approvedAt: null,
      checklist: {
        timingVerified: true,
        budgetAligned: true,
        etiquetteNoted: false,
      },
    },
  };

  return tripStore.save(session);
}

apiRouter.get('/health', (_req, res) => {
  const cfg = getGeminiRuntimeConfig();
  const agentMode: HealthResponse['agentMode'] = cfg.vertexConfigured
    ? 'vertex-agent-platform'
    : cfg.geminiConfigured
      ? 'gemini-live'
      : 'deterministic-tools-only';

  const payload: HealthResponse = {
    ok: true,
    service: 'Peshawar AI Planner API',
    version: '2.0.0',
    placesCount: FICTIONAL_PESHAWAR_VENUES.length,
    transportVehiclesCount: getAllMockVehicles().length,
    datasetNotice: '26 clearly labeled fictional Peshawar venues + separate mock transport matrix.',
    agentMode,
    geminiConfigured: cfg.geminiConfigured,
    vertexConfigured: cfg.vertexConfigured,
    modelName: cfg.modelName,
    timestamp: new Date().toISOString(),
  };
  res.json(payload);
});

apiRouter.get('/places', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const indoor = typeof req.query.indoor === 'string' ? req.query.indoor : '';
  const search = typeof req.query.search === 'string' ? req.query.search.toLowerCase().trim() : '';

  const filtered = FICTIONAL_PESHAWAR_VENUES.filter((v) => {
    if (category && v.category !== category) return false;
    if (indoor === 'true' && !v.accessibility.indoor) return false;
    if (indoor === 'false' && v.accessibility.indoor) return false;
    if (
      search &&
      !`${v.name} ${v.zone} ${v.neighborhood} ${v.subtitle} ${v.tags.join(' ')}`
        .toLowerCase()
        .includes(search)
    ) {
      return false;
    }
    return true;
  });

  res.json({
    datasetNotice: 'All venue entries are fictional demo records.',
    places: filtered,
    transportVehicles: getAllMockVehicles(),
  });
});

apiRouter.get('/presets', (_req, res) => {
  const officialPreset = PESHAWAR_PRESETS[0];
  let defaultSession = tripStore.get('psh-official-demo-default');

  if (!defaultSession) {
    const collector = new ToolExecutionCollector();
    const { options, recommendation } = buildDeterministicDualOptions(
      officialPreset.preferences,
      collector
    );
    const now = new Date().toISOString();
    const cfg = getGeminiRuntimeConfig();
    const isAiReady = cfg.geminiConfigured || cfg.vertexConfigured;
    defaultSession = tripStore.save({
      id: 'psh-official-demo-default',
      createdAt: now,
      updatedAt: now,
      preferences: officialPreset.preferences,
      selectedOptionId: recommendation.recommendedOptionId,
      options,
      recommendation,
      agentExecution: {
        mode: cfg.vertexConfigured
          ? 'vertex-agent-platform'
          : cfg.geminiConfigured
            ? 'gemini-live'
            : 'deterministic-tools-only',
        providerLabel: isAiReady
          ? 'Gemini AI Travel Concierge'
          : 'Verified Concierge Tool Pipeline',
        model: isAiReady ? cfg.modelName : null,
        keyConfigured: isAiReady,
        notice: 'Pre-verified Official Demo snapshot across opening hours, mobility, and PKR offers.',
        summary: `Pre-verified Official Demo Preset (Family of 5, Rs. ${officialPreset.preferences.budgetPkr.toLocaleString()}) using ${collector.getTrace().length} tool steps.`,
        toolTrace: collector.getTrace(),
        timestamp: now,
      },
      lastReplanDiff: null,
      approval: {
        approved: false,
        approvalCode: null,
        travelerName: 'Peshawar Family Group',
        tripTitle: officialPreset.title,
        approvedAt: null,
        checklist: {
          timingVerified: true,
          budgetAligned: true,
          etiquetteNoted: false,
        },
      },
    });
  }

  res.json({
    presets: PESHAWAR_PRESETS,
    defaultSession,
  });
});

apiRouter.post('/itineraries/generate', async (req, res, next) => {
  try {
    const preferences = validatePreferences(req.body);
    const session = await createSessionFromPreferences(preferences);
    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/official-demo/run', async (_req, res, next) => {
  try {
    const demoSession = await simulateOfficialDemoFlow(createSessionFromPreferences);
    const saved = tripStore.save(demoSession);
    res.status(201).json({ session: saved });
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/trips/:id', (req, res) => {
  const session = tripStore.get(req.params.id);
  if (!session) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Trip session not found.' } });
    return;
  }
  res.json({ session });
});

apiRouter.patch('/trips/:id/select-option', (req, res) => {
  const session = tripStore.get(req.params.id);
  if (!session) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Trip session not found.' } });
    return;
  }

  const optionId = req.body?.optionId;
  if (optionId !== 'option-a' && optionId !== 'option-b') {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'optionId must be option-a or option-b.' },
    });
    return;
  }

  const selectedOpt = session.options.find((o) => o.id === optionId)!;
  const updated = tripStore.save({
    ...session,
    selectedOptionId: optionId,
    approval: {
      ...session.approval,
      approved: false,
      approvalCode: null,
      approvedAt: null,
      tripTitle: selectedOpt.title,
    },
  });

  res.json({ session: updated });
});

apiRouter.patch('/trips/:id/stops/:stopNumber/complete', (req, res, next) => {
  try {
    const session = tripStore.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Trip session not found.' } });
      return;
    }

    const stopNumber = Number(req.params.stopNumber);
    if (![1, 2, 3, 4].includes(stopNumber)) {
      throw new ValidationError('stopNumber must be 1–4.');
    }

    const actualSpent =
      req.body?.actualSpentPkr !== undefined ? Number(req.body.actualSpentPkr) : undefined;
    const nextSession = completeStopInSession(session, stopNumber, actualSpent);
    const saved = tripStore.save(nextSession);
    res.json({ session: saved });
  } catch (err) {
    next(err);
  }
});

apiRouter.patch('/trips/:id/stops/:stopNumber/lock', (req, res) => {
  const session = tripStore.get(req.params.id);
  if (!session) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Trip session not found.' } });
    return;
  }

  const stopNumber = Number(req.params.stopNumber);
  if (![1, 2, 3, 4].includes(stopNumber)) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'stopNumber must be 1–4.' } });
    return;
  }

  const locked = Boolean(req.body?.locked);
  const activeIdx = session.selectedOptionId === 'option-a' ? 0 : 1;
  const updatedOption = {
    ...session.options[activeIdx],
    stops: session.options[activeIdx].stops.map((stop) =>
      stop.stopNumber === stopNumber ? { ...stop, locked } : stop
    ),
  };

  const options: [typeof updatedOption, typeof updatedOption] =
    activeIdx === 0
      ? [updatedOption, session.options[1]]
      : [session.options[0], updatedOption];

  const updated = tripStore.save({ ...session, options });
  res.json({ session: updated });
});

apiRouter.patch('/trips/:id/stops/:stopNumber/swap', (req, res, next) => {
  try {
    const session = tripStore.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Trip session not found.' } });
      return;
    }

    const stopNumber = Number(req.params.stopNumber);
    const newPlaceId = typeof req.body?.newPlaceId === 'string' ? req.body.newPlaceId : '';
    if (![1, 2, 3, 4].includes(stopNumber) || !newPlaceId) {
      throw new ValidationError('Valid stopNumber (1–4) and newPlaceId are required.');
    }

    const newVenue = FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === newPlaceId);
    if (!newVenue) {
      throw new ValidationError(`Unknown fictional venue id: ${newPlaceId}`);
    }

    const activeIdx = session.selectedOptionId === 'option-a' ? 0 : 1;
    const activeOpt = session.options[activeIdx];
    const targetStop = activeOpt.stops.find((s) => s.stopNumber === stopNumber);
    if (targetStop?.status === 'completed') {
      throw new ValidationError('Completed stops are locked and cannot be swapped.');
    }

    const venues = activeOpt.stops.map((s) =>
      s.stopNumber === stopNumber
        ? newVenue
        : FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === s.placeId) ?? newVenue
    );

    const collector = new ToolExecutionCollector();
    const swapped = buildVerifiedItineraryOption({
      id: activeOpt.id,
      label: activeOpt.label,
      title: activeOpt.title,
      tagline: activeOpt.tagline,
      badge: activeOpt.badge,
      venues,
      prefs: session.preferences,
      existingStops: activeOpt.stops,
      optimization: activeOpt.budget.optimizationApplied,
      collector,
    });

    const options: [typeof swapped, typeof swapped] =
      activeIdx === 0 ? [swapped, session.options[1]] : [session.options[0], swapped];

    const updated = tripStore.save({
      ...session,
      options,
      recommendation: computeOptionRecommendation(options[0], options[1], session.preferences),
      agentExecution: {
        ...session.agentExecution,
        toolTrace: [...session.agentExecution.toolTrace, ...collector.getTrace()].slice(-40),
        timestamp: new Date().toISOString(),
      },
      approval: { ...session.approval, approved: false, approvalCode: null, approvedAt: null },
    });

    res.json({ session: updated });
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/trips/:id/rebudget', (req, res) => {
  const session = tripStore.get(req.params.id);
  if (!session) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Trip session not found.' } });
    return;
  }

  const action = req.body?.action;
  if (action !== 'optimize' && action !== 'upgrade' && action !== 'match-target') {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'action must be optimize, upgrade, or match-target.',
      },
    });
    return;
  }

  const targetBudgetPkr =
    req.body?.targetBudgetPkr !== undefined ? Number(req.body.targetBudgetPkr) : undefined;
  const nextPrefs = {
    ...session.preferences,
    budgetPkr: targetBudgetPkr ?? session.preferences.budgetPkr,
  };

  const activeIdx = session.selectedOptionId === 'option-a' ? 0 : 1;
  const activeOpt = session.options[activeIdx];
  const venues = activeOpt.stops.map(
    (s) => FICTIONAL_PESHAWAR_VENUES.find((v) => v.id === s.placeId) ?? FICTIONAL_PESHAWAR_VENUES[0]
  );

  const costScale = action === 'optimize' ? 0.8 : action === 'upgrade' ? 1.18 : 0.9;
  const optType =
    action === 'optimize'
      ? 'savings'
      : action === 'upgrade'
        ? 'artisan-upgrade'
        : 'target-matched';

  const collector = new ToolExecutionCollector();
  const rebudgeted = buildVerifiedItineraryOption({
    id: activeOpt.id,
    label: activeOpt.label,
    title: activeOpt.title,
    tagline: activeOpt.tagline,
    badge: activeOpt.badge,
    venues,
    prefs: nextPrefs,
    existingStops: activeOpt.stops,
    optimization: optType,
    costScale,
    collector,
  });

  const options: [typeof rebudgeted, typeof rebudgeted] =
    activeIdx === 0 ? [rebudgeted, session.options[1]] : [session.options[0], rebudgeted];

  const updated = tripStore.save({
    ...session,
    preferences: nextPrefs,
    options,
    recommendation: computeOptionRecommendation(options[0], options[1], nextPrefs),
    agentExecution: {
      ...session.agentExecution,
      toolTrace: [...session.agentExecution.toolTrace, ...collector.getTrace()].slice(-40),
      timestamp: new Date().toISOString(),
    },
  });

  res.json({ session: updated });
});

apiRouter.post('/trips/:id/replan', (req, res, next) => {
  try {
    const session = tripStore.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Trip session not found.' } });
      return;
    }

    const payload = validateReplanPayload(req.body);
    const updatedSession = applyDynamicReplan(session, payload);
    const saved = tripStore.save(updatedSession);
    res.json({ session: saved });
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/trips/:id/approve', (req, res, next) => {
  try {
    const session = tripStore.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Trip session not found.' } });
      return;
    }

    const { travelerName, tripTitle, checklist } = validateApprovalPayload(req.body);
    const approvalCode = `PSH-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;

    const updated = tripStore.save({
      ...session,
      approval: {
        approved: true,
        approvalCode,
        travelerName,
        tripTitle,
        approvedAt: new Date().toISOString(),
        checklist,
      },
    });

    res.json({ session: updated });
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/trips/:id/unlock', (req, res) => {
  const session = tripStore.get(req.params.id);
  if (!session) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Trip session not found.' } });
    return;
  }

  const updated = tripStore.save({
    ...session,
    approval: {
      ...session.approval,
      approved: false,
      approvalCode: null,
      approvedAt: null,
    },
  });

  res.json({ session: updated });
});
