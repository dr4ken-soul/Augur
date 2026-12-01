import { describe, expect, it } from "vitest";
import { buildChartModel } from "@/lib/chart";
import type { Observation } from "@/lib/evidence/types";

function observation(roundId: string, timestamp: number, price: string): Observation {
  return { id: roundId, chainId: 84532, txHash: "", logIndex: 0, protocolId: "0x01", roundId, price, decimals: 8, updatedAt: timestamp, observedAt: timestamp, feedProxy: "0x1", aggregator: "0x2", sequencerUp: true, simulation: false, sourceHash: "", blockNumber: "1", blockTimestamp: timestamp };
}

describe("chart geometry", () => {
  it("uses the shared time scale and does not flatten a single observation", () => {
    const model = buildChartModel([observation("1", 1000, "10000000000")]);
    expect(model.points).toHaveLength(1);
    expect(model.segments).toHaveLength(0);
    expect(model.points[0].x).toBeGreaterThan(0);
    expect(model.points[0].y).toBeGreaterThan(0);
  });

  it("breaks the path across an observed data gap", () => {
    const model = buildChartModel([
      observation("1", 1000, "10000000000"),
      observation("2", 2000, "10100000000"),
      observation("3", 3000, "10200000000"),
      observation("4", 50000, "10300000000"),
    ]);
    expect(model.segments.length).toBe(2);
    expect(model.points.at(-1)?.x).toBeGreaterThan(model.points[0].x);
  });

  it("returns no invented line when data is unavailable", () => {
    const model = buildChartModel([]);
    expect(model.points).toHaveLength(0);
    expect(model.segments).toHaveLength(0);
  });
});
