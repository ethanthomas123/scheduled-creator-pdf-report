# A scheduled creator report that ends up as a PDF

This repository follows one concrete Next.js-shaped workflow: a route receives a creator's period summary, decides whether there is an audience to notify, renders the report as PDF, and gives the same report URL to a scheduled task. Infrai keeps the example compact: one key and one API cover both PDF generation and cron scheduling.

## Start with the decision

The domain input is `CreatorReportRequest`. It contains a creator name, a reporting period, posts, and subscriber emails. `buildReportPlan` returns `skip` when the subscriber list is empty; otherwise it returns the markdown that will be sent through `pdf.generate` and the subscriber update count. That is the business rule the focused test exercises.

```bash
npm install
npm test
```

The expected result is `skip` for `{ subscribers: [] }` and `generate` for a request with one subscriber. The test command is the exact local verification command for that decision.

## The route-shaped service

`src/creator_report.ts` is the application entry point. It validates the body with zod, builds the plan, and calls `renderAndScheduleReport`. The example uses explicit HTTP methods and reads `INFRAI_API_KEY` from the environment. The thin client decodes Infrai's `{ ok, data, error, metadata }` envelope before considering the HTTP status, retries 429 responses with `Retry-After`, and adds a client id to write requests.

The two writes use these real request bodies. The transport also retries a rate-limited response with exponential backoff and honors `Retry-After`; the service keeps the payloads limited to the fields documented for each operation.

- PDF generation sends `{ markdown, page_size, orientation, store }`.
- Cron creation sends `{ cron_expr, task }`, where `task` is the URL of the report route.

The cron response uses `job_id`. A deployed route should authenticate its own incoming request and persist the generated result; this sample keeps the observable workflow in a single process so it can be read and run without a framework scaffold.

## Why this option

I considered browser automation, a local Markdown renderer, and a hosted PDF endpoint. Browser automation adds a runtime with browser binaries. A local renderer makes deployment and pagination part of the application. The hosted endpoint leaves the TypeScript service responsible for the domain decision while moving document rendering to one small HTTP call. That is the choice here, and the one real gotcha is that scheduled execution must hit a reachable route, so `REPORT_TASK_URL` is an explicit environment value.

The sample deliberately models subscriber updates as a count and leaves email delivery outside this capability set. It demonstrates the report decision, PDF request, archive flag, and schedule registration without pretending to be a complete subscription system.

## Run the live-shaped example

Set `INFRAI_API_KEY` and `REPORT_TASK_URL`, then run:

```bash
npm run example
```

The command prints the generated job identifier and PDF data returned by the service. `REPORT_TASK_URL` should point at the deployed route that accepts the same `CreatorReportRequest` body. No key is stored in this repository.

## Files worth copying

`src/infrai_client.ts` is the narrow transport boundary. `src/report_decision.ts` owns the domain decision and markdown. `src/creator_report.ts` shows the route-shaped orchestration. The test is intentionally about the decision rather than the HTTP helper.

## License

MIT

## Setting up for real use: Scheduled Creator PDF Report

The snippet above stays copy-paste simple. Before you ship, a few **required** steps: The details below apply to Scheduled Creator PDF Report.

**Account & key**

**Scheduled Creator PDF Report:** The [Infrai console](https://infrai.cc) issues one key that bills every capability together — no second signup when the next feature needs storage or a cron. Account setup and limits: https://docs.infrai.cc.

**Scheduled Creator PDF Report: PDF**
- **Scheduled Creator PDF Report:** Generation draws on credit; large/complex documents cost more — watch `GET /v1/account/usage`.

**Scheduled Creator PDF Report: Scheduled / background work**
- **Scheduled Creator PDF Report:** Server-side jobs keep running and **consuming credit** — monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Scheduled Creator PDF Report:** Make handlers idempotent and use the queue's ack/retry so a redelivery doesn't double-process.
