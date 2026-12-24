import cors from "cors";
import express, { type ErrorRequestHandler } from "express";

export type AppOptions = {
  /** Browser origins allowed to call the API, e.g. ["http://localhost:5173"]. */
  corsOrigins: string[];
};

export function createApp({ corsOrigins }: AppOptions) {
  const app = express();

  // Only the listed origins get CORS headers; browsers block other sites from
  // reading responses. `credentials: true` lets the client send cookies, which
  // the session-based login will need.
  app.use(cors({ origin: corsOrigins, credentials: true }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Unknown API routes return JSON instead of Express's default HTML page.
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Express 5 forwards errors thrown in async handlers here automatically.
  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  };
  app.use(errorHandler);

  return app;
}
