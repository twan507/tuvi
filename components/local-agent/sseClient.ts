'use client';
import type { AgentStreamEvent } from '../../lib/local-agent/types';
import type { ZiweiChart } from '../../lib/ziwei/types';

export function makeChartKeyClient(chart: ZiweiChart): string {
  const bi = chart.birthInfo;
  const raw = [
    String(bi.year),
    String(bi.month).padStart(2, '0'),
    String(bi.day).padStart(2, '0'),
    `h${bi.hour}`,
    bi.gender,
    `m${chart.mingGongBranch}`,
  ].join('-');
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export async function readAgentSseStream(
  res: Response,
  onEvent: (ev: AgentStreamEvent) => void,
): Promise<void> {
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const msg =
      errBody && typeof errBody.error === 'string'
        ? errBody.error
        : `Yêu cầu thất bại (HTTP ${res.status})`;
    throw new Error(msg);
  }
  if (!res.body) {
    throw new Error('Không nhận được luồng phản hồi từ máy chủ.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    pending += decoder.decode(value, { stream: true });
    const lines = pending.split('\n');
    pending = lines.pop() ?? '';
    for (const rawLine of lines) {
      const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
      if (!line.startsWith('data: ')) continue;
      const payload = line.slice(6).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload) as AgentStreamEvent;
        onEvent(parsed);
      } catch {
        // Ignore non-JSON keepalive
      }
    }
  }
}
