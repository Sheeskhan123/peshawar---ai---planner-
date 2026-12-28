import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

function resolveServerEnvPath(): string {
  const candidates = [
    path.resolve(process.cwd(), 'server/.env'),
    path.resolve(process.cwd(), '.env'),
    path.resolve(__dirname, '../../../.env'),
    path.resolve(__dirname, '../../../../server/.env'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return path.resolve(process.cwd(), 'server/.env');
}

export const SERVER_ENV_PATH = resolveServerEnvPath();

// Initial load on startup
dotenv.config({ path: SERVER_ENV_PATH });

export interface GeminiRuntimeConfig {
  geminiApiKey: string;
  modelName: string;
  useVertexAi: boolean;
  gcpProject: string;
  gcpLocation: string;
  gcpCredentialsPath: string;
  geminiConfigured: boolean;
  vertexConfigured: boolean;
}

/**
 * Reads runtime credentials from process.env + server/.env safely without
 * logging or exposing secret values to clients.
 */
export function getGeminiRuntimeConfig(): GeminiRuntimeConfig {
  if (fs.existsSync(SERVER_ENV_PATH)) {
    const parsed = dotenv.parse(fs.readFileSync(SERVER_ENV_PATH, 'utf-8'));
    for (const [key, val] of Object.entries(parsed)) {
      if (val !== undefined && val !== '') {
        process.env[key] = val;
      } else if (key === 'GEMINI_API_KEY' && parsed.GEMINI_API_KEY === '') {
        process.env.GEMINI_API_KEY = '';
      }
    }
  }

  const geminiApiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  const modelName =
    (process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite').trim() || 'gemini-3.5-flash-lite';
  const useVertexAi = (process.env.GOOGLE_GENAI_USE_VERTEXAI ?? '').toLowerCase() === 'true';
  const gcpProject = (process.env.GOOGLE_CLOUD_PROJECT ?? '').trim();
  const gcpLocation = (process.env.GOOGLE_CLOUD_LOCATION ?? 'global').trim() || 'global';
  const gcpCredentialsPath = (process.env.GOOGLE_APPLICATION_CREDENTIALS ?? '').trim();

  const geminiConfigured = geminiApiKey.length > 10 && !geminiApiKey.startsWith('YOUR_');
  const vertexConfigured = useVertexAi && gcpProject.length > 0;

  return {
    geminiApiKey,
    modelName,
    useVertexAi,
    gcpProject,
    gcpLocation,
    gcpCredentialsPath,
    geminiConfigured,
    vertexConfigured,
  };
}
