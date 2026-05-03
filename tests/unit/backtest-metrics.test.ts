import { calculateBacktestMetrics } from "../../src/backtesting/metrics";
import type { Trade } from "../../src/types/trade";

function trade(id: string, pnl: number): Trade {
  return {
    id,
    symbol: "SPY",
    entryTime: new Date(),
    exitTime: new Date(),
    entryPrice: 100,
    exitPrice: 101,
    qty: 10,
    side: "BUY",
    entryReason: "test",
    exitReason: "test",
    pnl,
    pnlPercent: pnl / 1_000,
    rMultiple: pnl / 100,
    strategy: "COMPOSITE",
    regime: "BULL",
    durationMs: 1
  };
}

describe("backtest metrics", () => {
  it("calculates win rate, profit factor, and drawdown", () => {
    const metrics = calculateBacktestMetrics([trade("1", 200), trade("2", -100), trade("3", 150)], 10_000);
    expect(metrics.totalTrades).toBe(3);
    expect(metrics.winRate).toBeCloseTo(0.667, 3);
    expect(metrics.profitFactor).toBe(3.5);
    expect(metrics.maxDrawdown).toBeGreaterThan(0);
  });
});
