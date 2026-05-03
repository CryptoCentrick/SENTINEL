# AI-Trading System: Complete Architectural Breakdown

## System Overview
A production-grade, AI-powered trading system with real-time data ingestion, strategy generation, backtesting, regime detection, and continuous learning. Built for unfair advantage through signal generation, execution optimization, and adaptive learning.

---

## 1. PROJECT STRUCTURE

```
your-trading-system/
├── .claude/                          # Claude Code canonical folder
│   └── .env.local                    # API keys (gitignored)
│
├── src/
│   ├── core/
│   │   ├── broker.ts                 # Broker API abstraction (IB, Tradier, etc)
│   │   ├── market-data.ts            # Real-time WebSocket feed manager
│   │   ├── order-executor.ts         # Smart order routing & execution
│   │   ├── risk-manager.ts           # Dynamic position sizing & risk calc
│   │   └── state-manager.ts          # Persistent state (Redis/SQLite)
│   │
│   ├── ai-agents/
│   │   ├── signal-generator.ts       # AI-powered signal creation
│   │   ├── market-researcher.ts      # News/catalyst/sentiment analysis
│   │   ├── risk-analyst.ts           # Real-time risk assessment
│   │   ├── journal-analyzer.ts       # Trade review & learning
│   │   └── regime-detector.ts        # Market regime classification
│   │
│   ├── data-pipeline/
│   │   ├── ingester.ts               # Real-time tick/bar ingestion
│   │   ├── normalizer.ts             # Data validation & standardization
│   │   ├── sentiment-engine.ts       # Alternative data integration
│   │   ├── cache.ts                  # Redis caching layer
│   │   └── alternative-sources.ts    # Glassnode, Santiment, on-chain
│   │
│   ├── backtesting/
│   │   ├── engine.ts                 # Walk-forward backtest runner
│   │   ├── metrics.ts                # Sharpe, Sortino, drawdown, etc
│   │   ├── optimizer.ts              # Parameter sweep & grid search
│   │   ├── monte-carlo.ts            # Out-of-sample validation
│   │   └── regime-analyzer.ts        # Regime-specific performance
│   │
│   ├── learning/
│   │   ├── reward-model.ts           # Trade outcome scoring
│   │   ├── rl-trainer.ts             # Reinforcement learning loop
│   │   ├── ab-testing.ts             # A/B test new rules
│   │   └── retrainer.ts              # Monthly model updates
│   │
│   ├── strategies/
│   │   ├── base-strategy.ts          # Abstract strategy class
│   │   ├── momentum.ts               # Momentum rule (trend)
│   │   ├── mean-reversion.ts         # Mean-reversion rule (chop)
│   │   ├── catalyst-play.ts          # Event-driven from news
│   │   ├── sentiment-alpha.ts        # Sentiment + technicals
│   │   └── composite.ts              # Multi-rule ensemble
│   │
│   ├── execution/
│   │   ├── pre-market.ts             # Pre-market routines (hooks)
│   │   ├── post-trade.ts             # Post-trade logging & fills
│   │   ├── end-of-day.ts             # EOD state save
│   │   ├── slippage-model.ts         # Bid-ask & market impact
│   │   └── position-sizer.ts         # Kelly + volatility-adjusted sizing
│   │
│   ├── config/
│   │   ├── risk.ts                   # Core risk rules (max position, drawdown)
│   │   ├── risk.local.ts             # Personal overrides (gitignored)
│   │   ├── broker-config.ts          # Broker API keys & endpoints
│   │   ├── settings.ts               # Model settings & permissions
│   │   └── settings.local.ts         # Personal config (gitignored)
│   │
│   ├── utils/
│   │   ├── logger.ts                 # Structured logging
│   │   ├── metrics.ts                # Real-time perf metrics
│   │   ├── alerts.ts                 # Telegram/Email alerts
│   │   └── helpers.ts                # Date, math, conversion utils
│   │
│   └── types/
│       ├── trade.ts                  # Trade, Order, Position types
│       ├── market.ts                 # Bar, Tick, Book types
│       ├── agent.ts                  # Agent & Signal types
│       └── config.ts                 # Config type definitions
│
├── notebooks/
│   ├── analyze-trades.ipynb          # Jupyter: trade review
│   ├── backtest-report.ipynb         # Backtest results & stats
│   └── regime-analysis.ipynb         # Regime classification analysis
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── docs/
│   ├── API.md                        # API documentation
│   ├── TRADING_RULES.md              # Strategy documentation
│   └── DEPLOYMENT.md                 # Production checklist
│
├── package.json
├── tsconfig.json
├── .gitignore
├── .env.example
├── README.md
└── docker-compose.yml                # Redis, PostgreSQL
```

---

## 2. CORE MODULES (High-Level Responsibilities)

### **2.1 Market Data Pipeline**
**Purpose**: Real-time data ingestion, validation, caching

**Components**:
- `market-data.ts`: WebSocket manager for broker feeds (IB, Alpaca, Tradier)
- `ingester.ts`: Tick/bar aggregation and normalization
- `sentiment-engine.ts`: Real-time sentiment from social/news feeds
- `cache.ts`: Redis layer for low-latency lookups

**Inputs**: Live market prices, volumes, news, social feeds  
**Outputs**: Clean, validated bars/ticks in standard format (OHLCV + metadata)

**Key Logic**:
```typescript
// Real-time bar assembly
- Tick → OHLCV (1m, 5m, 1h, 4h, 1d bars)
- Deduplication (handle duplicate ticks from broker)
- Staleness detection (alert if data is >5s old)
- Sentiment tagging (positive/negative news on symbol)
```

---

### **2.2 AI Signal Generation (Multi-Agent System)**

#### **Agent 1: Market Researcher**
- Pulls news, earnings, macroeconomic calendar
- Scores sentiment on symbols (bullish/bearish/neutral)
- Identifies catalysts for next 24h/week/month
- Outputs: `{ symbol, catalyst, confidence, timeframe }`

#### **Agent 2: Regime Detector**
- Hidden Markov Model on price + volatility
- Classifies market as: **BULL** (trend up), **BEAR** (trend down), **CHOP** (sideways)
- Per-symbol regime classification
- Outputs: `{ symbol, regime, confidence, regime_age }`

#### **Agent 3: Signal Generator**
- Receives clean bars + regime + catalyst info
- Runs 3 parallel strategies:
  1. **Momentum** (if regime = BULL): trend-following signals
  2. **Mean Reversion** (if regime = CHOP): oscillator-based signals
  3. **Catalyst Play** (if catalyst detected): event-driven signals
- Each generates: `{ symbol, action (BUY/SELL/HOLD), confidence, R:R, stop_loss }`

#### **Agent 4: Risk Analyst**
- Reviews all signals through risk lens:
  - Position size via Kelly Criterion + volatility adjustment
  - Correlation check (prevent over-concentration)
  - Drawdown headroom check
  - Current exposure review
- Outputs: `{ symbol, action, position_size, approved }`

#### **Agent 5: Journal Analyzer**
- Post-trade: captures fills, P&L, reason for entry/exit
- Weekly: detects recurring mistakes (e.g., "overstay in losers")
- Monthly: feeds learnings back to signal generator
- Outputs: `{ mistake_type, frequency, severity }`

---

### **2.3 Backtesting Engine**
**Purpose**: Validate strategies on historical data before deploying

**Components**:
- `engine.ts`: Walk-forward backtest (train on 6mo, test on 1mo, rolling)
- `metrics.ts`: Calculate Sharpe, Sortino, max drawdown, win rate, profit factor
- `optimizer.ts`: Grid search for optimal parameters (e.g., RSI length, TP/SL ratios)
- `monte-carlo.ts`: Shuffle trade order to test robustness
- `slippage-model.ts`: Realistic fill modeling (bid-ask spreads + market impact)

**Workflow**:
```
Historical Data → Walk-Forward Window → Run Strategy → Collect Trades → 
Calculate Metrics → Evaluate Against Benchmarks → Output Report
```

**Key Metrics**:
- Sharpe Ratio (target: 1.5+)
- Profit Factor (target: 1.5+)
- Max Drawdown (limit: <20%)
- Win Rate (context-dependent; focus on R:R)
- Sortino Ratio (downside-adjusted returns)

---

### **2.4 Execution Framework**
**Purpose**: Deterministic trade execution with risk controls

**Hooks** (deterministic routines):
1. **Pre-Market** (8:30 AM ET, stock markets)
   - Load market context (gap up/down, overnight news, futures direction)
   - Recalibrate position sizes based on overnight volatility
   - Check for circuit breakers / halted stocks
   
2. **Post-Trade** (immediately after fill)
   - Log entry: price, reason, risk/reward, expected hold time
   - Set stops and targets
   - Alert via Telegram if high-risk scenario detected

3. **End-of-Day** (before market close)
   - Save all open positions to database
   - Snapshot P&L
   - Calculate daily metrics (win %, Sharpe)
   - Clean up state for next day

**Order Routing**:
- Smart order placement: VWAP / TWAP for large orders
- Slippage modeling: predict fill quality based on book depth
- Partial fills: scale in/out intelligently

---

### **2.5 Position Sizing & Risk Management**

**Dynamic Sizing Formula**:
```
base_size = account_equity × max_risk_per_trade (e.g., 2%)
volatility_adj = base_size / (current_atr × price)
kelly_adj = volatility_adj × (win_rate × avg_win - (1 - win_rate) × avg_loss)
final_size = min(kelly_adj, account_equity × max_position_size)
```

**Risk Rules** (hardcoded):
- Max position size: 5% of account
- Max portfolio exposure: 20% (sum of all positions)
- Max daily loss: 5% of account (circuit breaker)
- Max drawdown: 20% (warning at 15%)
- Correlation limit: no two positions >0.7 correlated

**Overrides** (manual):
- Can override sizing for high-conviction setups
- Can add "no-trade" symbols (earnings blacklist, etc)
- Can pause trading if drawdown threshold hit

---

### **2.6 Online Learning Loop**

**Monthly Cycle**:
1. **Collect** recent 4 weeks of trades
2. **Analyze** which rule combinations worked best (by regime)
3. **Retrain** strategy weights using gradient boosting on trade outcomes
4. **A/B Test** new rule against old rule (live paper trading)
5. **Deploy** if new rule outperforms on validation set

**Metrics Tracked**:
- Win rate by regime (bull wins 52%+ on momentum, chop wins 55%+ on reversion)
- Average R:R by strategy
- Profit factor by strategy
- Correlation between signals (reduce redundancy)

---

## 3. DATA FLOW (End-to-End)

```
┌─────────────────┐
│  Live Market    │
│  (Broker API)   │
└────────┬────────┘
         │
         ▼
┌──────────────────────────────────────┐
│  Market Data Pipeline                │
│  - Tick aggregation → OHLCV          │
│  - Deduplication & validation        │
│  - Redis cache (1m, 5m, 1h bars)    │
└────────┬─────────────────────────────┘
         │
         ├──────────────────────────────┐
         │                              │
         ▼                              ▼
    ┌──────────────┐         ┌─────────────────────┐
    │ AI Agents    │         │ Alternative Data    │
    ├──────────────┤         ├─────────────────────┤
    │ 1. Researcher│         │ - News sentiment    │
    │ 2. Regime    │         │ - Social sentiment  │
    │ 3. Signals   │         │ - On-chain metrics  │
    │ 4. Risk      │         │ - Options flow      │
    │ 5. Journal   │         └─────────────────────┘
    └────────┬─────┘
             │
             ▼
    ┌──────────────────┐
    │ Signal Ensemble  │
    │ (consensus)      │
    └────────┬─────────┘
             │
             ▼
    ┌──────────────────────────────────┐
    │ Execution Layer                  │
    │ - Position sizing (Kelly)        │
    │ - Risk checks (drawdown, corr)   │
    │ - Smart order routing            │
    │ - Slippage modeling              │
    └────────┬─────────────────────────┘
             │
             ▼
    ┌──────────────────────────────────┐
    │ Broker (Place Orders)            │
    └────────┬─────────────────────────┘
             │
             ▼
    ┌──────────────────────────────────┐
    │ Trade Execution                  │
    │ - Log fills                      │
    │ - Monitor P&L                    │
    │ - Exit triggers                  │
    └────────┬─────────────────────────┘
             │
             ▼
    ┌──────────────────────────────────┐
    │ Journal & Learning               │
    │ - Store trade metadata           │
    │ - Monthly retraining             │
    │ - A/B testing                    │
    └──────────────────────────────────┘
```

---

## 4. TECHNOLOGY STACK

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Runtime** | Node.js 20+ | TypeScript support, event-driven |
| **Language** | TypeScript | Type safety, easier debugging |
| **Broker APIs** | IB (TWS), Alpaca SDK, Tradier | Commission-free, fast, reliable |
| **Real-time Data** | WebSocket (native) | Low-latency tick ingestion |
| **Database** | PostgreSQL + Redis | Trades log + fast cache |
| **Backtesting** | Custom engine (numpy alternative: Polars) | Full control, realistic modeling |
| **ML/Learning** | TensorFlow.js or simple gradient boosting | On-device, no external deps |
| **Sentiment** | Santiment API, Glassnode, FinBERT wrapper | Alternative data source |
| **Alerts** | Telegram Bot API | Real-time notifications |
| **Monitoring** | Prometheus + Grafana | Live metric dashboards |
| **Containerization** | Docker + docker-compose | Reproducible environment |

---

## 5. CRITICAL SUCCESS FACTORS

### **Data Quality**
- No gaps in OHLCV data (detect staleness)
- Deduplication of ticks
- Alignment across multiple data sources

### **Risk Controls**
- Hard position size limits (no override allowed)
- Real-time correlation checks
- Daily loss circuit breaker

### **Execution Quality**
- Smart order routing (avoid market impact)
- Realistic slippage modeling in backtests
- Post-trade logging (essential for learning)

### **Continuous Learning**
- Monthly strategy retraining (not static)
- A/B testing before deployment
- Mistake detection from journal

---

## 6. IMPLEMENTATION ROADMAP (8 Weeks)

| Week | Deliverable | Priority |
|------|-------------|----------|
| 1-2 | Core broker API wrapper + market data pipeline | 🔴 Critical |
| 3 | Backtesting engine + metrics | 🔴 Critical |
| 4 | Risk manager + position sizer | 🔴 Critical |
| 5 | AI agents (researcher, regime, signal gen) | 🟠 High |
| 6 | Execution framework (hooks, order routing) | 🟠 High |
| 7 | Sentiment/alternative data integration | 🟡 Medium |
| 8 | Learning loop + A/B testing framework | 🟡 Medium |

---

## 7. KEY DESIGN DECISIONS

### **Why Modular Architecture?**
- Each AI agent is independent (can swap implementations)
- Data pipeline is decoupled from strategies (easy to add new data sources)
- Backtesting engine is isolated (test strategies without live market impact)

### **Why Redis Caching?**
- AI agents need sub-100ms lookups
- Store recent bars (1m, 5m, 1h) + sentiment scores
- Reduce database hits during real-time decision-making

### **Why Walk-Forward Backtesting?**
- Prevents overfitting (test on data the model never saw)
- Realistic parameter optimization (adjust monthly)
- Detects regime-specific edge

### **Why Multiple Strategies?**
- Different strategies win in different regimes
- Diversification reduces drawdown
- Ensemble approach improves Sharpe ratio

### **Why Online Learning?**
- Market regimes shift; static strategies degrade
- Recent trades are most relevant for retraining
- A/B testing prevents deploying bad rule changes

---

## 8. EDGE SOURCES (Unfair Advantages)

1. **Real-time Data** → Faster signal detection than competitors
2. **Regime Detection** → Avoid whipsaw losses in choppy markets
3. **Sentiment Integration** → First to react to catalyst news
4. **Risk Management** → Survive drawdowns competitors can't
5. **Online Learning** → Continuously improve, competitors are static
6. **Position Sizing** → Kelly criterion + volatility adjustment = better risk-adjusted returns
7. **Post-Trade Analysis** → Learn from mistakes, compound edge

---

## 9. EXPECTED OUTCOMES (Conservative Estimates)

**Backtesting (Historical Data)**:
- Win Rate: 52-58% (depending on regime split)
- Sharpe Ratio: 1.5-2.0
- Max Drawdown: 12-18%
- Profit Factor: 1.6-2.2

**Live Trading (First 3 Months)**:
- Win Rate: 50-55% (real slippage reduces accuracy)
- Sharpe Ratio: 1.2-1.6 (more regime shifts than backtest)
- Max Drawdown: 15-22% (real volatility spikes)
- Monthly Return Target: 3-5% (conservative)

**Year 2+ (With Learning Loop)**:
- Win Rate: 55-60% (model refines, regime detection improves)
- Sharpe Ratio: 1.8-2.2 (compound edge)
- Max Drawdown: 10-15% (risk management matures)
- Monthly Return Target: 5-8% (cumulative improvement)

---

## 10. DEPLOYMENT CHECKLIST

- [ ] Broker account setup (IB / Alpaca)
- [ ] API keys in `.env.local`
- [ ] Database migrations (PostgreSQL tables)
- [ ] Redis instance running (Docker)
- [ ] Backtesting on 5+ years of historical data
- [ ] Paper trading for 2 weeks
- [ ] Risk limits coded and tested
- [ ] Alerts configured (Telegram)
- [ ] Monitoring dashboard live (Grafana)
- [ ] Daily log review (early detection of issues)
- [ ] Weekly strategy review (win rate, Sharpe, regime fit)
- [ ] Monthly retraining and A/B test deployment

---

## 11. MONITORING & ALERTS

**Real-time Dashboards**:
- P&L (daily, weekly, monthly)
- Win rate by strategy
- Max drawdown
- Regime classification
- Position exposure (net delta, correlation)

**Alerts** (Telegram):
- Entry signals (with confidence)
- Risk warnings (correlation spike, max drawdown near limit)
- Fills (entry price, stop loss, target)
- EOD summary (daily return, trades executed)
- Weekly review (best/worst trades, regime shifts)

---

## 12. MAINTENANCE & ITERATION

**Daily**:
- Review trade journal (manual assessment)
- Check data pipeline health (any gaps?)
- Monitor real-time P&L and volatility

**Weekly**:
- Review win rate by strategy + regime
- Analyze biggest winners/losers
- Check correlation matrix (any concentration risk?)

**Monthly**:
- Retrain model on recent 4 weeks
- A/B test new rule against production rule
- Update sentiment calibration
- Review regime detection accuracy

**Quarterly**:
- Full backtest on latest 5 years of data
- Optimize parameters (grid search)
- Evaluate new alternative data sources
- Strategy portfolio rebalancing

