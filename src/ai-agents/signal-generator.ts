import type { SentinelRecommendation, Signal } from "../types/agent";
import type { Bar, Catalyst, RegimeAssessment } from "../types/market";
import { CompositeStrategy } from "../strategies/composite";
import { RegimeDetector } from "./regime-detector";

export interface GeneratedSignal {
  regime: RegimeAssessment;
  signal: Signal;
}

export class SignalGenerator {
  constructor(
    private readonly regimeDetector = new RegimeDetector(),
    private readonly strategy = new CompositeStrategy()
  ) {}

  generate(symbol: string, bars: Bar[], catalyst?: Catalyst): GeneratedSignal {
    const regime = this.regimeDetector.detect(symbol, bars);
    const signal = this.strategy.evaluate({ bars, regime: regime.regime, catalyst });
    return { regime, signal };
  }

  attachRisk(recommendation: Omit<SentinelRecommendation, "risk">, risk: SentinelRecommendation["risk"]): SentinelRecommendation {
    return { ...recommendation, risk };
  }
}
