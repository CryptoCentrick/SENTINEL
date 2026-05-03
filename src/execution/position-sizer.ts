import type { Signal } from "../types/agent";
import type { RiskRules } from "../types/config";
import type { AccountSnapshot, Position } from "../types/trade";
import { RISK_RULES } from "../config/risk";
import { clamp, roundTo, safeDivide } from "../utils/helpers";

export interface SizingStats {
  recentWinRate: number;
  recentAvgWin: number;
  recentAvgLoss: number;
  currentAtr: number;
  baselineAtr: number;
  correlation: number;
}

export interface PositionSizingInput {
  signal: Signal;
  account: AccountSnapshot;
  positions: Position[];
  stats: SizingStats;
  riskRules?: RiskRules;
}

export interface PositionSizingResult {
  approved: boolean;
  positionSize: number;
  riskPerTrade: number;
  estimatedMaxLoss: number;
  estimatedWinSize: number;
  riskRewardRatio: number;
  reason: string;
  warnings: string[];
}

export class PositionSizer {
  calculate(input: PositionSizingInput): PositionSizingResult {
    const riskRules = input.riskRules ?? RISK_RULES;
    const { signal, account, stats } = input;
    const warnings: string[] = [];

    if (signal.action === "HOLD") {
      return this.reject("Signal is HOLD", warnings);
    }
    if (account.drawdown >= riskRules.maxDrawdown) {
      return this.reject("Max drawdown circuit breaker is active", warnings);
    }
    if (Math.abs(account.dailyPnl) >= account.equity * riskRules.maxDailyLoss && account.dailyPnl < 0) {
      return this.reject("Max daily loss circuit breaker is active", warnings);
    }

    const riskPerShare = Math.abs(signal.entryPrice - signal.stopLoss);
    const rewardPerShare = Math.abs(signal.takeProfit - signal.entryPrice);
    if (riskPerShare <= 0 || rewardPerShare <= 0) {
      return this.reject("Invalid entry, stop, or target", warnings);
    }

    const riskBudget = account.equity * riskRules.maxRiskPerTrade;
    const volatilityRatio = clamp(safeDivide(stats.currentAtr, stats.baselineAtr, 1), 0.5, 3);
    const rawSize = riskBudget / riskPerShare / volatilityRatio;
    const kelly = this.kellyFraction(stats.recentWinRate, stats.recentAvgWin, stats.recentAvgLoss);
    let size = Math.floor(rawSize * kelly * signal.confidence);

    const currentExposure = input.positions.reduce((sum, position) => sum + position.qty * position.marketPrice, 0);
    const maxPositionValue = account.equity * riskRules.maxPositionSize;
    const maxPortfolioValue = account.equity * riskRules.maxPortfolioExposure;

    size = Math.min(size, Math.floor(maxPositionValue / signal.entryPrice));

    const remainingPortfolioRoom = maxPortfolioValue - currentExposure;
    if (remainingPortfolioRoom <= 0) {
      return this.reject("Portfolio exposure limit reached", warnings);
    }
    size = Math.min(size, Math.floor(remainingPortfolioRoom / signal.entryPrice));

    if (stats.correlation > riskRules.maxCorrelation) {
      size = Math.floor(size * 0.5);
      warnings.push("Correlation above limit, size reduced by 50%");
    }
    if (account.drawdown >= riskRules.warningDrawdown) {
      warnings.push("Drawdown warning threshold reached");
    }
    if (size < 1) {
      return this.reject("Calculated size is below one share", warnings);
    }

    const estimatedMaxLoss = roundTo(size * riskPerShare, 2);
    const estimatedWinSize = roundTo(size * rewardPerShare, 2);
    return {
      approved: true,
      positionSize: size,
      riskPerTrade: roundTo(riskBudget, 2),
      estimatedMaxLoss,
      estimatedWinSize,
      riskRewardRatio: roundTo(rewardPerShare / riskPerShare, 2),
      reason: "Within hard risk limits",
      warnings
    };
  }

  private reject(reason: string, warnings: string[]): PositionSizingResult {
    return {
      approved: false,
      positionSize: 0,
      riskPerTrade: 0,
      estimatedMaxLoss: 0,
      estimatedWinSize: 0,
      riskRewardRatio: 0,
      reason,
      warnings
    };
  }

  private kellyFraction(winRate: number, avgWin: number, avgLoss: number): number {
    if (winRate <= 0.4 || avgWin <= 0 || avgLoss <= 0) {
      return 0.25;
    }
    const lossRate = 1 - winRate;
    return clamp((winRate * avgWin - lossRate * avgLoss) / avgWin, 0.1, 0.5);
  }
}
