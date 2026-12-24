# Implementation Plan

Based on `project-scope.md` and `tech-stack.md`. Each task is sized to be done and tested in a few hours. Each phase ends with something that works on its own.

**Working assumption:** the AI **suggests** replies and an agent sends them. Auto-sending is a separate, optional phase (Phase 8) that comes after the suggested replies have proven reliable.

---

## Phase 0: Project Setup

Goal: an empty app that runs locally, with a database and tests.

- [ ] 0.1 Create the repo layout: `client/` (React + Vite), `server/` (Express), `shared/` (Zod schemas and types)
- [ ] 0.2 Set up TypeScript, ESLint, and Prettier across all three packages
- [ ] 0.3 Add `docker-compose.yml` with PostgreSQL for local development
- [ ] 0.4 Initialize Prisma and connect it to the local database
- [ ] 0.6 Add a `GET /health` endpoint that checks the database connection

**Done when:** `bun run dev` serves the client, the health check returns OK, and an example test passes.

---

## Phase 1: Authentication and User Management

Goal: the admin can sign in and manage agents. Agents can sign in.

- [ ] 1.1 Install Better Auth and configure email/password sign-in with database sessions (cookie cache off)
- [ ] 1.2 Generate and run the Better Auth migrations (`user`, `session`, `account` tables)
- [ ] 1.3 Enable the admin plugin with `admin` and `agent` roles; disable public sign-up
- [ ] 1.4 Write the seed script that creates the first admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (does nothing if the admin already exists)
- [ ] 1.5 Add server middleware: `requireAuth` (any signed-in user) and `requireAdmin`
- [ ] 1.6 Build the login page and sign-out button
- [ ] 1.7 Add protected client routes that redirect to login when the session is missing or expired
- [ ] 1.8 Build the admin user list page (name, email, role, active/deactivated)
- [ ] 1.9 Build the "Create agent" form
- [ ] 1.10 Add deactivate / reactivate agent actions
- [ ] 1.11 Tests: agents can't reach admin endpoints; a deactivated agent is signed out on their next request; sign-up is rejected

**Done when:** the seeded admin signs in, creates an agent, the agent signs in, and deactivating the agent ends their session.

---

## Phase 2: Tickets (Without Email or AI)

Goal: agents can browse and manage tickets. Test data comes from a seed script.

- [ ] 2.1 Add the Prisma models: `ticket` (status, category, student email/name, subject, summary) and `message` (direction, body, sender, timestamps)
- [ ] 2.2 Define shared Zod schemas for status (`open`, `resolved`, `closed`) and category (`general_question`, `technical_question`, `refund_request`)
- [ ] 2.3 Seed script that generates ~50 realistic sample tickets with message threads
- [ ] 2.4 `GET /tickets` with filters (status, category, search by subject/email), sorting (created, updated), and pagination
- [ ] 2.5 `GET /tickets/:id` returning the ticket with its full message thread
- [ ] 2.6 `PATCH /tickets/:id` to change status and category
- [ ] 2.7 Ticket list page with TanStack Table: columns, sort headers, status/category filters, search box, pagination
- [ ] 2.8 Keep filters and sorting in the URL so views can be bookmarked and shared
- [ ] 2.9 Ticket detail page: header (subject, student, status, category) and message thread
- [ ] 2.10 Status and category dropdowns on the detail page
- [ ] 2.11 Tests: filter/sort/pagination queries, input validation, status and category updates

**Done when:** an agent can find, open, and update any seeded ticket.

---

## Phase 3: Email In and Out

Goal: real emails become tickets, and agents can reply by email.

- [ ] 3.1 Set up a Postmark server, an inbound stream, and a test sending domain
- [ ] 3.2 Add `POST /webhooks/inbound`, protected by a shared secret
- [ ] 3.3 Validate the Postmark payload with Zod
- [ ] 3.4 Create a new ticket + inbound message from an email (using `StrippedTextReply`, falling back to `TextBody`)
- [ ] 3.5 Skip duplicate deliveries by storing and checking the Postmark `MessageID`
- [ ] 3.6 Thread replies: read the ticket ID from `MailboxHash` and add the message to that ticket
- [ ] 3.7 Decide and implement what a reply does to a ticket's status (for example, a reply to a resolved ticket sets it back to open). **Needs a decision on Resolved vs. Closed.**
- [ ] 3.8 Filter out auto-replies, bounces, and high-spam-score emails (store them as rejected, don't create tickets)
- [ ] 3.9 Store attachment metadata (name, type, size); decide later whether to store the files themselves
- [ ] 3.10 Reply composer on the ticket detail page
- [ ] 3.11 Send replies through Postmark with `Reply-To: support+<ticketId>@<domain>` and save them as outbound messages
- [ ] 3.12 Show sending errors to the agent instead of failing silently
- [ ] 3.13 Tests: replay saved sample payloads with curl/`bun test` for a new ticket, a reply, a duplicate, and an auto-reply

**Done when:** an email to the support address appears as a ticket, an agent replies, the student's reply lands on the same ticket, and sending the same webhook twice creates nothing new.

---

## Phase 4: Background Jobs and AI Classification

Goal: every new ticket is categorized automatically.

- [ ] 4.1 Set up pg-boss and a separate worker process (`bun run worker`)
- [ ] 4.2 Enqueue a `process-ticket` job when a ticket is created, with retries and exponential backoff
- [ ] 4.3 Add the Claude client wrapper (`@anthropic-ai/sdk`), with the model and effort set in config and API errors logged
- [ ] 4.4 Write the classification prompt and structured-output schema (category, confidence, `needs_human`, short reason)
- [ ] 4.5 Save the classification result on the ticket; leave tickets uncategorized if the job fails after its retries
- [ ] 4.6 Flag sensitive tickets with `needs_human` (wellbeing, safety, harassment, complaints) and show the flag in the list and detail views
- [ ] 4.7 Keep a record when an agent changes the AI's category (for measuring accuracy)
- [ ] 4.8 Build a small evaluation set: ~50 real or realistic tickets labeled by hand, and a script that reports classification accuracy
- [ ] 4.9 Tests: the job runs on ticket creation, failures retry, and a malformed AI response doesn't break the ticket

**Done when:** new tickets get a category within seconds, sensitive tickets are flagged, and the evaluation script reports accuracy.

---

## Phase 5: Knowledge Base, Summaries, and Suggested Replies

Goal: agents open a ticket and find a summary and a draft reply ready.

- [ ] 5.1 Decide where the knowledge base lives. Simplest start: Markdown files in `knowledge-base/` in the repo. **Needs a decision on the source.**
- [ ] 5.2 Load the knowledge base and build a stable, cacheable system prompt from it
- [ ] 5.3 Summary job: summarize the message thread; regenerate when a new message arrives
- [ ] 5.4 Show the summary at the top of the ticket detail page
- [ ] 5.5 Add the `ai_draft` model (text, citations, model, created timestamp)
- [ ] 5.6 Draft-reply job: knowledge base as document blocks with citations; instruct the model to say when the knowledge base has no answer instead of guessing
- [ ] 5.7 Confirm prompt caching works (check that cache reads show up in the API's usage numbers)
- [ ] 5.8 Show the draft in the reply composer with "Use draft", "Regenerate", and the cited articles
- [ ] 5.9 Skip drafting for `needs_human` tickets and for refund requests (agents write those)
- [ ] 5.10 Track whether each draft was sent as is, edited, or discarded
- [ ] 5.11 Extend the evaluation set: review drafts for 20–30 sample tickets for accuracy and tone
- [ ] 5.12 Tests: draft and summary jobs, the no-answer case, cache usage logged

**Done when:** most tickets have a useful summary and draft, each draft shows its sources, and agents can send it with one click after review.

---

## Phase 6: Dashboard

Goal: managers and agents see how support is going.

- [ ] 6.1 Stats endpoint: open/resolved/closed counts, tickets by category, tickets created per day
- [ ] 6.2 Response-time stats: median time to first reply and time to resolution
- [ ] 6.3 AI stats: classification override rate, and the share of drafts sent as is / edited / discarded
- [ ] 6.4 Dashboard page with stat tiles and charts
- [ ] 6.5 Quick links from the dashboard to filtered ticket lists (for example, "Open refund requests")

**Done when:** the dashboard shows current numbers that match the ticket list.

---

## Phase 7: Deployment and Hardening

Goal: running in production, safely.

- [ ] 7.1 Dockerfiles for the web app and the worker
- [ ] 7.2 Deploy to the chosen host with a managed Postgres instance. **Needs a decision on hosting.**
- [ ] 7.3 Configure the production domain in Postmark (SPF, DKIM, Return-Path DNS records)
- [ ] 7.4 Store secrets in the host's secret manager (database URL, Postmark token, Anthropic API key, webhook secret, admin credentials)
- [ ] 7.5 Run migrations and the admin seed on deploy
- [ ] 7.6 Structured logging and error monitoring for the API and the worker
- [ ] 7.7 Rate limiting on the login and webhook endpoints
- [ ] 7.8 Daily database backups, with a test restore
- [ ] 7.9 Data retention: decide how long tickets are kept, and whether student details are stripped before AI calls. **Needs a privacy/compliance decision.**
- [ ] 7.10 Smoke test in production: send a real email end to end

**Done when:** a real student email is received, classified, drafted, answered, and threaded in production.

---

## Phase 8 (Optional): Auto-Send for Safe Cases

Start only after Phase 5 data shows drafts are reliably sent without edits.

- [ ] 8.1 Admin settings: auto-send on/off per category, minimum confidence, and a global off switch
- [ ] 8.2 Never auto-send refund requests or `needs_human` tickets
- [ ] 8.3 Auto-send only when the draft cites at least one knowledge base article
- [ ] 8.4 Audit log for every auto-sent reply (draft, citations, confidence, model)
- [ ] 8.5 Mark auto-sent replies in the ticket thread so agents can review them
- [ ] 8.6 Shadow mode first: record what would have been auto-sent, compare with what agents sent, then turn it on

---

## Decisions Needed

| Decision | Needed before |
|---|---|
| Difference between Resolved and Closed; what a student reply does to each | Phase 3 (task 3.7) |
| Can Postmark be used, or must mail stay in Google Workspace / Microsoft 365? | Phase 3 |
| Where the knowledge base comes from and who maintains it | Phase 5 (task 5.1) |
| Which topics count as sensitive and always go to a person | Phase 4 (task 4.6) |
| Hosting provider and any data-residency requirements | Phase 7 |
| Privacy rules for sending student data to the AI provider | Phase 4 (before real data is sent) |
| Whether to auto-send at all | Phase 8 |
