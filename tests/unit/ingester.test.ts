import { InMemoryBarStore } from "../../src/data-pipeline/cache";
import { TickIngester } from "../../src/data-pipeline/ingester";

describe("TickIngester", () => {
  it("aggregates ticks into closed bars and rejects duplicates", () => {
    const store = new InMemoryBarStore();
    const ingester = new TickIngester(store, ["1m"], 5_000);

    const first = ingester.onTick({ symbol: "spy", timestamp: new Date("2026-01-01T10:00:01Z"), price: 100, volume: 10 });
    const duplicate = ingester.onTick({ symbol: "SPY", timestamp: new Date("2026-01-01T10:00:01Z"), price: 101, volume: 10 });
    const second = ingester.onTick({ symbol: "SPY", timestamp: new Date("2026-01-01T10:00:30Z"), price: 102, volume: 5 });
    const nextMinute = ingester.onTick({ symbol: "SPY", timestamp: new Date("2026-01-01T10:01:01Z"), price: 103, volume: 1 });

    expect(first.accepted).toBe(true);
    expect(duplicate.accepted).toBe(false);
    expect(second.closedBars).toHaveLength(0);
    expect(nextMinute.closedBars).toHaveLength(1);
    expect(nextMinute.closedBars[0]?.open).toBe(100);
    expect(nextMinute.closedBars[0]?.high).toBe(102);
    expect(nextMinute.closedBars[0]?.volume).toBe(15);
  });

  it("detects stale symbols", () => {
    const store = new InMemoryBarStore();
    const ingester = new TickIngester(store, ["1m"], 1_000);
    ingester.onTick({ symbol: "AAPL", timestamp: new Date("2026-01-01T10:00:00Z"), price: 200, volume: 1 });
    expect(ingester.checkStaleness(new Date("2026-01-01T10:00:02Z"))).toHaveLength(1);
  });
});
