import { z } from "zod";

export const CreatorReportRequest = z.object({
  creator: z.string().min(1),
  period: z.string().min(1),
  posts: z.array(z.object({ title: z.string(), views: z.number().int().nonnegative() })),
  subscribers: z.array(z.string().email())
});
export type CreatorReportRequest = z.infer<typeof CreatorReportRequest>;

export function buildReportPlan(input: CreatorReportRequest) {
  if (input.subscribers.length === 0) return { action: "skip" as const, subscriberCount: 0, markdown: "" };
  const totalViews = input.posts.reduce((sum, post) => sum + post.views, 0);
  const lines = input.posts.map((post) => `- ${post.title}: ${post.views} views`).join("\n");
  return {
    action: "generate" as const,
    subscriberCount: input.subscribers.length,
    markdown: `# ${input.creator} creator report\n\nPeriod: ${input.period}\n\nTotal views: ${totalViews}\n\n${lines}`
  };
}
