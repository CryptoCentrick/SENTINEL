import { Telegraf } from "telegraf";
import type { SentinelBotController } from "./sentinel-bot-controller";
import type { Logger } from "../utils/logger";

export async function startTelegramBot(token: string, controller: SentinelBotController, logger: Logger): Promise<void> {
  const bot = new Telegraf(token);

  bot.on("text", async (ctx) => {
    const userId = ctx.from?.id ? String(ctx.from.id) : "";
    const response = await controller.handleText(ctx.message.text, userId);
    await ctx.reply(response);
  });

  bot.catch((error) => {
    logger.error("Telegram bot error", { error: error instanceof Error ? error.message : String(error) });
  });

  await bot.launch();
  logger.info("Telegram bot started");

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
}
