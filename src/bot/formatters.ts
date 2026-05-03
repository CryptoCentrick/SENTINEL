import type { JournalSummary } from "../ai-agents/journal-analyzer";
import type { BacktestReport } from "../backtesting/engine";
import type { SentinelStatus } from "../services/sentinel-service";
import type { SentinelRecommendation } from "../types/agent";
import type { Order, Position } from "../types/trade";
import { formatCurrency, formatPercent, roundTo } from "../utils/helpers";

export function helpText(): string {
  return [
    "SENTINEL command desk",
    "/status",
    "/watchlist",
    "/scan SYMBOL",
    "/risk SYMBOL ENTRY STOP TARGET [BUY|SELL]",
    "/order SYMBOL BUY|SELL QTY PRICE [STOP] [TARGET]",
    "/positions",
    "/close SYMBOL PRICE",
    "/eod",
    "/journal",
    "/backtest SYMBOL",
    "/pause [reason]",
    "/resume",
    "/web"
  ].join("\n");
}

export function formatStatus(status: SentinelStatus): string {
  return [
    "SENTINEL status",
    `Mode: ${status.mode}`,
    `Paused: ${status.paused ? `yes (${status.pauseReason})` : "no"}`,
    `Equity: ${formatCurrency(status.account.equity)}`,
    `Cash: ${formatCurrency(status.account.cash)}`,
    `Open positions: ${status.account.positions.length}`,
    `Watchlist: ${status.watchlist.join(", ")}`
  ].join("\n");
}

export function formatRecommendation(recommendation: SentinelRecommendation): string {
  const { signal, risk, regime, catalyst } = recommendation;
  const lines = [
    `SENTINEL scan: ${recommendation.symbol}`,
    `Regime: ${regime.regime} (${formatPercent(regime.confidence)})`,
    `Signal: ${signal.action} via ${signal.strategy}`,
    `Confidence: ${formatPercent(signal.confidence)}`,
    `Entry: ${formatCurrency(signal.entryPrice)} Stop: ${formatCurrency(signal.stopLoss)} Target: ${formatCurrency(signal.takeProfit)}`,
    `R:R: ${signal.riskRewardRatio}`,
    `Risk: ${risk.signalApproved ? "approved" : "rejected"} - ${risk.reason}`,
    `Size: ${risk.positionSize} shares, max loss ${formatCurrency(risk.estimatedMaxLoss)}, target win ${formatCurrency(risk.estimatedWinSize)}`,
    `Reason: ${signal.reasons.join("; ")}`
  ];
  if (catalyst) {
    lines.push(`Catalyst: ${catalyst.sentiment} (${formatPercent(catalyst.confidence)}) ${catalyst.catalyst}`);
  }
  if (risk.warnings.length > 0) {
    lines.push(`Warnings: ${risk.warnings.join("; ")}`);
  }
  return lines.join("\n");
}

export function formatOrder(order: Order): string {
  const fill = order.fillPrice ?? order.requestedPrice;
  return [
    `Order ${order.status}: ${order.side} ${order.qty} ${order.symbol}`,
    `Price: ${formatCurrency(fill)}`,
    order.reason ? `Reason: ${order.reason}` : undefined,
    order.realizedPnl !== undefined ? `Realized P&L: ${formatCurrency(order.realizedPnl)}` : undefined
  ].filter(Boolean).join("\n");
}

export function formatPositions(positions: Position[]): string {
  if (positions.length === 0) {
    return "No open paper positions.";
  }
  return positions.map((position) => (
    `${position.symbol}: ${position.qty} @ ${formatCurrency(position.avgPrice)}, mark ${formatCurrency(position.marketPrice)}, P&L ${formatCurrency(position.unrealizedPnl)}`
  )).join("\n");
}

export function formatJournal(summary: JournalSummary): string {
  return [
    "SENTINEL journal",
    `Trades: ${summary.trades}`,
    `Win rate: ${formatPercent(summary.winRate)}`,
    `Profit factor: ${summary.profitFactor}`,
    `Best strategy: ${summary.bestStrategy}`,
    `Worst strategy: ${summary.worstStrategy}`,
    `Recommendation: ${summary.retrainRecommendation}`
  ].join("\n");
}

export function formatBacktest(report: BacktestReport): string {
  const metrics = report.metrics;
  return [
    `Backtest: ${report.symbol}`,
    `Trades: ${metrics.totalTrades}`,
    `P&L: ${formatCurrency(metrics.totalPnl)}`,
    `Win rate: ${formatPercent(metrics.winRate)}`,
    `Sharpe: ${roundTo(metrics.sharpeRatio, 2)}`,
    `Profit factor: ${metrics.profitFactor}`,
    `Max drawdown: ${formatPercent(metrics.maxDrawdown)}`
  ].join("\n");
}
