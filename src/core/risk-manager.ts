import type { RiskAssessment, Signal } from "../types/agent";
import type { RiskRules } from "../types/config";
import type { AccountSnapshot, Position } from "../types/trade";
import { RISK_RULES } from "../config/risk";
import { PositionSizer, type SizingStats } from "../execution/position-sizer";

export class RiskManager {
  constructor(
    private readonly positionSizer = new PositionSizer(),
    private readonly riskRules: RiskRules = RISK_RULES
  ) {}

  assess(signal: Signal, account: AccountSnapshot, positions: Position[], stats: SizingStats): RiskAssessment {
    const result = this.positionSizer.calculate({
      signal,
      account,
      positions,
      stats,
      riskRules: this.riskRules
    });

    return {
      signalApproved: result.approved,
      positionSize: result.positionSize,
      riskPerTrade: result.riskPerTrade,
      estimatedMaxLoss: result.estimatedMaxLoss,
      estimatedWinSize: result.estimatedWinSize,
      riskRewardRatio: result.riskRewardRatio,
      reason: result.reason,
      warnings: result.warnings
    };
  }
}
