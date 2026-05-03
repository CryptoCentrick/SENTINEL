import type { Bar, MarketRegime, RegimeAssessment } from "../types/market";
import { clamp, ema, roundTo } from "../utils/helpers";

export class RegimeDetector {
  detect(symbol: string, bars: Bar[]): RegimeAssessment {
    const normalized = symbol.toUpperCase();
    if (bars.length < 55) {
      return {
        symbol: normalized,
        regime: "CHOP",
        confidence: 0.5,
        regimeAge: bars.length,
        reason: "Need at least 55 bars for EMA20/EMA50 regime confidence"
      };
    }

    const regime = this.classify(bars);
    const age = this.regimeAge(bars, regime);
    const confidence = clamp(0.52 + Math.min(age, 40) / 100, 0.52, 0.92);
    const closes = bars.map((bar) => bar.close);
    const ema20 = ema(closes, 20);
    const ema50 = ema(closes, 50);
    const lastClose = closes.at(-1) ?? 0;
    return {
      symbol: normalized,
      regime,
      confidence: roundTo(confidence, 2),
      regimeAge: age,
      reason: `EMA20 ${roundTo(ema20, 2)}, EMA50 ${roundTo(ema50, 2)}, close ${roundTo(lastClose, 2)}`
    };
  }

  private classify(bars: Bar[]): MarketRegime {
    const closes = bars.map((bar) => bar.close);
    const ema20 = ema(closes, 20);
    const ema50 = ema(closes, 50);
    const lastClose = closes.at(-1) ?? 0;
    const priorClose = closes.at(-10) ?? closes[0] ?? lastClose;
    const momentum = lastClose - priorClose;

    if (ema20 > ema50 && lastClose > ema20 && momentum > 0) {
      return "BULL";
    }
    if (ema20 < ema50 && lastClose < ema20 && momentum < 0) {
      return "BEAR";
    }
    return "CHOP";
  }

  private regimeAge(bars: Bar[], current: MarketRegime): number {
    let age = 0;
    for (let end = bars.length; end >= 55; end -= 1) {
      if (this.classify(bars.slice(0, end)) !== current) {
        break;
      }
      age += 1;
    }
    return age;
  }
}
