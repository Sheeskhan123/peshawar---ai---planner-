import fs from 'fs';
import path from 'path';
import type { TripSession } from '../../../shared/types';

function resolveDataDir(): string {
  const candidates = [
    path.resolve(process.cwd(), 'server/data'),
    path.resolve(__dirname, '../../../../server/data'),
    path.resolve(__dirname, '../../data'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.dirname(dir))) {
      return dir;
    }
  }
  return path.resolve(process.cwd(), 'server/data');
}

const DATA_DIR = resolveDataDir();
const STORE_FILE = path.join(DATA_DIR, 'trips-store.json');

class TripStoreService {
  private sessions = new Map<string, TripSession>();

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(STORE_FILE)) return;
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      if (!raw.trim()) return;
      const parsed = JSON.parse(raw) as Record<string, TripSession>;
      for (const [id, session] of Object.entries(parsed)) {
        if (session && session.id) {
          this.sessions.set(id, session);
        }
      }
    } catch {
      // Start clean if disk file is empty or invalid
    }
  }

  private persistToDisk(): void {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const serialized = JSON.stringify(Object.fromEntries(this.sessions.entries()), null, 2);
      fs.writeFileSync(STORE_FILE, serialized, 'utf-8');
    } catch {
      // Keep in-memory state intact even if filesystem write fails
    }
  }

  save(session: TripSession): TripSession {
    const updated: TripSession = {
      ...session,
      updatedAt: new Date().toISOString(),
    };
    this.sessions.set(updated.id, updated);
    this.persistToDisk();
    return updated;
  }

  get(id: string): TripSession | undefined {
    return this.sessions.get(id);
  }

  listAll(): TripSession[] {
    return Array.from(this.sessions.values());
  }
}

export const tripStore = new TripStoreService();
