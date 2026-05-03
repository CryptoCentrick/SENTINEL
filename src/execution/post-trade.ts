import type { AlertTransport } from "../utils/alerts";
import type { Order } from "../types/trade";
import { formatCurrency } from "../utils/helpers";

export class PostTradeRoutine {
  constructor(private readonly alerts: AlertTransport) {}

  async onFill(order: Order): Promise<void> {
    if (order.status !== "FILLED") {
      return;
    }
    const fill = order.fillPrice ?? order.requestedPrice;
    await this.alerts.send(
      `SENTINEL fill: ${order.side} ${order.qty} ${order.symbol} @ ${formatCurrency(fill)}`
    );
  }
}
