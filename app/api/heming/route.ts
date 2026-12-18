/**
 * API Hợp lá số (`/api/heming`) dùng `agy` ACP + `tuvi_get_heming_knowledge`.
 */
import { runHemingReading } from '@/lib/local-agent/session-manager';
import { createLegacyDeltaStream } from '@/lib/local-agent/sse';
import type { ZiweiChart } from '@/lib/ziwei/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface HemingBody {
  chartA?: ZiweiChart;
  chartB?: ZiweiChart;
  question?: string;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as HemingBody;
  const chartA = body.chartA;
  const chartB = body.chartB;

  if (!chartA?.birthInfo || !chartB?.birthInfo) {
    return new Response('chartA and chartB are required', { status: 400 });
  }

  return createLegacyDeltaStream(async sendDelta => {
    let hasText = false;
    await runHemingReading({
      chartA,
      chartB,
      question: body.question,
      signal: req.signal,
      onEvent: ev => {
        if (ev.type === 'agent_text') {
          hasText = true;
          sendDelta(ev.text);
        } else if (ev.type === 'notice' && ev.level === 'error') {
          sendDelta(`${hasText ? '\n\n' : ''}> ${ev.message}`);
        }
      },
    });
  });
}
