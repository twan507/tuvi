/**
 * API tương thích ngược cho `/api/interpret`: chạy qua lớp agent `agy` + cache đĩa
 * và phát đúng format SSE `data: {"delta":{"text":"…"}}` + `data: [DONE]`.
 */
import { resolveTopicFromLegacyPrompt } from '@/lib/local-agent/prompts';
import { runChatTurn, runTabReading } from '@/lib/local-agent/session-manager';
import { createLegacyDeltaStream } from '@/lib/local-agent/sse';
import type { AgentStreamEvent, DynamicFocus } from '@/lib/local-agent/types';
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
  const question =
    [...(body.messages ?? [])].reverse().find(m => m.role === 'user')?.content?.trim() ?? '';

  if (
    !chart ||
    !bi ||
    !Number.isInteger(bi.hour) ||
    (bi.gender !== 'male' && bi.gender !== 'female')
  ) {
    return new Response('chart.birthInfo is required', { status: 400 });
  }
  if (!question) {
    return new Response('question is required', { status: 400 });
  }

  return createLegacyDeltaStream(async sendDelta => {
    let hasText = false;
    const handleEvent = (ev: AgentStreamEvent) => {
      if (ev.type === 'agent_text') {
        hasText = true;
        sendDelta(ev.text);
      } else if (ev.type === 'notice' && ev.level === 'error') {
        sendDelta(`${hasText ? '\n\n' : ''}> ${ev.message}`);
      }
    };

    const topicHit = resolveTopicFromLegacyPrompt(question);
    if (topicHit?.isFixedTopicPrompt) {
      await runTabReading({
        chart,
        tabKey: topicHit.topic,
        topic: topicHit.topic,
        signal: req.signal,
        onEvent: handleEvent,
      });
      return;
    }

    const palaceMatch = question.match(/^请重点分析【(.+?)】/);
    if (palaceMatch) {
      const palaceName = palaceMatch[1];
      const pal = chart.palaces.find(
        p => p.name === palaceName || p.name === palaceName.replace(/宫$/, ''),
      );
      if (pal) {
        const focus: DynamicFocus = {
          kind: 'palace',
          palaceBranch: pal.branch,
          palaceName: pal.name,
        };
        await runTabReading({
          chart,
          tabKey: `palace:${pal.branch}`,
          focus,
          signal: req.signal,
          onEvent: handleEvent,
        });
        return;
      }
    }

    const sihuaMatch = question.match(/^请分析【(大限|流年)(.+?)化([禄权科忌])】/);
    if (sihuaMatch) {
      const focus: DynamicFocus = {
        kind: 'sihua',
        view: sihuaMatch[1] === '大限' ? 'daxian' : 'liunian',
        starName: sihuaMatch[2],
        siHua: sihuaMatch[3],
      };
      await runTabReading({
        chart,
        tabKey: `sihua:${focus.view}:${focus.starName}:${focus.siHua}`,
        focus,
        signal: req.signal,
        onEvent: handleEvent,
      });
      return;
    }

    await runChatTurn({
      chart,
      message: question,
      signal: req.signal,
      onEvent: handleEvent,
    });
  });
}
