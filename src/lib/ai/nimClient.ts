/**
 * NVIDIA NIM client — OpenAI-compatible API
 * Free tier: https://build.nvidia.com
 * Model: meta/llama-3.3-70b-instruct (latest free, strong instruction following)
 */

const NIM_BASE_URL = "https://integrate.api.nvidia.com/v1";
const NIM_MODEL = "meta/llama-3.3-70b-instruct";

interface NIMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface NIMResponse {
  choices: Array<{
    message: { content: string };
    finish_reason: string;
  }>;
}

export async function nimChat({
  system,
  user,
  maxTokens = 2000,
}: {
  system: string;
  user: string;
  maxTokens?: number;
}): Promise<string> {
  const apiKey = process.env.NVIDIA_NIM_API_KEY;
  if (!apiKey) throw new Error("NVIDIA_NIM_API_KEY environment variable is not set");

  const messages: NIMMessage[] = [
    { role: "system", content: system },
    { role: "user", content: user },
  ];

  const res = await fetch(`${NIM_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: NIM_MODEL,
      messages,
      max_tokens: maxTokens,
      temperature: 0.7,
      top_p: 1,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`NVIDIA NIM API error ${res.status}: ${err}`);
  }

  const data: NIMResponse = await res.json();
  return data.choices[0]?.message?.content ?? "";
}
