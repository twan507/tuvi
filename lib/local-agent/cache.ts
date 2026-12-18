/**
 * Cache đĩa nguyên tử cho bản luận giải tiếng Việt & các cuộc trò chuyện Hỏi đáp AI theo lá số tại `local-data/vi-cache/`.
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import type { BirthInfo, ZiweiChart } from '../ziwei/types';
import { getViCacheDir } from './isolation';
import { hasChineseHanzi } from './text-purity';
import {
  TOPIC_KEYS,
  type CachedTabEntry,
  type ChartHistorySummary,
  type ChartViCache,
  type PersistedChatMessage,
  type PersistedChatThread,
} from './types';

export function makeChartKey(chart: ZiweiChart): string {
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

function cacheFilePath(chartKey: string, repoRoot = process.cwd()): string {
  const safeKey = chartKey.replace(/[^a-zA-Z0-9_-]/g, '_');
  return path.join(/*turbopackIgnore: true*/ getViCacheDir(repoRoot), `${safeKey}.json`);
}

let atomicWriteSeq = 0;

function writeCacheAtomic(filePath: string, payload: ChartViCache): void {
  mkdirSync(/*turbopackIgnore: true*/ path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp.${process.pid}.${Date.now()}.${++atomicWriteSeq}`;
  writeFileSync(/*turbopackIgnore: true*/ tmp, JSON.stringify(payload, null, 2), 'utf8');
  renameSync(/*turbopackIgnore: true*/ tmp, /*turbopackIgnore: true*/ filePath);
}

export function parseChartKeyToFallbackBirthInfo(chartKey: string): BirthInfo | null {
  const m = chartKey
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})-h(\d{1,2})-(male|female)-m(\d{1,2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const gender = m[5] as 'male' | 'female';
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 11) {
    return null;
  }
  return { year, month, day, hour, gender };
}

export function deriveChatThreadTitle(firstUserMessage: string): string {
  const normalized = firstUserMessage.replace(/\s+/g, ' ').trim();
  if (!normalized) return 'Cuộc trò chuyện mới';
  if (normalized.length <= 54) return normalized;
  const clipped = normalized.slice(0, 52).trimEnd();
  const lastSpace = clipped.lastIndexOf(' ');
  return `${(lastSpace >= 28 ? clipped.slice(0, lastSpace) : clipped).trimEnd()}…`;
}

function mergeBirthInfo(
  existing?: BirthInfo,
  incoming?: BirthInfo,
): BirthInfo | undefined {
  if (!existing && !incoming) return undefined;
  if (!existing) return incoming;
  if (!incoming) return existing;
  return {
    ...existing,
    ...incoming,
    name: incoming.name?.trim() ? incoming.name.trim() : existing.name,
    province: incoming.province?.trim() ? incoming.province.trim() : existing.province,
    city: incoming.city?.trim() ? incoming.city.trim() : existing.city,
    origInput: incoming.origInput ?? existing.origInput,
  };
}

export function readChartCache(
  chartKey: string,
  repoRoot = process.cwd(),
): ChartViCache | null {
  const filePath = cacheFilePath(chartKey, repoRoot);
  if (!existsSync(/*turbopackIgnore: true*/ filePath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(/*turbopackIgnore: true*/ filePath, 'utf8')) as ChartViCache;
    if (!parsed || typeof parsed.tabs !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readCachedTab(
  chartKey: string,
  tabKey: string,
  repoRoot = process.cwd(),
): CachedTabEntry | null {
  const cache = readChartCache(chartKey, repoRoot);
  return cache?.tabs?.[tabKey] ?? null;
}

export function writeTabCache(
  chartKey: string,
  entry: CachedTabEntry,
  repoRoot = process.cwd(),
  chartMeta?: {
    birthInfo?: BirthInfo;
    chartSummary?: ChartViCache['chartSummary'];
  },
): ChartViCache {
  const filePath = cacheFilePath(chartKey, repoRoot);
  const existing = readChartCache(chartKey, repoRoot) ?? {
    chartKey,
    updatedAt: new Date().toISOString(),
    tabs: {},
  };

  existing.updatedAt = new Date().toISOString();
  existing.tabs[entry.tabKey] = entry;
  if (chartMeta?.birthInfo) {
    existing.birthInfo = mergeBirthInfo(existing.birthInfo, chartMeta.birthInfo);
  }
  if (chartMeta?.chartSummary) {
    existing.chartSummary = {
      ...existing.chartSummary,
      ...chartMeta.chartSummary,
    };
  }

  writeCacheAtomic(filePath, existing);
  return existing;
}

export function touchChartMetadata(
  chart: ZiweiChart,
  repoRoot = process.cwd(),
): boolean {
  const chartKey = makeChartKey(chart);
  const filePath = cacheFilePath(chartKey, repoRoot);
  if (!existsSync(/*turbopackIgnore: true*/ filePath)) return false;

  const existing = readChartCache(chartKey, repoRoot);
  if (!existing) return false;

  const nextBirth = mergeBirthInfo(existing.birthInfo, chart.birthInfo);
  const nextSummary: ChartViCache['chartSummary'] = {
    wuxingJuName: chart.wuxingJuName,
    yinYangGender: chart.yinYangGender,
    mingGongBranch: chart.mingGongBranch,
  };

  const sameBirth =
    JSON.stringify(existing.birthInfo ?? null) === JSON.stringify(nextBirth ?? null);
  const sameSummary =
    JSON.stringify(existing.chartSummary ?? null) === JSON.stringify(nextSummary);
  if (sameBirth && sameSummary) return true;

  existing.birthInfo = nextBirth;
  existing.chartSummary = nextSummary;
  writeCacheAtomic(filePath, existing);
  return true;
}

export function renameChartHistory(
  chartKey: string,
  name: string,
  repoRoot = process.cwd(),
): boolean {
  const filePath = cacheFilePath(chartKey, repoRoot);
  if (!existsSync(/*turbopackIgnore: true*/ filePath)) return false;

  const existing = readChartCache(chartKey, repoRoot);
  if (!existing) return false;

  const baseBirth = existing.birthInfo ?? parseChartKeyToFallbackBirthInfo(chartKey);
  if (!baseBirth) return false;

  const trimmed = name.trim();
  existing.birthInfo = {
    ...baseBirth,
    name: trimmed || undefined,
  };
  writeCacheAtomic(filePath, existing);
  return true;
}

export function readChatThread(
  chartKey: string,
  threadId: string,
  repoRoot = process.cwd(),
): PersistedChatThread | null {
  const cache = readChartCache(chartKey, repoRoot);
  const threads = cache?.chatThreads;
  if (!Array.isArray(threads)) return null;
  return threads.find(t => t.id === threadId) ?? null;
}

export function writeChatThreadTurn(params: {
  chartKey: string;
  threadId: string;
  userText: string;
  assistantText: string;
  modelId?: string;
  title?: string;
  birthInfo?: BirthInfo;
  chartSummary?: ChartViCache['chartSummary'];
  repoRoot?: string;
}): PersistedChatThread {
  const repoRoot = params.repoRoot ?? process.cwd();
  const filePath = cacheFilePath(params.chartKey, repoRoot);
  const now = new Date().toISOString();

  const existing = readChartCache(params.chartKey, repoRoot) ?? {
    chartKey: params.chartKey,
    updatedAt: now,
    tabs: {},
  };

  const userMsg: PersistedChatMessage = {
    role: 'user',
    text: params.userText.trim(),
    createdAt: now,
  };
  const assistantMsg: PersistedChatMessage = {
    role: 'assistant',
    text: params.assistantText.trim(),
    modelId: params.modelId,
    createdAt: now,
  };

  const threads = Array.isArray(existing.chatThreads) ? [...existing.chatThreads] : [];
  const idx = threads.findIndex(t => t.id === params.threadId);
  let savedThread: PersistedChatThread;

  if (idx >= 0) {
    const prev = threads[idx];
    savedThread = {
      ...prev,
      title: prev.title || params.title?.trim() || deriveChatThreadTitle(params.userText),
      updatedAt: now,
      messages: [...prev.messages, userMsg, assistantMsg],
    };
    threads[idx] = savedThread;
  } else {
    savedThread = {
      id: params.threadId,
      title: params.title?.trim() || deriveChatThreadTitle(params.userText),
      createdAt: now,
      updatedAt: now,
      messages: [userMsg, assistantMsg],
    };
    threads.push(savedThread);
  }

  threads.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  existing.updatedAt = now;
  existing.chatThreads = threads;
  if (params.birthInfo) {
    existing.birthInfo = mergeBirthInfo(existing.birthInfo, params.birthInfo);
  }
  if (params.chartSummary) {
    existing.chartSummary = {
      ...existing.chartSummary,
      ...params.chartSummary,
    };
  }

  writeCacheAtomic(filePath, existing);
  return savedThread;
}

export function renameChatThread(
  chartKey: string,
  threadId: string,
  title: string,
  repoRoot = process.cwd(),
): { ok: boolean; title?: string } {
  const filePath = cacheFilePath(chartKey, repoRoot);
  const existing = readChartCache(chartKey, repoRoot);
  if (!existing || !Array.isArray(existing.chatThreads)) return { ok: false };

  const safeId = threadId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const idx = existing.chatThreads.findIndex(t => t.id === threadId || t.id === safeId);
  if (idx === -1) return { ok: false };

  const target = existing.chatThreads[idx];
  const trimmed = title.replace(/\s+/g, ' ').trim().slice(0, 100);
  const firstUserMsg = target.messages.find(m => m.role === 'user');
  const nextTitle = trimmed || deriveChatThreadTitle(firstUserMsg?.text ?? '');

  existing.chatThreads[idx] = {
    ...target,
    title: nextTitle,
  };
  writeCacheAtomic(filePath, existing);
  return { ok: true, title: nextTitle };
}

export function deleteChatThread(
  chartKey: string,
  threadId: string,
  repoRoot = process.cwd(),
): boolean {
  const filePath = cacheFilePath(chartKey, repoRoot);
  const existing = readChartCache(chartKey, repoRoot);
  if (!existing || !Array.isArray(existing.chatThreads)) return false;

  const nextThreads = existing.chatThreads.filter(t => t.id !== threadId);
  if (nextThreads.length === existing.chatThreads.length) return false;

  const remainingTabs = Object.keys(existing.tabs ?? {}).length;
  if (remainingTabs === 0 && nextThreads.length === 0) {
    rmSync(/*turbopackIgnore: true*/ filePath, { force: true });
    return true;
  }

  existing.chatThreads = nextThreads;
  existing.updatedAt = new Date().toISOString();
  writeCacheAtomic(filePath, existing);
  return true;
}

export function listChartHistory(repoRoot = process.cwd()): ChartHistorySummary[] {
  const dir = getViCacheDir(repoRoot);
  if (!existsSync(/*turbopackIgnore: true*/ dir)) return [];

  let files: string[] = [];
  try {
    files = readdirSync(/*turbopackIgnore: true*/ dir).filter(f => f.endsWith('.json'));
  } catch {
    return [];
  }

  const topicOrder = new Map<string, number>();
  TOPIC_KEYS.forEach((k, i) => topicOrder.set(k, i));

  const out: ChartHistorySummary[] = [];

  for (const file of files) {
    const filePath = path.join(/*turbopackIgnore: true*/ dir, file);
    try {
      const parsed = JSON.parse(readFileSync(/*turbopackIgnore: true*/ filePath, 'utf8')) as ChartViCache;
      if (!parsed || typeof parsed.tabs !== 'object') continue;

      const chartKey = parsed.chartKey || file.replace(/\.json$/i, '');
      const cleanTabEntries = Object.values(parsed.tabs).filter(
        entry =>
          entry &&
          typeof entry.contentVi === 'string' &&
          entry.contentVi.trim().length > 0 &&
          !hasChineseHanzi(entry.contentVi),
      );
      cleanTabEntries.sort((a, b) => {
        const ia = topicOrder.get(a.tabKey) ?? 999;
        const ib = topicOrder.get(b.tabKey) ?? 999;
        if (ia !== ib) return ia - ib;
        return (a.labelVi || a.tabKey).localeCompare(b.labelVi || b.tabKey, 'vi');
      });

      const validThreads = Array.isArray(parsed.chatThreads)
        ? parsed.chatThreads.filter(t => t && Array.isArray(t.messages) && t.messages.length > 0)
        : [];

      if (cleanTabEntries.length === 0 && validThreads.length === 0) {
        continue;
      }

      const fallbackBirth = parseChartKeyToFallbackBirthInfo(chartKey);
      const birthInfo = parsed.birthInfo ?? fallbackBirth;
      if (!birthInfo) continue;

      const mingMatch = chartKey.match(/-m(\d{1,2})$/);
      const mingGongBranch =
        parsed.chartSummary?.mingGongBranch ??
        (mingMatch ? Number(mingMatch[1]) : undefined);

      out.push({
        chartKey,
        birthInfo,
        name: birthInfo.name?.trim() || undefined,
        wuxingJuName: parsed.chartSummary?.wuxingJuName,
        yinYangGender: parsed.chartSummary?.yinYangGender,
        mingGongBranch,
        tabCount: cleanTabEntries.length,
        tabLabels: cleanTabEntries.map(t => t.labelVi || t.tabKey),
        chatThreadCount: validThreads.length,
        updatedAt: parsed.updatedAt || new Date(0).toISOString(),
      });
    } catch {
      // Bỏ qua tệp lỗi JSON nếu có
    }
  }

  out.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  return out;
}

export function deleteChartCache(
  chartKey: string,
  tabKey?: string,
  repoRoot = process.cwd(),
): void {
  const filePath = cacheFilePath(chartKey, repoRoot);
  if (!existsSync(/*turbopackIgnore: true*/ filePath)) return;
  if (!tabKey) {
    rmSync(/*turbopackIgnore: true*/ filePath, { force: true });
    return;
  }
  const existing = readChartCache(chartKey, repoRoot);
  if (!existing || !(tabKey in existing.tabs)) return;
  delete existing.tabs[tabKey];
  if (
    Object.keys(existing.tabs).length === 0 &&
    (!existing.chatThreads || existing.chatThreads.length === 0)
  ) {
    rmSync(/*turbopackIgnore: true*/ filePath, { force: true });
    return;
  }
  existing.updatedAt = new Date().toISOString();
  writeCacheAtomic(filePath, existing);
}
