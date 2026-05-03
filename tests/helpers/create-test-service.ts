import { createSentinelContainer } from "../../src/app/container";
import type { SentinelContainer } from "../../src/app/container";

export async function createTestService(): Promise<SentinelContainer> {
  return createSentinelContainer({
    name: "SENTINEL",
    mode: "paper",
    accountEquity: 50_000,
    watchlist: ["SPY", "AAPL", "MSFT"],
    webPort: 8787,
    allowedTelegramUserIds: []
  });
}
