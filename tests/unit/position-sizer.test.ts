import { PositionSizer } from "../../src/execution/position-sizer";
import type { Signal } from "../../src/types/agent";

const signal: Signal = {
  symbol: "AAPL",
  action: "BUY",
  confidence: 0.8,
  entryPrice: 100,
  stopLoss: 96,
  takeProfit: 112,
  riskRewardRatio: 3,
  strategy: "MOMENTUM",
  regime: "BULL",
  catalystAligned: false,
  generatedAt: new Date(),
  reasons: ["test"]
};

describe("PositionSizer", () => {
  it("approves a size inside hard limits", () => {
    const result = new PositionSizer().calculate({
      signal,
      account: { equity: 50_000, cash: 50_000, buyingPower: 50_000, positions: [], dailyPnl: 0, drawdown: 0 },
      positions: [],
      stats: { recentWinRate: 0.55, recentAvgWin: 2, recentAvgLoss: 1, currentAtr: 2, baselineAtr: 2, correlation: 0 }
    });

    expect(result.approved).toBe(true);
    expect(result.positionSize).toBeGreaterThan(0);
    expect(result.estimatedMaxLoss).toBeLessThanOrEqual(1_000);
    expect(result.positionSize * signal.entryPrice).toBeLessThanOrEqual(2_500);
  });

  it("blocks max drawdown", () => {
    const result = new PositionSizer().calculate({
      signal,
      account: { equity: 50_000, cash: 50_000, buyingPower: 50_000, positions: [], dailyPnl: 0, drawdown: 0.21 },
      positions: [],
      stats: { recentWinRate: 0.55, recentAvgWin: 2, recentAvgLoss: 1, currentAtr: 2, baselineAtr: 2, correlation: 0 }
    });

    expect(result.approved).toBe(false);
    expect(result.reason).toContain("drawdown");
  });

  it("reduces size when correlation is high", () => {
    const normal = new PositionSizer().calculate({
      signal,
      account: { equity: 50_000, cash: 50_000, buyingPower: 50_000, positions: [], dailyPnl: 0, drawdown: 0 },
      positions: [],
      stats: { recentWinRate: 0.55, recentAvgWin: 2, recentAvgLoss: 1, currentAtr: 2, baselineAtr: 2, correlation: 0 }
    });
    const correlated = new PositionSizer().calculate({
      signal,
      account: { equity: 50_000, cash: 50_000, buyingPower: 50_000, positions: [], dailyPnl: 0, drawdown: 0 },
      positions: [],
      stats: { recentWinRate: 0.55, recentAvgWin: 2, recentAvgLoss: 1, currentAtr: 2, baselineAtr: 2, correlation: 0.9 }
    });

    expect(correlated.positionSize).toBeLessThan(normal.positionSize);
    expect(correlated.warnings[0]).toContain("Correlation");
  });
});
