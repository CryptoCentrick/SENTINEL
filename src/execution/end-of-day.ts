import type { BrokerApi } from "../core/broker";
import type { InMemoryStateManager } from "../core/state-manager";
import { formatCurrency, formatPercent, roundTo } from "../utils/helpers";

export interface EndOfDayReport {
  message: string;
  equity: number;
  cash: number;
  openPositions: number;
  closedTrades: number;
}

export class EndOfDayRoutine {
  constructor(
    private readonly broker: BrokerApi,
    private readonly state: InMemoryStateManager,
    private readonly startingEquity: number
  ) {}

  async run(): Promise<EndOfDayReport> {
    const account = await this.broker.getAccountInfo();
    const dailyPnl = roundTo(account.equity - this.startingEquity, 2);
    const drawdown = Math.max(0, (this.startingEquity - account.equity) / this.startingEquity);
    this.state.recordSnapshot({
      date: new Date(),
      equity: account.equity,
      cash: account.cash,
      dailyPnl,
      drawdown,
      openPositions: account.positions.length
    });

    return {
      equity: account.equity,
      cash: account.cash,
      openPositions: account.positions.length,
      closedTrades: this.state.getTrades().length,
      message: `EOD: equity ${formatCurrency(account.equity)}, P&L ${formatCurrency(dailyPnl)} (${formatPercent(dailyPnl / this.startingEquity)}), open positions ${account.positions.length}`
    };
  }
}
