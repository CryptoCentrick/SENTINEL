import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { config as loadDotenv } from "dotenv";
import { DEFAULT_ACCOUNT_EQUITY } from "./risk";
import type { SentinelSettings } from "../types/config";

loadDotenv();

const localEnvPath = resolve(process.cwd(), ".env.local");
if (existsSync(localEnvPath)) {
  loadDotenv({ path: localEnvPath, override: true });
}

function parseNumber(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseList(value: string | undefined, fallback: string[]): string[] {
  if (!value) {
    return fallback;
  }
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export interface EnvConfig extends SentinelSettings {
  telegramBotToken?: string;
}

export function loadEnv(env: NodeJS.ProcessEnv = process.env): EnvConfig {
  return {
    name: "SENTINEL",
    mode: "paper",
    accountEquity: parseNumber(env.ACCOUNT_EQUITY, DEFAULT_ACCOUNT_EQUITY),
    watchlist: parseList(env.WATCHLIST, ["SPY", "QQQ", "AAPL", "MSFT", "NVDA", "TSLA"]),
    webPort: parseNumber(env.WEB_PORT, 8787),
    allowedTelegramUserIds: parseList(env.TELEGRAM_ALLOWED_USER_IDS, []),
    telegramBotToken: env.TELEGRAM_BOT_TOKEN
  };
}
