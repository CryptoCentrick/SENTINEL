import { createTestService } from "../helpers/create-test-service";

describe("paper trading workflow", () => {
  it("opens, lists, closes, journals, and snapshots a paper position", async () => {
    const { service } = await createTestService();

    const buy = await service.placeOrder({
      symbol: "AAPL",
      side: "BUY",
      qty: 5,
      type: "MARKET",
      price: 100,
      stopLoss: 96,
      takeProfit: 112,
      strategy: "manual"
    });
    expect(buy.status).toBe("FILLED");
    expect(await service.positions()).toHaveLength(1);

    const sell = await service.closePosition("AAPL", 105);
    expect(sell.status).toBe("FILLED");
    expect(sell.realizedPnl).toBe(25);
    expect(await service.positions()).toHaveLength(0);

    const journal = service.journalSummary();
    expect(journal.trades).toBe(1);
    expect(journal.winRate).toBe(1);

    const eod = await service.runEod();
    expect(eod).toContain("EOD");
  });
});
