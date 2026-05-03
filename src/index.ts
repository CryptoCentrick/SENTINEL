import { loadEnv } from "./config/env";
import { createSentinelContainer } from "./app/container";
import { SentinelBotController } from "./bot/sentinel-bot-controller";
import { startTelegramBot } from "./bot/telegram-bot";
import { startWebServer } from "./web/server";
import { logger } from "./utils/logger";

async function main(): Promise<void> {
  const config = loadEnv();
  const mode = (process.argv[2] ?? "bot").toLowerCase();
  if (mode !== "bot" && mode !== "web" && mode !== "all") {
    throw new Error("Unknown mode. Use bot, web, or all.");
  }
  if ((mode === "bot" || mode === "all") && !config.telegramBotToken) {
    throw new Error("TELEGRAM_BOT_TOKEN is required for bot mode. Add it to .env.local or run npm run dev:web.");
  }
  const telegramBotToken = config.telegramBotToken;

  const container = await createSentinelContainer(config);
  const appLogger = logger.child("app");

  if (mode === "web" || mode === "all") {
    await startWebServer(container.service, config.webPort, appLogger);
  }

  if (mode === "bot" || mode === "all") {
    const controller = new SentinelBotController(container.service, config.allowedTelegramUserIds);
    if (!telegramBotToken) {
      throw new Error("TELEGRAM_BOT_TOKEN is required for bot mode.");
    }
    await startTelegramBot(telegramBotToken, controller, appLogger);
  }
}

main().catch((error) => {
  logger.error("SENTINEL failed to start", { error: error instanceof Error ? error.message : String(error) });
  process.exitCode = 1;
});
