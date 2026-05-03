import { JournalAnalyzer } from "../ai-agents/journal-analyzer";
import { MarketResearcher } from "../ai-agents/market-researcher";
import { RiskAnalyst } from "../ai-agents/risk-analyst";
import { SignalGenerator } from "../ai-agents/signal-generator";
import { BacktestEngine } from "../backtesting/engine";
import type { BrokerApi } from "../core/broker";
import type { MarketDataProvider } from "../core/market-data";
import type { InMemoryStateManager } from "../core/state-manager";
import { EndOfDayRoutine } from "../execution/end-of-day";
import { OrderExecutor } from "../execution/order-executor";
import type { SentinelRecommendation, Signal } from "../types/agent";
import type { Catalyst } from "../types/market";
import type { AccountSnapshot, Order, PlaceOrderRequest, Position } from "../types/trade";
import { calculateAtr, roundTo } from "../utils/helpers";

export interface SentinelStatus {
  mode: "paper";
  paused: boolean;
  pauseReason: string | null;
  account: AccountSnapshot;
  watchlist: string[];
}

export class SentinelService {
  private readonly researcher = new MarketResearcher();
  private readonly signalGenerator = new SignalGenerator();
  private readonly riskAnalyst = new RiskAnalyst();
  private readonly journalAnalyzer = new JournalAnalyzer();
  private readonly backtester = new BacktestEngine();
  private readonly executor: OrderExecutor;
  private readonly eod: EndOfDayRoutine;

  constructor(
    private readonly broker: BrokerApi,
    private readonly marketData: MarketDataProvider,
    private readonly state: InMemoryStateManager,
    private readonly watchlist: string[],
    private readonly startingEquity: number
  ) {
    this.executor = new OrderExecutor(broker, state);
    this.eod = new EndOfDayRoutine(broker, state, startingEquity);
  }

  async initialize(): Promise<void> {
    await this.broker.connect();
  }

  async status(): Promise<SentinelStatus> {
    const account = await this.accountSnapshot();
    return {
      mode: "paper",
      paused: this.state.isPaused(),
      pauseReason: this.state.getPauseReason(),
      account,
      watchlist: [...this.watchlist]
    };
  }

  async scan(symbol: string, headline?: string): Promise<SentinelRecommendation> {
    const normalized = symbol.toUpperCase();
    const bars = await this.marketData.getRecentBars(normalized, "1h", 120);
    const catalyst = headline ? this.researcher.analyzeHeadline(normalized, headline) : undefined;
    const generated = this.signalGenerator.generate(normalized, bars, catalyst);
    const account = await this.accountSnapshot();
    const positions = await this.broker.getPositions();
    const atr = Math.max(calculateAtr(bars), generated.signal.entryPrice * 0.006 || 1);
    const risk = this.riskAnalyst.review(generated.signal, account, positions, {
      recentWinRate: 0.52,
      recentAvgWin: 1.8,
      recentAvgLoss: 1,
      currentAtr: atr,
      baselineAtr: atr,
      correlation: this.estimateCorrelation(normalized, positions)
    });
    if (this.state.isPaused()) {
      risk.signalApproved = false;
      risk.reason = `Trading paused: ${this.state.getPauseReason()}`;
    }
    return { symbol: normalized, signal: generated.signal, regime: generated.regime, risk, catalyst };
  }

  async calculateManualRisk(symbol: string, entry: number, stop: number, target: number, action: "BUY" | "SELL" = "BUY"): Promise<SentinelRecommendation> {
    const bars = await this.marketData.getRecentBars(symbol, "1h", 80);
    const generated = this.signalGenerator.generate(symbol, bars);
    const signal: Signal = {
      ...generated.signal,
      symbol: symbol.toUpperCase(),
      action,
      entryPrice: entry,
      stopLoss: stop,
      takeProfit: target,
      riskRewardRatio: roundTo(Math.abs(target - entry) / Math.abs(entry - stop), 2),
      reasons: ["Manual risk calculation"]
    };
    const account = await this.accountSnapshot();
    const positions = await this.broker.getPositions();
    const atr = Math.max(calculateAtr(bars), entry * 0.006);
    const risk = this.riskAnalyst.review(signal, account, positions, {
      recentWinRate: 0.52,
      recentAvgWin: 1.8,
      recentAvgLoss: 1,
      currentAtr: atr,
      baselineAtr: atr,
      correlation: this.estimateCorrelation(symbol, positions)
    });
    return { symbol: symbol.toUpperCase(), signal, regime: generated.regime, risk };
  }

  async placeOrder(request: PlaceOrderRequest): Promise<Order> {
    if (this.state.isPaused()) {
      return {
        id: `paused-${Date.now()}`,
        symbol: request.symbol.toUpperCase(),
        side: request.side,
        qty: request.qty,
        type: request.type,
        requestedPrice: request.price,
        status: "REJECTED",
        reason: `Trading paused: ${this.state.getPauseReason()}`,
        createdAt: new Date()
      };
    }
    return this.executor.placePaperOrder({ ...request, symbol: request.symbol.toUpperCase() });
  }

  async executeScan(symbol: string): Promise<Order> {
    const recommendation = await this.scan(symbol);
    return this.executor.executeSignal(recommendation);
  }

  async closePosition(symbol: string, price: number): Promise<Order> {
    return this.executor.closePosition(symbol.toUpperCase(), price);
  }

  async positions(): Promise<Position[]> {
    return this.broker.getPositions();
  }

  async runEod(): Promise<string> {
    const report = await this.eod.run();
    return report.message;
  }

  journalSummary(): ReturnType<JournalAnalyzer["summarize"]> {
    return this.journalAnalyzer.summarize(this.state.getTrades());
  }

  async backtest(symbol: string): Promise<ReturnType<BacktestEngine["run"]>> {
    const bars = await this.marketData.getHistoricalBars(symbol.toUpperCase(), new Date("2020-01-01"), new Date(), "1h");
    return this.backtester.run({ symbol: symbol.toUpperCase(), bars, initialEquity: this.startingEquity });
  }

  pause(reason: string): void {
    this.state.pause(reason || "manual pause");
  }

  resume(): void {
    this.state.resume();
  }

  private async accountSnapshot(): Promise<AccountSnapshot> {
    const account = await this.broker.getAccountInfo();
    return {
      equity: account.equity,
      cash: account.cash,
      buyingPower: account.buyingPower,
      positions: account.positions,
      dailyPnl: account.equity - this.startingEquity,
      drawdown: Math.max(0, (this.startingEquity - account.equity) / this.startingEquity)
    };
  }

  private estimateCorrelation(symbol: string, positions: Position[]): number {
    if (positions.length === 0) {
      return 0;
    }
    return positions.some((position) => position.symbol[0] === symbol.toUpperCase()[0]) ? 0.72 : 0.25;
  }
}
