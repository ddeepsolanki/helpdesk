# Helpdesk

AI-assisted support ticket system. See `project-scope.md`, `tech-stack.md`, and `implementation-plan.md`.

## Requirements

- [Bun](https://bun.com) 1.5 or later (`brew install oven-sh/bun/bun`)

## Getting started

```sh
bun install
cp server/.env.example server/.env
cp client/.env.example client/.env
bun run dev
```

- Client: http://localhost:5173
- API: http://localhost:3000

The client calls the API directly at `VITE_API_URL`, so the two run on different origins and the server uses CORS. The server only allows origins listed in `CORS_ORIGINS` (comma-separated), and allows cookies so session-based login will work. If you change the client's port or domain, add it to `CORS_ORIGINS`.

| File | Variable | Default |
|---|---|---|
| `server/.env` | `PORT` | `3000` |
| `server/.env` | `CORS_ORIGINS` | `http://localhost:5173` |
| `client/.env` | `VITE_API_URL` | `http://localhost:3000` |

## Project layout

```
client/   React + Vite + TypeScript
server/   Express 5 + TypeScript, run directly by Bun (no build step)
```

Both are Bun workspaces; the root `package.json` runs scripts across them.

## Scripts (run from the repo root)

| Command | What it does |
|---|---|
| `bun run dev` | Start the API (with file watching) and the client together |
| `bun run test` | Run the server tests with `bun test` |
| `bun run typecheck` | Type-check the client and server |
| `bun run lint` | Lint the client with ESLint |
| `bun run build` | Build the client for production into `client/dist` |
