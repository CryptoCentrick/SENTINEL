import { once } from "node:events";
import { startWebServer } from "../../src/web/server";
import { Logger } from "../../src/utils/logger";
import { createTestService } from "../helpers/create-test-service";

describe("web scaffold", () => {
  it("serves health and status endpoints", async () => {
    const { service } = await createTestService();
    const server = await startWebServer(service, 0, new Logger("test-web"));
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Expected an ephemeral TCP port");
    }

    const baseUrl = `http://127.0.0.1:${address.port}`;
    const home = await fetch(`${baseUrl}/`);
    const health = await fetch(`${baseUrl}/health`);
    const status = await fetch(`${baseUrl}/status`);

    expect(home.status).toBe(200);
    expect(home.headers.get("content-type")).toContain("text/html");
    expect(await home.text()).toContain("SENTINEL");
    expect(health.status).toBe(200);
    expect(await health.json()).toMatchObject({ ok: true, name: "SENTINEL" });
    expect(status.status).toBe(200);
    expect(await status.json()).toMatchObject({ mode: "paper", paused: false });

    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  });
});
