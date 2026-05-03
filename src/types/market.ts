export type Timeframe = "1m" | "5m" | "1h" | "4h" | "1d";

export type MarketRegime = "BULL" | "BEAR" | "CHOP";

export type SentimentLabel = "BULLISH" | "BEARISH" | "NEUTRAL";

export interface TickData {
  symbol: string;
  timestamp: Date;
  price: number;
  volume: number;
  bid?: number;
  ask?: number;
  source?: string;
}

export interface Bar {
  symbol: string;
  timestamp: Date;
  timeframe: Timeframe;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sentiment?: number;
  newsEvents?: string[];
}

export interface Catalyst {
  symbol: string;
  catalyst: string;
  sentiment: SentimentLabel;
  confidence: number;
  timeframe: string;
  score: number;
}

export interface RegimeAssessment {
  symbol: string;
  regime: MarketRegime;
  confidence: number;
  regimeAge: number;
  reason: string;
}

export interface MarketSnapshot {
  symbol: string;
  latestPrice: number;
  bars: Bar[];
  regime?: RegimeAssessment;
}
