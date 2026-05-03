import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { SentinelService } from "../services/sentinel-service";
import type { Logger } from "../utils/logger";

export function startWebServer(service: SentinelService, port: number, logger: Logger): Promise<Server> {
  const server = createServer(async (request, response) => {
    await route(request, response, service);
  });

  return new Promise((resolve, reject) => {
    server.once("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") {
        reject(new Error(`WEB_PORT ${port} is already in use. Stop the existing process or set WEB_PORT to another port.`));
        return;
      }
      reject(error);
    });

    server.listen(port, () => {
      logger.info("Web scaffold started", { port });
      resolve(server);
    });
  });
}

async function route(request: IncomingMessage, response: ServerResponse, service: SentinelService): Promise<void> {
  if (request.method !== "GET") {
    send(response, 405, { error: "Method not allowed" });
    return;
  }

  const pathname = new URL(request.url ?? "/", "http://localhost").pathname;

  if (pathname === "/" || pathname === "/index.html") {
    sendHtml(response, 200, renderHomePage(await service.status()));
    return;
  }

  if (pathname === "/health") {
    send(response, 200, { ok: true, name: "SENTINEL" });
    return;
  }

  if (pathname === "/status") {
    send(response, 200, await service.status());
    return;
  }

  send(response, 404, { error: "Not found" });
}

function renderHomePage(status: Awaited<ReturnType<SentinelService["status"]>>): string {
  const equity = formatCurrency(status.account.equity);
  const cash = formatCurrency(status.account.cash);
  const dailyPnl = formatCurrency(status.account.dailyPnl);
  const pnlClass = status.account.dailyPnl >= 0 ? "positive" : "negative";
  const watchlist = status.watchlist.map((symbol) => `<span>${escapeHtml(symbol)}</span>`).join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>SENTINEL</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: #f6f7f9;
      --panel: #ffffff;
      --text: #17191f;
      --muted: #616977;
      --line: #d9dee7;
      --accent: #087f8c;
      --positive: #0b7a3b;
      --negative: #b42318;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #101216;
        --panel: #181b21;
        --text: #f4f7fb;
        --muted: #aab3c2;
        --line: #2b313b;
        --accent: #52c7d5;
        --positive: #62d58b;
        --negative: #ff8a7a;
      }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: var(--bg);
      color: var(--text);
    }
    main {
      width: min(960px, calc(100% - 32px));
      margin: 0 auto;
      padding: 48px 0;
    }
    header {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 24px;
      margin-bottom: 28px;
    }
    h1 {
      margin: 0;
      font-size: clamp(2rem, 4vw, 3.25rem);
      line-height: 1;
      letter-spacing: 0;
    }
    .mode {
      display: inline-flex;
      align-items: center;
      min-height: 32px;
      border: 1px solid var(--line);
      border-radius: 999px;
      padding: 0 12px;
      color: var(--accent);
      font-weight: 700;
      text-transform: uppercase;
      white-space: nowrap;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
    }
    .metric {
      min-height: 116px;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--panel);
      padding: 18px;
    }
    .label {
      margin: 0 0 10px;
      color: var(--muted);
      font-size: 0.82rem;
      font-weight: 700;
      text-transform: uppercase;
    }
    .value {
      margin: 0;
      font-size: 1.55rem;
      font-weight: 760;
      line-height: 1.2;
      overflow-wrap: anywhere;
    }
    .positive { color: var(--positive); }
    .negative { color: var(--negative); }
    section {
      margin-top: 28px;
      border-top: 1px solid var(--line);
      padding-top: 24px;
    }
    .watchlist {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .watchlist span {
      border: 1px solid var(--line);
      border-radius: 6px;
      background: var(--panel);
      padding: 8px 10px;
      font-weight: 700;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 28px;
    }
    a {
      color: var(--accent);
      font-weight: 700;
      text-decoration: none;
    }
    a:hover { text-decoration: underline; }
    @media (max-width: 760px) {
      main { padding-top: 32px; }
      header { align-items: flex-start; flex-direction: column; }
      .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 480px) {
      .grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>SENTINEL</h1>
      <div class="mode">${escapeHtml(status.mode)} ${status.paused ? "paused" : "active"}</div>
    </header>
    <div class="grid" aria-label="Account status">
      <article class="metric">
        <p class="label">Equity</p>
        <p class="value">${equity}</p>
      </article>
      <article class="metric">
        <p class="label">Cash</p>
        <p class="value">${cash}</p>
      </article>
      <article class="metric">
        <p class="label">Daily P/L</p>
        <p class="value ${pnlClass}">${dailyPnl}</p>
      </article>
      <article class="metric">
        <p class="label">Positions</p>
        <p class="value">${status.account.positions.length}</p>
      </article>
    </div>
    <section>
      <p class="label">Watchlist</p>
      <div class="watchlist">${watchlist}</div>
    </section>
    <nav aria-label="JSON endpoints">
      <a href="/health">Health JSON</a>
      <a href="/status">Status JSON</a>
    </nav>
  </main>
</body>
</html>`;
}

function send(response: ServerResponse, statusCode: number, payload: unknown): void {
  response.statusCode = statusCode;
  response.setHeader("content-type", "application/json");
  response.end(JSON.stringify(payload));
}

function sendHtml(response: ServerResponse, statusCode: number, html: string): void {
  response.statusCode = statusCode;
  response.setHeader("content-type", "text/html; charset=utf-8");
  response.end(html);
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return character;
    }
  });
}
