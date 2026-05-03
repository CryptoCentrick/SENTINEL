import type { Trade } from "../types/trade";
import { clamp } from "../utils/helpers";

export class RewardModel {
  scoreTrade(trade: Trade): number {
    const profitReward = clamp(trade.rMultiple / 3, -1, 1);
    const disciplinePenalty = trade.exitReason === "stop_loss" && trade.durationMs > 2 * 24 * 60 * 60_000 ? 0.15 : 0;
    return clamp(profitReward - disciplinePenalty, -1, 1);
  }
}
