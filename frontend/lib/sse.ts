import { API_URL, handleUnauthorized, tokenStore, wakeNotice } from "./api";

export interface SSEEvent {
  event: string;
  data: unknown;
}

/**
 * POST a JSON body and read a text/event-stream response.
 * EventSource can't POST, so we parse the stream by hand.
 */
export async function streamChat(
  body: { message: string; conversation_id?: string | null },
  onEvent: (e: SSEEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  };
  const t = tokenStore.get();
  if (t) headers.Authorization = `Bearer ${t}`;

  const payload: Record<string, unknown> = { message: body.message };
  if (body.conversation_id) payload.conversation_id = body.conversation_id;

  // Flag a slow first byte as "waking the server" so a cold start reads as loading.
  let markedSlow = false;
  const slowTimer = setTimeout(() => {
    markedSlow = true;
    wakeNotice._inc();
  }, 4000);
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal,
    });
  } finally {
    clearTimeout(slowTimer);
    if (markedSlow) wakeNotice._dec();
  }

  if (res.status === 401) {
    handleUnauthorized();
    throw new Error("Please log in again");
  }
  if (!res.ok || !res.body) {
    let msg = "Genie couldn't answer just now.";
    try {
      const j = await res.json();
      if (j?.message) msg = j.message;
    } catch {
      /* ignore */
    }
    onEvent({ event: "error", data: { message: msg } });
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const flush = (block: string) => {
    let event = "message";
    const dataLines: string[] = [];
    for (const raw of block.split("\n")) {
      const line = raw.replace(/\r$/, "");
      if (!line || line.startsWith(":")) continue;
      const idx = line.indexOf(":");
      const field = idx === -1 ? line : line.slice(0, idx);
      let value = idx === -1 ? "" : line.slice(idx + 1);
      if (value.startsWith(" ")) value = value.slice(1);
      if (field === "event") event = value;
      else if (field === "data") dataLines.push(value);
    }
    if (!dataLines.length && event === "message") return;
    const rawData = dataLines.join("\n");
    let data: unknown = rawData;
    try {
      data = rawData ? JSON.parse(rawData) : {};
    } catch {
      /* keep string */
    }
    onEvent({ event, data });
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    buffer = buffer.replace(/\r\n/g, "\n");
    let sep: number;
    while ((sep = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      flush(block);
    }
  }
  if (buffer.trim()) flush(buffer);
}
