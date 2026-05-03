import type { MarketDataProvider } from "../core/market-data";

export interface PreMarketReport {
  generatedAt: Date;
  symbolsChecked: number;
  notes: string[];
}

export class PreMarketRoutine {
  constructor(private readonly marketData: MarketDataProvider) {}

  async run(symbols: string[]): Promise<PreMarketReport> {
    const notes: string[] = [];
    for (const symbol of symbols) {
      const bars = await this.marketData.getRecentBars(symbol, "1h", 24);
      const latest = bars.at(-1);
      const prior = bars.at(-2);
      if (latest && prior) {
        const gap = (latest.open - prior.close) / prior.close;
        if (Math.abs(gap) > 0.02) {
          notes.push(`${symbol} gap risk ${Math.round(gap * 10000) / 100}%`);
        }
      }
    }
    return { generatedAt: new Date(), symbolsChecked: symbols.length, notes };
  }
}
