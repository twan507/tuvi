'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { translatePalaceLabelVi, translateSiHuaVi, translateStarLabelVi } from '../../lib/local-agent/text-purity';
import {
  TOPIC_KEYS,
  TOPIC_LABELS_VI,
  type AgentStreamEvent,
  type AgyModelOption,
  type CachedTabEntry,
  type ChartViCache,
  type DynamicFocus,
  type TopicKey,
} from '../../lib/local-agent/types';
import type { Palace, ZiweiChart } from '../../lib/ziwei/types';
import type { TimeView } from '../TimeNav';
import type { ExportChatMessage, ExportChatThread, ExportTabItem } from './exportChart';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import MarkdownReading from './MarkdownReading';
import {
  EFFORT_LABELS_VI,
  formatModelLabel,
  groupModelFamilies,
  pickModelIdForFamily,
  resolveSelection,
  type EffortLevel,
} from './modelFamilies';
import { makeChartKeyClient, readAgentSseStream } from './sseClient';
import ToolCallBadge, { type ToolCallItem } from './ToolCallBadge';

interface SelectedSiHua {
  starName: string;
  siHua: string;
  view: TimeView;
}

interface ExternalQuestion {
  id: number;
  text: string;
}

interface TuviAgentPanelProps {
  chart: ZiweiChart;
  selectedPalace?: Palace | null;
  selectedSiHua?: SelectedSiHua | null;
  externalQuestion?: ExternalQuestion | null;
  selectedModelId?: string;
  availableModels?: AgyModelOption[];
  onModelChange?: (modelId: string) => void;
  onModelsDiscovered?: (models: AgyModelOption[], currentModel?: string) => void;
  onExportDataChange?: (data: {
    completedTabs: ExportTabItem[];
    chatMessages: ExportChatMessage[];
    chatThreads: ExportChatThread[];
  }) => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onHistoryChanged?: () => void;
}

interface DatasetStatusSummary {
  downloadedShards: number;
  totalShards: number;
  cachedCharts: number;
}

interface TabRuntimeState {
  tabKey: string;
  labelVi: string;
  text: string;
  modelId?: string;
  tools: ToolCallItem[];
  statusMsg: string;
  errorMsg: string;
  streaming: boolean;
  fromCache: boolean;
}

interface ChatMessageItem {
  role: 'user' | 'assistant';
  text: string;
  modelId?: string;
  tools?: ToolCallItem[];
  statusMsg?: string;
  errorMsg?: string;
}

interface ChatThreadState {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessageItem[];
}

const EMPTY_CHAT_MESSAGES: ChatMessageItem[] = [];

function deriveLocalThreadTitle(text: string): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return 'Cuộc trò chuyện mới';
  if (normalized.length <= 54) return normalized;
  const clipped = normalized.slice(0, 52).trimEnd();
  const lastSpace = clipped.lastIndexOf(' ');
  return `${(lastSpace >= 28 ? clipped.slice(0, lastSpace) : clipped).trimEnd()}…`;
}

const TOPIC_SUMMARIES_VI: Record<TopicKey, string> = {
  overview: 'Tổng quan mệnh cách, chính tinh cung Mệnh, Tam phương tứ chính và Đại hạn hiện tại.',
  love: 'Phân tích chuyên sâu cung Phu Thê, Phúc Đức, nhân duyên và lời khuyên giữ hòa khí.',
  career: 'Định hướng sự nghiệp qua cung Quan Lộc, tương quan Tài Bạch – Mệnh và vận trình công việc.',
  wealth: 'Đánh giá dòng tiền, khả năng giữ kho qua Tài Bạch – Điền Trạch và lưu ý đầu tư.',
  health: 'Soi chiếu cung Tật Ách theo góc nhìn ngũ hành tạng phủ và hướng dưỡng sinh phòng ngừa.',
  personality: 'Giải mã tính cách bẩm sinh, tâm thế ứng xử xã hội và điểm cần rèn luyện.',
};

const PRESET_CHAT_QUESTIONS = [
  'Tổng quan mệnh cách của lá số này có điểm gì nổi bật nhất?',
  'Đại hạn hiện tại của tôi thuận lợi và rủi ro ở đâu?',
  'Lưu niên năm nay cần chú ý những việc gì?',
  'Nghê Hải Hạ nhận xét thế nào về các cách cục chính trên lá số?',
];

function upsertToolItem(
  list: ToolCallItem[],
  ev: Extract<AgentStreamEvent, { type: 'tool_call' }>,
): ToolCallItem[] {
  const idx = list.findIndex(x => x.toolCallId === ev.toolCallId);
  const next: ToolCallItem = {
    toolCallId: ev.toolCallId,
    tool: ev.tool,
    titleVi: ev.titleVi,
    status: ev.status,
  };
  if (idx === -1) return [...list, next];
  const copy = [...list];
  copy[idx] = { ...copy[idx], ...next };
  return copy;
}

function updateToolItem(
  list: ToolCallItem[],
  ev: Extract<AgentStreamEvent, { type: 'tool_call_update' }>,
): ToolCallItem[] {
  const idx = list.findIndex(x => x.toolCallId === ev.toolCallId);
  if (idx === -1) return list;
  const copy = [...list];
  copy[idx] = {
    ...copy[idx],
    status: ev.status,
    outputPreview: ev.outputPreview ?? copy[idx].outputPreview,
  };
  return copy;
}

function dynamicTabFromPalace(palace: Palace): {
  tabKey: string;
  labelVi: string;
  focus: DynamicFocus;
} {
  const vi = translatePalaceLabelVi(palace.name);
  return {
    tabKey: `palace:${palace.branch}`,
    labelVi: `Cung ${vi}`,
    focus: {
      kind: 'palace',
      palaceBranch: palace.branch,
      palaceName: palace.name,
    },
  };
}

function dynamicTabFromSiHua(sel: SelectedSiHua): {
  tabKey: string;
  labelVi: string;
  focus: DynamicFocus;
} {
  const viewVi =
    sel.view === 'daxian' ? 'ĐH' : sel.view === 'liunian' ? 'LN' : 'BM';
  const starVi = translateStarLabelVi(sel.starName);
  const shVi = translateSiHuaVi(sel.siHua);
  return {
    tabKey: `sihua:${sel.view}:${sel.starName}:${sel.siHua}`,
    labelVi: `${viewVi}: ${starVi} Hóa ${shVi}`,
    focus: {
      kind: 'sihua',
      starName: sel.starName,
      siHua: sel.siHua,
      view: sel.view,
    },
  };
}

function cleanFocusDescription(labelVi: string, focus?: DynamicFocus): string {
  if (focus?.kind === 'palace') {
    return `Phân tích sâu sao tọa thủ, độ sáng, Tứ Hóa và Tam phương tứ chính chiếu về ${labelVi}, kèm đối chiếu kho 518.400 lá số và bài giảng Nghê Hải Hạ.`;
  }
  if (focus?.kind === 'sihua') {
    return `Giải mã bản chất ${labelVi}, tác động tại cung đóng và ứng nghiệm theo khung thời gian tương ứng.`;
  }
  return 'Bấm để Antigravity tra cứu kho 518.400 lá số, ghi chép Thiên Kỷ và cổ thư bằng tiếng Việt chuẩn.';
}

export default function TuviAgentPanel({
  chart,
  selectedPalace,
  selectedSiHua,
  externalQuestion,
  selectedModelId,
  availableModels = [],
  onModelChange,
  onModelsDiscovered,
  onExportDataChange,
  isExpanded = false,
  onToggleExpand,
  onHistoryChanged,
}: TuviAgentPanelProps) {
  const chartKey = useMemo(() => makeChartKeyClient(chart), [chart]);

  const [mode, setMode] = useState<'tabs' | 'chat'>('tabs');
  const [activeTabKey, setActiveTabKey] = useState<string>('overview');
  const [dynamicTab, setDynamicTab] = useState<{
    tabKey: string;
    labelVi: string;
    focus: DynamicFocus;
  } | null>(null);

  const [tabsState, setTabsState] = useState<Record<string, TabRuntimeState>>({});
  const [datasetStatus, setDatasetStatus] = useState<DatasetStatusSummary | null>(null);

  const [chatThreads, setChatThreads] = useState<ChatThreadState[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [pendingDeleteThread, setPendingDeleteThread] = useState<ChatThreadState | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [input, setInput] = useState('');
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);

  const tabAbortRef = useRef<AbortController | null>(null);
  const tabReqSeqRef = useRef(0);
  const chatAbortRef = useRef<AbortController | null>(null);
  const chatReqSeqRef = useRef(0);
  const streamingThreadIdRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef(true);
  const lastScrollTopRef = useRef(0);
  const isProgrammaticScrollRef = useRef(false);
  const lastPalaceBranchRef = useRef<number | undefined>(undefined);
  const lastSiHuaKeyRef = useRef<string | undefined>(undefined);
  const lastExternalQuestionIdRef = useRef<number | undefined>(undefined);
  const selectedModelRef = useRef<string | undefined>(selectedModelId);
  selectedModelRef.current = selectedModelId;

  const activeThread = useMemo(
    () => chatThreads.find(t => t.id === activeThreadId) ?? null,
    [chatThreads, activeThreadId],
  );
  const chatMessages = useMemo(
    () => activeThread?.messages ?? EMPTY_CHAT_MESSAGES,
    [activeThread],
  );
  const threadCount = useMemo(
    () => chatThreads.filter(t => t.messages.length > 0).length,
    [chatThreads],
  );

  const scrollToBottom = useCallback((reengageAuto = false) => {
    if (reengageAuto) {
      autoScrollRef.current = true;
      setShowScrollToBottom(prev => (prev ? false : prev));
    }
    const el = scrollRef.current;
    if (!el) return;
    isProgrammaticScrollRef.current = true;
    el.scrollTop = el.scrollHeight;
    lastScrollTopRef.current = el.scrollTop;
  }, []);

  const handleContentScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const currentTop = el.scrollTop;
    const prevTop = lastScrollTopRef.current;
    lastScrollTopRef.current = currentTop;

    const distanceFromBottom = el.scrollHeight - el.clientHeight - currentTop;
    if (isProgrammaticScrollRef.current) {
      isProgrammaticScrollRef.current = false;
      if (distanceFromBottom <= 40) {
        autoScrollRef.current = true;
        setShowScrollToBottom(prev => (prev ? false : prev));
        return;
      }
    }

    if (currentTop < prevTop && distanceFromBottom > 10) {
      autoScrollRef.current = false;
      setShowScrollToBottom(prev => (prev ? prev : true));
      return;
    }

    if (distanceFromBottom <= 28) {
      autoScrollRef.current = true;
      setShowScrollToBottom(prev => (prev ? false : prev));
    } else if (el.scrollHeight > el.clientHeight + 24) {
      autoScrollRef.current = false;
      setShowScrollToBottom(prev => (prev ? prev : true));
    }
  }, []);

  const handleContentWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    if (e.deltaY < 0 && el.scrollHeight > el.clientHeight + 8) {
      autoScrollRef.current = false;
      setShowScrollToBottom(prev => (prev ? prev : true));
    }
  }, []);

  // Khi chuyển tab hoặc chế độ: tab đã xong bắt đầu từ đầu trang; đang stream hoặc chat bám đáy
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const isActiveStreaming =
      mode === 'chat'
        ? chatLoading
        : Boolean(tabsState[activeTabKey]?.streaming);
    if (mode === 'chat' || isActiveStreaming) {
      scrollToBottom(true);
    } else {
      autoScrollRef.current = false;
      isProgrammaticScrollRef.current = true;
      el.scrollTop = 0;
      lastScrollTopRef.current = 0;
      const overflow = el.scrollHeight > el.clientHeight + 40;
      setShowScrollToBottom(prev => (prev === overflow ? prev : overflow));
    }
  }, [mode, activeTabKey, activeThreadId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tự cuộn xuống khi token mới đổ về, NHƯNG dừng ngay nếu người dùng đã cuộn lên
  useEffect(() => {
    if (!autoScrollRef.current) return;
    scrollToBottom(false);
  }, [tabsState, chatThreads, activeThreadId, scrollToBottom]);

  // Đồng bộ danh sách các mục đã luận giải xong & các cuộc trò chuyện AI để xuất file
  useEffect(() => {
    if (!onExportDataChange) return;
    const completedTabs: ExportTabItem[] = Object.values(tabsState)
      .filter(t => !t.streaming && t.text.trim().length > 0)
      .map(t => ({
        tabKey: t.tabKey,
        labelVi: t.labelVi,
        contentVi: t.text,
        modelId: t.modelId,
      }));
    const validThreads: ExportChatThread[] = chatThreads
      .map(t => ({
        id: t.id,
        title: t.title,
        messages: t.messages
          .filter(m => m.text.trim().length > 0)
          .map(m => ({ role: m.role, text: m.text })),
      }))
      .filter(t => t.messages.length > 0);
    const validChat: ExportChatMessage[] = chatMessages
      .filter(m => m.text.trim().length > 0)
      .map(m => ({ role: m.role, text: m.text }));
    onExportDataChange({ completedTabs, chatMessages: validChat, chatThreads: validThreads });
  }, [tabsState, chatThreads, activeThreadId, onExportDataChange]); // eslint-disable-line react-hooks/exhaustive-deps

  const runTabGeneration = useCallback(
    async (opts: {
      tabKey: string;
      labelVi: string;
      focus?: DynamicFocus;
      forceRefresh?: boolean;
      modelOverride?: string;
    }): Promise<boolean> => {
      if (tabAbortRef.current) {
        tabAbortRef.current.abort();
      }
      const reqSeq = ++tabReqSeqRef.current;
      const controller = new AbortController();
      tabAbortRef.current = controller;
      const chosenModel = opts.modelOverride ?? selectedModelRef.current;
      autoScrollRef.current = true;
      setShowScrollToBottom(false);

      setTabsState(prev => ({
        ...prev,
        [opts.tabKey]: {
          tabKey: opts.tabKey,
          labelVi: opts.labelVi,
          text: '',
          modelId: chosenModel,
          tools: [],
          statusMsg: 'Đang kết nối Antigravity…',
          errorMsg: '',
          streaming: true,
          fromCache: false,
        },
      }));

      let completedOk = false;

      try {
        const res = await fetch('/api/agent/tab', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            chart,
            tabKey: opts.tabKey,
            focus: opts.focus,
            modelId: chosenModel,
            forceRefresh: Boolean(opts.forceRefresh),
          }),
        });

        await readAgentSseStream(res, ev => {
          if (tabReqSeqRef.current !== reqSeq) return;
          if (ev.type === 'session_started' && ev.availableModels && ev.availableModels.length > 0) {
            onModelsDiscovered?.(ev.availableModels, ev.model);
          }

          setTabsState(prev => {
            const cur = prev[opts.tabKey] ?? {
              tabKey: opts.tabKey,
              labelVi: opts.labelVi,
              text: '',
              modelId: chosenModel,
              tools: [],
              statusMsg: '',
              errorMsg: '',
              streaming: true,
              fromCache: false,
            };

            switch (ev.type) {
              case 'status':
                return { ...prev, [opts.tabKey]: { ...cur, statusMsg: ev.message } };
              case 'session_started':
                return {
                  ...prev,
                  [opts.tabKey]: {
                    ...cur,
                    modelId: ev.model ?? cur.modelId,
                    statusMsg: cur.text ? '' : 'Antigravity đang tra cứu dữ liệu lá số…',
                  },
                };
              case 'tool_call':
                return {
                  ...prev,
                  [opts.tabKey]: {
                    ...cur,
                    statusMsg: ev.titleVi,
                    tools: upsertToolItem(cur.tools, ev),
                  },
                };
              case 'tool_call_update':
                return {
                  ...prev,
                  [opts.tabKey]: {
                    ...cur,
                    tools: updateToolItem(cur.tools, ev),
                  },
                };
              case 'agent_text':
                return {
                  ...prev,
                  [opts.tabKey]: {
                    ...cur,
                    statusMsg: '',
                    text: cur.text + ev.text,
                  },
                };
              case 'replace_text':
                return {
                  ...prev,
                  [opts.tabKey]: {
                    ...cur,
                    text: ev.text,
                  },
                };
              case 'notice':
                return {
                  ...prev,
                  [opts.tabKey]: {
                    ...cur,
                    errorMsg: ev.level === 'error' ? ev.message : cur.errorMsg,
                    statusMsg: ev.level !== 'error' ? ev.message : cur.statusMsg,
                  },
                };
              case 'turn_ended':
                if (ev.stopReason === 'end_turn') completedOk = true;
                return {
                  ...prev,
                  [opts.tabKey]: {
                    ...cur,
                    streaming: false,
                    statusMsg: '',
                    fromCache: Boolean(ev.fromCache),
                    errorMsg:
                      ev.stopReason === 'cancelled' && !cur.text
                        ? 'Đã dừng lượt luận giải.'
                        : cur.errorMsg,
                  },
                };
              default:
                return prev;
            }
          });
        });
      } catch (err) {
        if (tabReqSeqRef.current !== reqSeq) return false;
        const aborted = err instanceof Error && err.name === 'AbortError';
        setTabsState(prev => {
          const cur = prev[opts.tabKey];
          if (!cur) return prev;
          return {
            ...prev,
            [opts.tabKey]: {
              ...cur,
              streaming: false,
              statusMsg: '',
              errorMsg: aborted
                ? cur.text
                  ? ''
                  : 'Đã dừng lượt luận giải.'
                : err instanceof Error
                  ? err.message
                  : 'Lỗi kết nối agent.',
            },
          };
        });
      } finally {
        if (tabAbortRef.current === controller) {
          tabAbortRef.current = null;
        }
        setTabsState(prev => {
          const cur = prev[opts.tabKey];
          if (!cur || !cur.streaming) return prev;
          return {
            ...prev,
            [opts.tabKey]: { ...cur, streaming: false, statusMsg: '' },
          };
        });
        if (tabReqSeqRef.current === reqSeq && completedOk) {
          onHistoryChanged?.();
        }
      }

      return completedOk;
    },
    [chart, onHistoryChanged, onModelsDiscovered],
  );

  // Chỉ tải cache sẵn có khi đổi lá số (gồm các tab đã luận + mọi cuộc trò chuyện Hỏi đáp AI)
  useEffect(() => {
    let cancelled = false;
    tabAbortRef.current?.abort();
    chatAbortRef.current?.abort();
    chatReqSeqRef.current += 1;
    streamingThreadIdRef.current = null;
    setTabsState({});
    setDynamicTab(null);
    setActiveTabKey('overview');
    setChatThreads([]);
    setActiveThreadId(null);
    setPendingDeleteThread(null);
    setChatLoading(false);
    setShowScrollToBottom(false);
    autoScrollRef.current = true;
    lastPalaceBranchRef.current = undefined;
    lastSiHuaKeyRef.current = undefined;

    (async () => {
      try {
        const res = await fetch(
          `/api/agent/tab?chartKey=${encodeURIComponent(chartKey)}`,
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          cache?: ChartViCache | null;
          datasetStatus?: DatasetStatusSummary;
          models?: { defaultModelId?: string; availableModels?: AgyModelOption[] } | null;
        };
        if (cancelled) return;
        if (data.datasetStatus) setDatasetStatus(data.datasetStatus);
        if (data.models?.availableModels?.length) {
          onModelsDiscovered?.(data.models.availableModels, data.models.defaultModelId);
        }

        let hasAnyCache = false;
        if (data.cache?.tabs) {
          const loaded: Record<string, TabRuntimeState> = {};
          for (const [k, entry] of Object.entries<CachedTabEntry>(data.cache.tabs)) {
            loaded[k] = {
              tabKey: k,
              labelVi: entry.labelVi,
              text: entry.contentVi,
              modelId: entry.modelId,
              tools: [],
              statusMsg: '',
              errorMsg: '',
              streaming: false,
              fromCache: true,
            };
          }
          setTabsState(loaded);
          if (Object.keys(loaded).length > 0) hasAnyCache = true;
        }

        if (Array.isArray(data.cache?.chatThreads) && data.cache.chatThreads.length > 0) {
          const loadedThreads: ChatThreadState[] = data.cache.chatThreads
            .filter(t => Array.isArray(t.messages) && t.messages.length > 0)
            .map(t => ({
              id: t.id,
              title: t.title || 'Cuộc trò chuyện',
              createdAt: t.createdAt,
              updatedAt: t.updatedAt,
              messages: t.messages.map(m => ({
                role: m.role,
                text: m.text,
                modelId: m.modelId,
              })),
            }));
          if (loadedThreads.length > 0) {
            setChatThreads(loadedThreads);
            setActiveThreadId(loadedThreads[0].id);
            hasAnyCache = true;
          }
        }

        if (hasAnyCache) {
          fetch('/api/agent/history', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chart }),
          })
            .then(() => onHistoryChanged?.())
            .catch(() => {});
        }
      } catch {
        // Không tự động luận giải khi tải cache thất bại; hiển thị nút Bắt đầu để người dùng chủ động chạy
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chartKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bấm vào cung trên lá số: mở tab cung đó ở chế độ chờ bấm nút mới chạy (không tự cắt tab đang chạy)
  useEffect(() => {
    if (!selectedPalace || selectedPalace.branch === lastPalaceBranchRef.current) {
      return;
    }
    lastPalaceBranchRef.current = selectedPalace.branch;
    const dyn = dynamicTabFromPalace(selectedPalace);
    setDynamicTab(dyn);
    setActiveTabKey(dyn.tabKey);
    setMode('tabs');
  }, [selectedPalace]);

  // Bấm vào Tứ Hóa trên lá số: mở tab Tứ Hóa đó ở chế độ chờ bấm nút mới chạy
  useEffect(() => {
    if (!selectedSiHua) return;
    const key = `${selectedSiHua.starName}-${selectedSiHua.siHua}-${selectedSiHua.view}`;
    if (key === lastSiHuaKeyRef.current) return;
    lastSiHuaKeyRef.current = key;

    const dyn = dynamicTabFromSiHua(selectedSiHua);
    setDynamicTab(dyn);
    setActiveTabKey(dyn.tabKey);
    setMode('tabs');
  }, [selectedSiHua]);

  const stopActiveTab = async () => {
    tabAbortRef.current?.abort();
    await fetch('/api/agent/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionKey: `tab:${chartKey}` }),
    }).catch(() => {});
  };

  // Khi người dùng bấm sang các tab khác: chỉ chuyển góc nhìn, không tự chạy; bấm nút CTA mới chạy
  const handleSelectTopicTab = (topic: TopicKey) => {
    setMode('tabs');
    setActiveTabKey(topic);
  };

  const handleSelectDynamicTab = () => {
    if (!dynamicTab) return;
    setMode('tabs');
    setActiveTabKey(dynamicTab.tabKey);
  };

  const sendChatMessage = async (
    rawText: string,
    opts?: { forceNewThread?: boolean },
  ) => {
    const text = rawText.trim();
    if (!text || chatLoading) return;

    const chosenModel = selectedModelRef.current;
    const isStartingNew = opts?.forceNewThread || !activeThreadId;
    const targetThreadId = isStartingNew
      ? `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      : activeThreadId!;
    const nowIso = new Date().toISOString();
    const chatSeq = ++chatReqSeqRef.current;

    streamingThreadIdRef.current = targetThreadId;
    autoScrollRef.current = true;
    setShowScrollToBottom(false);
    setMode('chat');
    setActiveThreadId(targetThreadId);
    setInput('');
    setChatLoading(true);

    const newTurnMessages: ChatMessageItem[] = [
      { role: 'user', text },
      {
        role: 'assistant',
        text: '',
        modelId: chosenModel,
        tools: [],
        statusMsg: 'Đang kết nối Antigravity…',
      },
    ];

    setChatThreads(prev => {
      const idx = prev.findIndex(t => t.id === targetThreadId);
      if (idx === -1) {
        const created: ChatThreadState = {
          id: targetThreadId,
          title: deriveLocalThreadTitle(text),
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: newTurnMessages,
        };
        return [created, ...prev];
      }
      const existing = prev[idx];
      const updatedThread: ChatThreadState = {
        ...existing,
        updatedAt: nowIso,
        messages: [...existing.messages, ...newTurnMessages],
      };
      return [updatedThread, ...prev.filter((_, i) => i !== idx)];
    });

    const controller = new AbortController();
    chatAbortRef.current = controller;
    let chatCompletedOk = false;

    const updateLastAssistant = (
      updater: (last: ChatMessageItem) => ChatMessageItem,
    ) => {
      setChatThreads(prev =>
        prev.map(thread => {
          if (thread.id !== targetThreadId || thread.messages.length === 0) {
            return thread;
          }
          const copy = [...thread.messages];
          const last = copy[copy.length - 1];
          if (last.role !== 'assistant') return thread;
          copy[copy.length - 1] = updater(last);
          return { ...thread, messages: copy };
        }),
      );
    };

    try {
      const res = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          chart,
          threadId: targetThreadId,
          message: text,
          modelId: chosenModel,
        }),
      });

      await readAgentSseStream(res, ev => {
        if (chatReqSeqRef.current !== chatSeq) return;
        if (ev.type === 'session_started' && ev.availableModels && ev.availableModels.length > 0) {
          onModelsDiscovered?.(ev.availableModels, ev.model);
        }

        switch (ev.type) {
          case 'status':
            updateLastAssistant(last => ({ ...last, statusMsg: ev.message }));
            break;
          case 'session_started':
            updateLastAssistant(last => ({
              ...last,
              modelId: ev.model ?? last.modelId,
              statusMsg: last.text ? '' : 'Đang tra cứu dữ liệu lá số…',
            }));
            break;
          case 'tool_call':
            updateLastAssistant(last => ({
              ...last,
              statusMsg: ev.titleVi,
              tools: upsertToolItem(last.tools ?? [], ev),
            }));
            break;
          case 'tool_call_update':
            updateLastAssistant(last => ({
              ...last,
              tools: updateToolItem(last.tools ?? [], ev),
            }));
            break;
          case 'agent_text':
            updateLastAssistant(last => ({
              ...last,
              statusMsg: '',
              text: last.text + ev.text,
            }));
            break;
          case 'replace_text':
            updateLastAssistant(last => ({
              ...last,
              text: ev.text,
            }));
            break;
          case 'notice':
            updateLastAssistant(last => ({
              ...last,
              errorMsg: ev.level === 'error' ? ev.message : last.errorMsg,
            }));
            break;
          case 'turn_ended':
            if (ev.stopReason === 'end_turn') chatCompletedOk = true;
            updateLastAssistant(last => ({
              ...last,
              statusMsg: '',
            }));
            break;
          default:
            break;
        }
      });
    } catch (err) {
      if (chatReqSeqRef.current !== chatSeq) return;
      const aborted = err instanceof Error && err.name === 'AbortError';
      updateLastAssistant(last => ({
        ...last,
        statusMsg: '',
        errorMsg: aborted
          ? last.text
            ? ''
            : 'Đã dừng câu trả lời.'
          : err instanceof Error
            ? err.message
            : 'Lỗi kết nối chat.',
      }));
    } finally {
      if (chatAbortRef.current === controller) {
        chatAbortRef.current = null;
      }
      if (chatReqSeqRef.current === chatSeq) {
        setChatLoading(false);
        streamingThreadIdRef.current = null;
        if (chatCompletedOk) {
          onHistoryChanged?.();
        }
      }
    }
  };

  const stopChat = async () => {
    chatAbortRef.current?.abort();
    const targetId = streamingThreadIdRef.current || activeThreadId || 'default';
    await fetch('/api/agent/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionKey: `chat:${chartKey}:${targetId}` }),
    }).catch(() => {});
  };

  const handleCreateNewThread = () => {
    if (chatLoading) return;
    setMode('chat');
    setActiveThreadId(null);
    setInput('');
  };

  const handleDeleteThread = async (deletingId: string) => {
    if (!deletingId || chatLoading) return;
    const remaining = chatThreads.filter(t => t.id !== deletingId);
    setChatThreads(remaining);
    setActiveThreadId(prev => (prev === deletingId ? remaining[0]?.id ?? null : prev));
    await fetch(
      `/api/agent/chat?chartKey=${encodeURIComponent(chartKey)}&threadId=${encodeURIComponent(deletingId)}`,
      { method: 'DELETE' },
    ).catch(() => {});
    onHistoryChanged?.();
  };

  useEffect(() => {
    if (!externalQuestion || externalQuestion.id === lastExternalQuestionIdRef.current) {
      return;
    }
    lastExternalQuestionIdRef.current = externalQuestion.id;
    sendChatMessage(externalQuestion.text, { forceNewThread: true });
  }, [externalQuestion]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeTabState = tabsState[activeTabKey];
  const cachedFixedCount = TOPIC_KEYS.filter(k => Boolean(tabsState[k]?.text)).length;

  const isTopicTab = (TOPIC_KEYS as readonly string[]).includes(activeTabKey);
  const currentTabMeta: {
    tabKey: string;
    labelVi: string;
    focus?: DynamicFocus;
    description: string;
  } = isTopicTab
    ? {
        tabKey: activeTabKey,
        labelVi: TOPIC_LABELS_VI[activeTabKey as TopicKey],
        description: TOPIC_SUMMARIES_VI[activeTabKey as TopicKey],
      }
    : dynamicTab && dynamicTab.tabKey === activeTabKey
      ? {
          tabKey: dynamicTab.tabKey,
          labelVi: dynamicTab.labelVi,
          focus: dynamicTab.focus,
          description: cleanFocusDescription(dynamicTab.labelVi, dynamicTab.focus),
        }
      : {
          tabKey: activeTabKey,
          labelVi: activeTabState?.labelVi ?? 'Luận giải',
          description: cleanFocusDescription('Luận giải'),
        };

  const modelFamilies = useMemo(
    () => groupModelFamilies(availableModels),
    [availableModels],
  );
  const modelSelection = useMemo(
    () => resolveSelection(modelFamilies, selectedModelId),
    [modelFamilies, selectedModelId],
  );
  const effectiveModelId = selectedModelId || modelSelection.modelId;
  const selectedModelLabel = useMemo(
    () => (effectiveModelId ? formatModelLabel(availableModels, effectiveModelId) : ''),
    [availableModels, effectiveModelId],
  );

  return (
    <div
      data-vi-skip="true"
      className="flex flex-col h-[min(44rem,80dvh)] lg:h-full min-h-0 min-w-0 rounded-2xl overflow-hidden card-glass"
      style={{
        background: 'var(--bg-1)',
        border: '1px solid var(--bdr-med)',
        boxShadow: 'var(--sh-md)',
      }}
    >
      {/* ── Thanh đầu (1/2 flex-shrink-0 — giữ chính xác class prefix cho regression test) ── */}
      <div
        className="flex-shrink-0 px-3 sm:px-3.5 pt-2.5 pb-2 space-y-2"
        style={{
          background: 'var(--bg-0)',
          borderBottom: '1px solid var(--bdr-med)',
        }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div
            className="inline-flex rounded-xl p-1 gap-1"
            style={{
              background: 'var(--bg-1)',
              border: '1px solid var(--bdr-med)',
            }}
          >
            <button
              type="button"
              onClick={() => setMode('tabs')}
              className="px-2.5 py-1 rounded-lg text-[12.5px] font-medium transition-colors"
              style={{
                background: mode === 'tabs' ? 'var(--ac-bg)' : 'transparent',
                color: mode === 'tabs' ? 'var(--ac-dim)' : 'var(--tx-2)',
              }}
            >
              Luận giải ({cachedFixedCount}/6)
            </button>
            <button
              type="button"
              onClick={() => setMode('chat')}
              className="px-2.5 py-1 rounded-lg text-[12.5px] font-medium transition-colors"
              style={{
                background: mode === 'chat' ? 'var(--ac-bg)' : 'transparent',
                color: mode === 'chat' ? 'var(--ac-dim)' : 'var(--tx-2)',
              }}
            >
              Hỏi đáp AI{threadCount > 0 ? ` (${threadCount})` : ''}
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[11.5px]" style={{ color: 'var(--tx-2)' }}>
            {onToggleExpand && (
              <button
                type="button"
                onClick={onToggleExpand}
                aria-label={isExpanded ? 'Thu gọn khung luận giải' : 'Mở rộng luận giải toàn màn hình'}
                title={isExpanded ? 'Thu gọn về bố cục chia đôi (Esc)' : 'Mở rộng luận giải toàn màn hình'}
                className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-medium shrink-0 transition-colors"
                style={{
                  background: isExpanded ? 'var(--ac-bg)' : 'var(--bg-1)',
                  border: `1px solid ${isExpanded ? 'var(--ac-bdr)' : 'var(--bdr-med)'}`,
                  color: isExpanded ? 'var(--ac-dim)' : 'var(--tx-1)',
                }}
              >
                {isExpanded ? '⤡ Thu gọn' : '⤢ Mở rộng'}
              </button>
            )}
            {modelFamilies.length > 0 && onModelChange && (
              <div className="lg:hidden inline-flex items-center gap-1">
                <select
                  aria-label="Chọn model AI trong bảng điều khiển"
                  value={modelSelection.family?.id ?? ''}
                  onChange={e => {
                    const nextFamily = modelFamilies.find(f => f.id === e.target.value);
                    if (!nextFamily) return;
                    const nextId = pickModelIdForFamily(nextFamily, modelSelection.effort);
                    if (nextId) onModelChange(nextId);
                  }}
                  className="max-w-[165px] truncate whitespace-nowrap rounded-lg px-2 py-1 text-[11.5px] font-medium outline-none"
                  style={{
                    background: 'var(--bg-1)',
                    border: '1px solid var(--bdr-med)',
                    color: 'var(--tx-1)',
                  }}
                >
                  {modelFamilies.map(family => (
                    <option key={family.id} value={family.id}>
                      {family.label}
                    </option>
                  ))}
                </select>
                {modelSelection.family && (
                  <select
                    aria-label="Chọn mức suy luận trong bảng điều khiển"
                    value={modelSelection.effort}
                    disabled={modelSelection.family.efforts.length <= 1}
                    onChange={e => {
                      const nextEffort = e.target.value as EffortLevel;
                      const nextId = modelSelection.family?.variants[nextEffort];
                      if (nextId) onModelChange(nextId);
                    }}
                    className="rounded-lg px-1.5 py-1 text-[11.5px] font-medium outline-none disabled:opacity-70"
                    style={{
                      background: 'var(--bg-1)',
                      border: '1px solid var(--bdr-med)',
                      color: 'var(--tx-1)',
                    }}
                  >
                    {modelSelection.family.efforts.map(effort => (
                      <option key={effort} value={effort}>
                        {EFFORT_LABELS_VI[effort]}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
            {datasetStatus && (
              <span
                className="px-2 py-1 rounded-lg text-[11px] font-medium"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr)',
                  color: 'var(--tx-2)',
                }}
                title="Kho dữ liệu 518.400 lá số ngoài Git"
              >
                {datasetStatus.downloadedShards}/{datasetStatus.totalShards} năm
              </span>
            )}
          </div>
        </div>

        {mode === 'tabs' && (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              {TOPIC_KEYS.map(topicKey => {
                const isActive = activeTabKey === topicKey;
                const hasCached = Boolean(tabsState[topicKey]?.text);
                const isLoadingTab = Boolean(tabsState[topicKey]?.streaming);
                return (
                  <button
                    key={topicKey}
                    type="button"
                    onClick={() => handleSelectTopicTab(topicKey)}
                    className="flex items-center justify-center gap-1.5 py-1.5 px-2 text-[12px] font-medium rounded-xl transition-all duration-150"
                    style={{
                      background: isActive ? 'var(--ac-bg)' : 'var(--bg-1)',
                      border: `1px solid ${
                        isActive ? 'var(--ac-bdr)' : 'var(--bdr-med)'
                      }`,
                      color: isActive
                        ? 'var(--ac-dim)'
                        : hasCached
                          ? 'var(--tx-0)'
                          : 'var(--tx-2)',
                    }}
                  >
                    <span className="truncate">{TOPIC_LABELS_VI[topicKey]}</span>
                    {(hasCached || isLoadingTab) && (
                      <span
                        className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${
                          isLoadingTab ? 'animate-pulse' : ''
                        }`}
                        style={{
                          background: isLoadingTab ? 'var(--ac)' : '#22c55e',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {dynamicTab && (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleSelectDynamicTab}
                  className="px-2.5 py-1 rounded-lg text-[12px] font-medium truncate transition-colors"
                  style={{
                    background:
                      activeTabKey === dynamicTab.tabKey
                        ? 'var(--ac-bg)'
                        : 'var(--bg-1)',
                    border: `1px solid ${
                      activeTabKey === dynamicTab.tabKey
                        ? 'var(--ac-bdr)'
                        : 'var(--bdr-med)'
                    }`,
                    color:
                      activeTabKey === dynamicTab.tabKey
                        ? 'var(--ac-dim)'
                        : 'var(--tx-1)',
                  }}
                >
                  ✦ {dynamicTab.labelVi}
                </button>
                <span className="text-[11px] shrink-0" style={{ color: 'var(--tx-3)' }}>
                  {tabsState[dynamicTab.tabKey]?.text ? 'Đã luận' : 'Chưa chạy'}
                </span>
              </div>
            )}
          </>
        )}

        {mode === 'chat' && (
          <div className="flex items-center gap-1.5 flex-wrap text-[12px]" style={{ color: 'var(--tx-2)' }}>
            <select
              aria-label="Chọn cuộc trò chuyện AI"
              value={activeThreadId ?? '__new__'}
              disabled={chatLoading}
              onChange={e => {
                const v = e.target.value;
                setActiveThreadId(v === '__new__' ? null : v);
              }}
              className="flex-1 min-w-[140px] max-w-full truncate rounded-lg px-2 py-1 text-[12px] font-medium outline-none disabled:opacity-60"
              style={{
                background: 'var(--bg-1)',
                border: '1px solid var(--bdr-med)',
                color: 'var(--tx-0)',
              }}
            >
              {activeThreadId === null && (
                <option value="__new__">+ Cuộc trò chuyện mới (chưa gửi)</option>
              )}
              {chatThreads.map(t => (
                <option key={t.id} value={t.id}>
                  {t.title} ({Math.ceil(t.messages.length / 2)} lượt)
                </option>
              ))}
            </select>

            <button
              type="button"
              aria-label="Tạo cuộc trò chuyện AI mới"
              onClick={handleCreateNewThread}
              disabled={chatLoading}
              className="px-2.5 py-1 rounded-lg text-[11.5px] font-semibold shrink-0 transition-opacity disabled:opacity-45"
              style={{
                background: 'var(--ac-bg)',
                border: '1px solid var(--ac-bdr)',
                color: 'var(--ac-dim)',
              }}
            >
              + Cuộc mới
            </button>

            {activeThread && (
              <button
                type="button"
                aria-label="Xóa cuộc trò chuyện hiện tại"
                onClick={() => setPendingDeleteThread(activeThread)}
                disabled={chatLoading}
                className="px-2 py-1 rounded-lg text-[11.5px] font-medium shrink-0 transition-opacity disabled:opacity-45"
                style={{
                  border: '1px solid rgba(239,68,68,0.35)',
                  color: '#ef4444',
                  background: 'rgba(239,68,68,0.08)',
                }}
              >
                Xóa
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Vùng nội dung cuộn ── */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={scrollRef}
          onScroll={handleContentScroll}
          onWheel={handleContentWheel}
          className="flex-1 overflow-y-auto overscroll-contain px-3.5 sm:px-4 py-3 space-y-3 min-h-0"
        >
          <div className={isExpanded ? 'max-w-4xl mx-auto w-full space-y-3' : 'space-y-3'}>
        {mode === 'tabs' ? (
          <>
            {!activeTabState && (
              <div
                className="flex flex-col items-center justify-center text-center rounded-2xl p-5 my-2 space-y-3.5"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--bdr-med)',
                }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-lg"
                  style={{ background: 'var(--ac-bg)', color: 'var(--ac-dim)', border: '1px solid var(--ac-bdr)' }}
                >
                  ✦
                </div>
                <div className="space-y-1 max-w-sm">
                  <h3 className="text-[15.5px] font-bold" style={{ color: 'var(--tx-0)' }}>
                    {currentTabMeta.labelVi}
                  </h3>
                  <p className="text-[13px] leading-relaxed" style={{ color: 'var(--tx-2)' }}>
                    {currentTabMeta.description}
                  </p>
                </div>

                {selectedModelLabel && (
                  <div
                    className="text-[12px] px-3 py-1 rounded-full"
                    style={{
                      background: 'var(--bg-1)',
                      border: '1px solid var(--bdr)',
                      color: 'var(--tx-2)',
                    }}
                  >
                    Đang chọn: <strong style={{ color: 'var(--tx-0)' }}>{selectedModelLabel}</strong>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    runTabGeneration({
                      tabKey: currentTabMeta.tabKey,
                      labelVi: currentTabMeta.labelVi,
                      focus: currentTabMeta.focus,
                    })
                  }
                  className="px-5 py-2.5 rounded-xl text-[14px] font-semibold transition-opacity hover:opacity-90"
                  style={{
                    background: 'var(--ac)',
                    color: '#fff',
                  }}
                >
                  ✦ Bắt đầu luận giải «{currentTabMeta.labelVi}»
                </button>
              </div>
            )}

            {activeTabState && (
              <div className="space-y-3.5">
                <div
                  className="flex items-center justify-between gap-2 pb-2"
                  style={{ borderBottom: '1px solid var(--bdr)' }}
                >
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <span className="text-[14px] font-semibold" style={{ color: 'var(--tx-0)' }}>
                      ✦ {activeTabState.labelVi}
                    </span>
                    {activeTabState.modelId && (
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px]"
                        style={{
                          background: 'var(--bg-card)',
                          border: '1px solid var(--bdr-med)',
                          color: 'var(--tx-2)',
                        }}
                      >
                        {formatModelLabel(availableModels, activeTabState.modelId)}
                      </span>
                    )}
                    {activeTabState.fromCache && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-500">
                        Đã lưu
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeTabState.streaming ? (
                      <button
                        type="button"
                        onClick={stopActiveTab}
                        className="px-3 py-1 rounded-lg text-[12px] font-semibold"
                        style={{
                          background: 'rgba(239,68,68,0.14)',
                          border: '1px solid rgba(239,68,68,0.35)',
                          color: '#ef4444',
                        }}
                      >
                        Dừng
                      </button>
                    ) : (
                      activeTabState.text && (
                        <button
                          type="button"
                          onClick={() =>
                            runTabGeneration({
                              tabKey: activeTabState.tabKey,
                              labelVi: activeTabState.labelVi,
                              focus:
                                dynamicTab?.tabKey === activeTabState.tabKey
                                  ? dynamicTab.focus
                                  : undefined,
                              forceRefresh: true,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg text-[12px] font-medium transition-colors"
                          style={{
                            border: '1px solid var(--bdr-med)',
                            background: 'var(--bg-card)',
                            color: 'var(--tx-1)',
                          }}
                        >
                          Luận lại
                        </button>
                      )
                    )}
                  </div>
                </div>

                {activeTabState.tools.length > 0 && (
                  <ToolCallBadge items={activeTabState.tools} />
                )}

                {activeTabState.statusMsg && (
                  <div
                    className="text-[13px] font-medium animate-pulse px-3 py-2 rounded-xl"
                    style={{
                      background: 'var(--ac-bg)',
                      border: '1px solid var(--ac-bdr)',
                      color: 'var(--ac-dim)',
                    }}
                  >
                    {activeTabState.statusMsg}
                  </div>
                )}

                {activeTabState.errorMsg && (
                  <div
                    className="rounded-xl p-3.5 text-[13.5px] space-y-2.5"
                    style={{
                      background: 'rgba(239,68,68,0.1)',
                      border: '1px solid rgba(239,68,68,0.32)',
                      color: '#ef4444',
                    }}
                  >
                    <div>{activeTabState.errorMsg}</div>
                    {!activeTabState.streaming && (
                      <button
                        type="button"
                        onClick={() =>
                          runTabGeneration({
                            tabKey: activeTabState.tabKey,
                            labelVi: activeTabState.labelVi,
                            focus:
                              dynamicTab?.tabKey === activeTabState.tabKey
                                ? dynamicTab.focus
                                : undefined,
                            forceRefresh: true,
                          })
                        }
                        className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold"
                        style={{
                          background: 'var(--ac-bg)',
                          border: '1px solid var(--ac-bdr)',
                          color: 'var(--ac-dim)',
                        }}
                      >
                        Thử lại
                      </button>
                    )}
                  </div>
                )}

                {activeTabState.text && (
                  <div
                    className="rounded-2xl p-4 sm:p-5"
                    style={{
                      background: 'var(--bg-card)',
                      border: '1px solid var(--bdr)',
                    }}
                  >
                    <MarkdownReading
                      text={activeTabState.text}
                      streaming={activeTabState.streaming}
                    />
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            {chatMessages.length === 0 && (
              <div className="space-y-4 py-2">
                <div className="text-center py-3 space-y-1.5">
                  <div className="text-3xl" style={{ color: 'var(--ac)', opacity: 0.45 }}>
                    ✦
                  </div>
                  <p className="text-[14px] leading-relaxed" style={{ color: 'var(--tx-2)' }}>
                    Đặt câu hỏi bất kỳ về lá số, Đại hạn, Lưu niên từng năm
                    <br className="hidden sm:inline" /> hoặc bấm câu gợi ý bên dưới.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {PRESET_CHAT_QUESTIONS.map((q, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => sendChatMessage(q)}
                      disabled={chatLoading}
                      className="text-left text-[13.5px] leading-snug rounded-xl px-4 py-3 transition-colors"
                      style={{
                        color: 'var(--tx-1)',
                        border: '1px solid var(--bdr-med)',
                        background: 'var(--bg-card)',
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {chatMessages.map((msg, i) => {
              if (msg.role === 'user') {
                return (
                  <div key={i} className="flex justify-end">
                    <div
                      className="max-w-[88%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed font-medium"
                      style={{
                        background: 'var(--ac-bg)',
                        border: '1px solid var(--ac-bdr)',
                        color: 'var(--tx-0)',
                      }}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              }

              const isLast = i === chatMessages.length - 1;
              return (
                <div
                  key={i}
                  className="rounded-2xl p-4 space-y-2.5"
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--bdr-med)',
                  }}
                >
                  <div
                    className="text-[12px] font-medium flex items-center justify-between gap-2"
                    style={{ color: 'var(--tx-3)' }}
                  >
                    <span className="flex items-center gap-1.5">
                      <span style={{ color: 'var(--ac)' }}>✦</span>
                      Antigravity Tử Vi
                    </span>
                    {msg.modelId && (
                      <span>
                        {formatModelLabel(availableModels, msg.modelId)}
                      </span>
                    )}
                  </div>

                  {msg.tools && msg.tools.length > 0 && (
                    <ToolCallBadge items={msg.tools} />
                  )}

                  {msg.statusMsg && (
                    <div
                      className="text-[13px] animate-pulse"
                      style={{ color: 'var(--ac-dim)' }}
                    >
                      {msg.statusMsg}
                    </div>
                  )}

                  {msg.errorMsg && (
                    <div
                      className="rounded-xl p-3 text-[13.5px]"
                      style={{
                        background: 'rgba(239,68,68,0.1)',
                        border: '1px solid rgba(239,68,68,0.3)',
                        color: '#ef4444',
                      }}
                    >
                      {msg.errorMsg}
                    </div>
                  )}

                  {msg.text && (
                    <MarkdownReading
                      text={msg.text}
                      streaming={chatLoading && isLast}
                    />
                  )}
                </div>
              );
            })}
          </>
        )}
          </div>
        </div>

        {showScrollToBottom && (
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            className="absolute bottom-3 right-4 z-20 px-3 py-1.5 rounded-full text-[12px] font-semibold shadow-md transition-opacity hover:opacity-95"
            style={{
              background: 'var(--bg-0)',
              border: '1px solid var(--ac-bdr)',
              color: 'var(--ac-dim)',
              boxShadow: 'var(--sh-sm)',
            }}
          >
            ↓ Cuộn xuống cuối
          </button>
        )}
      </div>

      {/* ── Thanh nhập liệu dưới (2/2 flex-shrink-0 — giữ chính xác class prefix cho regression test) ── */}
      <div
        className="flex-shrink-0 px-3 sm:px-3.5 py-2.5"
        style={{
          background: 'var(--bg-0)',
          borderTop: '1px solid var(--bdr-med)',
        }}
      >
        <div className={isExpanded ? 'flex gap-2 items-center max-w-4xl mx-auto w-full' : 'flex gap-2 items-center'}>
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendChatMessage(input);
              }
            }}
            placeholder={
              mode === 'tabs'
                ? 'Hỏi thêm về lá số (VD: Năm 2027 ra sao?)…'
                : 'Nhập câu hỏi tiếp theo về lá số…'
            }
            disabled={chatLoading}
            className="flex-1 min-w-0 min-h-[40px] rounded-xl px-3 py-1.5 text-[13.5px] focus:outline-none transition-colors"
            style={{
              background: 'var(--bg-1)',
              border: '1px solid var(--bdr-med)',
              color: 'var(--tx-0)',
            }}
          />
          {chatLoading ? (
            <button
              type="button"
              onClick={stopChat}
              className="px-3.5 min-h-[40px] rounded-xl text-[13px] font-semibold shrink-0"
              style={{
                background: 'rgba(239,68,68,0.14)',
                border: '1px solid rgba(239,68,68,0.35)',
                color: '#ef4444',
              }}
            >
              Dừng
            </button>
          ) : (
            <button
              type="button"
              onClick={() => sendChatMessage(input)}
              disabled={!input.trim()}
              className="px-3.5 min-h-[40px] rounded-xl text-[13px] font-semibold transition-opacity disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
              style={{
                background: 'var(--ac)',
                color: '#fff',
              }}
            >
              Gửi
            </button>
          )}
        </div>
      </div>

      <ConfirmDeleteModal
        open={Boolean(pendingDeleteThread)}
        title="Xóa cuộc trò chuyện?"
        targetLabel={pendingDeleteThread?.title}
        description="Toàn bộ tin nhắn trong cuộc trò chuyện này sẽ bị xóa vĩnh viễn khỏi lịch sử lá số."
        onCancel={() => setPendingDeleteThread(null)}
        onConfirm={() => {
          if (!pendingDeleteThread) return;
          const targetId = pendingDeleteThread.id;
          setPendingDeleteThread(null);
          handleDeleteThread(targetId);
        }}
      />
    </div>
  );
}
