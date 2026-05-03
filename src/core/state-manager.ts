import type { Order, Trade } from "../types/trade";

export interface DailySnapshot {
  date: Date;
  equity: number;
  cash: number;
  dailyPnl: number;
  drawdown: number;
  openPositions: number;
}

export class InMemoryStateManager {
  private readonly orders: Order[] = [];
  private readonly trades: Trade[] = [];
  private readonly snapshots: DailySnapshot[] = [];
  private pausedReason: string | null = null;

  recordOrder(order: Order): void {
    this.orders.push(order);
  }

  recordTrade(trade: Trade): void {
    this.trades.push(trade);
  }

  recordSnapshot(snapshot: DailySnapshot): void {
    this.snapshots.push(snapshot);
  }

  getOrders(): Order[] {
    return [...this.orders];
  }

  getTrades(): Trade[] {
    return [...this.trades];
  }

  getSnapshots(): DailySnapshot[] {
    return [...this.snapshots];
  }

  pause(reason: string): void {
    this.pausedReason = reason;
  }

  resume(): void {
    this.pausedReason = null;
  }

  isPaused(): boolean {
    return this.pausedReason !== null;
  }

  getPauseReason(): string | null {
    return this.pausedReason;
  }
}
