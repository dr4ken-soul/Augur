import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createInitialState } from "./reducer";
import type { EvidenceEvent, EvidenceState, Observation } from "./types";

export interface EventQuery {
  limit?: number;
  cursor?: string;
  status?: string;
  protocolId?: string;
  simulation?: boolean;
}

export abstract class EvidenceRepository {
  abstract load(): Promise<EvidenceState>;
  abstract save(state: EvidenceState): Promise<void>;

  async listEvents(query: EventQuery = {}): Promise<{ items: EvidenceEvent[]; nextCursor?: string }> {
    const state = await this.load();
    const limit = Math.min(Math.max(query.limit ?? 25, 1), 100);
    const filtered = state.events.filter(
      (event) =>
        (!query.status || event.status === query.status) &&
        (!query.protocolId || event.protocolId === query.protocolId) &&
        (query.simulation === undefined || event.simulation === query.simulation),
    );
    const start = query.cursor ? filtered.findIndex((event) => event.id === query.cursor) + 1 : 0;
    if (query.cursor && start === 0) throw new Error("Invalid pagination cursor");
    const items = filtered.slice(start, start + limit);
    return { items, nextCursor: start + limit < filtered.length ? items.at(-1)?.id : undefined };
  }

  async getEvent(id: string): Promise<EvidenceEvent | undefined> {
    const state = await this.load();
    return state.events.find((event) => event.id === id);
  }

  async listObservations(limit = 100): Promise<Observation[]> {
    const state = await this.load();
    return state.observations.slice(0, Math.min(Math.max(limit, 1), 500));
  }
}

export class FileEvidenceRepository extends EvidenceRepository {
  constructor(private readonly path = resolve(/*turbopackIgnore: true*/ process.env.DATA_STORE_PATH ?? ".augur-data/events.json")) {
    super();
  }

  async load(): Promise<EvidenceState> {
    let text: string;
    try {
      text = await readFile(this.path, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return createInitialState();
      throw new Error("Evidence store is unavailable", { cause: error });
    }
    try {
      const parsed = JSON.parse(text) as EvidenceState;
      if (parsed.version !== 1 || !Array.isArray(parsed.events) || !Array.isArray(parsed.observations)) {
        throw new Error("invalid schema");
      }
      return { ...createInitialState(), ...parsed };
    } catch (error) {
      throw new Error("Evidence store is unavailable", { cause: error });
    }
  }

  async save(state: EvidenceState): Promise<void> {
    await mkdir(dirname(this.path), { recursive: true });
    const temporary = `${this.path}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(state, null, 2), { mode: 0o600 });
    await rename(temporary, this.path);
  }
}

export class UpstashEvidenceRepository extends EvidenceRepository {
  private readonly key = "augur:evidence:v1";
  constructor(private readonly url: string, private readonly token: string) {
    super();
  }

  private async request(body: unknown): Promise<unknown> {
    const response = await fetch(this.url, {
      method: "POST",
      headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Evidence store returned ${response.status}`);
    const payload = await response.json();
    if (payload.error) throw new Error(`Evidence store error: ${payload.error}`);
    return payload.result;
  }

  async load(): Promise<EvidenceState> {
    const result = await this.request(["GET", this.key]);
    if (result === null || result === undefined) return createInitialState();
    if (typeof result !== "string") throw new Error("Evidence store is unavailable");
    try {
      const parsed = JSON.parse(result) as EvidenceState;
      if (parsed.version !== 1 || !Array.isArray(parsed.events) || !Array.isArray(parsed.observations)) {
        throw new Error("invalid schema");
      }
      return { ...createInitialState(), ...parsed };
    } catch (error) {
      throw new Error("Evidence store is unavailable", { cause: error });
    }
  }

  async save(state: EvidenceState): Promise<void> {
    await this.request(["SET", this.key, JSON.stringify(state)]);
  }
}

let cached: EvidenceRepository | undefined;
export function getEvidenceRepository(): EvidenceRepository {
  if (cached) return cached;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  cached = url && token ? new UpstashEvidenceRepository(url, token) : new FileEvidenceRepository();
  return cached;
}
