import type { Trade } from "../types/trade";
import { calculateBacktestMetrics } from "./metrics";

export class RegimeAnalyzer {
  summarizeByRegime(trades: Trade[], initialEquity: number): Record<string, ReturnType<typeof calculateBacktestMetrics>> {
    const grouped = new Map<string, Trade[]>();
    for (const trade of trades) {
      grouped.set(trade.regime, [...(grouped.get(trade.regime) ?? []), trade]);
    }
    return Object.fromEntries(
      [...grouped.entries()].map(([regime, regimeTrades]) => [regime, calculateBacktestMetrics(regimeTrades, initialEquity)])
    );
  }
}
