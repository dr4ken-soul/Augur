import { formatUnits } from "viem";

export function formatPrice(price: string, decimals: number) {
  try {
    const value = Number(formatUnits(BigInt(price), decimals));
    if (!Number.isFinite(value)) return "Unavailable";
    return value.toLocaleString("en-US", { maximumFractionDigits: decimals > 4 ? 4 : decimals });
  } catch { return "Unavailable"; }
}

export function formatLogit(value: string | undefined) {
  if (value === undefined) return "Unavailable";
  try { return (Number(value) / 1_000_000).toFixed(3); } catch { return "Unavailable"; }
}

export function formatTimestamp(seconds: number | undefined) {
  if (!seconds) return "Unavailable";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "medium", timeZone: "UTC" }).format(new Date(seconds * 1000));
}

export function shortHash(hash: string | undefined) {
  if (!hash || !/^0x[0-9a-fA-F]{64}$/.test(hash)) return "Unavailable";
  return `${hash.slice(0, 10)}…${hash.slice(-8)}`;
}

export function formatObservedElapsed(milliseconds: number | undefined) {
  if (milliseconds === undefined) return "Measurement unavailable";
  return `${(milliseconds / 1000).toFixed(2)} s observed`;
}
