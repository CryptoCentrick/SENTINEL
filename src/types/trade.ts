export type OrderSide = "BUY" | "SELL";

export type OrderType = "MARKET" | "LIMIT";

export type OrderStatus = "NEW" | "FILLED" | "REJECTED" | "CANCELLED";

export interface Position {
  symbol: string;
  qty: number;
  avgPrice: number;
  marketPrice: number;
  side: "LONG";
  unrealizedPnl: number;
  stopLoss?: number;
  takeProfit?: number;
  openedAt: Date;
  strategy?: string;
}

export interface Order {
  id: string;
  symbol: string;
  side: OrderSide;
  qty: number;
  type: OrderType;
  requestedPrice: number;
  fillPrice?: number;
  status: OrderStatus;
  reason?: string;
  createdAt: Date;
  filledAt?: Date;
  stopLoss?: number;
  takeProfit?: number;
  strategy?: string;
  realizedPnl?: number;
}

export interface PlaceOrderRequest {
  symbol: string;
  side: OrderSide;
  qty: number;
  type: OrderType;
  price: number;
  stopLoss?: number;
  takeProfit?: number;
  strategy?: string;
}

export interface Trade {
  id: string;
  symbol: string;
  entryTime: Date;
  exitTime: Date | null;
  entryPrice: number;
  exitPrice: number | null;
  qty: number;
  side: OrderSide;
  entryReason: string;
  exitReason: string | null;
  pnl: number;
  pnlPercent: number;
  rMultiple: number;
  strategy: string;
  regime: string;
  durationMs: number;
}

export interface AccountInfo {
  equity: number;
  cash: number;
  buyingPower: number;
  positions: Position[];
}

export interface AccountSnapshot {
  equity: number;
  cash: number;
  buyingPower: number;
  positions: Position[];
  dailyPnl: number;
  drawdown: number;
}
