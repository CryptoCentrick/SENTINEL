import type { Signal } from "../types/agent";
import type { RiskRules } from "../types/config";
import { RISK_RULES } from "../config/risk";
import { clamp } from "../utils/helpers";
import { CatalystPlayStrategy } from "./catalyst-play";
import { holdSignal, type StrategyContext, type TradingStrategy } from "./base-strategy";
import { MeanReversionStrategy } from "./mean-reversion";
import { MomentumStrategy } from "./momentum";

export class CompositeStrategy implements TradingStrategy {
  private readonly momentum = new MomentumStrategy();
  private readonly meanReversion = new MeanReversionStrategy();
  private readonly catalyst = new CatalystPlayStrategy();

  constructor(private readonly riskRules: RiskRules = RISK_RULES) {}

  evaluate(context: StrategyContext): Signal {
    const candidates = [
      this.weight(this.momentum.evaluate(context), this.riskRules.strategyWeights.momentum),
      this.weight(this.meanReversion.evaluate(context), this.riskRules.strategyWeights.meanReversion),
      this.weight(this.catalyst.evaluate(context), this.riskRules.strategyWeights.catalyst)
    ].filter((signal) => signal.action !== "HOLD");

    const last = context.bars.at(-1);
    if (!last || candidates.length === 0) {
      return holdSignal(last?.symbol ?? "UNKNOWN", context.regime, "No strategy produced an actionable signal");
    }

    candidates.sort((left, right) => right.confidence * right.riskRewardRatio - left.confidence * left.riskRewardRatio);
    const winner = candidates[0];
    if (!winner) {
      return holdSignal(last.symbol, context.regime, "No strategy survived scoring");
    }

    return {
      ...winner,
      strategy: "COMPOSITE",
      reasons: [`Composite selected ${winner.strategy}`, ...winner.reasons]
    };
  }

  private weight(signal: Signal, weight: number): Signal {
    if (signal.action === "HOLD") {
      return signal;
    }
    return {
      ...signal,
      confidence: clamp(signal.confidence * (0.75 + weight), 0.5, 0.95)
    };
  }
}
