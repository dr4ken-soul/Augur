import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { createPublicClient, webSocket } from "viem";
import { reconcileOnce } from "../lib/evidence/indexer";

if (existsSync(".env")) process.loadEnvFile(".env");
const sessionId = randomUUID();
let running = false;
let queued = false;
async function run() {
  if (running) {
    queued = true;
    return;
  }
  running = true;
  try {
    const report = await reconcileOnce(undefined, { sessionId, monotonicNow: () => performance.now() });
    console.log(JSON.stringify({ at: new Date().toISOString(), ...report }));
  } catch (error) {
    console.error("observer reconciliation failed", error instanceof Error ? error.message : error);
  } finally {
    running = false;
    if (queued) {
      queued = false;
      void run();
    }
  }
}

await run();
const interval = setInterval(run, Number(process.env.OBSERVER_POLL_MS ?? 2000));
const cleanups: Array<() => void> = [];
for (const [name, variable] of [["origin", "ORIGIN_WS_URL"], ["reactive", "REACTIVE_WS_URL"], ["destination", "DESTINATION_WS_URL"]] as const) {
  const url = process.env[variable];
  if (!url) continue;
  try {
    const client = createPublicClient({ transport: webSocket(url) });
    const unwatch = client.watchBlocks({
      onBlock: () => void run(),
      onError: (error) => console.error(`${name} subscription interrupted; polling remains active`, error.message),
    });
    cleanups.push(unwatch);
    console.log(`${name} websocket subscription active with polling reconciliation`);
  } catch (error) {
    console.error(`${name} websocket unavailable; polling remains active`, error);
  }
}

function shutdown() {
  clearInterval(interval);
  cleanups.forEach((cleanup) => cleanup());
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
