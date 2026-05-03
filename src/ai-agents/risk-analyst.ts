import type { RiskAssessment, Signal } from "../types/agent";
import type { AccountSnapshot, Position } from "../types/trade";
import { RiskManager } from "../core/risk-manager";
import type { SizingStats } from "../execution/position-sizer";

export class RiskAnalyst {
  constructor(private readonly riskManager = new RiskManager()) {}

  review(signal: Signal, account: AccountSnapshot, positions: Position[], stats: SizingStats): RiskAssessment {
    return this.riskManager.assess(signal, account, positions, stats);
  }
}
