import type { Trade } from "../types/trade";
import { mean, roundTo, safeDivide, standardDeviation } from "../utils/helpers";

export interface BacktestMetrics {
  totalTrades: number;
  winRate: number;
  profitFactor: number;
  sharpeRatio: number;
  sortinoRatio: number;
  maxDrawdown: number;
  recoveryFactor: number;
  avgWin: number;
  avgLoss: number;
  riskRewardRatio: number;
  expectancy: number;
  calmarRatio: number;
  totalPnl: number;
}

export function calculateBacktestMetrics(trades: Trade[], initialEquity: number): BacktestMetrics {
  if (trades.length === 0) {
    return emptyMetrics();
  }

  const wins = trades.filter((trade) => trade.pnl > 0);
  const losses = trades.filter((trade) => trade.pnl < 0);
  const totalWin = wins.reduce((sum, trade) => sum + trade.pnl, 0);
  const totalLoss = Math.abs(losses.reduce((sum, trade) => sum + trade.pnl, 0));
  const totalPnl = trades.reduce((sum, trade) => sum + trade.pnl, 0);
  const returns = trades.map((trade) => trade.pnl / initialEquity);
  const downside = returns.filter((value) => value < 0);
  const avgWin = safeDivide(totalWin, wins.length);
  const avgLoss = safeDivide(totalLoss, losses.length);
  const maxDrawdown = calculateMaxDrawdown(trades, initialEquity);
  const annualizedReturn = totalPnl / initialEquity;

  return {
    totalTrades: trades.length,
    winRate: roundTo(wins.length / trades.length, 3),
    profitFactor: roundTo(safeDivide(totalWin, totalLoss, totalWin > 0 ? Number.POSITIVE_INFINITY : 0), 2),
    sharpeRatio: roundTo(safeDivide(mean(returns), standardDeviation(returns)) * Math.sqrt(252), 2),
    sortinoRatio: roundTo(safeDivide(mean(returns), standardDeviation(downside)) * Math.sqrt(252), 2),
    maxDrawdown: roundTo(maxDrawdown, 4),
    recoveryFactor: roundTo(safeDivide(totalPnl, initialEquity * maxDrawdown), 2),
    avgWin: roundTo(avgWin, 2),
    avgLoss: roundTo(avgLoss, 2),
    riskRewardRatio: roundTo(safeDivide(avgWin, avgLoss), 2),
    expectancy: roundTo((wins.length / trades.length) * avgWin - (losses.length / trades.length) * avgLoss, 2),
    calmarRatio: roundTo(safeDivide(annualizedReturn, maxDrawdown), 2),
    totalPnl: roundTo(totalPnl, 2)
  };
}

function calculateMaxDrawdown(trades: Trade[], initialEquity: number): number {
  let equity = initialEquity;
  let peak = initialEquity;
  let maxDrawdown = 0;
  for (const trade of trades) {
    equity += trade.pnl;
    peak = Math.max(peak, equity);
    maxDrawdown = Math.max(maxDrawdown, (peak - equity) / peak);
  }
  return maxDrawdown;
}

function emptyMetrics(): BacktestMetrics {
  return {
    totalTrades: 0,
    winRate: 0,
    profitFactor: 0,
    sharpeRatio: 0,
    sortinoRatio: 0,
    maxDrawdown: 0,
    recoveryFactor: 0,
    avgWin: 0,
    avgLoss: 0,
    riskRewardRatio: 0,
    expectancy: 0,
    calmarRatio: 0,
    totalPnl: 0
  };
}
