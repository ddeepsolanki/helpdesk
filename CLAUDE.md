# Helpdesk

AI-assisted support ticket system: support emails become tickets, which AI classifies, summarizes, and drafts replies for. Agents review and send.

Planning docs (read these before starting a feature):
- `project-scope.md`: problem, features, statuses, categories, roles
- `tech-stack.md`: chosen libraries and architecture decisions
- `implementation-plan.md`: phased task list; check off tasks as they're completed

## Documentation: always use Context7

Always use the Context7 MCP tools to fetch up-to-date documentation before writing code, configuration, or commands that use a library, framework, SDK, API, or CLI tool, and before stating facts about one (its API, options, defaults, or versions). Do this even for well-known libraries and even when you think you know the answer. Several libraries in this project have had recent major releases (Express 5, React 19, Vite 8, TypeScript 6, Bun 1.5) whose APIs differ from older versions.

1. Call `resolve-library-id` with the library name to get its Context7 ID (unless you already have it).
2. Call `query-docs` with that ID and a specific question, one topic per call.
3. Base the code on the fetched docs. If Context7 has no match or fails, say what you couldn't verify.

Libraries used or planned: Bun, Express, cors, React, Vite, TypeScript, Better Auth, Prisma, pg-boss, Postmark, Zod, TanStack Table, TanStack Query, Tailwind CSS, shadcn/ui, Playwright, and the Anthropic SDK (`@anthropic-ai/sdk`).

## Commands

Run from the repo root:

```sh
bun install          # install all workspaces
bun run dev          # API (port 3000, watch mode) + client (port 5173)
bun run test         # server tests (bun test)
bun run typecheck    # tsc for client and server
bun run lint         # ESLint for the client
bun run build        # production build of the client
bun run db:generate  # regenerate the Prisma client
bun run db:migrate   # create + apply a migration (prisma migrate dev)
bun run db:studio    # browse the database
```

## Project Layout

Bun workspaces:

- `client/`: React + Vite + TypeScript. API calls go through `apiFetch()` in `client/src/api.ts`.
- `server/`: Express 5 + TypeScript, run directly by Bun (no build step). `src/app.ts` builds the app (`createApp`); `src/index.ts` reads env and starts it.

## Conventions and Gotchas

- **Use Bun, not Node or npm:** `bun add`, `bun run`, `bun test`. Install a package from inside its workspace folder (`cd server && bun add <pkg>`).
- **Env files are per package:** `server/.env` and `client/.env`, each with a `.env.example`. Bun loads `.env` from the package folder when run through workspace scripts, so a root `.env` is not read.
- **CORS:** the client calls the API directly at `VITE_API_URL` (no Vite proxy). The server only allows origins in `CORS_ORIGINS` and allows credentials. Never use `origin: '*'`.
- **Express 5:** async handlers forward errors to the error middleware automatically (no manual `try/catch` + `next`). Wildcard routes need a name (`/*splat`).
- **API routes** live under `/api`. Unknown `/api` routes return JSON 404s; errors return JSON 500s.
- **TypeScript** is pinned to `~6.0.3` in both packages to match the Vite template. Strict mode is on.
- **Tests:** server tests use `bun:test` and start the app on port 0 (`createApp(...).listen(0)`), so they don't clash with a running dev server. Pass options to `createApp` instead of reading env inside it.
- **Prisma 7, not 8:** Better Auth's Prisma adapter doesn't support Prisma 8 yet (its API is completely different). Keep `prisma`, `@prisma/client`, and `@prisma/adapter-pg` on the same 7.x version. Config is `server/prisma7.config.ts`; schema is `server/prisma/schema.prisma`.
- **Prisma client:** generated into `server/src/generated/prisma` (gitignored). Import `prisma` from `server/src/db.ts`; never create a second `PrismaClient`. `migrate dev` does not regenerate the client: run `bun run db:generate` after every schema change.
- **Prisma CLI and env:** Bun doesn't auto-load `.env` for the Prisma CLI, so the `db:*` scripts pass `--env-file=.env`. Run Prisma through those scripts rather than `bunx prisma` directly.
- **React lint rule:** don't call `setState` synchronously inside `useEffect`; set it in a promise callback or an event handler.
- After changes, run `bun run test`, `bun run typecheck`, and `bun run lint` before saying the work is done.
