# Peshawar AI Planner — Backend Integration & Agent Architecture Plan

**Track:** GDG BuildSprint — Category 4: Local Experiences  
**Architecture:** Multi-step Gemini tool-calling agent + deterministic verification engine (`server/`) + React/Framer Motion UI (`client/`)

---

## 1. Datasets (Clearly Labeled Fictional / Mock)

1. **`server/src/data/fictionalVenues.ts` (26 Fictional Peshawar Venue Records)**
   - Every record carries `isFictional: true` and `datasetLabel: 'Fictional Demo Venue · Peshawar'`.
   - Covers 7 Peshawar zones (`University Town`, `Hayatabad`, `Saddar`, `Qissa Khwani / Old City`, `Cantonment`, `Namak Mandi`, `Khyber Road`).
   - Stores day-by-day opening/closing/Friday-prayer break hours, accessibility (`wheelchairStepFree`, `limitedWalkFriendly`, `seatingAvailable`, `indoor`, `shelterType`), dietary compatibility, adult/child/senior pricing, and structured offers/discounts.

2. **`server/src/data/mockTransport.ts` (Separate Mock Transport Dataset)**
   - Carries `isMockDataset: true` and `datasetLabel: 'Mock Transport Matrix · Peshawar Demo'`.
   - Four distinct vehicle profiles (`e-rickshaw-qingqi`, `rideshare-sedan`, `family-ac-van`, `accessible-low-floor-cab`) with passenger capacities, wheelchair & elderly step-friendly flags, weather protection, base/per-km fares, and zone-to-zone distances/minutes.

---

## 2. Gemini Multi-Step Agent & Callable Tools

- **Credentials & Deployment (`server/.env` & `server/.env.example`)**:
  - Supports local manual `GEMINI_API_KEY` via `server/.env` (never displayed or committed) or server-side Google Cloud Agent Platform / Vertex AI credentials (`GOOGLE_GENAI_USE_VERTEXAI=true`, `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION`, `GOOGLE_APPLICATION_CREDENTIALS`) with no personal billing enabled.
  - Reloads `server/.env` cleanly so saving a key in Notepad activates live Gemini multi-step tool execution immediately on the next request.
  - When neither key nor GCP credentials are set, runs the verified deterministic tool pipeline explicitly labeled `deterministic-tools-only` — **never fabricating AI text or pretending Gemini responded**.

- **Callable Tools (`server/src/agent/tools.ts`)**:
  1. `search_fictional_venues` — Filters the 26 fictional venues by day-of-week hours, time window, zone, dietary needs, indoor shelter, and mobility.
  2. `validate_accessibility_and_offers` — Validates exact `HH:MM` opening hours, Friday prayer breaks, mobility/elderly compliance, and calculates eligible child/senior/family discounts.
  3. `query_mock_transport` — Selects appropriate vehicles for `groupSize`, `mobilityRequirement`, and `requireWeatherShelter` across the starting area and 4 stops, computing leg-by-leg minutes, km, and fares.
  4. `calculate_accurate_budget` — Performs exact PKR arithmetic across completed + future stops, applied offers, and mock transport fares vs `budgetPkr`.

---

## 3. REST API Integration Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Exposes dataset counts, fictional dataset notice, and active Gemini/Vertex configuration state |
| `GET` | `/api/places` | Filters the 26 fictional venues by zone, category, indoor shelter, or mobility |
| `GET` | `/api/presets` | Returns Official Demo Preset + starter scenarios and hydrated default session |
| `POST` | `/api/itineraries/generate` | Runs Gemini multi-step agent (or verified tool pipeline) to generate & compare two timed 4-stop plans + recommendation |
| `PATCH` | `/api/trips/:id/select-option` | Switches active comparison route (`option-a` / `option-b`) |
| `PATCH` | `/api/trips/:id/stops/:stopNumber/complete` | Marks a stop completed and locks actual spent PKR |
| `PATCH` | `/api/trips/:id/stops/:stopNumber/lock` | Pins/unpins an upcoming stop |
| `PATCH` | `/api/trips/:id/stops/:stopNumber/swap` | Swaps an upcoming stop & re-verifies timing, offers, transport, and budget |
| `POST` | `/api/trips/:id/rebudget` | Optimizes or calibrates uncompleted future stops |
| `POST` | `/api/trips/:id/replan` | Handles `rain`, `closure`, `rain-and-closure`, `extra-guests`, `budget-change`, or `custom` while retaining completed stops & spending |
| `POST` | `/api/trips/:id/simulate-official-demo` | Executes the official demo: family of 5 (2 children, 1 elderly limited-walk, Rs. 8,000), marks 2 stops completed, triggers rain + closure, verifies valid updated plan |
| `POST` | `/api/trips/:id/approve` | Enforces checklist validation & issues confirmation code |
| `POST` | `/api/trips/:id/unlock` | Re-opens an approved pass |
