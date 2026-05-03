export interface RiskRules {
  maxRiskPerTrade: number;
  maxPositionSize: number;
  maxPortfolioExposure: number;
  maxDailyLoss: number;
  maxDrawdown: number;
  warningDrawdown: number;
  maxCorrelation: number;
  maxSlippage: number;
  orderTimeoutMs: number;
  strategyWeights: {
    momentum: number;
    meanReversion: number;
    catalyst: number;
  };
}

export interface SentinelSettings {
  name: "SENTINEL";
  mode: "paper";
  accountEquity: number;
  watchlist: string[];
  webPort: number;
  allowedTelegramUserIds: string[];
}
