# Peshawar AI Planner

**GDG BuildSprint — Category 4: Local Experiences**

An editorial, multi-step AI local experience planner built with **React, TypeScript, Tailwind CSS, Framer Motion, Node.js (Express), and the Google Gen AI SDK (`@google/genai`)**. Crafted around an emerald and warm-white travel editorial aesthetic with real multi-turn tool execution, fictional Peshawar venue & mock transport datasets, live disruption replanning, and Cloud Run readiness (`asia-south1` + global Gemini endpoint via Application Default Credentials).

---

## Core Capabilities

- **Editorial Landing Experience:**
  - Scroll-reactive floating glass pill navigation with smooth light/dark theme switching (`#FAF8F3` warm white + emerald / `#080D0B` obsidian + emerald).
  - Word-by-word animated headline (**“Discover Peshawar. Your Way.”**) and `"Plan My Day"` CTA.
  - Four rotating, overlapping Peshawar destination cards with spring elevation and multi-plane mouse parallax.
- **Full Traveler Constraint Collection:**
  - Group size, children count, elderly guests, PKR budget slider, mobility requirements (`standard`, `limited-walking`, `wheelchair-step-free`), dietary preferences, starting area (`Saddar`, `University Town`, `Hayatabad`, `Qissa Khwani / Old City`, `Cantonment`), day of week, time window (`From`–`Until`), and mock vehicle selection.
- **Multi-Step Gemini Agent & Verified Callable Tools:**
  1. `search_fictional_venues` — Queries **26 clearly labeled fictional Peshawar venue records** (`server/src/data/fictionalVenues.ts`).
  2. `validate_accessibility_and_offers` — Validates day-by-day opening hours, Friday prayer breaks, mobility compliance, and computes child/senior/family discounts.
  3. `query_mock_transport` — Queries the **separate mock Peshawar transport dataset** (`server/src/data/mockTransport.ts`) for capacity, step-free/elderly access, weather protection, distances, transit minutes, and PKR fares.
  4. `calculate_accurate_budget` — Performs exact PKR arithmetic against completed stops, discounts, transport fares, and budget ceilings.
  - *Honest fallback guarantee:* If neither `GEMINI_API_KEY` nor Vertex AI ADC credentials are active, the backend executes the deterministic verified tool pipeline and reports `deterministic-tools-only` without ever fabricating AI output.
- **Side-by-Side Comparison, Recommendation & Required User Approval:**
  - Compares two valid timed 4-stop itineraries across costs, mock travel times/distances, opening hours validity, accessibility compliance, indoor shelter, and applied discounts, recommends the stronger fit with explicit reasons, and requires user checklist sign-off to lock an itinerary pass (`PSH-YYYY-XXX`).
- **Mid-Day Completion & Adaptive Replanning:**
  - Mark completed stops to lock their history and spent PKR, then report **Rain**, **Venue Closure**, **Rain + Closure**, **Extra Guests**, or **Budget Changes**—replanning only affected future stops with animated replacements while verifying budget compliance.
- **Official Demo Preset & One-Click End-to-End Simulation:**
  - Preloaded **Official Demo Preset**: Family of 5 (`2` children, `1` elderly guest with `limited-walking`, `Rs. 8,000` budget) + one-click simulation that completes 2 stops, triggers **rain + venue closure**, retains completed spend, updates future stops indoors, and stays within `Rs. 8,000`.

---

## Project Structure

```text
├── Dockerfile                          # Multi-stage Cloud Run container (PORT=8080, non-root)
├── .dockerignore
├── docs/
│   ├── BACKEND_INTEGRATION_PLAN.md     # API contracts & tool pipeline architecture
│   └── CLOUD_RUN_DEPLOYMENT.md         # BuildSprint asia-south1 deployment & ADC guide
├── shared/
│   └── types.ts                        # Shared TypeScript interfaces (client + server)
├── server/
│   ├── .env.example                    # Template for local GEMINI_API_KEY or GCP Vertex ADC
│   └── src/
│       ├── config/env.ts               # Dynamic server/.env loader (never exposes secrets)
│       ├── data/
│       │   ├── fictionalVenues.ts      # 26 clearly labeled fictional Peshawar venues + presets
│       │   └── mockTransport.ts        # Separate mock transport fleet & inter-zone matrix
│       ├── agent/
│       │   ├── tools.ts                # 4 callable tool schemas & deterministic executors
│       │   └── geminiPlannerAgent.ts   # Multi-step @google/genai agent (API key or Vertex ADC)
│       ├── services/
│       │   ├── itineraryEngine.ts      # Dual route synthesis, verification & recommendations
│       │   ├── replanService.ts        # Stop completion, disruption replanning & Official Demo
│       │   └── storeService.ts         # Session store
│       ├── validation/schemas.ts       # Strict request validation
│       ├── routes/api.ts               # /api/* REST endpoints
│       └── __tests__/planner.test.ts   # Unit test suite (node:test)
└── client/                             # React + TypeScript + Tailwind + Framer Motion UI
    ├── public/images/                  # Original Peshawar editorial imagery
    └── src/
        ├── components/                 # FloatingNav, HeroSection, PlannerDashboard, ComparisonCards,
        │                               # BudgetBreakdown, AgentToolActivity, FourStopTimeline,
        │                               # ReplanningPanel, ApprovalPanel, FooterSection
        ├── hooks/                      # useTheme & useTripPlanner
        └── services/apiClient.ts       # Typed REST client
```

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```
2. **Configure environment (`server/.env`):**
   - Copy `server/.env.example` to `server/.env` and add `GEMINI_API_KEY` locally (never commit `server/.env`).
3. **Run the development servers (Node API on `:4000` + Vite HMR on `:5173`):**
   ```bash
   npm run dev
   ```
4. **Run unit tests, typechecks, and production build:**
   ```bash
   npm test
   npm run typecheck
   npm run build
   ```
5. **Run production server locally:**
   ```bash
   npm start
   ```

---

## Cloud Run Deployment (GDG BuildSprint · `asia-south1`)

See [CLOUD_RUN_DEPLOYMENT.md](file:///d:/shees%20project/docs/CLOUD_RUN_DEPLOYMENT.md) for full documented commands using the organizer-credited Google Cloud project, Application Default Credentials (`GOOGLE_GENAI_USE_VERTEXAI=true`), `GOOGLE_CLOUD_LOCATION=global`, and Cloud Run `--region asia-south1`. Do not deploy or activate billing without approval.

## Verified test results


> peshawar-ai-planner@1.0.0 test
> npm --prefix server test


> peshawar-ai-planner-server@1.0.0 test
> tsx --test src/__tests__/planner.test.ts

◇ injected env (7) from .env
✔ Datasets: 26 clearly labeled fictional venues and separate mock transport dataset (1.3774ms)
✔ Opening Hours Validation: rejects closed day, out-of-hours, and Friday prayer overlaps (0.3876ms)
✔ Accessibility & Offer Validation: enforces mobility constraints and calculates child/senior discounts (0.3614ms)
✔ Mock Transport Selection & Budget Tool Math: chooses capable vehicle and matches arithmetic (0.3442ms)
✔ Dual Itinerary Generation & Recommendation: returns two valid distinct 4-stop options including Friday prayer windows (57.7701ms)
✔ Official Demo Flow: Family of 5 (2 kids, 1 elderly limited walk, Rs 8,000) + 2 completed stops + rain & closure (6.4965ms)
✔ Dynamic Replan: Stop completion + extra guest + budget change preserve completed spend (2.8417ms)
✔ Validation Schemas & Tool Search: enforce constraints cleanly (0.688ms)
✔ Mock Transport query tool outputs valid leg distances and fares (0.1717ms)
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1640.3338
