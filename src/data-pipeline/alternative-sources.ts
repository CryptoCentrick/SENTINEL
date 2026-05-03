import type { Catalyst } from "../types/market";

export interface AlternativeDataSource {
  findCatalysts(symbol: string): Promise<Catalyst[]>;
}

export class NoopAlternativeDataSource implements AlternativeDataSource {
  async findCatalysts(): Promise<Catalyst[]> {
    return [];
  }
}
