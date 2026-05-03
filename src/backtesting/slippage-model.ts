import type { OrderSide, OrderType } from "../types/trade";
import { roundTo } from "../utils/helpers";

export interface SlippageInput {
  referencePrice: number;
  averageVolume: number;
  orderSize: number;
  orderType: OrderType;
  side: OrderSide;
}

export interface SlippageEstimate {
  fillPrice: number;
  slippage: number;
}

export class SlippageModel {
  estimateFill(input: SlippageInput): SlippageEstimate {
    const spread = input.referencePrice * 0.0008;
    const participation = input.averageVolume > 0 ? input.orderSize / input.averageVolume : 0;
    const marketImpact = input.orderType === "MARKET" ? input.referencePrice * participation * 0.1 : 0;
    const signedCost = spread / 2 + marketImpact;
    const fillPrice = input.side === "BUY" ? input.referencePrice + signedCost : input.referencePrice - signedCost;
    return {
      fillPrice: roundTo(fillPrice, 4),
      slippage: roundTo(Math.abs(fillPrice - input.referencePrice), 4)
    };
  }
}
