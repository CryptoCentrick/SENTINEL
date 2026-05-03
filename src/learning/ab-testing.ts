import type { Trade } from "../types/trade";
import { calculateBacktestMetrics } from "../backtesting/metrics";

export interface ABTestResult {
  winner: "old" | "new" | "inconclusive";
  oldProfitFactor: number;
  newProfitFactor: number;
  note: string;
}

export class ABTester {
  compare(oldTrades: Trade[], newTrades: Trade[], initialEquity: number): ABTestResult {
    const oldMetrics = calculateBacktestMetrics(oldTrades, initialEquity);
    const newMetrics = calculateBacktestMetrics(newTrades, initialEquity);
    if (oldTrades.length < 20 || newTrades.length < 20) {
      return {
        winner: "inconclusive",
        oldProfitFactor: oldMetrics.profitFactor,
        newProfitFactor: newMetrics.profitFactor,
        note: "Need at least 20 trades per branch before deployment"
      };
    }
    if (newMetrics.profitFactor > oldMetrics.profitFactor * 1.1) {
      return {
        winner: "new",
        oldProfitFactor: oldMetrics.profitFactor,
        newProfitFactor: newMetrics.profitFactor,
        note: "New branch clears 10% profit-factor hurdle"
      };
    }
    return {
      winner: "old",
      oldProfitFactor: oldMetrics.profitFactor,
      newProfitFactor: newMetrics.profitFactor,
      note: "Keep current rule until new branch proves durable"
    };
  }
}
