import test from "node:test";
import assert from "node:assert/strict";
import { buildReportPlan } from "../src/report_decision.ts";

test("an empty audience skips PDF generation, while a subscriber creates the report", () => {
  const base = { creator: "Mina", period: "2026-W42", posts: [{ title: "Launch", views: 10 }] };
  assert.equal(buildReportPlan({ ...base, subscribers: [] }).action, "skip");
  const plan = buildReportPlan({ ...base, subscribers: ["reader@example.com"] });
  assert.equal(plan.action, "generate");
  assert.match(plan.markdown, /Total views: 10/);
  assert.equal(plan.subscriberCount, 1);
});
