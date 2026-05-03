import type { BrokerApi } from "../core/broker";
import type { InMemoryStateManager } from "../core/state-manager";
import type { SentinelRecommendation } from "../types/agent";
import type { Order, PlaceOrderRequest, Position, Trade } from "../types/trade";
import { roundTo } from "../utils/helpers";

export class OrderExecutor {
  constructor(
    private readonly broker: BrokerApi,
    private readonly state: InMemoryStateManager
  ) {}

  async executeSignal(recommendation: SentinelRecommendation): Promise<Order> {
    const { signal, risk } = recommendation;
    if (!risk.signalApproved) {
      return this.rejected(signal.symbol, "BUY", risk.reason);
    }
    if (signal.action !== "BUY") {
      return this.rejected(signal.symbol, signal.action === "SELL" ? "SELL" : "BUY", "Paper executor only opens long BUY signals");
    }
    return this.placePaperOrder({
      symbol: signal.symbol,
      side: "BUY",
      qty: risk.positionSize,
      type: "MARKET",
      price: signal.entryPrice,
      stopLoss: signal.stopLoss,
      takeProfit: signal.takeProfit,
      strategy: signal.strategy
    });
  }

  async placePaperOrder(request: PlaceOrderRequest): Promise<Order> {
    const before = await this.findPosition(request.symbol);
    const order = await this.broker.placeOrder(request);
    this.state.recordOrder(order);

    if (order.status === "FILLED" && order.side === "SELL" && before) {
      this.state.recordTrade(this.closedTradeFromOrder(order, before));
    }

    return order;
  }

  async closePosition(symbol: string, price: number): Promise<Order> {
    const before = await this.findPosition(symbol);
    const order = await this.broker.closePosition(symbol, price);
    this.state.recordOrder(order);
    if (order.status === "FILLED" && before) {
      this.state.recordTrade(this.closedTradeFromOrder(order, before));
    }
    return order;
  }

  private async findPosition(symbol: string): Promise<Position | null> {
    const positions = await this.broker.getPositions();
    return positions.find((position) => position.symbol === symbol.toUpperCase()) ?? null;
  }

  private closedTradeFromOrder(order: Order, position: Position): Trade {
    const exitPrice = order.fillPrice ?? order.requestedPrice;
    const pnl = roundTo((exitPrice - position.avgPrice) * order.qty, 2);
    const initialRisk = Math.max(0.01, Math.abs(position.avgPrice - (position.stopLoss ?? position.avgPrice * 0.98)) * order.qty);
    return {
      id: `trade-${order.id}`,
      symbol: order.symbol,
      entryTime: position.openedAt,
      exitTime: order.filledAt ?? new Date(),
      entryPrice: position.avgPrice,
      exitPrice,
      qty: order.qty,
      side: "BUY",
      entryReason: position.strategy ?? "paper_order",
      exitReason: "manual_close",
      pnl,
      pnlPercent: roundTo(pnl / (position.avgPrice * order.qty), 4),
      rMultiple: roundTo(pnl / initialRisk, 2),
      strategy: position.strategy ?? "manual",
      regime: "paper",
      durationMs: (order.filledAt ?? new Date()).getTime() - position.openedAt.getTime()
    };
  }

  private rejected(symbol: string, side: "BUY" | "SELL", reason: string): Order {
    return {
      id: `rejected-${Date.now()}`,
      symbol,
      side,
      qty: 0,
      type: "MARKET",
      requestedPrice: 0,
      status: "REJECTED",
      reason,
      createdAt: new Date()
    };
  }
}
