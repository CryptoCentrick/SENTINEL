import type { Signal } from "../types/agent";
import { calculateAtr, clamp, ema, highestHigh, lowestLow, roundTo } from "../utils/helpers";
import { holdSignal, type StrategyContext, type TradingStrategy } from "./base-strategy";

export class MomentumStrategy implements TradingStrategy {
  constructor(private readonly lookback = 20) {}

  evaluate(context: StrategyContext): Signal {
    const { bars, regime } = context;
    const last = bars.at(-1);
    if (!last || bars.length < this.lookback + 5) {
      return holdSignal(last?.symbol ?? "UNKNOWN", regime, "Not enough bars for momentum");
    }

    const priorBars = bars.slice(0, -1);
    const high = highestHigh(priorBars, this.lookback);
    const low = lowestLow(priorBars, this.lookback);
    const closes = bars.map((bar) => bar.close);
    const ema20 = ema(closes, 20);
    const atr = Math.max(calculateAtr(bars), last.close * 0.005);

    if (regime === "BULL" && last.close > high && last.close > ema20) {
      const stop = roundTo(last.close - atr * 1.8, 2);
      const target = roundTo(last.close + (last.close - stop) * 2.8, 2);
      return {
        symbol: last.symbol,
        action: "BUY",
        confidence: clamp(0.64 + (last.close - high) / last.close, 0.6, 0.9),
        entryPrice: roundTo(last.close, 2),
        stopLoss: stop,
        takeProfit: target,
        riskRewardRatio: roundTo((target - last.close) / (last.close - stop), 2),
        strategy: "MOMENTUM",
        regime,
        catalystAligned: false,
        generatedAt: new Date(),
        reasons: ["Bull regime breakout above recent high", "Price above EMA20"]
      };
    }

    if (regime === "BEAR" && last.close < low && last.close < ema20) {
      const stop = roundTo(last.close + atr * 1.8, 2);
      const target = roundTo(last.close - (stop - last.close) * 2.2, 2);
      return {
        symbol: last.symbol,
        action: "SELL",
        confidence: clamp(0.6 + (low - last.close) / last.close, 0.55, 0.86),
        entryPrice: roundTo(last.close, 2),
        stopLoss: stop,
        takeProfit: target,
        riskRewardRatio: roundTo((last.close - target) / (stop - last.close), 2),
        strategy: "MOMENTUM",
        regime,
        catalystAligned: false,
        generatedAt: new Date(),
        reasons: ["Bear regime breakdown below recent low", "Price below EMA20"]
      };
    }

    return holdSignal(last.symbol, regime, "No momentum breakout");
  }
}
