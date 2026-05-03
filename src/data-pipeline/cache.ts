import type { Bar, Timeframe } from "../types/market";

export interface BarStore {
  addBar(bar: Bar): void;
  getBars(symbol: string, timeframe: Timeframe, limit?: number): Bar[];
  getLatest(symbol: string, timeframe: Timeframe): Bar | null;
  clear(): void;
}

export class InMemoryBarStore implements BarStore {
  private readonly bars = new Map<string, Bar[]>();

  addBar(bar: Bar): void {
    const key = this.key(bar.symbol, bar.timeframe);
    const current = this.bars.get(key) ?? [];
    current.push(bar);
    this.bars.set(key, current.slice(-1_000));
  }

  getBars(symbol: string, timeframe: Timeframe, limit = 200): Bar[] {
    const key = this.key(symbol, timeframe);
    return [...(this.bars.get(key) ?? [])].slice(-limit);
  }

  getLatest(symbol: string, timeframe: Timeframe): Bar | null {
    const bars = this.getBars(symbol, timeframe, 1);
    return bars[0] ?? null;
  }

  clear(): void {
    this.bars.clear();
  }

  private key(symbol: string, timeframe: Timeframe): string {
    return `${symbol.toUpperCase()}:${timeframe}`;
  }
}
