import Anthropic from "@anthropic-ai/sdk";

// ─────────────────────────────────────────────────────────────
// AI provider abstraction. Claude (Anthropic) is the default
// reasoning engine; OpenAI is an optional fallback. When neither is
// configured, callers fall back to the deterministic local engine so
// the entire product remains demoable offline.
// ─────────────────────────────────────────────────────────────

export type AiProvider = "anthropic" | "openai" | "local";

export function activeProvider(): AiProvider {
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.OPENAI_API_KEY) return "openai";
  return "local";
}

export interface CompleteOptions {
  system: string;
  prompt: string;
  maxTokens?: number;
  temperature?: number;
  json?: boolean;
}

/**
 * Returns model text, or `null` when no provider is configured (the
 * signal for callers to use their deterministic fallback). Network or
 * provider errors also resolve to `null` rather than throwing.
 */
export async function complete(opts: CompleteOptions): Promise<string | null> {
  const provider = activeProvider();
  try {
    if (provider === "anthropic") return await completeAnthropic(opts);
    if (provider === "openai") return await completeOpenAI(opts);
  } catch (err) {
    console.error("[ai] provider error, falling back to local:", err);
  }
  return null;
}

async function completeAnthropic(opts: CompleteOptions): Promise<string> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });
  const model = process.env.ANTHROPIC_MODEL || "claude-opus-4-8";
  const res = await client.messages.create({
    model,
    max_tokens: opts.maxTokens ?? 1200,
    temperature: opts.temperature ?? 0.4,
    system: opts.system + (opts.json ? "\n\nRespond ONLY with valid minified JSON, no prose." : ""),
    messages: [{ role: "user", content: opts.prompt }],
  });
  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  return text;
}

async function completeOpenAI(opts: CompleteOptions): Promise<string> {
  const model = process.env.OPENAI_MODEL || "gpt-4o";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: opts.maxTokens ?? 1200,
      temperature: opts.temperature ?? 0.4,
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
      messages: [
        { role: "system", content: opts.system },
        { role: "user", content: opts.prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}`);
  const data = (await res.json()) as any;
  return data.choices?.[0]?.message?.content ?? "";
}

/** Extract a JSON object from a possibly-fenced model response. */
export function parseJson<T>(text: string | null): T | null {
  if (!text) return null;
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const startArr = cleaned.indexOf("[");
  const begin = startArr !== -1 && (start === -1 || startArr < start) ? startArr : start;
  if (begin === -1) return null;
  try {
    return JSON.parse(cleaned.slice(begin)) as T;
  } catch {
    return null;
  }
}
