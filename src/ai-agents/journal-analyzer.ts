import type { Trade } from "../types/trade";
import { roundTo, safeDivide } from "../utils/helpers";

export interface JournalSummary {
  period: string;
  trades: number;
  winRate: number;
  profitFactor: number;
  bestStrategy: string;
  worstStrategy: string;
  mistakeFrequency: Array<{ mistake: string; frequency: number; cost: number }>;
  retrainRecommendation: string;
}

export class JournalAnalyzer {
  summarize(trades: Trade[], period = "all"): JournalSummary {
    if (trades.length === 0) {
      return {
        period,
        trades: 0,
        winRate: 0,
        profitFactor: 0,
        bestStrategy: "n/a",
        worstStrategy: "n/a",
        mistakeFrequency: [],
        retrainRecommendation: "Collect more closed paper trades before retraining"
      };
    }

    const wins = trades.filter((trade) => trade.pnl > 0);
    const totalWin = wins.reduce((sum, trade) => sum + trade.pnl, 0);
    const totalLoss = Math.abs(trades.filter((trade) => trade.pnl < 0).reduce((sum, trade) => sum + trade.pnl, 0));
    const byStrategy = new Map<string, Trade[]>();
    for (const trade of trades) {
      byStrategy.set(trade.strategy, [...(byStrategy.get(trade.strategy) ?? []), trade]);
    }

    const ranked = [...byStrategy.entries()].map(([strategy, strategyTrades]) => ({
      strategy,
      expectancy: strategyTrades.reduce((sum, trade) => sum + trade.pnl, 0) / strategyTrades.length
    }));
    ranked.sort((left, right) => right.expectancy - left.expectancy);

    const overstayCost = trades
      .filter((trade) => trade.pnl < 0 && trade.durationMs > 2 * 24 * 60 * 60_000)
      .reduce((sum, trade) => sum + Math.abs(trade.pnl), 0);

    return {
      period,
      trades: trades.length,
      winRate: roundTo(wins.length / trades.length, 3),
      profitFactor: roundTo(safeDivide(totalWin, totalLoss, totalWin > 0 ? Number.POSITIVE_INFINITY : 0), 2),
      bestStrategy: ranked[0]?.strategy ?? "n/a",
      worstStrategy: ranked.at(-1)?.strategy ?? "n/a",
      mistakeFrequency: overstayCost > 0 ? [{ mistake: "overstay_in_losers", frequency: 1, cost: roundTo(overstayCost, 2) }] : [],
      retrainRecommendation: ranked.at(-1) ? `Review ${ranked.at(-1)?.strategy} weights next cycle` : "No retraining signal"
    };
  }
}
