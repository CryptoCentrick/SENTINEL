# SENTINEL API

The web surface is intentionally minimal for now. Telegram is the main product surface.

## GET /health

Returns process health.

```json
{
  "ok": true,
  "name": "SENTINEL"
}
```

## GET /status

Returns paper account and bot status.

```json
{
  "mode": "paper",
  "paused": false,
  "account": {
    "equity": 50000,
    "cash": 50000
  }
}
```
