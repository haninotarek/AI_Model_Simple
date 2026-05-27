/**
 * SSE helpers. Frames each chunk as `data: {json}\n\n` so clients can use
 * the standard `EventSource` or a fetch+ReadableStream reader.
 */

export type StreamEvent =
  | { type: "token"; value: string }
  | { type: "done"; chatId: string; messageId: string }
  | { type: "error"; message: string };

const encoder = new TextEncoder();

export function encodeSSE(event: StreamEvent): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
}

export function sseHeaders(): HeadersInit {
  return {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  };
}
