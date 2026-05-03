# SENTINEL Trading Rules

SENTINEL is paper-first. Signals are recommendations until a user issues a paper command.

## Regime

- BULL: EMA20 above EMA50, price above EMA20, positive momentum.
- BEAR: EMA20 below EMA50, price below EMA20, negative momentum.
- CHOP: anything else.

## Strategies

- Momentum: favors breakouts in trend regimes.
- Mean reversion: favors oversold/overbought reversions in choppy or stretched markets.
- Catalyst: boosts confidence when high-impact sentiment is present.
- Composite: selects the strongest risk/reward signal after regime and catalyst weighting.

## Risk

- Max risk per trade: 2% of account.
- Max position value: 5% of account.
- Max portfolio exposure: 20% of account.
- Max daily loss: 5%.
- Max drawdown hard stop: 20%.
- Correlation above 0.7 reduces size and warns.
