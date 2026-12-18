/**
 * API quản lý & sinh luận giải theo Tab bằng `agy` ACP + cache đĩa.
 */
import { readChartCache } from '@/lib/local-agent/cache';
import { getCachedModelSummary, runTabReading } from '@/lib/local-agent/session-manager';
import { createAgentEventStream } from '@/lib/local-agent/sse';
import {
  hasChineseHanzi,
  normalizePunctuationVi,
} from '@/lib/local-agent/text-purity';
import {
  type DynamicFocus,
  TOPIC_KEYS,
  type TopicKey,
} from '@/lib/local-agent/types';
import { getDatasetStatus } from '@/lib/local-dataset/paths';
import type { ZiweiChart } from '@/lib/ziwei/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const chartKey = searchParams.get('chartKey')?.trim() ?? '';
  const rawCache = chartKey ? readChartCache(chartKey) : null;
  let cache = rawCache;
  if (rawCache) {
    const cleanTabs: typeof rawCache.tabs = {};
    if (rawCache.tabs) {
      for (const [k, entry] of Object.entries(rawCache.tabs)) {
        if (!entry.contentVi?.trim() || hasChineseHanzi(entry.contentVi)) continue;
        cleanTabs[k] = {
          ...entry,
          contentVi: normalizePunctuationVi(entry.contentVi),
          rawDatasetZh: undefined,
        };
      }
    }
    const cleanThreads = Array.isArray(rawCache.chatThreads)
      ? rawCache.chatThreads
          .filter(t => t && Array.isArray(t.messages) && t.messages.length > 0)
          .map(t => ({
            ...t,
            messages: t.messages.map(m => ({
              ...m,
              text: normalizePunctuationVi(m.text),
            })),
          }))
      : undefined;
    cache = { ...rawCache, tabs: cleanTabs, chatThreads: cleanThreads };
  }
  const datasetStatus = getDatasetStatus();
  const models = getCachedModelSummary();
  return Response.json({ cache, datasetStatus, models });
}

interface TabPostBody {
  chart?: ZiweiChart;
  tabKey?: string;
  focus?: DynamicFocus;
  modelId?: string;
  forceRefresh?: boolean;
  allowDatasetDownload?: boolean;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as TabPostBody;
  const chart = body.chart;
  const bi = chart?.birthInfo;
  if (
    !chart ||
    !bi ||
    !Number.isInteger(bi.hour) ||
    (bi.gender !== 'male' && bi.gender !== 'female')
  ) {
    return Response.json({ error: 'Thiếu thông tin lá số hợp lệ (chart.birthInfo).' }, { status: 400 });
  }

  const tabKey = body.tabKey?.trim() ?? '';
  if (!tabKey) {
    return Response.json({ error: 'Thiếu khóa tab (tabKey).' }, { status: 400 });
  }

  const isFixedTopic = (TOPIC_KEYS as readonly string[]).includes(tabKey);
  const topic = isFixedTopic ? (tabKey as TopicKey) : undefined;
  if (!topic && !body.focus) {
    return Response.json(
      { error: 'tabKey không hợp lệ hoặc thiếu đối tượng cung/Tứ Hóa (focus).' },
      { status: 400 },
    );
  }

  return createAgentEventStream(async emit => {
    await runTabReading({
      chart,
      tabKey,
      topic,
      focus: body.focus,
      modelId: body.modelId?.trim() || undefined,
      forceRefresh: Boolean(body.forceRefresh),
      allowDatasetDownload: body.allowDatasetDownload,
      signal: req.signal,
      onEvent: emit,
    });
  });
}
