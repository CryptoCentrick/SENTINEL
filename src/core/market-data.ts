import type { Bar, Timeframe } from "../types/market";

export interface MarketDataProvider {
  getRecentBars(symbol: string, timeframe: Timeframe, limit: number): Promise<Bar[]>;
  getHistoricalBars(symbol: string, start: Date, end: Date, timeframe: Timeframe): Promise<Bar[]>;
}

export type DemoTrend = "up" | "down" | "flat";

export function createDemoBars(symbol: string, count = 180, trend: DemoTrend = "up", timeframe: Timeframe = "1h"): Bar[] {
  const normalized = symbol.toUpperCase();
  const seed = [...normalized].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const start = Date.UTC(2025, 0, 1, 14, 30, 0);
  const drift = trend === "up" ? 0.18 : trend === "down" ? -0.16 : 0.005;
  const base = 80 + (seed % 120);
  const bars: Bar[] = [];
  let previousClose = base;

  for (let index = 0; index < count; index += 1) {
    const wave = Math.sin(index / 5) * 1.1 + Math.cos(index / 13) * 0.45;
    const close = Math.max(1, base + drift * index + wave);
    const open = previousClose;
    const high = Math.max(open, close) + 0.45 + (index % 3) * 0.08;
    const low = Math.min(open, close) - 0.45 - (index % 4) * 0.06;
    bars.push({
      symbol: normalized,
      timeframe,
      timestamp: new Date(start + index * 60 * 60_000),
      open,
      high,
      low,
      close,
      volume: 800_000 + (seed % 50_000) + index * 900
    });
    previousClose = close;
  }

  return bars;
}

export class DemoMarketDataProvider implements MarketDataProvider {
  async getRecentBars(symbol: string, timeframe: Timeframe, limit: number): Promise<Bar[]> {
    const trend: DemoTrend = symbol.toUpperCase().startsWith("T") ? "flat" : "up";
    return createDemoBars(symbol, Math.max(limit, 80), trend, timeframe).slice(-limit);
  }

  async getHistoricalBars(symbol: string, _start: Date, _end: Date, timeframe: Timeframe): Promise<Bar[]> {
    return createDemoBars(symbol, 260, "up", timeframe);
  }
}
