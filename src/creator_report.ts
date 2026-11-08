import { InfraiClient } from "./infrai_client.ts";
import { CreatorReportRequest, buildReportPlan } from "./report_decision.ts";

export async function renderAndScheduleReport(raw: unknown) {
  const input = CreatorReportRequest.parse(raw);
  const plan = buildReportPlan(input);
  if (plan.action === "skip") return plan;
  const key = process.env.INFRAI_API_KEY;
  const taskUrl = process.env.REPORT_TASK_URL;
  if (!key || !taskUrl) throw new Error("INFRAI_API_KEY and REPORT_TASK_URL are required");
  const client = new InfraiClient(key);
  const pdf = await client.generatePdf(plan.markdown);
  const schedule = await client.scheduleReport("0 9 * * 1", taskUrl);
  return { action: plan.action, subscriberCount: plan.subscriberCount, pdf, schedule };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sample = { creator: "Mina", period: "2026-W42", posts: [{ title: "Behind the launch", views: 1840 }], subscribers: ["reader@example.com"] };
  renderAndScheduleReport(sample).then((result) => console.log(JSON.stringify(result, null, 2))).catch((error) => { console.error(error.message); process.exitCode = 1; });
}
