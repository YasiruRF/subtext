export type AIProviderId =
  | "openai"
  | "anthropic"
  | "gemini"
  | "nvidia"
  | "openrouter"
  | "heuristic";

export interface ProviderCredential {
  provider: AIProviderId;
  apiKey: string;
  model?: string;
}

export interface ProviderMetadata {
  id: AIProviderId;
  name: string;
  defaultModel: string;
  suggestedModels: string[];
  keyPlaceholder: string;
  docsUrl: string;
}

export const PROVIDER_CATALOG: ProviderMetadata[] = [
  {
    id: "openai",
    name: "OpenAI",
    defaultModel: "gpt-4o-mini",
    suggestedModels: ["gpt-4o-mini", "gpt-4o"],
    keyPlaceholder: "sk-...",
    docsUrl: "https://platform.openai.com/api-keys"
  },
  {
    id: "anthropic",
    name: "Anthropic Claude",
    defaultModel: "claude-3-5-sonnet-latest",
    suggestedModels: [
      "claude-3-7-sonnet-latest",
      "claude-3-5-sonnet-latest",
      "claude-3-5-haiku-latest"
    ],
    keyPlaceholder: "sk-ant-...",
    docsUrl: "https://console.anthropic.com/settings/keys"
  },
  {
    id: "gemini",
    name: "Google Gemini",
    defaultModel: "gemini-2.5-flash",
    suggestedModels: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"],
    keyPlaceholder: "AIzaSy...",
    docsUrl: "https://aistudio.google.com/app/apikey"
  },
  {
    id: "nvidia",
    name: "NVIDIA NIM",
    defaultModel: "nvidia/nemotron-3-super-120b-a12b",
    suggestedModels: [
      "nvidia/nemotron-3-super-120b-a12b",
      "meta/llama-3.3-70b-instruct",
      "deepseek-ai/deepseek-r1"
    ],
    keyPlaceholder: "nvapi-...",
    docsUrl: "https://build.nvidia.com"
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    defaultModel: "google/gemini-2.5-flash",
    suggestedModels: [
      "google/gemini-2.5-flash",
      "anthropic/claude-3.5-sonnet",
      "openai/gpt-4o-mini",
      "meta-llama/llama-3.3-70b-instruct:free"
    ],
    keyPlaceholder: "sk-or-v1-...",
    docsUrl: "https://openrouter.ai/keys"
  },
  {
    id: "heuristic",
    name: "Offline Pragmatic Simulator (No Key Demo)",
    defaultModel: "subtext-symbolic-v1",
    suggestedModels: ["subtext-symbolic-v1"],
    keyPlaceholder: "No API key required",
    docsUrl: ""
  }
];

// Under the API routes' maxDuration (60s) so we fail with a message, not a killed function.
const AI_TIMEOUT_MS = 50000;

/**
 * Strips reasoning (<think>...</think>, a dangling </think> with no opener, or an
 * unclosed <think> from a truncated reply) and markdown fences, then extracts JSON.
 * `finishReason` is only used to make the error say why it failed.
 */
export function parseStructuredJson<T>(rawText: string, finishReason?: string): T {
  const close = rawText.toLowerCase().lastIndexOf("</think>");
  const withoutThink = (
    close !== -1 ? rawText.slice(close + "</think>".length) : rawText.replace(/<think>[\s\S]*$/i, "")
  ).trim();
  const fencedMatch = withoutThink.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch?.[1]?.trim() ?? withoutThink;

  const fail = (why: string) =>
    new Error(
      `Model output ${why}${finishReason ? ` (finish_reason: ${finishReason})` : ""}. ` +
        `Output starts: ${JSON.stringify(rawText.slice(0, 200))}`
    );

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw fail("did not contain a valid JSON object");
  }

  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as T;
  } catch {
    throw fail("contained malformed JSON");
  }
}

export async function callProviderJson<T>(params: {
  credential: ProviderCredential;
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
}): Promise<{ data: T; modelUsed: string }> {
  const { credential, systemPrompt, userPrompt, temperature = 0.25 } = params;
  const catalogEntry = PROVIDER_CATALOG.find((p) => p.id === credential.provider);
  const model =
    credential.model?.trim() || catalogEntry?.defaultModel || "gpt-4o-mini";

  const apiKey = credential.apiKey?.trim();
  if (!apiKey && credential.provider !== "heuristic") {
    throw new Error(`Missing API key for provider '${credential.provider}'.`);
  }

  // 1. Anthropic Claude Messages API
  if (credential.provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model,
        max_tokens: 2400,
        temperature,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }]
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS)
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Anthropic API error (${res.status}): ${errBody.slice(0, 220)}`);
    }

    const json = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    const text =
      json.content?.find((c) => c.type === "text")?.text ?? "";
    return {
      data: parseStructuredJson<T>(text),
      modelUsed: `anthropic/${model}`
    };
  }

  // 2. Google Gemini generateContent API
  if (credential.provider === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }]
          }
        ],
        generationConfig: {
          temperature,
          responseMimeType: "application/json"
        }
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS)
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${errBody.slice(0, 220)}`);
    }

    const json = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    return {
      data: parseStructuredJson<T>(text),
      modelUsed: `gemini/${model}`
    };
  }

  // 3. OpenAI / NVIDIA NIM / OpenRouter (OpenAI-compatible Chat Completions)
  const baseUrl =
    credential.provider === "nvidia"
      ? "https://integrate.api.nvidia.com/v1/chat/completions"
      : credential.provider === "openrouter"
        ? "https://openrouter.ai/api/v1/chat/completions"
        : "https://api.openai.com/v1/chat/completions";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`
  };
  if (credential.provider === "openrouter") {
    headers["HTTP-Referer"] = "https://subtext-forensics.vercel.app";
    headers["X-Title"] = "S.U.B.T.E.X.T. Pragmatic Forensics";
  }

  const bodyPayload: Record<string, unknown> = {
    model,
    temperature,
    // Reasoning models on NIM spend tokens thinking before the JSON; 2400 truncates them.
    max_tokens: credential.provider === "nvidia" ? 8192 : 2400,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ]
  };
  if (credential.provider === "openai") {
    bodyPayload.response_format = { type: "json_object" };
  }
  // Nemotron reasons by default; we only need the JSON. Scoped to Nemotron because
  // other NIM models may reject the unknown field.
  if (credential.provider === "nvidia" && /nemotron/i.test(model)) {
    bodyPayload.chat_template_kwargs = { enable_thinking: false };
  }

  const res = await fetch(baseUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(bodyPayload),
    signal: AbortSignal.timeout(AI_TIMEOUT_MS)
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(
      `${credential.provider.toUpperCase()} API error (${res.status}): ${errBody.slice(0, 220)}`
    );
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | null }; finish_reason?: string }>;
  };
  const choice = json.choices?.[0];
  return {
    data: parseStructuredJson<T>(choice?.message?.content ?? "", choice?.finish_reason),
    modelUsed: `${credential.provider}/${model}`
  };
}
