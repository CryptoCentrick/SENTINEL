# SENTINEL

SENTINEL is a paper-first trading assistant built around a Telegram bot, with a small web scaffold for later dashboards. The implementation follows the supplied architecture docs: market data ingestion, regime detection, signal generation, risk controls, paper execution, journaling, backtesting, and learning-loop stubs.

This is not financial advice and it does not place live trades. The broker implementation is deliberately paper-only until real broker credentials, market scope, and live-risk approvals are defined.

## What Works Now

- Telegram command controller for status, scans, sizing, paper orders, positions, EOD, journal, backtest, pause, and resume.
- Deterministic demo market-data provider for repeatable development and tests.
- Tick-to-OHLCV ingester with duplicate rejection and staleness checks.
- Rule-based regime detector, momentum, mean-reversion, catalyst, and composite signal strategies.
- Hard risk rules for max risk, max position size, max portfolio exposure, drawdown, daily loss, and correlation warnings.
- Paper broker, order executor, state manager, journal analyzer, backtest metrics, simple walk-forward style backtest loop.
- Native Node web health/status server scaffold.
- Unit, integration, and e2e tests for the main workflows.

## Setup

```bash
npm install
cp .env.example .env.local
npm run verify
```

Add `TELEGRAM_BOT_TOKEN` to `.env.local` before starting the bot.

```bash
npm run dev:bot
```

Run the web scaffold:

```bash
npm run dev:web
```

The web server exposes:

- `GET /health`
- `GET /status`

## Telegram Commands

- `/start` - introduction and safety posture
- `/help` - command list
- `/status` - mode, pause state, account, positions
- `/watchlist` - configured symbols
- `/scan SYMBOL` - generate regime, signal, and risk review
- `/risk SYMBOL ENTRY STOP TARGET [BUY|SELL]` - position sizing
- `/order SYMBOL BUY|SELL QTY PRICE [STOP] [TARGET]` - paper order
- `/positions` - open paper positions
- `/close SYMBOL PRICE` - close an open paper position
- `/eod` - end-of-day snapshot
- `/journal` - closed trade summary and mistakes
- `/backtest SYMBOL` - deterministic backtest
- `/pause [reason]` - pause paper execution
- `/resume` - resume paper execution
- `/web` - show web scaffold endpoints

## Project Map

- `src/bot` - Telegram adapter and command controller
- `src/services` - SENTINEL orchestration layer
- `src/core` - broker, market-data provider, risk manager, state manager
- `src/data-pipeline` - ingester, cache, sentiment
- `src/ai-agents` - researcher, regime, signal, risk, journal
- `src/strategies` - momentum, mean reversion, catalyst, composite
- `src/execution` - position sizing, order execution, hooks
- `src/backtesting` - engine, metrics, optimizer, slippage
- `src/learning` - reward, A/B testing, retraining
- `src/web` - web scaffold

## Safety Defaults

SENTINEL starts in paper mode, blocks live execution, and keeps hard risk limits in source control. Local overrides belong in ignored local config or environment variables.
