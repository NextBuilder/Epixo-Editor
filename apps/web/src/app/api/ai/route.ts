import { z } from "zod";
import { env, fail, first, guard, json, limit, newId, now, run, settings } from "@/lib/server";

const Image = z.object({ type: z.literal("image"), source: z.object({ type: z.literal("base64"), media_type: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]), data: z.string() }) });
const Text = z.object({ type: z.literal("text"), text: z.string() });
const Block = z.discriminatedUnion("type", [
  Text,
  Image,
  z.object({ type: z.literal("tool_use"), id: z.string().max(200), name: z.string().max(64), input: z.record(z.string(), z.unknown()) }),
  z.object({ type: z.literal("tool_result"), tool_use_id: z.string().max(200), content: z.union([z.string(), z.array(z.union([Text, Image])).max(20)]).optional(), is_error: z.boolean().optional() }),
  z.object({ type: z.literal("thinking"), thinking: z.string(), signature: z.string() }),
  z.object({ type: z.literal("redacted_thinking"), data: z.string() }),
]);
const Body = z.object({
  system: z.string().max(20_000).optional(),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.union([z.string(), z.array(Block).max(60)]) })).min(1).max(80),
  tools: z.array(z.object({ name: z.string().regex(/^[\w-]{1,64}$/), description: z.string().transform(s => s.slice(0, 1024)), input_schema: z.record(z.string(), z.unknown()).default({ type: "object", properties: {} }) })).max(24).optional(),
  max_tokens: z.number().int().min(256).max(8000).default(4096),
});

type Answer = { content?: unknown; stop_reason?: string; usage?: { input_tokens: number; output_tokens: number } };

export async function POST(req: Request) {
  const g = await guard(req, { auth: true, feature: "ai", rate: ["ai", 40, 60] });
  if (g.error) return g.error;
  const e = await env();
  if (!e.ANTHROPIC_API_KEY) return fail("AI is not switched on for this site yet.", 503);
  const raw = await req.text();
  if (raw.length > 4_000_000) return fail("That request is too large.", 413);
  let input: unknown = null;
  try {
    input = JSON.parse(raw);
  } catch {}
  const p = Body.safeParse(input);
  if (!p.success) return fail("Bad request");
  const id = g.user!.id;
  const take = await run("UPDATE users SET ai_credits = ai_credits - 1 WHERE id = ? AND ai_credits > 0", id);
  if (!take.meta.changes) return fail("You have used all your AI credits.", 402);
  const refund = () => run("UPDATE users SET ai_credits = ai_credits + 1 WHERE id = ?", id);
  // Caps the bill for the whole site, however many accounts someone makes.
  if (!(await limit("ai:site", (await settings()).ai_daily ?? (Number(e.AI_DAILY_LIMIT) || 500), 86400))) {
    await refund();
    return fail("AI is busy today. Try again tomorrow.", 429);
  }
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": e.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: e.AI_MODEL || "claude-sonnet-5-5", ...p.data }),
    signal: AbortSignal.timeout(180_000),
  }).catch(() => null);
  const out = r?.ok ? ((await r.json().catch(() => null)) as Answer | null) : null;
  if (!out) {
    await refund();
    console.error("AI request failed", r?.status, r && !r.bodyUsed ? (await r.text().catch(() => "")).slice(0, 500) : "");
    return fail("The AI service is busy. Try again in a moment.", r?.status === 429 ? 429 : 502);
  }
  if (out.usage) await run("INSERT INTO ai_usage (id, user_id, input_tokens, output_tokens, created_at) VALUES (?, ?, ?, ?, ?)", newId(12), id, out.usage.input_tokens, out.usage.output_tokens, now());
  const left = await first<{ ai_credits: number }>("SELECT ai_credits FROM users WHERE id = ?", id);
  return json({ content: out.content, stop_reason: out.stop_reason, usage: out.usage, credits: left?.ai_credits ?? 0 });
}
