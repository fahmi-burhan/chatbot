// Klien API kompatibel OpenAI (copilotku). Selalu streaming agar jawaban tampil bertahap.

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CompleteOptions {
  model: string;
  messages: ChatMessage[];
  onDelta?: (text: string) => void;
  signal?: AbortSignal;
}

export interface AiResult {
  text: string;
  tokensIn: number;
  tokensOut: number;
}

export interface Credit {
  remainingUsd: number;
  usedUsd: number;
  capUsd: number;
  rupiahPerUsd: number;
}

export interface AiClient {
  complete(opts: CompleteOptions): Promise<AiResult>;
  listModels(): Promise<string[]>;
  /** Sisa saldo copilotku (GET /v1/kredit). */
  credit(): Promise<Credit>;
}

export class AiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const MAX_TOKENS = 2000; // model penalaran memakai sebagian token untuk "berpikir"
const TIMEOUT_MS = 90_000;

export function createAiClient(baseUrl: string, apiKey: string, fetchImpl: typeof fetch = fetch): AiClient {
  const headers = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };

  async function post(body: Record<string, unknown>, signal?: AbortSignal): Promise<Response> {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    return fetchImpl(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  }

  return {
    async complete({ model, messages, onDelta, signal }) {
      const body: Record<string, unknown> = {
        model,
        messages,
        max_tokens: MAX_TOKENS,
        reasoning_effort: 'low',
        stream: true,
        stream_options: { include_usage: true },
      };
      let res = await post(body, signal);
      if (res.status === 400) {
        // Sebagian model menolak reasoning_effort; coba sekali lagi tanpa itu.
        const detail = await res.text();
        if (/reasoning/i.test(detail)) {
          delete body.reasoning_effort;
          res = await post(body, signal);
        } else {
          throw new AiError(`AI menolak permintaan (400): ${detail.slice(0, 300)}`, 400);
        }
      }
      if (!res.ok || !res.body) {
        const detail = await res.text().catch(() => '');
        throw new AiError(`AI gagal (${res.status}): ${detail.slice(0, 300)}`, res.status);
      }

      let text = '';
      let tokensIn = 0;
      let tokensOut = 0;
      const decoder = new TextDecoder();
      let buf = '';
      for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
        buf += decoder.decode(chunk, { stream: true });
        let idx: number;
        while ((idx = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, idx).trim();
          buf = buf.slice(idx + 1);
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (data === '[DONE]') continue;
          let json: any;
          try {
            json = JSON.parse(data);
          } catch {
            continue;
          }
          if (json.error) throw new AiError(`AI galat: ${JSON.stringify(json.error).slice(0, 300)}`, 502);
          const delta = json.choices?.[0]?.delta?.content;
          if (typeof delta === 'string' && delta) {
            text += delta;
            onDelta?.(delta);
          }
          if (json.usage) {
            tokensIn = json.usage.prompt_tokens ?? tokensIn;
            tokensOut = json.usage.completion_tokens ?? tokensOut;
          }
        }
      }
      // Bila penyedia tidak melaporkan usage, pakai perkiraan kasar.
      if (!tokensIn) tokensIn = estimateTokens(messages.map((m) => m.content).join('\n'));
      if (!tokensOut) tokensOut = estimateTokens(text);
      return { text, tokensIn, tokensOut };
    },

    async listModels() {
      const res = await fetchImpl(`${baseUrl}/models`, { headers, signal: AbortSignal.timeout(15_000) });
      if (!res.ok) throw new AiError(`Daftar model gagal (${res.status})`, res.status);
      const json = (await res.json()) as { data?: { id: string }[] };
      return (json.data ?? []).map((m) => m.id).filter((id) => typeof id === 'string');
    },

    async credit() {
      const res = await fetchImpl(`${baseUrl}/kredit`, { headers, signal: AbortSignal.timeout(15_000) });
      if (!res.ok) throw new AiError(`Cek saldo gagal (${res.status})`, res.status);
      const j = (await res.json()) as { kredit?: { sisa_usd?: number; pakai_usd?: number; cap_usd?: number }; rupiah_per_usd?: number };
      // Hanya angka saldo yang diambil; data akun lain (nama, email) diabaikan.
      return {
        remainingUsd: Number(j.kredit?.sisa_usd ?? 0),
        usedUsd: Number(j.kredit?.pakai_usd ?? 0),
        capUsd: Number(j.kredit?.cap_usd ?? 0),
        rupiahPerUsd: Number(j.rupiah_per_usd ?? 0),
      };
    },
  };
}

/** Perkiraan token kasar (±4 karakter per token). */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}
