import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FileEvidenceRepository } from "@/lib/evidence/repository";
import { applyActionRequest, createInitialState } from "@/lib/evidence/reducer";

const temporaryPaths: string[] = [];
afterEach(async () => {
  await Promise.all(temporaryPaths.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

function action(requestId: string, timestamp: number) {
  return {
    chainId: 5318007, txHash: `0x${requestId}`, logIndex: 0, protocolId: "0x01", requestId, roundId: "7", originTxHash: "0xaaa", episode: "1", attempt: 0, expiry: 5000, logit: "1", threshold: "0", inferred: true, reason: 0, model: "0xmodel", blockNumber: "200", blockTimestamp: timestamp,
  };
}

describe("file evidence repository", () => {
  it("persists provenance and paginates without duplicates", async () => {
    const directory = await mkdtemp(join(process.cwd(), ".augur-data-test-"));
    temporaryPaths.push(directory);
    const repository = new FileEvidenceRepository(join(directory, "events.json"));
    let state = createInitialState();
    state = applyActionRequest(state, action("one", 100));
    state = applyActionRequest(state, action("two", 200));
    await repository.save(state);
    const first = await repository.listEvents({ limit: 1 });
    expect(first.items).toHaveLength(1);
    const second = await repository.listEvents({ limit: 1, cursor: first.nextCursor });
    expect(second.items).toHaveLength(1);
    expect(second.items[0].id).not.toBe(first.items[0].id);
    expect(await repository.getEvent("two")).toMatchObject({ id: "two" });
  });

  it("surfaces malformed storage instead of pretending there are no events", async () => {
    const directory = await mkdtemp(join(process.cwd(), ".augur-data-test-"));
    temporaryPaths.push(directory);
    const path = join(directory, "events.json");
    await writeFile(path, "not-json");
    const repository = new FileEvidenceRepository(path);
    await expect(repository.load()).rejects.toThrow("Evidence store is unavailable");
  });
});
