import type { RiskRules } from "../types/config";

export const RISK_RULES: RiskRules = {
  maxRiskPerTrade: 0.02,
  maxPositionSize: 0.05,
  maxPortfolioExposure: 0.2,
  maxDailyLoss: 0.05,
  maxDrawdown: 0.2,
  warningDrawdown: 0.15,
  maxCorrelation: 0.7,
  maxSlippage: 0.002,
  orderTimeoutMs: 5 * 60 * 1000,
  strategyWeights: {
    momentum: 0.4,
    meanReversion: 0.35,
    catalyst: 0.25
  }
};

export const DEFAULT_ACCOUNT_EQUITY = 50_000;
