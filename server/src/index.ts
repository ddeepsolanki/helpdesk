import { createApp } from "./app";

const port = Number(process.env.PORT ?? 3000);

// Comma-separated list of origins allowed to call the API.
const corsOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

createApp({ corsOrigins }).listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
  console.log(`CORS allowed origins: ${corsOrigins.join(", ")}`);
});
