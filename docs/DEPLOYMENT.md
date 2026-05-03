# SENTINEL Deployment

## Development

```bash
npm install
npm run verify
npm run dev:bot
```

## Environment

Use `.env.local` for local secrets.

Required for Telegram:

- `TELEGRAM_BOT_TOKEN`

Optional:

- `TELEGRAM_ALLOWED_USER_IDS`
- `ACCOUNT_EQUITY`
- `WATCHLIST`
- `WEB_PORT`

## Production Checklist

- Paper trade for at least two weeks.
- Confirm Telegram alerts and access control.
- Confirm all risk tests pass.
- Add persistent PostgreSQL storage before relying on journal history.
- Add real broker integration only after paper metrics and operational recovery are validated.
- Start with small capital if live trading is added later.
