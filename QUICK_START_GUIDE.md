# Quick-Start Guide: Using the Master Prompt with Claude Opus 4.7

## Step 1: Prepare Your Answers

Before pasting the prompt, prepare answers to these 6 clarifying questions:

### Question 1: Which Broker?
Options:
- **Interactive Brokers (IB)** - Commission-free, excellent API, best for professionals
  - API: TWS (Trader Workstation) WebSocket or REST
  - Best for: stocks, options, futures
  
- **Alpaca** - Excellent for US equities, built-in paper trading
  - API: REST + WebSocket, very clean
  - Best for: day trading, swing trading
  
- **Tradier** - Good option data, sandbox environment
  - API: REST, sandbox for testing
  - Best for: options strategies

**My Recommendation**: Start with **Alpaca** (easiest to set up, free paper trading)

Example answer:
```
Broker: Alpaca
- Paper trading account (no real money yet)
- Base URL: https://paper-api.alpaca.markets
- Markets: US equities (stocks)
- Commission: $0
```

---

### Question 2: Which Markets?
Options:
- **US Stocks** - Highest liquidity, best data, strict hours (9:30 AM - 4 PM ET)
- **Crypto** - 24/7 trading, high volatility, good for testing
- **Options** - Leverage, higher complexity, liquidity varies
- **Futures** - Leverage, tight spreads, after-hours trading

**My Recommendation**: Start with **US equities** (easier, better data, strict risk hours)

Example answer:
```
Markets: US Equities (SPY, AAPL, MSFT, QQQ, etc)
- Trading hours: 9:30 AM - 4 PM ET
- Data: 1-min bars via Alpaca WebSocket
- Universe: SP500 (focus on high-volume stocks)
```

---

### Question 3: Which Timeframes?
Options:
- **Day Trading** (1-min, 5-min bars, hold <1 day)
  - Pros: Faster feedback, avoid overnight risk
  - Cons: Requires intense monitoring
  
- **Swing Trading** (5-min to hourly, hold 1-5 days)
  - Pros: Good balance, can be automated
  - Cons: Overnight gap risk
  
- **Intermediate** (daily bars, hold 5-20 days)
  - Pros: Fewer trades, less slippage, easier risk mgmt
  - Cons: Slower feedback loop

**My Recommendation**: Start with **swing trading on 1-hour bars** (good balance, easier to backtest)

Example answer:
```
Timeframes: 1-hour bars, 1-5 day holds
- Entry on 1-hour close
- Exit on 1-hour close
- Max hold: 5 days (exit EOD if not closed)
- Universe: Top 20 most liquid stocks (SPY component)
```

---

### Question 4: Capital & Risk Budget?

Example answer:
```
Capital: $50,000 (paper trading, safe to experiment)
Risk per trade: 2% of account = $1,000
Max position size: 5% of account = $2,500
Max portfolio exposure: 20% of account = $10,000
Max daily loss: 5% of account = $2,500 (circuit breaker)
```

---

### Question 5: Alternative Data Sources?

Options:
- **News & Sentiment**: Benzinga API, NewsAPI, Finnhub
- **On-Chain** (crypto): Glassnode, Santiment, DexScreener
- **Options Flow**: OptionStockRacers, Unusual Whales
- **Macro Calendar**: Investing.com, Trading Economics

**My Recommendation**: Start with **free news APIs** (Finnhub or NewsAPI)

Example answer:
```
Alternative Data: Finnhub News API (free tier)
- Fetch news on tracked symbols every hour
- Sentiment scoring: FinBERT model (local)
- Attach sentiment to bars: -1.0 (bearish) to +1.0 (bullish)
- Weight catalyst signals higher if high sentiment
```

---

### Question 6: Deployment Environment?

Options:
- **Local Machine** (Windows PC with Node.js)
  - Pros: Easy to start, full control
  - Cons: Need to keep PC on 24/7
  
- **Cloud** (AWS EC2, DigitalOcean, Railway)
  - Pros: Always running, reliable
  - Cons: Monthly cost, setup complexity

**My Recommendation**: Start **local** for development, move to cloud later

Example answer:
```
Deployment: Local (Windows, Node.js 20)
- Git Bash for terminal commands
- Docker for PostgreSQL + Redis
- PM2 for process management (keep running on reboot)
- Scheduled tasks: daily restart at 4:01 PM ET (post-market)
```

---

## Step 2: Format Your Combined Answer

Create a text file with this structure:

```
=== IMPLEMENTATION PARAMETERS ===

BROKER:
Alpaca (paper trading account)
Base URL: https://paper-api.alpaca.markets
API Key: (will add to .env.local after setup)

MARKETS:
US Equities (SP500 constituents)
Focus on high-volume: AAPL, MSFT, NVDA, TSLA, SPY, QQQ, IWM

TIMEFRAMES:
Entry: 1-hour bar close
Hold: 1-5 days
Exit: Take profit, stop loss, or 5-day timeout

CAPITAL & RISK:
Account: $50,000 (paper)
Risk per trade: 2% = $1,000
Max position: 5% = $2,500
Max portfolio: 20% = $10,000
Max daily loss: 5% = $2,500 (circuit breaker)

ALTERNATIVE DATA:
Finnhub News API (free tier)
Sentiment scoring via local FinBERT
Update every hour

DEPLOYMENT:
Local Windows machine
Node.js 20 + TypeScript
Docker for PostgreSQL + Redis
Git Bash for terminal
PM2 for process management

END OF PARAMETERS ===
```

---

## Step 3: Paste Master Prompt + Your Parameters

Open Claude Opus 4.7 at https://claude.ai/new and follow this workflow:

### Message 1: Send the Master Prompt

Paste the entire MASTER_PROMPT_FOR_LLM.md file into Claude with:

**Preamble**:
```
I'm building a production-grade AI trading system. Here's the complete architecture specification and implementation guide. Please read this carefully and acknowledge when you've understood the full scope.

[PASTE ENTIRE MASTER PROMPT]

Do you understand the scope and architecture?
```

**Claude's Response**: Will confirm understanding + ask clarifying questions

---

### Message 2: Send Your Parameters

```
Here are my implementation parameters:

=== IMPLEMENTATION PARAMETERS ===
[PASTE YOUR ANSWERS TO ALL 6 QUESTIONS]
=== END PARAMETERS ===

With these parameters, generate the complete implementation. 

Start with Phase 1 (Core Broker & Data Pipeline):
1. Generate src/core/broker.ts (Alpaca API wrapper)
2. Generate src/data-pipeline/ingester.ts (tick aggregation)
3. Generate src/types/trade.ts and src/types/market.ts
4. Generate src/config/broker-config.ts
5. Include package.json with all dependencies

REQUIREMENTS:
- Production-ready TypeScript (no pseudocode, no TODOs)
- Full error handling + logging
- Type-safe (no 'any' types unless justified)
- Include JSDoc comments
- Include unit tests for each module
```

**Claude's Response**: Will generate complete Phase 1 code (~2000 lines)

---

### Message 3: Review & Iterate

```
Review the Phase 1 code you generated:
1. Are there any TypeScript errors or type mismatches?
2. Are the error handling paths complete?
3. How would this handle broker API timeouts?
4. Are there any race conditions in the tick aggregation?
5. Suggest 3 improvements for production robustness.
```

**Claude's Response**: Will identify issues + suggest improvements

---

### Message 4: Request Phase 2

```
Great! Now generate Phase 2 (Backtesting Foundation):

1. src/backtesting/engine.ts (walk-forward backtest runner)
2. src/backtesting/metrics.ts (Sharpe, Sortino, drawdown calculation)
3. src/backtesting/slippage-model.ts (bid-ask spread + market impact)
4. Include unit tests
5. Integration: how does this consume bars from Phase 1?

REQUIREMENTS:
- Walk-forward window size: 6 months training, 1 month test, rolling
- Metrics: Sharpe (target 1.5), max drawdown (target <20%), profit factor (target 1.6)
- Slippage: realistic bid-ask spreads for Alpaca + 0.1% market impact for large orders
```

---

### Message 5-8: Subsequent Phases

Follow the same pattern for Phases 3-7:

**Phase 3: Risk Management**
```
Generate Phase 3 (Risk Management):
1. src/core/risk-manager.ts
2. src/execution/position-sizer.ts (Kelly + volatility adjustment)
3. Unit tests for position sizing calculations
4. Integration: how does this integrate with Order Executor?
```

**Phase 4: AI Agents**
```
Generate Phase 4 (AI Agents):
1. src/ai-agents/regime-detector.ts (HMM or rules-based)
2. src/ai-agents/signal-generator.ts (momentum + mean-reversion)
3. src/ai-agents/market-researcher.ts (Finnhub integration)
4. Include regime tests + signal generation tests
5. Expected accuracy metrics for regime detection
```

**Phase 5: Execution Hooks**
```
Generate Phase 5 (Execution Hooks):
1. src/execution/pre-market.ts
2. src/execution/post-trade.ts
3. src/execution/end-of-day.ts
4. Integration: how do these fire at the right times?
```

**Phase 6: Learning Loop**
```
Generate Phase 6 (Learning Loop):
1. src/learning/retrainer.ts (monthly retraining)
2. src/learning/ab-testing.ts
3. src/ai-agents/journal-analyzer.ts
4. How does this feed back to signal generator weights?
```

---

## Step 4: Assemble & Test Locally

Once you have all Phase code:

```bash
# Create project directory
mkdir my-trading-system
cd my-trading-system

# Initialize Node project
npm init -y
npm install -D typescript ts-node nodemon @types/node
npm install axios redis pg joi pino

# Copy all generated code into src/
# Copy generated tests into tests/

# Compile TypeScript
npx tsc

# Run unit tests
npm test

# Run backtest on 5 years of data
npx ts-node src/backtesting/engine.ts --symbol SPY --years 5
```

---

## Step 5: Paper Trading Setup

Once local tests pass:

1. Create Alpaca paper account: https://app.alpaca.markets
2. Generate API keys
3. Add to `.env.local`:
   ```
   ALPACA_API_KEY=xxxxx
   ALPACA_SECRET_KEY=yyyyy
   ALPACA_BASE_URL=https://paper-api.alpaca.markets
   ```

4. Run paper trading:
   ```bash
   npx ts-node src/index.ts --mode paper --symbols SPY,AAPL,MSFT
   ```

5. Monitor dashboard:
   - Real-time P&L
   - Positions
   - Regime
   - Alerts (Telegram)

---

## Step 6: Validation Checklist

Before live trading:

- [ ] Backtest on 5 years: Sharpe >1.5, DD <20%
- [ ] Paper trading 2 weeks: metrics within 10% of backtest
- [ ] All risk checks pass (circuit breakers tested)
- [ ] Alerts working (Telegram, email)
- [ ] Trade logging to database
- [ ] First monthly retraining runs successfully
- [ ] A/B testing framework operational
- [ ] Documentation complete

---

## Prompting Tips for Best Results

### For Code Generation:
```
"Generate COMPLETE, production-ready code. No pseudocode, no TODOs, no comments with 'implement this'."

"Include error handling for all async operations. What happens if the broker API times out? Retry logic?"

"Make the code testable. Use dependency injection so I can mock the broker API in tests."

"Add structured logging (JSON) so I can debug issues later. Include timestamps, correlation IDs, context."
```

### For Architecture Questions:
```
"Review this Phase X implementation. What are the weak points? What would break under high-volume trading?"

"How would you optimize the real-time data pipeline for low latency? Currently 50ms, target 10ms."

"Design the database schema for storing trades, positions, signals, and daily metrics. Include indices for fast queries."
```

### For Learning Loop:
```
"Design the reward function for reinforcement learning. The goal is to maximize Sharpe ratio while keeping max drawdown <20%."

"How would you detect and prevent overfitting in the monthly retraining loop?"

"What statistical test should A/B testing use? t-test? Binomial? Why?"
```

---

## Expected Timeline

| Timeline | Task | Notes |
|----------|------|-------|
| Week 1 | Prompt Claude Opus, get Phase 1-2 | Broker API + backtesting |
| Week 2 | Review code, iterate, fix issues | Local testing, backtest validation |
| Week 3 | Complete Phases 3-5 | Risk management + execution |
| Week 4 | Complete Phase 6-7 | Learning loop + monitoring |
| Week 5 | Full integration test | All modules talking |
| Week 6 | Paper trading 2 weeks | Monitor, tune parameters |
| Week 7 | First monthly retraining | Validate learning loop works |
| Week 8 | Go live (small capital) | $1K-$5K, validate real trading |

---

## Common Issues & Solutions

### Issue: "Claude stops generating code mid-way"
**Solution**: Ask Claude to continue:
```
"Continue from where you left off. Generate the remaining 50% of src/backtesting/engine.ts."
```

### Issue: "TypeScript compilation errors"
**Solution**: 
```
"Fix these TypeScript errors: [paste errors]. Regenerate the file with proper type definitions."
```

### Issue: "Unit tests don't match implementation"
**Solution**:
```
"Regenerate tests that cover edge cases: [describe edge cases]. Use Jest testing framework."
```

### Issue: "Not sure how modules integrate"
**Solution**:
```
"Draw a sequence diagram showing how src/core/broker.ts → src/data-pipeline/ingester.ts → src/backtesting/engine.ts interact."
```

---

## Final Checklist Before Prompting

- [ ] Have answers to all 6 clarifying questions
- [ ] Have MASTER_PROMPT_FOR_LLM.md ready to paste
- [ ] Have a GitHub repo created (to track code changes)
- [ ] Have Docker desktop installed (for PostgreSQL + Redis)
- [ ] Have Node.js 20+ installed
- [ ] Have VS Code with TypeScript extension
- [ ] Have Alpaca paper trading account created
- [ ] Have Telegram bot token (for alerts)
- [ ] Have 2-3 hours blocked for Phase 1 code review

---

## You're Ready!

1. ✅ Prepare answers to 6 questions
2. ✅ Copy Master Prompt
3. ✅ Paste into Claude Opus 4.7
4. ✅ Follow the 8-message workflow
5. ✅ Assemble code locally
6. ✅ Test on paper trading
7. ✅ Go live with small capital

Good luck. The system will pay for itself in a few months if built correctly.

---

## Need Help?

If Claude gets stuck:
- "Simplify this. Focus on core logic, not edge cases."
- "This is too complex. Break it into smaller functions."
- "What would a production system do here? Handle errors gracefully."

If you get stuck:
- Go back to the TRADING_SYSTEM_ARCHITECTURE.md for reference
- Review similar open-source projects (Freqtrade, Backtrader)
- Ask Claude: "How does [other project] solve [your problem]?"

---

END OF QUICK-START GUIDE
