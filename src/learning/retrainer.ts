import type { Trade } from "../types/trade";
import { calculateBacktestMetrics } from "../backtesting/metrics";

export interface RetrainingRecommendation {
  strategy: string;
  action: "increase_weight" | "decrease_weight" | "hold";
  reason: string;
}

export class Retrainer {
  recommend(trades: Trade[], initialEquity: number): RetrainingRecommendation[] {
    const grouped = new Map<string, Trade[]>();
    for (const trade of trades) {
      grouped.set(trade.strategy, [...(grouped.get(trade.strategy) ?? []), trade]);
    }
    return [...grouped.entries()].map(([strategy, strategyTrades]) => {
      const metrics = calculateBacktestMetrics(strategyTrades, initialEquity);
      if (metrics.totalTrades < 5) {
        return { strategy, action: "hold", reason: "Insufficient sample" };
      }
      if (metrics.profitFactor >= 1.6 && metrics.maxDrawdown < 0.2) {
        return { strategy, action: "increase_weight", reason: "Profit factor and drawdown are healthy" };
      }
      if (metrics.profitFactor < 1.2) {
        return { strategy, action: "decrease_weight", reason: "Profit factor below deployment threshold" };
      }
      return { strategy, action: "hold", reason: "No statistically useful change" };
    });
  }
}
