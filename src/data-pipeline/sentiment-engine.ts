import type { SentimentLabel } from "../types/market";
import { clamp } from "../utils/helpers";

const BULLISH_WORDS = ["beat", "beats", "growth", "upgrade", "raises", "strong", "surge", "approval", "breakout"];
const BEARISH_WORDS = ["miss", "misses", "downgrade", "cuts", "weak", "lawsuit", "probe", "fall", "guidance cut"];

export interface SentimentResult {
  score: number;
  label: SentimentLabel;
}

export class SentimentEngine {
  scoreText(text: string): SentimentResult {
    const normalized = text.toLowerCase();
    const bullish = BULLISH_WORDS.filter((word) => normalized.includes(word)).length;
    const bearish = BEARISH_WORDS.filter((word) => normalized.includes(word)).length;
    const score = clamp((bullish - bearish) / 4, -1, 1);
    const label: SentimentLabel = score > 0.1 ? "BULLISH" : score < -0.1 ? "BEARISH" : "NEUTRAL";
    return { score, label };
  }
}
