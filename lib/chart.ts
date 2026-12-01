import type { Observation } from "./evidence/types";

export interface ChartPoint {
  observation: Observation;
  x: number;
  y: number;
}

export function buildChartModel(observations: Observation[], width = 800, height = 300) {
  const padding = { left: 66, right: 20, top: 22, bottom: 42 };
  const ordered = [...observations].sort((a, b) => a.updatedAt - b.updatedAt);
  const valid = ordered.filter((observation) => {
    try { return BigInt(observation.price) > 0n && observation.updatedAt > 0; } catch { return false; }
  });
  if (!valid.length) return { points: [] as ChartPoint[], segments: [] as ChartPoint[][], yTicks: [] as number[], xTicks: [] as number[], padding };
  const prices = valid.map((observation) => Number(observation.price) / 10 ** observation.decimals);
  const times = valid.map((observation) => observation.updatedAt);
  let minimum = Math.min(...prices), maximum = Math.max(...prices);
  if (minimum === maximum) {
    const margin = Math.max(Math.abs(minimum) * 0.01, 1e-8);
    minimum -= margin;
    maximum += margin;
  } else {
    const margin = (maximum - minimum) * 0.08;
    minimum -= margin;
    maximum += margin;
  }
  const firstTime = times[0], lastTime = times.at(-1)!;
  const span = Math.max(1, lastTime - firstTime);
  const x = (time: number) => padding.left + ((time - firstTime) / span) * (width - padding.left - padding.right);
  const y = (price: number) => padding.top + ((maximum - price) / (maximum - minimum)) * (height - padding.top - padding.bottom);
  const points = valid.map((observation, index) => ({ observation, x: valid.length === 1 ? width / 2 : x(times[index]), y: y(prices[index]) }));
  const gaps = times.slice(1).map((time, index) => time - times[index]).filter((gap) => gap > 0).sort((a, b) => a - b);
  const medianGap = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0;
  const segments: ChartPoint[][] = [];
  let current: ChartPoint[] = [];
  points.forEach((point, index) => {
    if (index > 0 && medianGap > 0 && point.observation.updatedAt - points[index - 1].observation.updatedAt > medianGap * 6) {
      if (current.length > 0) segments.push(current);
      current = [];
    }
    current.push(point);
  });
  if (current.length > 1 || (segments.length > 0 && current.length > 0)) segments.push(current);
  const yTicks = Array.from({ length: 4 }, (_, index) => maximum - ((maximum - minimum) * index) / 3);
  const xTicks = Array.from({ length: 3 }, (_, index) => firstTime + (span * index) / 2);
  return { points, segments, yTicks, xTicks, padding };
}
