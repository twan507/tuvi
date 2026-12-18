/**
 * Trình điều phối phiên `agy` ACP v1 (singleton trên `globalThis`):
 * - Tách riêng phiên `tab:<chartKey>` và `chat:<chartKey>` để ngữ cảnh hỏi đáp luôn gọn.
 * - Giới hạn tối đa 3 phiên ấm đồng thời (LRU), idle TTL 20 phút, thu dọn khi tiến trình thoát.
 */
import type { ZiweiChart } from '../ziwei/types';
import { AgyAcpSession } from './acp-client';
import {
  ensureBridgeServer,
  registerSessionContext,
  revokeSessionContext,
  updateSessionContext,
} from './bridge-server';
import {
  makeChartKey,
  readCachedTab,
  readChatThread,
  writeChatThreadTurn,
  writeTabCache,
} from './cache';
import {
  buildChineseCleanupPrompt,
  buildFollowUpChatPrompt,
  buildHemingPrompt,
  buildTabPrompt,
  TUVI_SYSTEM_PROMPT,
} from './prompts';
import {
  findChineseSegments,
  hasChineseHanzi,
  normalizePunctuationVi,
  translatePalaceLabelVi,
  translateSiHuaVi,
  translateStarLabelVi,
} from './text-purity';
import {
  type AgentStreamEvent,
  type AgyModelOption,
  type DynamicFocus,
  TOPIC_LABELS_VI,
  type TopicKey,
} from './types';

const MAX_WARM_SESSIONS = 8;
const IDLE_TTL_MS = 15 * 60 * 1000;

interface ManagedSession {
  sessionKey: string;
  acp: AgyAcpSession;
  nonce: string;
  lastUsedAt: number;
  turnCount: number;
}

interface ModelSummary {
  defaultModelId?: string;
  availableModels: AgyModelOption[];
  agentVersion?: string;
}

interface ManagerState {
  sessions: Map<string, ManagedSession>;
  opening: Map<string, Promise<ManagedSession>>;
  cachedModels?: ModelSummary;
  modelsProbing?: Promise<ModelSummary>;
  cleanupTimer: NodeJS.Timeout | null;
  exitHookRegistered: boolean;
}

const g = globalThis as { __tuviAgentManager?: ManagerState };

function getManagerState(): ManagerState {
  if (!g.__tuviAgentManager) {
    const state: ManagerState = {
      sessions: new Map(),
      opening: new Map(),
      cleanupTimer: null,
      exitHookRegistered: false,
    };
    const timer = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of state.sessions.entries()) {
        if (!entry.acp.isBusy() && now - entry.lastUsedAt > IDLE_TTL_MS) {
          state.sessions.delete(key);
          revokeSessionContext(entry.nonce);
          entry.acp.close().catch(() => {});
        }
      }
    }, 60_000);
    timer.unref();
    state.cleanupTimer = timer;

    if (!state.exitHookRegistered) {
      state.exitHookRegistered = true;
      const onExit = () => {
        for (const [, entry] of state.sessions.entries()) {
          revokeSessionContext(entry.nonce);
          entry.acp.close().catch(() => {});
        }
        state.sessions.clear();
      };
      process.once('SIGINT', onExit);
      process.once('SIGTERM', onExit);
    }

    g.__tuviAgentManager = state;
  }
  return g.__tuviAgentManager;
}

export function getCachedModelSummary(): ModelSummary | null {
  const state = getManagerState();
  return state.cachedModels ?? null;
}

export async function getAvailableModels(forceRefresh = false): Promise<ModelSummary> {
  const state = getManagerState();
  if (!forceRefresh) {
    for (const s of state.sessions.values()) {
      if (
        !s.acp.isClosed() &&
        Array.isArray(s.acp.availableModels) &&
        s.acp.availableModels.length > 0
      ) {
        const summary: ModelSummary = {
          defaultModelId: state.cachedModels?.defaultModelId ?? s.acp.model,
          availableModels: s.acp.availableModels,
          agentVersion: s.acp.agentVersion,
        };
        state.cachedModels = summary;
        return summary;
      }
    }
    if (
      state.cachedModels &&
      Array.isArray(state.cachedModels.availableModels) &&
      state.cachedModels.availableModels.length > 0
    ) {
      return state.cachedModels;
    }
  }

  if (state.modelsProbing) {
    return state.modelsProbing;
  }

  state.modelsProbing = AgyAcpSession.probeModels()
    .then(summary => {
      state.cachedModels = summary;
      return summary;
    })
    .finally(() => {
      state.modelsProbing = undefined;
    });

  return state.modelsProbing;
}

async function evictIfNeeded(state: ManagerState, excludeKey: string): Promise<void> {
  while (state.sessions.size >= MAX_WARM_SESSIONS) {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;
    for (const [k, s] of state.sessions.entries()) {
      if (k === excludeKey || s.acp.isBusy()) continue;
      if (s.lastUsedAt < oldestTime) {
        oldestTime = s.lastUsedAt;
        oldestKey = k;
      }
    }
    if (!oldestKey) break;
    const evicted = state.sessions.get(oldestKey);
    state.sessions.delete(oldestKey);
    if (evicted) {
      revokeSessionContext(evicted.nonce);
      await evicted.acp.close().catch(() => {});
    }
  }
}

async function getOrOpenSession(params: {
  sessionKey: string;
  chartKey: string;
  chart: ZiweiChart;
  chartB?: ZiweiChart;
  modelId?: string;
  allowDatasetDownload?: boolean;
  onStatus?: (stage: string, message: string) => void;
  onRawSource?: (sourceLabel: string, textZh: string) => void;
}): Promise<ManagedSession> {
  const state = getManagerState();
  const existing = state.sessions.get(params.sessionKey);
  if (existing && !existing.acp.isClosed()) {
    existing.lastUsedAt = Date.now();
    updateSessionContext(existing.nonce, {
      chartKey: params.chartKey,
      chart: params.chart,
      chartB: params.chartB,
      allowDatasetDownload: params.allowDatasetDownload,
      onStatus: params.onStatus,
      onRawSource: params.onRawSource,
    });
    return existing;
  }

  if (existing && existing.acp.isClosed()) {
    state.sessions.delete(params.sessionKey);
    revokeSessionContext(existing.nonce);
  }

  const inflight = state.opening.get(params.sessionKey);
  if (inflight) {
    const s = await inflight;
    updateSessionContext(s.nonce, {
      chartKey: params.chartKey,
      chart: params.chart,
      chartB: params.chartB,
      allowDatasetDownload: params.allowDatasetDownload,
      onStatus: params.onStatus,
      onRawSource: params.onRawSource,
    });
    return s;
  }

  const openPromise = (async (): Promise<ManagedSession> => {
    await evictIfNeeded(state, params.sessionKey);
    const bridgeUrl = await ensureBridgeServer();
    const nonce = registerSessionContext({
      chartKey: params.chartKey,
      chart: params.chart,
      chartB: params.chartB,
      allowDatasetDownload: params.allowDatasetDownload,
      onStatus: params.onStatus,
      onRawSource: params.onRawSource,
    });

    try {
      const acp = await AgyAcpSession.start({
        sessionId: `${params.sessionKey}-${Date.now()}`,
        bridgeUrl,
        nonce,
        modelId: params.modelId,
        systemPromptAppend: TUVI_SYSTEM_PROMPT,
        onUnexpectedClose: () => {
          const cur = state.sessions.get(params.sessionKey);
          if (cur && cur.nonce === nonce) {
            state.sessions.delete(params.sessionKey);
            revokeSessionContext(nonce);
          }
        },
      });
      if (Array.isArray(acp.availableModels) && acp.availableModels.length > 0) {
        state.cachedModels = {
          defaultModelId: state.cachedModels?.defaultModelId ?? acp.model,
          availableModels: acp.availableModels,
          agentVersion: acp.agentVersion,
        };
      }
      const managed: ManagedSession = {
        sessionKey: params.sessionKey,
        acp,
        nonce,
        lastUsedAt: Date.now(),
        turnCount: 0,
      };
      state.sessions.set(params.sessionKey, managed);
      return managed;
    } catch (err) {
      revokeSessionContext(nonce);
      throw err;
    }
  })();

  state.opening.set(params.sessionKey, openPromise);
  try {
    return await openPromise;
  } finally {
    state.opening.delete(params.sessionKey);
  }
}

export function resolveTabLabelVi(
  tabKey: string,
  topic?: TopicKey,
  focus?: DynamicFocus,
): string {
  if (topic && topic in TOPIC_LABELS_VI) {
    return TOPIC_LABELS_VI[topic];
  }
  if (focus?.kind === 'palace') {
    return `Cung ${translatePalaceLabelVi(focus.palaceName)}`;
  }
  if (focus?.kind === 'sihua') {
    const viewVi =
      focus.view === 'daxian'
        ? 'Đại hạn'
        : focus.view === 'liunian'
          ? 'Lưu niên'
          : 'Bản mệnh';
    return `${viewVi}: ${translateStarLabelVi(focus.starName)} Hóa ${translateSiHuaVi(focus.siHua)}`;
  }
  return tabKey;
}

async function ensureModel(
  managed: ManagedSession,
  requestedModelId?: string,
  onStatus?: (stage: string, message: string) => void,
): Promise<void> {
  const clean = requestedModelId?.trim();
  if (
    !clean ||
    managed.acp.model === clean ||
    managed.acp.isClosed() ||
    typeof managed.acp.setModel !== 'function'
  ) {
    return;
  }
  onStatus?.('model', `Đang chuyển model sang ${clean}…`);
  await managed.acp.setModel(clean).catch(() => false);
}

async function finalizePureVietnamese(opts: {
  managed: ManagedSession;
  rawText: string;
  stopReason: 'end_turn' | 'cancelled' | 'max_tokens' | 'error';
  signal?: AbortSignal;
  onEvent: (ev: AgentStreamEvent) => void;
}): Promise<string> {
  let cleaned = normalizePunctuationVi(opts.rawText.trim());
  if (opts.stopReason !== 'end_turn' || !cleaned) {
    return cleaned;
  }

  const leaked = findChineseSegments(cleaned);
  if (leaked.length > 0 && !opts.signal?.aborted) {
    opts.onEvent({
      type: 'status',
      stage: 'cleaning',
      message: 'Đang chuẩn hóa ngôn ngữ sang 100% tiếng Việt…',
    });
    let rewriteBuf = '';
    try {
      const cleanupStop = await opts.managed.acp.prompt(
        buildChineseCleanupPrompt(cleaned, leaked),
        innerEv => {
          if (innerEv.type === 'agent_text') {
            rewriteBuf += innerEv.text;
          }
        },
      );
      if (cleanupStop === 'end_turn' && rewriteBuf.trim()) {
        const normalizedRewrite = normalizePunctuationVi(rewriteBuf.trim());
        const origHanCount = leaked.join('').length;
        const newHanCount = findChineseSegments(normalizedRewrite).join('').length;
        if (newHanCount < origHanCount) {
          cleaned = normalizedRewrite;
        }
      }
    } catch {
      // Giữ nguyên bản đã chuẩn hóa dấu câu nếu bước hậu kiểm bị hủy
    }
  }

  cleaned = normalizePunctuationVi(cleaned);
  if (cleaned !== opts.rawText.trim()) {
    opts.onEvent({ type: 'replace_text', text: cleaned });
  }
  return cleaned;
}

async function ensureReadyForTurn(opts: {
  managed: ManagedSession;
  sessionKey: string;
  chartKey: string;
  chart: ZiweiChart;
  chartB?: ZiweiChart;
  modelId?: string;
  allowDatasetDownload?: boolean;
  onStatus?: (stage: string, message: string) => void;
  onRawSource?: (sourceLabel: string, textZh: string) => void;
  signal?: AbortSignal;
}): Promise<ManagedSession | null> {
  if (opts.signal?.aborted) {
    return null;
  }
  let current = opts.managed;
  if (current.acp.isBusy()) {
    opts.onStatus?.('switching', 'Đang chuyển sang mục mới…');
    await current.acp.cancelAndWait();
    if (opts.signal?.aborted) {
      return null;
    }
  }
  if (current.acp.isClosed()) {
    current = await getOrOpenSession({
      sessionKey: opts.sessionKey,
      chartKey: opts.chartKey,
      chart: opts.chart,
      chartB: opts.chartB,
      modelId: opts.modelId,
      allowDatasetDownload: opts.allowDatasetDownload,
      onStatus: opts.onStatus,
      onRawSource: opts.onRawSource,
    });
    if (opts.signal?.aborted) {
      return null;
    }
  }
  return current;
}

export async function runTabReading(params: {
  chart: ZiweiChart;
  tabKey: string;
  topic?: TopicKey;
  focus?: DynamicFocus;
  modelId?: string;
  forceRefresh?: boolean;
  allowDatasetDownload?: boolean;
  signal?: AbortSignal;
  onEvent: (ev: AgentStreamEvent) => void;
}): Promise<void> {
  const chartKey = makeChartKey(params.chart);
  const labelVi = resolveTabLabelVi(params.tabKey, params.topic, params.focus);

  if (!params.forceRefresh) {
    const cached = readCachedTab(chartKey, params.tabKey);
    if (cached && cached.contentVi.trim() && !hasChineseHanzi(cached.contentVi)) {
      const cleanCached = normalizePunctuationVi(cached.contentVi);
      params.onEvent({
        type: 'session_started',
        sessionId: `cache:${chartKey}`,
        model: cached.modelId,
      });
      params.onEvent({ type: 'agent_text', text: cleanCached });
      params.onEvent({
        type: 'turn_ended',
        stopReason: 'end_turn',
        fromCache: true,
      });
      return;
    }
  }

  const safeTabKey = params.tabKey.replace(/[^a-zA-Z0-9_-]/g, '_');
  const sessionKey = `tab:${chartKey}:${safeTabKey}`;
  params.onEvent({
    type: 'status',
    stage: 'connecting',
    message: `Đang khởi chạy phiên Antigravity cho mục «${labelVi}»…`,
  });

  const rawSources: string[] = [];
  const sourceLabels: string[] = [];
  let textBuffer = '';

  let managed = await getOrOpenSession({
    sessionKey,
    chartKey,
    chart: params.chart,
    modelId: params.modelId,
    allowDatasetDownload: params.allowDatasetDownload,
    onStatus: (stage, message) => {
      params.onEvent({ type: 'status', stage, message });
    },
    onRawSource: (sourceLabel, textZh) => {
      sourceLabels.push(sourceLabel);
      rawSources.push(textZh);
      params.onEvent({ type: 'raw_source', sourceLabel, textZh });
    },
  });

  const ready = await ensureReadyForTurn({
    managed,
    sessionKey,
    chartKey,
    chart: params.chart,
    modelId: params.modelId,
    allowDatasetDownload: params.allowDatasetDownload,
    onStatus: (stage, message) => {
      params.onEvent({ type: 'status', stage, message });
    },
    onRawSource: (sourceLabel, textZh) => {
      sourceLabels.push(sourceLabel);
      rawSources.push(textZh);
      params.onEvent({ type: 'raw_source', sourceLabel, textZh });
    },
    signal: params.signal,
  });
  if (!ready) return;
  managed = ready;

  await ensureModel(managed, params.modelId, (stage, message) => {
    params.onEvent({ type: 'status', stage, message });
  });

  params.onEvent({
    type: 'session_started',
    sessionId: sessionKey,
    model: managed.acp.model,
    availableModels: managed.acp.availableModels,
    agentVersion: managed.acp.agentVersion,
  });

  const abortHandler = () => {
    managed.acp.cancel().catch(() => {});
  };
  params.signal?.addEventListener('abort', abortHandler, { once: true });

  const promptText = buildTabPrompt({
    tabKey: params.tabKey,
    topic: params.topic,
    focus: params.focus,
    chart: params.chart,
  });

  try {
    managed.turnCount += 1;
    managed.lastUsedAt = Date.now();

    const stopReason = await managed.acp.prompt(promptText, ev => {
      if (ev.type === 'agent_text') {
        textBuffer += ev.text;
      }
      if (ev.type === 'turn_ended') {
        return;
      }
      params.onEvent(ev);
    });
    managed.lastUsedAt = Date.now();

    const finalText = await finalizePureVietnamese({
      managed,
      rawText: textBuffer,
      stopReason,
      signal: params.signal,
      onEvent: params.onEvent,
    });

    if (stopReasonShouldCache(stopReason, finalText)) {
      writeTabCache(
        chartKey,
        {
          tabKey: params.tabKey,
          labelVi,
          contentVi: finalText,
          sources: sourceLabels.length > 0 ? sourceLabels : undefined,
          modelId: managed.acp.model,
          year: params.chart.lunarInfo.lunarYear,
          daxianIndex: params.chart.currentDaXianIndex,
          updatedAt: new Date().toISOString(),
        },
        process.cwd(),
        {
          birthInfo: params.chart.birthInfo,
          chartSummary: {
            wuxingJuName: params.chart.wuxingJuName,
            yinYangGender: params.chart.yinYangGender,
            mingGongBranch: params.chart.mingGongBranch,
          },
        },
      );
    }

    params.onEvent({ type: 'turn_ended', stopReason });
  } finally {
    params.signal?.removeEventListener('abort', abortHandler);
  }
}

function stopReasonShouldCache(
  stopReason: 'end_turn' | 'cancelled' | 'max_tokens' | 'error',
  textBuffer: string,
): boolean {
  return stopReason === 'end_turn' && textBuffer.trim().length >= 40;
}

export async function runChatTurn(params: {
  chart: ZiweiChart;
  message: string;
  threadId?: string;
  modelId?: string;
  reset?: boolean;
  allowDatasetDownload?: boolean;
  signal?: AbortSignal;
  onEvent: (ev: AgentStreamEvent) => void;
}): Promise<void> {
  const chartKey = makeChartKey(params.chart);
  const safeThreadId = (params.threadId?.trim() || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  const sessionKey = `chat:${chartKey}:${safeThreadId}`;

  if (params.reset) {
    await closeSession(sessionKey);
  }

  params.onEvent({
    type: 'status',
    stage: 'connecting',
    message: 'Đang kết nối phiên chat Antigravity…',
  });

  let managed = await getOrOpenSession({
    sessionKey,
    chartKey,
    chart: params.chart,
    modelId: params.modelId,
    allowDatasetDownload: params.allowDatasetDownload,
    onStatus: (stage, message) => {
      params.onEvent({ type: 'status', stage, message });
    },
    onRawSource: (sourceLabel, textZh) => {
      params.onEvent({ type: 'raw_source', sourceLabel, textZh });
    },
  });

  const ready = await ensureReadyForTurn({
    managed,
    sessionKey,
    chartKey,
    chart: params.chart,
    modelId: params.modelId,
    allowDatasetDownload: params.allowDatasetDownload,
    onStatus: (stage, message) => {
      params.onEvent({ type: 'status', stage, message });
    },
    onRawSource: (sourceLabel, textZh) => {
      params.onEvent({ type: 'raw_source', sourceLabel, textZh });
    },
    signal: params.signal,
  });
  if (!ready) return;
  managed = ready;

  await ensureModel(managed, params.modelId, (stage, message) => {
    params.onEvent({ type: 'status', stage, message });
  });

  params.onEvent({
    type: 'session_started',
    sessionId: sessionKey,
    model: managed.acp.model,
    availableModels: managed.acp.availableModels,
    agentVersion: managed.acp.agentVersion,
  });

  const abortHandler = () => {
    managed.acp.cancel().catch(() => {});
  };
  params.signal?.addEventListener('abort', abortHandler, { once: true });

  const isFirstTurn = managed.turnCount === 0;
  const priorThread = isFirstTurn ? readChatThread(chartKey, safeThreadId) : null;
  const promptText = buildFollowUpChatPrompt({
    message: params.message,
    chart: params.chart,
    isFirstTurn,
    priorMessages: priorThread?.messages,
  });

  let textBuffer = '';

  try {
    managed.turnCount += 1;
    managed.lastUsedAt = Date.now();
    const stopReason = await managed.acp.prompt(promptText, ev => {
      if (ev.type === 'agent_text') {
        textBuffer += ev.text;
      }
      if (ev.type === 'turn_ended') {
        return;
      }
      params.onEvent(ev);
    });
    managed.lastUsedAt = Date.now();

    const finalText = await finalizePureVietnamese({
      managed,
      rawText: textBuffer,
      stopReason,
      signal: params.signal,
      onEvent: params.onEvent,
    });

    if (stopReason === 'end_turn' && finalText.trim().length > 0) {
      writeChatThreadTurn({
        chartKey,
        threadId: safeThreadId,
        userText: params.message,
        assistantText: finalText,
        modelId: managed.acp.model,
        birthInfo: params.chart.birthInfo,
        chartSummary: {
          wuxingJuName: params.chart.wuxingJuName,
          yinYangGender: params.chart.yinYangGender,
          mingGongBranch: params.chart.mingGongBranch,
        },
      });
    }

    params.onEvent({ type: 'turn_ended', stopReason });
  } finally {
    params.signal?.removeEventListener('abort', abortHandler);
  }
}

export async function runHemingReading(params: {
  chartA: ZiweiChart;
  chartB: ZiweiChart;
  question?: string;
  signal?: AbortSignal;
  onEvent: (ev: AgentStreamEvent) => void;
}): Promise<void> {
  const keyA = makeChartKey(params.chartA);
  const keyB = makeChartKey(params.chartB);
  const sessionKey = `heming:${keyA}:${keyB}`;

  params.onEvent({
    type: 'status',
    stage: 'connecting',
    message: 'Đang mở phiên hợp lá số Antigravity…',
  });

  const managed = await getOrOpenSession({
    sessionKey,
    chartKey: `${keyA}__${keyB}`,
    chart: params.chartA,
    chartB: params.chartB,
    allowDatasetDownload: false,
    onStatus: (stage, message) => {
      params.onEvent({ type: 'status', stage, message });
    },
  });

  params.onEvent({
    type: 'session_started',
    sessionId: sessionKey,
    model: managed.acp.model,
    agentVersion: managed.acp.agentVersion,
  });

  const abortHandler = () => {
    managed.acp.cancel().catch(() => {});
  };
  params.signal?.addEventListener('abort', abortHandler, { once: true });

  const promptText = buildHemingPrompt({
    chartA: params.chartA,
    chartB: params.chartB,
    question: params.question,
  });

  try {
    managed.turnCount += 1;
    managed.lastUsedAt = Date.now();
    await managed.acp.prompt(promptText, params.onEvent);
    managed.lastUsedAt = Date.now();
  } finally {
    params.signal?.removeEventListener('abort', abortHandler);
  }
}

export async function cancelSession(sessionKey: string): Promise<boolean> {
  const state = getManagerState();
  const entry = state.sessions.get(sessionKey);
  if (!entry) return false;
  await entry.acp.cancel();
  return true;
}

export async function closeSession(sessionKey: string): Promise<void> {
  const state = getManagerState();
  const entry = state.sessions.get(sessionKey);
  if (!entry) return;
  state.sessions.delete(sessionKey);
  revokeSessionContext(entry.nonce);
  await entry.acp.close();
}

export async function closeChatThreadSession(
  chartKey: string,
  threadId: string,
): Promise<void> {
  const safeThreadId = (threadId.trim() || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  await closeSession(`chat:${chartKey}:${safeThreadId}`).catch(() => {});
}

export async function closeChartSessions(chartKey: string): Promise<void> {
  const state = getManagerState();
  const targets = Array.from(state.sessions.entries()).filter(
    ([key]) =>
      key === `tab:${chartKey}` ||
      key.startsWith(`tab:${chartKey}:`) ||
      key.startsWith(`chat:${chartKey}:`),
  );
  for (const [key, entry] of targets) {
    state.sessions.delete(key);
    revokeSessionContext(entry.nonce);
    await entry.acp.close().catch(() => {});
  }
}

export async function shutdownAllSessions(): Promise<void> {
  const state = getManagerState();
  const entries = Array.from(state.sessions.values());
  state.sessions.clear();
  for (const entry of entries) {
    revokeSessionContext(entry.nonce);
    await entry.acp.close().catch(() => {});
  }
}
