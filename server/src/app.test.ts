import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createApp } from "./app";

const ALLOWED_ORIGIN = "http://localhost:5173";

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  // Port 0 picks a free port, so tests don't clash with a running dev server.
  server = await new Promise<Server>((resolve) => {
    const s = createApp({ corsOrigins: [ALLOWED_ORIGIN] }).listen(0, () =>
      resolve(s),
    );
  });
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://localhost:${port}`;
});

afterAll(() => {
  server.close();
});

describe("API", () => {
  test("GET /api/health returns ok", async () => {
    const res = await fetch(`${baseUrl}/api/health`);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });

  test("unknown API routes return a JSON 404", async () => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found" });
  });
});

describe("CORS", () => {
  test("allows requests from an allowed origin, with credentials", async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: ALLOWED_ORIGIN },
    });

    expect(res.headers.get("access-control-allow-origin")).toBe(ALLOWED_ORIGIN);
    expect(res.headers.get("access-control-allow-credentials")).toBe("true");
  });

  test("sends no CORS headers to other origins", async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: "https://not-allowed.example" },
    });

    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });

  test("answers preflight requests from an allowed origin", async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      method: "OPTIONS",
      headers: {
        Origin: ALLOWED_ORIGIN,
        "Access-Control-Request-Method": "PATCH",
        "Access-Control-Request-Headers": "content-type",
      },
    });

    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe(ALLOWED_ORIGIN);
    expect(res.headers.get("access-control-allow-methods")).toContain("PATCH");
    expect(res.headers.get("access-control-allow-headers")).toBe("content-type");
  });
});
