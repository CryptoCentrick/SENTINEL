import type { Bar, TickData, Timeframe } from "../types/market";
import type { BarStore } from "./cache";

const TIMEFRAME_MS: Record<Timeframe, number> = {
  "1m": 60_000,
  "5m": 5 * 60_000,
  "1h": 60 * 60_000,
  "4h": 4 * 60 * 60_000,
  "1d": 24 * 60 * 60_000
};

export interface IngestionResult {
  accepted: boolean;
  reason: string;
  closedBars: Bar[];
}

export interface StalenessAlert {
  symbol: string;
  lastTickAt: Date;
  ageMs: number;
}

export class TickIngester {
  private readonly currentBars = new Map<string, Bar>();
  private readonly lastTickTimestamps = new Map<string, number>();
  private readonly sentimentBySymbol = new Map<string, number>();

  constructor(
    private readonly store: BarStore,
    private readonly timeframes: Timeframe[] = ["1m", "5m", "1h", "4h", "1d"],
    private readonly stalenessMs = 5_000
  ) {}

  setSentiment(symbol: string, score: number): void {
    this.sentimentBySymbol.set(symbol.toUpperCase(), score);
  }

  onTick(tick: TickData): IngestionResult {
    const symbol = tick.symbol.toUpperCase();
    if (!Number.isFinite(tick.price) || tick.price <= 0) {
      return { accepted: false, reason: "Invalid tick price", closedBars: [] };
    }
    if (!Number.isFinite(tick.volume) || tick.volume < 0) {
      return { accepted: false, reason: "Invalid tick volume", closedBars: [] };
    }
    const timestamp = tick.timestamp.getTime();
    const lastTimestamp = this.lastTickTimestamps.get(symbol);
    if (lastTimestamp !== undefined && timestamp <= lastTimestamp) {
      return { accepted: false, reason: "Duplicate or out-of-order tick", closedBars: [] };
    }

    this.lastTickTimestamps.set(symbol, timestamp);
    const closedBars: Bar[] = [];

    for (const timeframe of this.timeframes) {
      const bucketStart = this.bucketStart(timestamp, timeframe);
      const key = `${symbol}:${timeframe}`;
      const current = this.currentBars.get(key);
      if (!current) {
        this.currentBars.set(key, this.newBar(symbol, timeframe, bucketStart, tick));
        continue;
      }
      if (current.timestamp.getTime() === bucketStart.getTime()) {
        current.high = Math.max(current.high, tick.price);
        current.low = Math.min(current.low, tick.price);
        current.close = tick.price;
        current.volume += tick.volume;
        current.sentiment = this.sentimentBySymbol.get(symbol);
        continue;
      }
      this.store.addBar(current);
      closedBars.push(current);
      this.currentBars.set(key, this.newBar(symbol, timeframe, bucketStart, tick));
    }

    return { accepted: true, reason: "Accepted", closedBars };
  }

  flushOpenBars(): Bar[] {
    const bars = [...this.currentBars.values()];
    for (const bar of bars) {
      this.store.addBar(bar);
    }
    this.currentBars.clear();
    return bars;
  }

  checkStaleness(now = new Date()): StalenessAlert[] {
    const alerts: StalenessAlert[] = [];
    for (const [symbol, timestamp] of this.lastTickTimestamps.entries()) {
      const ageMs = now.getTime() - timestamp;
      if (ageMs > this.stalenessMs) {
        alerts.push({ symbol, lastTickAt: new Date(timestamp), ageMs });
      }
    }
    return alerts;
  }

  private newBar(symbol: string, timeframe: Timeframe, timestamp: Date, tick: TickData): Bar {
    return {
      symbol,
      timeframe,
      timestamp,
      open: tick.price,
      high: tick.price,
      low: tick.price,
      close: tick.price,
      volume: tick.volume,
      sentiment: this.sentimentBySymbol.get(symbol)
    };
  }

  private bucketStart(timestamp: number, timeframe: Timeframe): Date {
    const size = TIMEFRAME_MS[timeframe];
    return new Date(Math.floor(timestamp / size) * size);
  }
}
