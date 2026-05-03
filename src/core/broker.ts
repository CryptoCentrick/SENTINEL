import type { AccountInfo, Order, PlaceOrderRequest, Position } from "../types/trade";
import { roundTo } from "../utils/helpers";

export interface BrokerApi {
  connect(): Promise<void>;
  getAccountInfo(): Promise<AccountInfo>;
  placeOrder(request: PlaceOrderRequest): Promise<Order>;
  cancelOrder(orderId: string): Promise<void>;
  getPositions(): Promise<Position[]>;
  closePosition(symbol: string, price: number): Promise<Order>;
  updateMarketPrice(symbol: string, price: number): void;
}

export class PaperBroker implements BrokerApi {
  private connected = false;
  private cash: number;
  private orderSequence = 1;
  private readonly orders = new Map<string, Order>();
  private readonly positions = new Map<string, Position>();

  constructor(initialEquity: number) {
    this.cash = initialEquity;
  }

  async connect(): Promise<void> {
    this.connected = true;
  }

  async getAccountInfo(): Promise<AccountInfo> {
    this.ensureConnected();
    const positions = await this.getPositions();
    const marketValue = positions.reduce((sum, position) => sum + position.qty * position.marketPrice, 0);
    const equity = roundTo(this.cash + marketValue, 2);
    return {
      equity,
      cash: roundTo(this.cash, 2),
      buyingPower: roundTo(this.cash, 2),
      positions
    };
  }

  async placeOrder(request: PlaceOrderRequest): Promise<Order> {
    this.ensureConnected();
    const symbol = request.symbol.toUpperCase();
    const order = this.newOrder({ ...request, symbol });

    if (request.qty <= 0 || !Number.isFinite(request.qty)) {
      return this.reject(order, "Quantity must be positive");
    }
    if (request.price <= 0 || !Number.isFinite(request.price)) {
      return this.reject(order, "Price must be positive");
    }

    if (request.side === "BUY") {
      const cost = request.qty * request.price;
      if (cost > this.cash) {
        return this.reject(order, "Insufficient paper buying power");
      }
      this.cash -= cost;
      this.mergeLongPosition(order);
      return this.fill(order);
    }

    const existing = this.positions.get(symbol);
    if (!existing || existing.qty < request.qty) {
      return this.reject(order, "Paper broker only sells existing long positions");
    }
    order.realizedPnl = roundTo((request.price - existing.avgPrice) * request.qty, 2);
    this.cash += request.qty * request.price;
    if (existing.qty === request.qty) {
      this.positions.delete(symbol);
    } else {
      existing.qty = roundTo(existing.qty - request.qty, 6);
      existing.marketPrice = request.price;
      existing.unrealizedPnl = roundTo((request.price - existing.avgPrice) * existing.qty, 2);
    }
    return this.fill(order);
  }

  async cancelOrder(orderId: string): Promise<void> {
    const order = this.orders.get(orderId);
    if (order && order.status === "NEW") {
      order.status = "CANCELLED";
    }
  }

  async getPositions(): Promise<Position[]> {
    return [...this.positions.values()].map((position) => ({ ...position }));
  }

  async closePosition(symbol: string, price: number): Promise<Order> {
    const normalized = symbol.toUpperCase();
    const position = this.positions.get(normalized);
    if (!position) {
      return this.reject(this.newOrder({ symbol: normalized, side: "SELL", qty: 0, type: "MARKET", price }), "No open position");
    }
    return this.placeOrder({
      symbol: normalized,
      side: "SELL",
      qty: position.qty,
      type: "MARKET",
      price,
      strategy: position.strategy
    });
  }

  updateMarketPrice(symbol: string, price: number): void {
    const position = this.positions.get(symbol.toUpperCase());
    if (!position) {
      return;
    }
    position.marketPrice = price;
    position.unrealizedPnl = roundTo((price - position.avgPrice) * position.qty, 2);
  }

  private mergeLongPosition(order: Order): void {
    const existing = this.positions.get(order.symbol);
    const fillPrice = order.requestedPrice;
    if (!existing) {
      this.positions.set(order.symbol, {
        symbol: order.symbol,
        qty: order.qty,
        avgPrice: fillPrice,
        marketPrice: fillPrice,
        side: "LONG",
        unrealizedPnl: 0,
        stopLoss: order.stopLoss,
        takeProfit: order.takeProfit,
        openedAt: new Date(),
        strategy: order.strategy
      });
      return;
    }
    const totalQty = existing.qty + order.qty;
    existing.avgPrice = roundTo((existing.avgPrice * existing.qty + fillPrice * order.qty) / totalQty, 4);
    existing.qty = roundTo(totalQty, 6);
    existing.marketPrice = fillPrice;
    existing.unrealizedPnl = roundTo((fillPrice - existing.avgPrice) * existing.qty, 2);
    existing.stopLoss = order.stopLoss ?? existing.stopLoss;
    existing.takeProfit = order.takeProfit ?? existing.takeProfit;
  }

  private fill(order: Order): Order {
    order.status = "FILLED";
    order.fillPrice = order.requestedPrice;
    order.filledAt = new Date();
    this.orders.set(order.id, order);
    return order;
  }

  private reject(order: Order, reason: string): Order {
    order.status = "REJECTED";
    order.reason = reason;
    this.orders.set(order.id, order);
    return order;
  }

  private newOrder(request: PlaceOrderRequest): Order {
    return {
      id: `paper-${this.orderSequence++}`,
      symbol: request.symbol.toUpperCase(),
      side: request.side,
      qty: request.qty,
      type: request.type,
      requestedPrice: request.price,
      status: "NEW",
      createdAt: new Date(),
      stopLoss: request.stopLoss,
      takeProfit: request.takeProfit,
      strategy: request.strategy
    };
  }

  private ensureConnected(): void {
    if (!this.connected) {
      throw new Error("Paper broker is not connected");
    }
  }
}
