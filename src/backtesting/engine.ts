import type { Signal } from "../types/agent";
import type { Bar } from "../types/market";
import type { Trade } from "../types/trade";
import { SignalGenerator } from "../ai-agents/signal-generator";
import { RiskManager } from "../core/risk-manager";
import { calculateAtr, roundTo } from "../utils/helpers";
import { calculateBacktestMetrics, type BacktestMetrics } from "./metrics";
import { SlippageModel } from "./slippage-model";

export interface BacktestOptions {
  symbol: string;
  bars: Bar[];
  initialEquity: number;
  maxHoldBars?: number;
}

export interface BacktestReport {
  symbol: string;
  trades: Trade[];
  metrics: BacktestMetrics;
}

interface OpenBacktestPosition {
  signal: Signal;
  qty: number;
  entryIndex: number;
  entryPrice: number;
}

export class BacktestEngine {
  constructor(
    private readonly signalGenerator = new SignalGenerator(),
    private readonly riskManager = new RiskManager(),
    private readonly slippageModel = new SlippageModel()
  ) {}

  run(options: BacktestOptions): BacktestReport {
    const maxHoldBars = options.maxHoldBars ?? 40;
    const trades: Trade[] = [];
    let equity = options.initialEquity;
    let open: OpenBacktestPosition | null = null;

    for (let index = 60; index < options.bars.length; index += 1) {
      const current = options.bars[index];
      if (!current) {
        continue;
      }

      if (open) {
        const exit = this.exitIfNeeded(open, current, index, maxHoldBars);
        if (exit) {
          const trade = this.toTrade(open, exit.price, exit.reason, current, index);
          trades.push(trade);
          equity += trade.pnl;
          open = null;
        }
      }

      if (open) {
        continue;
      }

      const history = options.bars.slice(0, index + 1);
      const generated = this.signalGenerator.generate(options.symbol, history);
      if (generated.signal.action !== "BUY") {
        continue;
      }

      const atr = Math.max(calculateAtr(history), generated.signal.entryPrice * 0.006);
      const risk = this.riskManager.assess(
        generated.signal,
        {
          equity,
          cash: equity,
          buyingPower: equity,
          positions: [],
          dailyPnl: equity - options.initialEquity,
          drawdown: Math.max(0, (options.initialEquity - equity) / options.initialEquity)
        },
        [],
        {
          recentWinRate: 0.52,
          recentAvgWin: 1.8,
          recentAvgLoss: 1,
          currentAtr: atr,
          baselineAtr: atr,
          correlation: 0
        }
      );

      if (!risk.signalApproved) {
        continue;
      }

      const fill = this.slippageModel.estimateFill({
        referencePrice: generated.signal.entryPrice,
        averageVolume: current.volume,
        orderSize: risk.positionSize,
        orderType: "MARKET",
        side: "BUY"
      });
      open = {
        signal: generated.signal,
        qty: risk.positionSize,
        entryIndex: index,
        entryPrice: fill.fillPrice
      };
    }

    const last = options.bars.at(-1);
    if (open && last) {
      trades.push(this.toTrade(open, last.close, "final_bar_exit", last, options.bars.length - 1));
    }

    return {
      symbol: options.symbol.toUpperCase(),
      trades,
      metrics: calculateBacktestMetrics(trades, options.initialEquity)
    };
  }

  private exitIfNeeded(
    position: OpenBacktestPosition,
    bar: Bar,
    index: number,
    maxHoldBars: number
  ): { price: number; reason: string } | null {
    if (bar.low <= position.signal.stopLoss) {
      return { price: position.signal.stopLoss, reason: "stop_loss" };
    }
    if (bar.high >= position.signal.takeProfit) {
      return { price: position.signal.takeProfit, reason: "take_profit" };
    }
    if (index - position.entryIndex >= maxHoldBars) {
      return { price: bar.close, reason: "time_exit" };
    }
    return null;
  }

  private toTrade(
    position: OpenBacktestPosition,
    exitPrice: number,
    exitReason: string,
    bar: Bar,
    exitIndex: number
  ): Trade {
    const pnl = roundTo((exitPrice - position.entryPrice) * position.qty, 2);
    const initialRisk = Math.max(0.01, Math.abs(position.entryPrice - position.signal.stopLoss) * position.qty);
    return {
      id: `bt-${position.signal.symbol}-${position.entryIndex}-${exitIndex}`,
      symbol: position.signal.symbol,
      entryTime: position.signal.generatedAt,
      exitTime: bar.timestamp,
      entryPrice: position.entryPrice,
      exitPrice,
      qty: position.qty,
      side: "BUY",
      entryReason: position.signal.reasons.join("; "),
      exitReason,
      pnl,
      pnlPercent: roundTo(pnl / (position.entryPrice * position.qty), 4),
      rMultiple: roundTo(pnl / initialRisk, 2),
      strategy: position.signal.strategy,
      regime: position.signal.regime,
      durationMs: (exitIndex - position.entryIndex) * 60 * 60_000
    };
  }
}
