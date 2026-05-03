import { RegimeDetector } from "../../src/ai-agents/regime-detector";
import { SignalGenerator } from "../../src/ai-agents/signal-generator";
import { createDemoBars } from "../../src/core/market-data";

describe("regime and signal generation", () => {
  it("detects bullish demo regime", () => {
    const bars = createDemoBars("SPY", 120, "up");
    const result = new RegimeDetector().detect("SPY", bars);
    expect(result.regime).toBe("BULL");
    expect(result.confidence).toBeGreaterThan(0.5);
  });

  it("returns a well-formed signal", () => {
    const bars = createDemoBars("SPY", 120, "up");
    const { signal } = new SignalGenerator().generate("SPY", bars);
    expect(signal.symbol).toBe("SPY");
    expect(["BUY", "SELL", "HOLD"]).toContain(signal.action);
    expect(signal.confidence).toBeGreaterThan(0);
  });
});
