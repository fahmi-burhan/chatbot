export class ApiError extends Error {
  status: number;
  code: string;
  errors: Record<string, string>;
  constructor(status: number, code: string, message: string, errors: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

/** Panggil API JSON. Mengembalikan `data`; melempar ApiError bila ditolak. */
export async function api<T = unknown>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers, credentials: 'same-origin' });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Tidak bisa terhubung ke server. Periksa koneksi Anda.');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    throw new ApiError(res.status, body?.code ?? 'ERROR', body?.message ?? `Terjadi kesalahan (${res.status}).`, body?.errors ?? {});
  }
  return body.data as T;
}

export interface SseEvent {
  event: string;
  data: any;
}

/** POST yang dijawab dengan SSE. Penolakan JSON dilempar sebagai ApiError. */
export async function postStream(url: string, payload: unknown, onEvent: (e: SseEvent) => void): Promise<void> {
  let res: Response;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Tidak bisa terhubung ke server. Periksa koneksi Anda.');
  }
  if (!res.headers.get('content-type')?.includes('text/event-stream')) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.code ?? 'ERROR', body?.message ?? `Terjadi kesalahan (${res.status}).`);
  }
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buf.indexOf('\n\n')) >= 0) {
      const block = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      let event = 'message';
      let data = '';
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data += line.slice(5).trim();
      }
      if (!data) continue;
      try {
        onEvent({ event, data: JSON.parse(data) });
      } catch {
        /* abaikan blok rusak */
      }
    }
  }
}
