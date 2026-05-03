import type { Signal } from "../types/agent";
import { calculateAtr, clamp, roundTo } from "../utils/helpers";
import { holdSignal, type StrategyContext, type TradingStrategy } from "./base-strategy";

export class CatalystPlayStrategy implements TradingStrategy {
  evaluate(context: StrategyContext): Signal {
    const { bars, regime, catalyst } = context;
    const last = bars.at(-1);
    if (!last || !catalyst || catalyst.sentiment === "NEUTRAL" || catalyst.confidence < 0.55) {
      return holdSignal(last?.symbol ?? catalyst?.symbol ?? "UNKNOWN", regime, "No high-impact catalyst");
    }

    const atr = Math.max(calculateAtr(bars), last.close * 0.007);
    if (catalyst.sentiment === "BULLISH") {
      const stop = roundTo(last.close - atr * 1.6, 2);
      const target = roundTo(last.close + (last.close - stop) * 2.5, 2);
      return {
        symbol: last.symbol,
        action: "BUY",
        confidence: clamp(0.58 + catalyst.confidence * 0.25, 0.58, 0.9),
        entryPrice: roundTo(last.close, 2),
        stopLoss: stop,
        takeProfit: target,
        riskRewardRatio: roundTo((target - last.close) / (last.close - stop), 2),
        strategy: "CATALYST",
        regime,
        catalystAligned: true,
        generatedAt: new Date(),
        reasons: [`Bullish catalyst: ${catalyst.catalyst}`]
      };
    }

    const stop = roundTo(last.close + atr * 1.6, 2);
    const target = roundTo(last.close - (stop - last.close) * 2, 2);
    return {
      symbol: last.symbol,
      action: "SELL",
      confidence: clamp(0.55 + catalyst.confidence * 0.22, 0.55, 0.86),
      entryPrice: roundTo(last.close, 2),
      stopLoss: stop,
      takeProfit: target,
      riskRewardRatio: roundTo((last.close - target) / (stop - last.close), 2),
      strategy: "CATALYST",
      regime,
      catalystAligned: true,
      generatedAt: new Date(),
      reasons: [`Bearish catalyst: ${catalyst.catalyst}`]
    };
  }
}
