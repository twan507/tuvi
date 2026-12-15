/**
 * Local-only addition (not part of upstream): answers the chart page's
 * `/api/interpret` calls from the open dataset instead of an AI model.
 * Same SSE shape the panels already read: `data: {"delta":{"text":"…"}}`.
 */
import { lookupDay } from '@/lib/local-dataset/calendar';
import { buildAnswer, type ChartRecord } from '@/lib/local-dataset/answer';
import { getChartLine } from '@/lib/local-dataset/store';
import type { ZiweiChart } from '@/lib/ziwei/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface Body {
  chart?: ZiweiChart;
  messages?: { role: string; content: string }[];
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Body;
  const chart = body.chart;
  const bi = chart?.birthInfo;
  const question = [...(body.messages ?? [])].reverse().find(m => m.role === 'user')?.content ?? '';
  if (!chart || !bi || !Number.isInteger(bi.hour) || (bi.gender !== 'male' && bi.gender !== 'female')) {
    return new Response('chart.birthInfo is required', { status: 400 });
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (text: string) => {
        if (closed) return;
        // Small events: the panels split each network chunk on newlines without buffering.
        for (let i = 0; i < text.length; i += 300) {
          controller.enqueue(enc.encode(`data: ${JSON.stringify({ delta: { text: text.slice(i, i + 300) } })}\n\n`));
        }
      };
      try {
        const day = await lookupDay(bi.year, bi.month, bi.day);
        if (!day) {
          send(`Bộ dữ liệu không có ngày ${bi.year}-${bi.month}-${bi.day} (chỉ hỗ trợ 1800–2099).`);
        } else {
          const key = `${day.k}-${bi.hour}-${bi.gender}`;
          let notified = false;
          const line = await getChartLine(day.jz, key, msg => {
            // Show only the first status line; later ones would pile up in the message.
            if (!notified) {
              notified = true;
              send(`*${msg}*\n\n`);
            }
          });
          if (!line) send(`Không tìm thấy lá số ${key} trong bộ dữ liệu.`);
          else send(buildAnswer(JSON.parse(line) as ChartRecord, chart, question));
        }
      } catch (e) {
        send(`Lỗi khi tra dữ liệu: ${e instanceof Error ? e.message : String(e)}`);
      } finally {
        controller.enqueue(enc.encode('data: [DONE]\n\n'));
        closed = true;
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
    },
  });
}
