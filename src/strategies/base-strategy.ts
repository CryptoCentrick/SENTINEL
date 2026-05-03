import type { Signal } from "../types/agent";
import type { Bar, Catalyst, MarketRegime } from "../types/market";

export interface StrategyContext {
  bars: Bar[];
  regime: MarketRegime;
  catalyst?: Catalyst;
}

export interface TradingStrategy {
  evaluate(context: StrategyContext): Signal;
}

export function holdSignal(symbol: string, regime: MarketRegime, reason: string): Signal {
  const latest = new Date();
  return {
    symbol,
    action: "HOLD",
    confidence: 0.5,
    entryPrice: 0,
    stopLoss: 0,
    takeProfit: 0,
    riskRewardRatio: 0,
    strategy: "COMPOSITE",
    regime,
    catalystAligned: false,
    generatedAt: latest,
    reasons: [reason]
  };
}
