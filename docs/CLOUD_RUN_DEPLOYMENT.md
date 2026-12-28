# Cloud Run Deployment Guide — Peshawar AI Planner (GDG BuildSprint)

> **Security & Billing Notice:** Do not run deployment or enable billing without explicit project/organizer approval. Never commit `server/.env` or expose API keys or credentials.

---

## 1. Architecture Readiness

- **Multi-stage Docker image:** [Dockerfile](file:///d:/shees%20project/Dockerfile) builds both `client/` (Vite React SPA) and `server/` (Express + TypeScript + `@google/genai`), prunes devDependencies, and runs as non-root `node` user.
- **Dynamic `PORT` & `0.0.0.0` binding:** [server/src/index.ts](file:///d:/shees%20project/server/src/index.ts) listens on `process.env.PORT || 4000` across `0.0.0.0`, compatible with Cloud Run's injected `PORT=8080`.
- **Vertex AI via Application Default Credentials (ADC):**
  - `GOOGLE_GENAI_USE_VERTEXAI=true`
  - `GOOGLE_CLOUD_LOCATION=global` (uses the global Gemini model endpoint)
  - `GOOGLE_CLOUD_PROJECT=<ORGANIZER_CREDITED_PROJECT_ID>`
  - No `GEMINI_API_KEY` or service account JSON file is baked into the container; Cloud Run attaches the runtime service account via ADC automatically.

---

## 2. Documented Deployment Commands (Organizer-Credited Project · `asia-south1`)

Run these commands **only after** receiving approval and authenticating with your organizer-credited Google Cloud project:

```bash
# 1. Authenticate and target the organizer-credited Google Cloud project (do NOT enable personal billing)
gcloud auth login
gcloud config set project ORGANIZER_CREDITED_PROJECT_ID
gcloud config set run/region asia-south1

# 2. Verify required APIs are enabled on the organizer project
# (run.googleapis.com, cloudbuild.googleapis.com, artifactregistry.googleapis.com, aiplatform.googleapis.com)
gcloud services list --enabled

# 3. Grant Vertex AI User role to the Cloud Run runtime service account (least privilege)
# Replace PROJECT_NUMBER if using a custom service account instead of Compute Engine default SA:
PROJECT_NUMBER=$(gcloud projects describe ORGANIZER_CREDITED_PROJECT_ID --format="value(projectNumber)")
gcloud projects add-iam-policy-binding ORGANIZER_CREDITED_PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/aiplatform.user"

# 4. Build and deploy directly from source using Dockerfile to region asia-south1
gcloud run deploy peshawar-ai-planner \
  --source . \
  --region asia-south1 \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars "NODE_ENV=production,GOOGLE_GENAI_USE_VERTEXAI=true,GOOGLE_CLOUD_PROJECT=ORGANIZER_CREDITED_PROJECT_ID,GOOGLE_CLOUD_LOCATION=global,GEMINI_MODEL=gemini-3.5-flash-lite"

# 5. Verify deployed health endpoint
SERVICE_URL=$(gcloud run services describe peshawar-ai-planner --region asia-south1 --format="value(status.url)")
curl -s "${SERVICE_URL}/api/health"
```
