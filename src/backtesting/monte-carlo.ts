import type { Trade } from "../types/trade";
import { calculateBacktestMetrics } from "./metrics";

export class MonteCarlo {
  shuffleTrades(trades: Trade[], initialEquity: number): number {
    const shuffled = [...trades].sort((left, right) => left.id.localeCompare(right.id));
    return calculateBacktestMetrics(shuffled, initialEquity).maxDrawdown;
  }
}
