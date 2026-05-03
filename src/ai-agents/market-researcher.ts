import type { Catalyst } from "../types/market";
import { clamp, roundTo } from "../utils/helpers";
import { SentimentEngine } from "../data-pipeline/sentiment-engine";

export class MarketResearcher {
  constructor(private readonly sentimentEngine = new SentimentEngine()) {}

  analyzeHeadline(symbol: string, headline: string, timeframe = "1-4 days"): Catalyst {
    const sentiment = this.sentimentEngine.scoreText(headline);
    const confidence = roundTo(clamp(0.45 + Math.abs(sentiment.score) * 0.45, 0.35, 0.9), 2);
    return {
      symbol: symbol.toUpperCase(),
      catalyst: headline,
      sentiment: sentiment.label,
      confidence,
      timeframe,
      score: sentiment.score
    };
  }
}
