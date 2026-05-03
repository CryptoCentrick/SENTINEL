import type { Catalyst, MarketRegime, RegimeAssessment } from "./market";

export type SignalAction = "BUY" | "SELL" | "HOLD";

export type StrategyName = "MOMENTUM" | "MEAN_REVERSION" | "CATALYST" | "COMPOSITE";

export interface Signal {
  symbol: string;
  action: SignalAction;
  confidence: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  riskRewardRatio: number;
  strategy: StrategyName;
  regime: MarketRegime;
  catalystAligned: boolean;
  generatedAt: Date;
  reasons: string[];
}

export interface RiskAssessment {
  signalApproved: boolean;
  positionSize: number;
  riskPerTrade: number;
  estimatedMaxLoss: number;
  estimatedWinSize: number;
  riskRewardRatio: number;
  reason: string;
  warnings: string[];
}

export interface SentinelRecommendation {
  symbol: string;
  signal: Signal;
  regime: RegimeAssessment;
  risk: RiskAssessment;
  catalyst?: Catalyst;
}
