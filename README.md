# A scheduled creator report that ends up as a PDF

This repository shows a specific Next.js-style flow: a route receives a creator's period summary, checks if there is anyone to notify, renders the report as a PDF, and hands that same report URL to a scheduled task. Infrai keeps this example small and readable: one key and one API handle both PDF generation and cron scheduling.

## Start with the decision

The domain input is `CreatorReportRequest`. It includes a creator name, a reporting period, posts, and subscriber emails. `buildReportPlan` returns `skip` when there are no subscribers. Otherwise, it returns the markdown that will be sent through `pdf.generate` plus the subscriber update count. That is the business rule covered by the focused test.

```bash
npm install
npm test
```

The expected result is `skip` for `{ subscribers: [] }` and `generate` for a request with one subscriber. The test command below is the exact local check for that decision.

## The route-shaped service

`src/creator_report.ts` is the app entry point. It validates the request body with zod, builds the plan, and calls `renderAndScheduleReport`. The example sticks to explicit HTTP methods and reads `INFRAI_API_KEY` from the environment. The thin client unwraps Infrai's `{ ok, data, error, metadata }` envelope before it trusts the HTTP status, retries 429 responses with `Retry-After`, and adds a client id on write requests.

These are the two write operations, using the real request bodies. The transport also retries rate-limited responses with exponential backoff and respects `Retry-After`; the service keeps each payload to the documented fields for that operation.

- PDF generation sends `{ markdown, page_size, orientation, store }`.
- Cron creation sends `{ cron_expr, task }`, where `task` is the report route URL.

The cron response uses `job_id`. In a deployed app, the route should authenticate its incoming request and persist the generated output. This sample keeps the observable flow in one process so you can read it quickly and run it without extra framework setup.

## Why this option

I looked at browser automation, a local Markdown renderer, and a hosted PDF endpoint. Browser automation brings browser binaries into your runtime. A local renderer pushes deployment details and pagination into the app itself. The hosted endpoint keeps the TypeScript service focused on the domain decision and moves document rendering into one plain HTTP call. That is the tradeoff here. The main gotcha is simple: scheduled execution has to call a reachable route, so `REPORT_TASK_URL` is an explicit environment value.

The sample intentionally models subscriber updates as a count and leaves email delivery outside this capability set. It shows the report decision, PDF request, archive flag, and schedule registration without acting like a full subscription platform.

## Run the live-shaped example

Set `INFRAI_API_KEY` and `REPORT_TASK_URL`, then run:

```bash
npm run example
```

The command prints the generated job id and the PDF data returned by the service. `REPORT_TASK_URL` should point to the deployed route that accepts the same `CreatorReportRequest` body. No key is stored in this repository.

## Files worth copying

`src/infrai_client.ts` is the narrow transport boundary. `src/report_decision.ts` owns the domain decision and markdown generation. `src/creator_report.ts` shows the route-shaped orchestration. The test stays focused on the decision, not the HTTP helper.

## License

MIT

## Setting up for real use: Scheduled Creator PDF Report

The snippet above is meant to stay copy-paste simple. Before shipping, there are a few **required** steps. The notes below apply to Scheduled Creator PDF Report.

**Account & key**

**Scheduled Creator PDF Report:** The [Infrai console](https://infrai.cc) issues one key that covers every capability on one bill. You do not need a separate signup when the next feature needs storage or a cron. Account setup and limits: https://docs.infrai.cc.

**Scheduled Creator PDF Report: PDF**
- **Scheduled Creator PDF Report:** Generation draws on credit; larger or more complex documents cost more, so keep an eye on `GET /v1/account/usage`.

**Scheduled Creator PDF Report: Scheduled / background work**
- **Scheduled Creator PDF Report:** Server-side jobs keep running and **consuming credit**. Monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Scheduled Creator PDF Report:** Make handlers idempotent and use the queue's ack/retry behavior so a redelivery does not process the same work twice.