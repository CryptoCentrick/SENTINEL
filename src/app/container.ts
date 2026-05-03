import { PaperBroker } from "../core/broker";
import { DemoMarketDataProvider } from "../core/market-data";
import { InMemoryStateManager } from "../core/state-manager";
import { SentinelService } from "../services/sentinel-service";
import type { EnvConfig } from "../config/env";

export interface SentinelContainer {
  service: SentinelService;
  state: InMemoryStateManager;
  broker: PaperBroker;
}

export async function createSentinelContainer(config: EnvConfig): Promise<SentinelContainer> {
  const broker = new PaperBroker(config.accountEquity);
  const marketData = new DemoMarketDataProvider();
  const state = new InMemoryStateManager();
  const service = new SentinelService(broker, marketData, state, config.watchlist, config.accountEquity);
  await service.initialize();
  return { service, state, broker };
}
