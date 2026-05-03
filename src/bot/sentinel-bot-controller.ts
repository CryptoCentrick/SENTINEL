import type { SentinelService } from "../services/sentinel-service";
import { parsePositiveNumber } from "../utils/helpers";
import { parseCommand } from "./command-router";
import {
  formatBacktest,
  formatJournal,
  formatOrder,
  formatPositions,
  formatRecommendation,
  formatStatus,
  helpText
} from "./formatters";

export class SentinelBotController {
  constructor(
    private readonly service: SentinelService,
    private readonly allowedUserIds: string[] = []
  ) {}

  async handleText(text: string, userId = ""): Promise<string> {
    if (!this.isAllowed(userId)) {
      return "SENTINEL access denied for this Telegram user.";
    }

    const command = parseCommand(text);
    switch (command.name) {
      case "start":
        return [
          "SENTINEL online.",
          "Paper mode only. No live orders are available.",
          "Use /help for the command desk."
        ].join("\n");
      case "help":
        return helpText();
      case "status":
        return formatStatus(await this.service.status());
      case "watchlist": {
        const status = await this.service.status();
        return `Watchlist: ${status.watchlist.join(", ")}`;
      }
      case "scan": {
        const symbol = command.args[0];
        if (!symbol) {
          return "Usage: /scan SYMBOL";
        }
        const headline = command.args.slice(1).join(" ") || undefined;
        return formatRecommendation(await this.service.scan(symbol, headline));
      }
      case "risk":
        return this.handleRisk(command.args);
      case "order":
        return this.handleOrder(command.args);
      case "positions":
        return formatPositions(await this.service.positions());
      case "close":
        return this.handleClose(command.args);
      case "eod":
        return this.service.runEod();
      case "journal":
        return formatJournal(this.service.journalSummary());
      case "backtest": {
        const symbol = command.args[0];
        if (!symbol) {
          return "Usage: /backtest SYMBOL";
        }
        return formatBacktest(await this.service.backtest(symbol));
      }
      case "pause": {
        this.service.pause(command.args.join(" ") || "manual pause");
        return "SENTINEL paper execution paused.";
      }
      case "resume":
        this.service.resume();
        return "SENTINEL paper execution resumed.";
      case "web":
        return "Web scaffold: GET /health and GET /status on the configured WEB_PORT.";
      default:
        return "Unknown command. Use /help.";
    }
  }

  private async handleRisk(args: string[]): Promise<string> {
    const [symbol, entryRaw, stopRaw, targetRaw, actionRaw] = args;
    const entry = parsePositiveNumber(entryRaw);
    const stop = parsePositiveNumber(stopRaw);
    const target = parsePositiveNumber(targetRaw);
    if (!symbol || !entry || !stop || !target) {
      return "Usage: /risk SYMBOL ENTRY STOP TARGET [BUY|SELL]";
    }
    const action = actionRaw?.toUpperCase() === "SELL" ? "SELL" : "BUY";
    return formatRecommendation(await this.service.calculateManualRisk(symbol, entry, stop, target, action));
  }

  private async handleOrder(args: string[]): Promise<string> {
    const [symbol, sideRaw, qtyRaw, priceRaw, stopRaw, targetRaw] = args;
    const qty = parsePositiveNumber(qtyRaw);
    const price = parsePositiveNumber(priceRaw);
    const stopLoss = parsePositiveNumber(stopRaw);
    const takeProfit = parsePositiveNumber(targetRaw);
    const side = sideRaw?.toUpperCase();
    if (!symbol || (side !== "BUY" && side !== "SELL") || !qty || !price) {
      return "Usage: /order SYMBOL BUY|SELL QTY PRICE [STOP] [TARGET]";
    }
    const order = await this.service.placeOrder({
      symbol,
      side,
      qty,
      type: "MARKET",
      price,
      stopLoss: stopLoss ?? undefined,
      takeProfit: takeProfit ?? undefined,
      strategy: "manual"
    });
    return formatOrder(order);
  }

  private async handleClose(args: string[]): Promise<string> {
    const [symbol, priceRaw] = args;
    const price = parsePositiveNumber(priceRaw);
    if (!symbol || !price) {
      return "Usage: /close SYMBOL PRICE";
    }
    return formatOrder(await this.service.closePosition(symbol, price));
  }

  private isAllowed(userId: string): boolean {
    return this.allowedUserIds.length === 0 || this.allowedUserIds.includes(userId);
  }
}
