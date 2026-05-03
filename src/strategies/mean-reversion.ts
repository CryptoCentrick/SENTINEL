import type { Signal } from "../types/agent";
import { calculateAtr, calculateRsi, clamp, roundTo } from "../utils/helpers";
import { holdSignal, type StrategyContext, type TradingStrategy } from "./base-strategy";

export class MeanReversionStrategy implements TradingStrategy {
  evaluate(context: StrategyContext): Signal {
    const { bars, regime } = context;
    const last = bars.at(-1);
    if (!last || bars.length < 20) {
      return holdSignal(last?.symbol ?? "UNKNOWN", regime, "Not enough bars for mean reversion");
    }

    const rsi = calculateRsi(bars);
    const atr = Math.max(calculateAtr(bars), last.close * 0.006);

    if (rsi <= 32 && regime !== "BEAR") {
      const stop = roundTo(last.close - atr * 1.5, 2);
      const target = roundTo(last.close + (last.close - stop) * 2.1, 2);
      return {
        symbol: last.symbol,
        action: "BUY",
        confidence: clamp(0.62 + (32 - rsi) / 100, 0.58, 0.88),
        entryPrice: roundTo(last.close, 2),
        stopLoss: stop,
        takeProfit: target,
        riskRewardRatio: roundTo((target - last.close) / (last.close - stop), 2),
        strategy: "MEAN_REVERSION",
        regime,
        catalystAligned: false,
        generatedAt: new Date(),
        reasons: [`RSI oversold at ${roundTo(rsi, 1)}`, "Mean reversion allowed outside bear trend"]
      };
    }

    if (rsi >= 68 && regime !== "BULL") {
      const stop = roundTo(last.close + atr * 1.5, 2);
      const target = roundTo(last.close - (stop - last.close) * 1.8, 2);
      return {
        symbol: last.symbol,
        action: "SELL",
        confidence: clamp(0.58 + (rsi - 68) / 100, 0.55, 0.84),
        entryPrice: roundTo(last.close, 2),
        stopLoss: stop,
        takeProfit: target,
        riskRewardRatio: roundTo((last.close - target) / (stop - last.close), 2),
        strategy: "MEAN_REVERSION",
        regime,
        catalystAligned: false,
        generatedAt: new Date(),
        reasons: [`RSI overbought at ${roundTo(rsi, 1)}`, "Fade only when bull trend is absent"]
      };
    }

    return holdSignal(last.symbol, regime, "No mean-reversion extreme");
  }
}
