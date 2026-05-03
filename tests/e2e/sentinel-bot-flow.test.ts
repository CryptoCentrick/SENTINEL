import { SentinelBotController } from "../../src/bot/sentinel-bot-controller";
import { createTestService } from "../helpers/create-test-service";

describe("SENTINEL Telegram command controller", () => {
  it("handles the main Telegram workflows", async () => {
    const { service } = await createTestService();
    const controller = new SentinelBotController(service);

    await expect(controller.handleText("/start")).resolves.toContain("SENTINEL online");
    await expect(controller.handleText("/help")).resolves.toContain("/scan SYMBOL");
    await expect(controller.handleText("/status")).resolves.toContain("SENTINEL status");
    await expect(controller.handleText("/watchlist")).resolves.toContain("SPY");
    await expect(controller.handleText("/scan SPY")).resolves.toContain("SENTINEL scan: SPY");
    await expect(controller.handleText("/risk SPY 100 96 112")).resolves.toContain("Risk:");
    await expect(controller.handleText("/order SPY BUY 2 100 96 112")).resolves.toContain("Order FILLED");
    await expect(controller.handleText("/positions")).resolves.toContain("SPY");
    await expect(controller.handleText("/close SPY 104")).resolves.toContain("Order FILLED");
    await expect(controller.handleText("/journal")).resolves.toContain("Trades: 1");
    await expect(controller.handleText("/eod")).resolves.toContain("EOD");
    await expect(controller.handleText("/backtest SPY")).resolves.toContain("Backtest: SPY");
    await expect(controller.handleText("/pause testing")).resolves.toContain("paused");
    await expect(controller.handleText("/order AAPL BUY 1 100")).resolves.toContain("REJECTED");
    await expect(controller.handleText("/resume")).resolves.toContain("resumed");
    await expect(controller.handleText("/web")).resolves.toContain("/health");
  });

  it("enforces Telegram allow-list when configured", async () => {
    const { service } = await createTestService();
    const controller = new SentinelBotController(service, ["123"]);
    await expect(controller.handleText("/status", "999")).resolves.toContain("access denied");
    await expect(controller.handleText("/status", "123")).resolves.toContain("SENTINEL status");
  });
});
