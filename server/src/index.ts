import { createApp } from "./app";
import { checkDatabase, prisma } from "./db";

const port = Number(process.env.PORT ?? 3000);

// Comma-separated list of origins allowed to call the API.
const corsOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Report the database status at startup, but keep serving either way so the
// health endpoint can show the problem.
checkDatabase()
  .then(() => console.log("Database connected"))
  .catch((err: unknown) =>
    console.error("Database connection failed:", err instanceof Error ? err.message : err),
  );

const server = createApp({ corsOrigins, checkDatabase }).listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
  console.log(`CORS allowed origins: ${corsOrigins.join(", ")}`);
});

// Close open connections cleanly on Ctrl+C or when the host stops the process.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      prisma.$disconnect().finally(() => process.exit(0));
    });
  });
}
