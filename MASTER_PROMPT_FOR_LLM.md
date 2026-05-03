# MASTER PROMPT: Build Production-Grade AI Trading System from Scratch

## CONTEXT & GOAL

You are an expert AI architect and senior full-stack trader-developer. Your mission: **build a complete, production-ready AI-powered trading system from scratch** that generates unfair advantage through:

1. Real-time market data ingestion + validation
2. Multi-agent AI signal generation (regime detection, catalyst analysis, risk assessment)
3. Walk-forward backtesting with realistic slippage modeling
4. Dynamic position sizing (Kelly Criterion + volatility adjustment)
5. Continuous learning loop (monthly retraining, A/B testing)
6. Smart execution with deterministic risk controls

This system should achieve:
- **Win Rate**: 52-60% (focus on R:R, not raw wins)
- **Sharpe Ratio**: 1.5-2.0 (risk-adjusted returns)
- **Max Drawdown**: <20% (with circuit breakers)
- **Monthly Return Target**: 3-8% (conservative to aggressive)

---

## ARCHITECTURE OVERVIEW

### Folder Structure (TypeScript/Node.js):

```
your-trading-system/
├── src/
│   ├── core/
│   │   ├── broker.ts                    # Broker API abstraction
│   │   ├── market-data.ts               # Real-time WebSocket feed
│   │   ├── order-executor.ts            # Smart order routing
│   │   ├── risk-manager.ts              # Position sizing & risk calc
│   │   └── state-manager.ts             # Persistent state (Redis/SQLite)
│   │
│   ├── ai-agents/
│   │   ├── signal-generator.ts          # Main signal creation
│   │   ├── market-researcher.ts         # News/catalyst/sentiment
│   │   ├── risk-analyst.ts              # Risk assessment
│   │   ├── journal-analyzer.ts          # Trade review & learning
│   │   └── regime-detector.ts           # Market regime (BULL/BEAR/CHOP)
│   │
│   ├── data-pipeline/
│   │   ├── ingester.ts                  # Tick/bar ingestion
│   │   ├── sentiment-engine.ts          # Alternative data
│   │   ├── cache.ts                     # Redis layer
│   │   └── alternative-sources.ts       # Glassnode, Santiment, etc
│   │
│   ├── backtesting/
│   │   ├── engine.ts                    # Walk-forward backtest
│   │   ├── metrics.ts                   # Sharpe, Sortino, drawdown
│   │   ├── optimizer.ts                 # Parameter sweep
│   │   ├── monte-carlo.ts               # Out-of-sample validation
│   │   └── slippage-model.ts            # Realistic fill modeling
│   │
│   ├── learning/
│   │   ├── reward-model.ts              # Trade outcome scoring
│   │   ├── rl-trainer.ts                # Reinforcement learning
│   │   ├── ab-testing.ts                # A/B test framework
│   │   └── retrainer.ts                 # Monthly retraining
│   │
│   ├── strategies/
│   │   ├── base-strategy.ts             # Abstract base class
│   │   ├── momentum.ts                  # Trend-following
│   │   ├── mean-reversion.ts            # Oscillator-based
│   │   ├── catalyst-play.ts             # Event-driven
│   │   └── composite.ts                 # Ensemble
│   │
│   ├── execution/
│   │   ├── pre-market.ts                # Pre-market hooks
│   │   ├── post-trade.ts                # Post-trade logging
│   │   ├── end-of-day.ts                # EOD state save
│   │   ├── slippage-model.ts            # Bid-ask estimation
│   │   └── position-sizer.ts            # Kelly + volatility sizing
│   │
│   ├── config/
│   │   ├── risk.ts                      # Core risk rules
│   │   ├── risk.local.ts                # Personal overrides (gitignored)
│   │   ├── broker-config.ts             # Broker settings
│   │   ├── settings.ts                  # Model settings
│   │   └── settings.local.ts            # Personal config (gitignored)
│   │
│   ├── utils/
│   │   ├── logger.ts                    # Structured logging
│   │   ├── metrics.ts                   # Real-time perf metrics
│   │   ├── alerts.ts                    # Telegram/Email alerts
│   │   └── helpers.ts                   # Utility functions
│   │
│   └── types/
│       ├── trade.ts                     # Trade types
│       ├── market.ts                    # Market data types
│       ├── agent.ts                     # Agent types
│       └── config.ts                    # Config types
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── notebooks/                          # Jupyter for analysis
├── docs/
├── package.json
├── tsconfig.json
├── .env.example
├── docker-compose.yml
└── README.md
```

---

## MODULE SPECIFICATIONS

### 1. CORE: Broker API Wrapper (`src/core/broker.ts`)

**Responsibility**: Abstract away broker-specific APIs (Interactive Brokers, Alpaca, Tradier)

**Interface**:
```typescript
interface IBrokerAPI {
  // Authentication & Account
  connect(): Promise<void>
  getAccountInfo(): Promise<{ equity, cash, buyingPower, positions }>
  
  // Market Data
  subscribeToTick(symbol: string): AsyncIterator<TickData>
  getHistoricalBars(symbol, start, end, interval): Promise<Bar[]>
  
  // Order Execution
  placeLimitOrder(symbol, qty, price, side): Promise<Order>
  placeMarketOrder(symbol, qty, side): Promise<Order>
  cancelOrder(orderId): Promise<void>
  getOrderStatus(orderId): Promise<OrderStatus>
  
  // Position Management
  getPositions(): Promise<Position[]>
  closePosition(symbol): Promise<void>
}
```

**Implementation**: Use SDK for chosen broker (IB WebSocket, Alpaca REST/WebSocket, etc)

---

### 2. CORE: Market Data Pipeline (`src/data-pipeline/ingester.ts`)

**Responsibility**: Real-time tick → OHLCV aggregation, deduplication, validation

**Key Logic**:
```typescript
interface DataPipeline {
  // Tick ingestion
  onTick(tick: TickData): void
    → Aggregate into 1m, 5m, 1h, 4h, 1d bars
    → Emit event when bar closes
    → Cache in Redis: Redis.set(`bar:${symbol}:1m`, barJSON)
  
  // Deduplication
  → Track last tick timestamp per symbol
  → Reject duplicate ticks (same timestamp)
  
  // Staleness detection
  → Alert if no tick received for >5 seconds (on actively traded symbol)
  
  // Sentiment tagging
  → Attach sentiment score to bar metadata (from sentiment-engine)
}
```

**Outputs**: Clean, time-aligned bars in standard format (OHLCV + volume, sentiment, events)

---

### 3. AI AGENTS: Multi-Agent Signal Generation

#### **Agent 1: Market Researcher** (`src/ai-agents/market-researcher.ts`)

**Input**: Real-time news feeds, earnings calendar, macro events  
**Logic**:
```
1. Fetch news/catalysts for each tracked symbol
2. Score sentiment (using FinBERT or GPT API)
3. Identify time horizon (intraday, 1-week, 1-month)
4. Rank by impact potential
```

**Output**: 
```typescript
{
  symbol: "AAPL",
  catalyst: "Earnings miss, but guidance beat",
  sentiment: "BULLISH" | "BEARISH" | "NEUTRAL",
  confidence: 0.78,
  timeframe: "1-4 days"
}
```

#### **Agent 2: Regime Detector** (`src/ai-agents/regime-detector.ts`)

**Input**: OHLCV bars (daily), ATR, price momentum  
**Logic**:
```
1. Use Hidden Markov Model or simple rules:
   - BULL: EMA(20) > EMA(50) AND price > EMA(20) AND momentum > 0
   - BEAR: EMA(20) < EMA(50) AND price < EMA(20) AND momentum < 0
   - CHOP: price oscillating around EMA(20)
2. Confidence = time in regime / recent bars
3. Regime age = number of bars in current regime
```

**Output**:
```typescript
{
  symbol: "SPY",
  regime: "BULL" | "BEAR" | "CHOP",
  confidence: 0.92,
  regimeAge: 34 // bars
}
```

#### **Agent 3: Signal Generator** (`src/ai-agents/signal-generator.ts`)

**Input**: Regime, recent bars, sentiment, catalyst  
**Logic**:
```
1. IF regime = BULL:
   - Run momentum strategy (trend-following)
   - Signal: BUY on breakout above 20-day high
   
2. IF regime = BEAR:
   - Run mean-reversion strategy (fade extreme moves)
   - Signal: BUY on RSI oversold + support bounce
   
3. IF regime = CHOP:
   - Run mean-reversion + oscillator-based signals
   - Signal: BUY near support, SELL near resistance
   
4. IF catalyst = high-impact:
   - Weight catalyst signal higher (5% boost to confidence)
```

**Output**:
```typescript
{
  symbol: "AAPL",
  action: "BUY" | "SELL" | "HOLD",
  confidence: 0.82,
  entryPrice: 189.50,
  stopLoss: 187.20,
  takeProfit: 195.80,
  riskRewardRatio: 3.2,
  regimeAligned: true,
  strategy: "MOMENTUM" | "MEAN_REVERSION" | "CATALYST"
}
```

#### **Agent 4: Risk Analyst** (`src/ai-agents/risk-analyst.ts`)

**Input**: Signal, current positions, account equity, risk rules  
**Logic**:
```
1. Calculate position size:
   size = (account_equity × max_risk_per_trade) / (entry - stop)
   
2. Adjust for volatility:
   size_adj = size / (current_ATR × price / base_volatility)
   
3. Apply Kelly Criterion:
   kelly = (win_rate × avg_win - loss_rate × avg_loss) / avg_win
   size_final = size_adj × kelly × (confidence % 100)
   
4. Risk checks:
   - Position size < max_position_size (5% account)
   - Total exposure < max_portfolio_exposure (20%)
   - Correlation with existing positions < 0.7
   - Current drawdown < max_drawdown (20%)
   
5. If all checks pass: approve signal, output position size
   Else: reject signal, log reason
```

**Output**:
```typescript
{
  signalApproved: true,
  position_size: 250, // shares
  risk_per_trade: "$500",
  estimated_max_loss: 500,
  estimated_win_size: 1600,
  reason: "Within risk limits, low correlation"
}
```

#### **Agent 5: Journal Analyzer** (`src/ai-agents/journal-analyzer.ts`)

**Input**: Executed trades (entry, exit, P&L, notes)  
**Logic**:
```
Daily:
  - Log each trade: entry reason, exit reason, duration, P&L, R multiple

Weekly:
  - Analyze patterns: which strategy won most? which regime was best?
  - Detect mistakes: e.g., "held losing positions 2+ days", "took targets too early"
  
Monthly:
  - Calculate win rate by regime + strategy
  - Identify underperforming rule (e.g., catalyst plays only 45% win rate)
  - Generate retraining signal: "update catalyst scoring" or "lower catalyst weighting"
```

**Output**:
```typescript
{
  period: "2024-01",
  trades: 45,
  winRate: 0.54,
  profitFactor: 1.73,
  bestStrategy: "MEAN_REVERSION" (58% win),
  worstStrategy: "CATALYST" (48% win),
  mistakeFrequency: [
    { mistake: "overstay_in_losers", freq: 8, cost: "$1200" }
  ],
  retrain_recommendation: "Reduce catalyst weighting by 20%"
}
```

---

### 4. BACKTESTING ENGINE (`src/backtesting/`)

**Responsibility**: Validate strategies on historical data with realistic modeling

**Components**:

#### **Engine** (`engine.ts`):
```typescript
interface BacktestEngine {
  walkForwardBacktest(
    symbol: string,
    startDate: Date,
    endDate: Date,
    windowSize: Duration,     // e.g., 6 months training window
    testSize: Duration        // e.g., 1 month test window
  ): Promise<BacktestReport>
}

// Pseudocode:
walkForwardBacktest():
  1. Split data into rolling windows (train = 6mo, test = 1mo)
  2. For each window:
     a. Retrain strategy parameters on training data
     b. Run strategy forward on test data (out-of-sample)
     c. Collect trades
  3. Aggregate all test trades
  4. Calculate metrics (Sharpe, drawdown, etc)
  5. Return comprehensive report
```

#### **Metrics** (`metrics.ts`):
```typescript
interface BacktestMetrics {
  totalTrades: number
  winRate: number              // wins / total
  profitFactor: number         // total_wins / total_losses
  sharpeRatio: number          // annualized return / std_dev
  sortinoRatio: number         // return / downside_std_dev
  maxDrawdown: number          // peak-to-trough decline
  recoveryFactor: number       // total_profit / max_drawdown
  avgWin: number               // avg win size
  avgLoss: number              // avg loss size
  riskRewardRatio: number      // avg_win / avg_loss
  expectancy: number           // (win_rate × avg_win) - (loss_rate × avg_loss)
  calmarRatio: number          // annual_return / max_drawdown
}

// Calculation (pseudocode):
calculateSharpeRatio(returns: daily_returns):
  1. mean_return = avg(returns)
  2. std_dev = stdev(returns)
  3. sharpe = (mean_return × 252) / (std_dev × sqrt(252))
  return sharpe
```

#### **Optimizer** (`optimizer.ts`):
```typescript
interface Optimizer {
  gridSearch(
    parameters: {
      maShort: [10, 20, 30],
    rsiLength: [12, 14, 16],
      rsiOversold: [25, 30, 35]
    },
    evaluationMetric: "sharpe" | "profitFactor"
  ): Promise<OptimalParameters>
}

// Pseudocode:
gridSearch():
  1. For each parameter combination:
     a. Run backtest with those parameters
     b. Calculate evaluation metric
     c. Store result
  2. Return parameters with highest metric
  3. WARNING: Use walk-forward testing to avoid overfitting!
```

#### **Slippage Model** (`slippage-model.ts`):
```typescript
interface SlippageModel {
  estimateFill(
    symbol: string,
    orderSize: number,
    orderType: "MARKET" | "LIMIT",
    side: "BUY" | "SELL"
  ): { fillPrice: number, slippage: number }
}

// Logic:
estimateFill():
  1. Fetch current bid-ask spread from order book
  2. For MARKET orders: apply half-spread cost (entry fee)
  3. For large orders: estimate market impact
     impact = (order_size / average_volume) × impact_coefficient
  4. Return: fillPrice = entryPrice ± spread/2 ± impact
  5. In backtest: apply this to all orders for realism
```

---

### 5. EXECUTION FRAMEWORK (`src/execution/`)

#### **Pre-Market Hook** (`pre-market.ts`):
```typescript
interface PreMarketRoutine {
  run(): Promise<void>
}

// Pseudocode (runs 1 hour before market open):
run():
  1. Fetch overnight news/gaps
  2. Calculate overnight volatility (futures-based)
  3. Adjust position size limits for high-vol stocks
  4. Check for halted/delisted stocks
  5. Recalibrate stop-losses for gap risk
  6. Send alert: "Market conditions: XX% gap up, volatility +YY%"
```

#### **Post-Trade Hook** (`post-trade.ts`):
```typescript
interface PostTradeRoutine {
  onFill(fill: ExecutedOrder): Promise<void>
}

// Pseudocode (fires immediately after order fill):
onFill():
  1. Log entry: timestamp, entry_price, qty, entry_reason
  2. Set stop-loss order (atomic: if entry filled, SL automatically placed)
  3. Set take-profit order
  4. Calculate risk/reward ratio
  5. Alert via Telegram: "LONG AAPL: 100 @ $189.50, SL $187.20, TP $195.80"
  6. Start position timeout counter (alert if held >N days)
```

#### **End-of-Day Hook** (`end-of-day.ts`):
```typescript
interface EndOfDayRoutine {
  run(): Promise<void>
}

// Pseudocode (runs 15 min before market close):
run():
  1. Snapshot all open positions (P&L, entry price, age)
  2. Calculate daily metrics:
     - total_return (cash in/out + unrealized P&L)
     - win_rate (today's trades)
     - max_intraday_drawdown
  3. Save state to database:
     INSERT INTO daily_snapshots VALUES (date, positions[], metrics[])
  4. Alert: "EOD REPORT: +$850 (+1.2%), 4 wins / 2 losses, drawdown -2.5%"
  5. Check if max_daily_loss limit hit → if yes, circuit breaker tomorrow
```

---

### 6. POSITION SIZING & RISK (`src/execution/position-sizer.ts`)

```typescript
interface PositionSizer {
  calculateSize(
    signal: Signal,
    accountEquity: number,
    recentWinRate: number,
    recentAvgWin: number,
    recentAvgLoss: number,
    currentExposure: number,
    currentDrawdown: number,
    riskRules: RiskRules
  ): { position_size: number; approved: boolean; reason: string }
}

// Implementation (pseudocode):
calculateSize():
  // Step 1: Base size from risk budget
  base_size = account_equity × risk_rules.max_risk_per_trade
  base_size /= (signal.entryPrice - signal.stopLoss)  // in shares
  
  // Step 2: Volatility adjustment
  atr = calculateATR(symbol, periods=14)
  vol_ratio = atr / baseline_atr[symbol]
  base_size /= vol_ratio  // reduce size in high volatility
  
  // Step 3: Kelly Criterion
  if (recent_win_rate > 0.4):
    kelly_fraction = (win_rate × avg_win - loss_rate × avg_loss) / avg_win
    base_size *= kelly_fraction
  else:
    base_size *= 0.5  // half size if win rate too low
  
  // Step 4: Confidence scaling
  base_size *= signal.confidence  // 0.6 to 0.95
  
  // Step 5: Risk checks
  position_risk = base_size × (signal.entryPrice - signal.stopLoss)
  
  if (position_risk > risk_rules.max_risk_per_trade):
    return { approved: false, reason: "Exceeds risk per trade" }
  
  if (current_exposure + base_size > account_equity × risk_rules.max_position_size):
    return { approved: false, reason: "Position size exceeds limit" }
  
  if (current_portfolio_exposure > account_equity × risk_rules.max_portfolio_exposure):
    return { approved: false, reason: "Portfolio too exposed" }
  
  // Step 6: Correlation check
  correlation = calculatePortfolioCorrelation(symbol, current_positions)
  if (correlation > 0.7):
    base_size *= 0.5  // reduce if highly correlated
  
  // Step 7: Drawdown circuit breaker
  if (current_drawdown > risk_rules.max_drawdown):
    return { approved: false, reason: "Max drawdown exceeded" }
  
  return { position_size: floor(base_size), approved: true, reason: "OK" }
```

---

### 7. LEARNING LOOP (`src/learning/`)

#### **Monthly Cycle**:

```typescript
interface LearningLoop {
  runMonthlyRetrain(): Promise<void>
}

// Pseudocode:
runMonthlyRetrain():
  1. Fetch all trades from past 4 weeks
  2. Calculate metrics by strategy + regime:
     - momentum_strategy_bullmarket: 54% win, 1.8 PF
     - meanreversion_strategy_chop: 56% win, 1.9 PF
     - catalyst_strategy: 48% win, 1.4 PF  ← LOW!
  
  2. Identify underperformer: catalyst_strategy
  
  3. Reweight signals (for next month):
     - momentum weight: +10%
     - meanreversion weight: +5%
     - catalyst weight: -15%
  
  4. A/B test NEW rule vs OLD rule (on paper trading):
     OLD: sentiment_threshold = 0.6
     NEW: sentiment_threshold = 0.7
     - Track win rate on both for 1 week
  
  5. If NEW outperforms OLD: deploy NEW
     Else: revert to OLD
  
  6. Log changes: "Updated weights, deployed new sentiment filter"
```

#### **A/B Testing Framework** (`ab-testing.ts`):

```typescript
interface ABTester {
  testRule(
    oldRule: TradeSignal,
    newRule: TradeSignal,
    duration: Duration
  ): Promise<ABTestResult>
}

// Pseudocode:
testRule():
  1. Paper trading mode (no real money)
  2. Generate signals with BOTH old and new rule
  3. Track metrics separately:
     - Old rule: 100 trades, 52% win, 1.6 PF
     - New rule: 100 trades, 55% win, 1.8 PF
  4. Run statistical test (binomial, p < 0.05 = significant)
  5. If new rule wins: recommend deployment
     Else: keep old rule
```

---

### 8. CONFIGURATION & RISK RULES (`src/config/`)

```typescript
// risk.ts (version-controlled, shared across team)
export const RISK_RULES = {
  // Per-trade risk
  max_risk_per_trade: 0.02,          // 2% of account per trade
  max_position_size: 0.05,           // 5% of account per position
  
  // Portfolio risk
  max_portfolio_exposure: 0.20,      // 20% total leverage
  max_daily_loss: 0.05,              // Stop trading if down 5% today
  max_drawdown: 0.20,                // Warn at 15%, hard stop at 20%
  max_correlation: 0.7,              // No two positions >70% correlated
  
  // Execution
  max_slippage: 0.002,               // 0.2% acceptable slippage
  order_timeout: 5 * 60 * 1000,      // 5 min to fill
  
  // Strategy weighting (updated monthly)
  strategy_weights: {
    momentum: 0.40,
    mean_reversion: 0.35,
    catalyst: 0.25
  }
}

// risk.local.ts (personal overrides, gitignored)
export const RISK_OVERRIDES = {
  trading_paused: false,
  pause_reason: null,
  max_daily_loss_override: 0.10,    // Can increase to 10% manually
  no_trade_symbols: ["TSLA", "GME"] // Blacklist earnings season
}
```

---

### 9. TYPES & INTERFACES (`src/types/`)

```typescript
// trade.ts
export interface Trade {
  id: string
  symbol: string
  entryTime: Date
  exitTime: Date | null
  entryPrice: number
  exitPrice: number | null
  qty: number
  side: "BUY" | "SELL"
  entryReason: string
  exitReason: string | null
  pnl: number
  pnlPercent: number
  rMultiple: number            // P&L / initial_risk
  strategy: string
  regime: string
  duration: Duration
}

// market.ts
export interface Bar {
  symbol: string
  timestamp: Date
  open: number
  high: number
  low: number
  close: number
  volume: number
  sentiment?: number           // -1 to +1
  newsEvents?: string[]
}

// agent.ts
export interface Signal {
  symbol: string
  action: "BUY" | "SELL" | "HOLD"
  confidence: number           // 0.0 to 1.0
  entryPrice: number
  stopLoss: number
  takeProfit: number
  riskRewardRatio: number
  strategy: string
  regime: string
  catalystAligned: boolean
}

// config.ts
export interface RiskRules {
  max_risk_per_trade: number
  max_position_size: number
  max_portfolio_exposure: number
  max_daily_loss: number
  max_drawdown: number
  max_correlation: number
}
```

---

## IMPLEMENTATION WORKFLOW

### Phase 1: Core Broker & Data Pipeline (Weeks 1-2)
1. Implement `src/core/broker.ts` (your chosen broker API)
2. Implement `src/data-pipeline/ingester.ts` (tick → OHLCV)
3. Test with 1 day of live data
4. Redis caching working

### Phase 2: Backtesting Foundation (Week 3)
1. Implement `src/backtesting/engine.ts` (walk-forward)
2. Implement `src/backtesting/metrics.ts` (Sharpe, drawdown, etc)
3. Run backtest on 5 years of historical data
4. Validate metrics match manual calculations

### Phase 3: Risk Management (Week 4)
1. Implement `src/execution/position-sizer.ts` (Kelly + volatility)
2. Implement `src/core/risk-manager.ts` (risk checks)
3. Test position sizing on variety of scenarios
4. Hardcoded circuit breakers working

### Phase 4: AI Agents (Week 5)
1. Implement `src/ai-agents/regime-detector.ts` (HMM or rules)
2. Implement `src/ai-agents/signal-generator.ts` (momentum + mean-reversion)
3. Implement `src/ai-agents/market-researcher.ts` (news/sentiment)
4. Test on recent market data

### Phase 5: Execution Hooks (Week 6)
1. Implement `src/execution/pre-market.ts`
2. Implement `src/execution/post-trade.ts`
3. Implement `src/execution/end-of-day.ts`
4. Test on paper trading

### Phase 6: Alternative Data & Sentiment (Week 7)
1. Integrate Santiment / Glassnode API
2. Implement `src/data-pipeline/sentiment-engine.ts`
3. Attach sentiment scores to bars

### Phase 7: Learning Loop (Week 8)
1. Implement `src/learning/retrainer.ts` (monthly retraining)
2. Implement `src/learning/ab-testing.ts` (A/B test new rules)
3. Implement `src/ai-agents/journal-analyzer.ts` (trade review)
4. First monthly retraining cycle

---

## CRITICAL IMPLEMENTATION NOTES

### 1. **Real-time vs. Backtest Parity**
- Backtest logic must match live execution logic exactly
- Example: if backtest uses VWAP, live execution must use VWAP
- Slippage model in backtest must reflect live conditions

### 2. **Data Quality**
- No gaps in OHLCV (detect and alert)
- Deduplication of ticks (keep track of last_tick_timestamp)
- Staleness detection (no tick for >5 sec = alert)
- Align data across multiple sources (some ticks from broker, some from alternative source)

### 3. **State Persistence**
- All trades must be logged to database immediately after fill
- All agent decisions must be logged (signal, reason, confidence)
- All position snapshots must be saved (EOD)
- Useful for post-trade analysis and learning

### 4. **Error Handling**
- Broker API timeout? → Retry 3 times with exponential backoff
- Market data feed drops? → Alert immediately, use cached bars
- Order rejection? → Log reason, analyze for future avoidance
- Risk check fails? → Do NOT override, log and alert

### 5. **Monitoring & Observability**
- Real-time dashboard: P&L, positions, regime, drawdown
- Logs (structured JSON): every signal, every trade, every error
- Alerts (Telegram): entry signals, fills, risk warnings, EOD summary
- Weekly email: win rate by strategy, regime performance, suggestions

---

## EXPECTED PERFORMANCE TARGETS

### Backtesting (Historical 5 Years)
- Win Rate: 52-58%
- Sharpe Ratio: 1.5-2.0
- Profit Factor: 1.6-2.2
- Max Drawdown: 12-18%
- Annual Return: 15-25%

### Live Trading (First 3 Months)
- Win Rate: 50-55% (slippage + regime shifts)
- Sharpe Ratio: 1.2-1.6
- Max Drawdown: 15-22%
- Monthly Return: 2-4% (conservative)

### Year 2+ (With Learning)
- Win Rate: 55-60%
- Sharpe Ratio: 1.8-2.2
- Max Drawdown: 10-15%
- Monthly Return: 4-8%

---

## DELIVERABLES (What You Should Build)

1. ✅ **Broker API Wrapper** → Unified interface to broker
2. ✅ **Data Pipeline** → Real-time OHLCV + sentiment
3. ✅ **Backtesting Engine** → Walk-forward validation
4. ✅ **Risk Manager** → Dynamic position sizing + risk checks
5. ✅ **5 AI Agents** → Researcher, regime, signal-gen, risk, journal
6. ✅ **Execution Framework** → Pre-market, post-trade, EOD hooks
7. ✅ **Learning Loop** → Monthly retraining + A/B testing
8. ✅ **Monitoring Dashboard** → Real-time metrics + Telegram alerts
9. ✅ **Test Suite** → Unit, integration, E2E tests
10. ✅ **Documentation** → API, strategies, deployment checklist

---

## SUCCESS METRICS

You've succeeded when:

- [ ] Backtest on 5 years achieves >1.5 Sharpe, <20% max drawdown
- [ ] Paper trading for 2 weeks shows similar metrics to backtest (±10%)
- [ ] All risk checks pass (no overridden positions, circuit breakers work)
- [ ] Alerts fire correctly (entry, fill, EOD summary)
- [ ] First monthly retraining identifies underperformer + recommends fix
- [ ] A/B testing framework runs independently
- [ ] First live trades (on small capital) meet P&L targets

---

## QUESTIONS TO CLARIFY BEFORE BUILDING

1. **Which broker?** (Interactive Brokers, Alpaca, Tradier)
   → Determines API SDK + data feed structure

2. **Which markets?** (US stocks, crypto, forex, options)
   → Affects data sources, slippage model, trading hours

3. **Which timeframes?** (intraday swing, day trades, longer holds)
   → Affects bar aggregation, holding periods, volatility adjustment

4. **Capital & Risk Budget?**
   → $10K → max 2% per trade = $200 risk
   → $100K → max 2% per trade = $2000 risk

5. **Alternative Data Sources?**
   → Santiment (crypto), Glassnode (on-chain), Benzinga (news), Intrinio (options flow)

6. **Deployment Environment?**
   → Cloud (AWS, GCP) or local machine?
   → Continuous running or daily execution?

---

## NEXT STEPS

1. Copy this prompt verbatim into Claude Opus 4.7 or Claude Sonnet 4.6
2. Add answers to the 6 questions above
3. Ask: "Build the complete system architecture. Start with src/core/broker.ts and follow the implementation workflow. Generate ALL code (not pseudocode). Use TypeScript + Node.js 20+."
4. Request modular delivery (one module at a time) so you can review
5. For each module, ask for:
   - Implementation (complete, production-ready code)
   - Unit tests
   - Integration points with other modules
   - README explaining the module

---

## ADDITIONAL PROMPTING TIPS

### For Code Generation:
- "Write COMPLETE, production-ready TypeScript. No pseudocode, no TODOs."
- "Include error handling, logging, and type safety throughout."
- "Make it testable: dependency injection, pure functions where possible."

### For Architecture Refinement:
- "Review my implementation and suggest improvements for edge cases."
- "What data structures would you use to optimize real-time lookups?"
- "How would you handle broker API reconnection after outage?"

### For Learning Loop:
- "Design the reward function for RL training. What metrics matter?"
- "How would you prevent overfitting in the monthly retraining loop?"
- "What statistical test should A/B testing use (t-test, binomial, etc)?"

---

## FINAL CHECKLIST

Before deploying to live trading:

- [ ] Backtest passes (Sharpe >1.5, DD <20%)
- [ ] Paper trading matches backtest (within 10%)
- [ ] All hardcoded risk limits are non-overrideable
- [ ] Circuit breakers tested and working
- [ ] Alerts configured (Telegram, email)
- [ ] Monitoring dashboard live
- [ ] Trade logging to database working
- [ ] Recovery plan if system crashes (restart, replay state)
- [ ] Daily review process defined
- [ ] Monthly retraining scheduled + automated
- [ ] Insurance: trade on small capital first ($1K-$5K)

---

## END OF PROMPT

You're ready to build. Copy → Paste → Prompt Claude with answers to the 6 clarifying questions above → Get complete system.

Good luck.
