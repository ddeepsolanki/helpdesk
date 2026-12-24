# Tech Stack

TypeScript end to end, on a single PostgreSQL database.

## Overview

| Layer | Choice |
|---|---|
| Frontend | React + Vite, React Router, Tailwind CSS + shadcn/ui |
| Ticket list | TanStack Table + TanStack Query |
| Runtime and package manager | Bun |
| Backend | Express 5 on Bun, Zod for validation (schemas shared with the frontend) |
| Database | PostgreSQL + Prisma |
| Background jobs | pg-boss (Postgres-backed queue, no Redis) |
| Authentication | Better Auth with database sessions + admin plugin |
| Email (inbound and outbound) | Postmark |
| AI | Claude API via `@anthropic-ai/sdk` |
| Testing | `bun test` (unit), Playwright (end-to-end) |
| Hosting | Docker: web app, worker, and Postgres (Render, Railway, Fly, or a VPS) |

## Authentication

- **Library:** Better Auth, email and password sign-in.
- **Sessions:** database sessions. Each login creates a row in the `session` table, and the browser holds only an opaque session cookie. Every request checks the session against the database.
  - Default lifetime is 7 days, extended once a day while the user is active (`expiresIn`, `updateAge`).
  - Cookie caching (`session.cookieCache`) stays **off**, so signing out or deactivating an agent takes effect on the next request rather than after a cache expires.
- **Roles:** `admin` and `agent`, managed with the Better Auth admin plugin.
  - The first admin is created at deployment by a seed script that reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from environment variables.
  - The admin creates agents (`createUser` with role `agent`).
  - Deactivating an agent (`banUser`) blocks sign-in and revokes that agent's existing sessions.
  - Public sign-up is disabled: only the admin can create accounts.

## Email

- Support email arrives at Postmark, which POSTs each message as JSON to `POST /webhooks/inbound`.
- Store `StrippedTextReply` (the new text only, without quoted history) as the message body.
- Replies go out from `support+<ticketId>@<domain>`. Postmark returns the `<ticketId>` part in `MailboxHash` on the student's reply, which attaches it to the right ticket.
- Duplicate deliveries are ignored by checking `MessageID`.
- The webhook only saves the email and returns 200. All AI work happens in the background worker.

## Ticket Flow

```
Student email → Postmark → POST /webhooks/inbound
  → save ticket + message (skip duplicates by MessageID) → return 200
  → enqueue job (pg-boss)
  → worker: classify → summarize → draft reply
  → agent reviews in the dashboard
```

## AI

- **Model:** Claude Opus 5.5 (`claude-opus-5-5`) for all tasks. Effort is set per task: `low` for classification, `medium` for summaries and reply drafts.
- **Classification:** structured outputs (`output_config.format`) with a JSON schema. The category is an enum of `general_question`, `technical_question`, `refund_request`, plus `confidence` and `needs_human` fields.
- **Knowledge base:** the whole knowledge base goes in the system prompt with prompt caching. No vector database while the knowledge base fits comfortably in context.
- **Grounding:** knowledge base articles are passed as document blocks with citations turned on when drafting replies, so agents can see which article each answer came from.
- **Retries:** failed AI jobs are retried by pg-boss with exponential backoff.

## Data Model (initial)

- `user`, `session`, `account`: managed by Better Auth
- `ticket`: subject, student email/name, status (`open`, `resolved`, `closed`), category, AI summary, timestamps
- `message`: ticket ID, direction (inbound/outbound), body, sender, Postmark message ID, timestamps
- `ai_draft`: ticket ID, draft text, citations, model, created timestamp

## Deliberately Not Used (for now)

- **Redis:** pg-boss covers queuing at this volume.
- **Vector database / embeddings:** prompt caching covers the knowledge base until it outgrows the context.
- **Microservices:** one API process and one worker process.
- **AI orchestration frameworks:** three well-defined calls are simpler with the SDK directly.

## Open Questions

1. Does the team's existing experience favor a different language or framework?
2. How large is the knowledge base today?
3. Are there hosting or data-residency constraints?
4. Can a third-party email service be used, or must mail stay inside Google Workspace / Microsoft 365?
