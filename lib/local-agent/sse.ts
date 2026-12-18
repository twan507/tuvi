/**
 * Tiện ích tạo ReadableStream SSE dùng chung cho các route `/api/agent/*`,
 * `/api/interpret` và `/api/heming`.
 */
import type { AgentStreamEvent } from './types';

export const SSE_HEADERS: Record<string, string> = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
};

export function createAgentEventStream(
  runner: (emit: (ev: AgentStreamEvent) => void) => Promise<void>,
): Response {
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const safeEnqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(enc.encode(chunk));
        } catch {
          closed = true;
        }
      };

      const emit = (ev: AgentStreamEvent) => {
        safeEnqueue(`data: ${JSON.stringify(ev)}\n\n`);
      };

      try {
        await runner(emit);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        emit({ type: 'notice', level: 'error', message: msg });
        emit({ type: 'turn_ended', stopReason: 'error' });
      } finally {
        safeEnqueue('data: [DONE]\n\n');
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // Stream already closed by client abort
          }
        }
      }
    },
  });

  return new Response(stream, { headers: SSE_HEADERS });
}

export function createLegacyDeltaStream(
  runner: (sendDelta: (text: string) => void) => Promise<void>,
): Response {
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const safeEnqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(enc.encode(chunk));
        } catch {
          closed = true;
        }
      };

      const sendDelta = (text: string) => {
        if (!text || closed) return;
        for (let i = 0; i < text.length; i += 300) {
          safeEnqueue(
            `data: ${JSON.stringify({ delta: { text: text.slice(i, i + 300) } })}\n\n`,
          );
        }
      };

      try {
        await runner(sendDelta);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        sendDelta(`\n\nLỗi xử lý: ${msg}`);
      } finally {
        safeEnqueue('data: [DONE]\n\n');
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // Stream already closed
          }
        }
      }
    },
  });

  return new Response(stream, { headers: SSE_HEADERS });
}
