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
  streaming?: boolean;
  messages: ChatMessageItem[];
}

const EMPTY_CHAT_MESSAGES: ChatMessageItem[] = [];

const PULSING_AMBER_DOT_CLASS =
  'inline-block w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.8)] shrink-0';

function deriveLocalThreadTitle(text: string): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return 'Cuộc trò chuyện mới';
  if (normalized.length <= 54) return normalized;
  const clipped = normalized.slice(0, 52).trimEnd();
  const lastSpace = clipped.lastIndexOf(' ');
  return `${(lastSpace >= 28 ? clipped.slice(0, lastSpace) : clipped).trimEnd()}…`;
}

function formatThreadUpdatedTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  return `${hh}:${mm} ${dd}/${mo}`;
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

  const [chatThreads, setChatThreads] = useState<ChatThreadState[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [pendingDeleteThread, setPendingDeleteThread] = useState<ChatThreadState | null>(null);
  const [threadMenuOpen, setThreadMenuOpen] = useState(false);
  const [editingThreadId, setEditingThreadId] = useState<string | null>(null);
  const [draftThreadTitle, setDraftThreadTitle] = useState('');
  const [savingThreadRename, setSavingThreadRename] = useState(false);
  const [input, setInput] = useState('');
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);

  const tabAbortsRef = useRef<Map<string, AbortController>>(new Map());
  const tabReqSeqsRef = useRef<Map<string, number>>(new Map());
  const chatAbortsRef = useRef<Map<string, AbortController>>(new Map());
  const chatReqSeqsRef = useRef<Map<string, number>>(new Map());
  const chatThreadsRef = useRef<ChatThreadState[]>(chatThreads);
  chatThreadsRef.current = chatThreads;
  const threadMenuRef = useRef<HTMLDivElement>(null);
  const customThreadTitlesRef = useRef<Map<string, string>>(new Map());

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
  const activeThreadStreaming = Boolean(activeThread?.streaming);
  const streamingTabCount = useMemo(
    () => Object.values(tabsState).filter(t => t.streaming).length,
    [tabsState],
  );
  const streamingThreadCount = useMemo(
    () => chatThreads.filter(t => t.streaming).length,
    [chatThreads],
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
        ? activeThreadStreaming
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
      .filter(t => !t.streaming)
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
      tabAbortsRef.current.get(opts.tabKey)?.abort();
      const reqSeq = (tabReqSeqsRef.current.get(opts.tabKey) ?? 0) + 1;
      tabReqSeqsRef.current.set(opts.tabKey, reqSeq);
      const controller = new AbortController();
      tabAbortsRef.current.set(opts.tabKey, controller);
      const chosenModel = opts.modelOverride ?? selectedModelRef.current;
      autoScrollRef.current = true;
      setShowScrollToBottom(prev => (prev ? false : prev));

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
          if (tabReqSeqsRef.current.get(opts.tabKey) !== reqSeq) return;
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
        if (tabReqSeqsRef.current.get(opts.tabKey) !== reqSeq) return false;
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
        if (tabAbortsRef.current.get(opts.tabKey) === controller) {
          tabAbortsRef.current.delete(opts.tabKey);
        }
        if (tabReqSeqsRef.current.get(opts.tabKey) === reqSeq) {
          setTabsState(prev => {
            const cur = prev[opts.tabKey];
            if (!cur || !cur.streaming) return prev;
            return {
              ...prev,
              [opts.tabKey]: { ...cur, streaming: false, statusMsg: '' },
            };
          });
          if (completedOk) {
            onHistoryChanged?.();
          }
        }
      }

      return completedOk;
    },
    [chart, onHistoryChanged, onModelsDiscovered],
  );

  // Chỉ tải cache sẵn có khi đổi lá số (gồm các tab đã luận + mọi cuộc trò chuyện Hỏi đáp AI)
  useEffect(() => {
    let cancelled = false;
    for (const ctrl of tabAbortsRef.current.values()) ctrl.abort();
    tabAbortsRef.current.clear();
    for (const [k, seq] of tabReqSeqsRef.current.entries()) tabReqSeqsRef.current.set(k, seq + 1);
    for (const ctrl of chatAbortsRef.current.values()) ctrl.abort();
    chatAbortsRef.current.clear();
    for (const [k, seq] of chatReqSeqsRef.current.entries()) chatReqSeqsRef.current.set(k, seq + 1);

    setTabsState({});
    setDynamicTab(null);
    setActiveTabKey('overview');
    setChatThreads([]);
    setActiveThreadId(null);
    setPendingDeleteThread(null);
    setThreadMenuOpen(false);
    setEditingThreadId(null);
    setDraftThreadTitle('');
    customThreadTitlesRef.current.clear();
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
          models?: { defaultModelId?: string; availableModels?: AgyModelOption[] } | null;
        };
        if (cancelled) return;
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
      for (const ctrl of tabAbortsRef.current.values()) ctrl.abort();
      tabAbortsRef.current.clear();
      for (const ctrl of chatAbortsRef.current.values()) ctrl.abort();
      chatAbortsRef.current.clear();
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

  const stopActiveTab = async (tabKey: string) => {
    tabAbortsRef.current.get(tabKey)?.abort();
    const safeTabKey = tabKey.replace(/[^a-zA-Z0-9_-]/g, '_');
    await fetch('/api/agent/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionKey: `tab:${chartKey}:${safeTabKey}` }),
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
    if (!text) return;

    const existingCurrent = activeThreadId
      ? chatThreadsRef.current.find(t => t.id === activeThreadId)
      : undefined;
    if (!opts?.forceNewThread && existingCurrent?.streaming) {
      return;
    }

    const chosenModel = selectedModelRef.current;
    const isStartingNew = opts?.forceNewThread || !activeThreadId;
    const targetThreadId = isStartingNew
      ? `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      : activeThreadId!;
    const nowIso = new Date().toISOString();
    const chatSeq = (chatReqSeqsRef.current.get(targetThreadId) ?? 0) + 1;
    chatReqSeqsRef.current.set(targetThreadId, chatSeq);

    chatAbortsRef.current.get(targetThreadId)?.abort();
    const controller = new AbortController();
    chatAbortsRef.current.set(targetThreadId, controller);

    autoScrollRef.current = true;
    setShowScrollToBottom(prev => (prev ? false : prev));
    setMode('chat');
    setActiveThreadId(targetThreadId);
    setInput('');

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
          streaming: true,
          messages: newTurnMessages,
        };
        return [created, ...prev];
      }
      const existing = prev[idx];
      const updatedThread: ChatThreadState = {
        ...existing,
        updatedAt: nowIso,
        streaming: true,
        messages: [...existing.messages, ...newTurnMessages],
      };
      return [updatedThread, ...prev.filter((_, i) => i !== idx)];
    });

    let chatCompletedOk = false;

    const updateThreadAndLast = (
      updater: (last: ChatMessageItem, thread: ChatThreadState) => {
        last?: ChatMessageItem;
        streaming?: boolean;
      },
    ) => {
      setChatThreads(prev =>
        prev.map(thread => {
          if (thread.id !== targetThreadId || thread.messages.length === 0) {
            return thread;
          }
          const copy = [...thread.messages];
          const last = copy[copy.length - 1];
          if (last.role !== 'assistant') return thread;
          const next = updater(last, thread);
          if (next.last) {
            copy[copy.length - 1] = next.last;
          }
          return {
            ...thread,
            streaming: next.streaming !== undefined ? next.streaming : thread.streaming,
            messages: copy,
          };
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
        if (chatReqSeqsRef.current.get(targetThreadId) !== chatSeq) return;
        if (ev.type === 'session_started' && ev.availableModels && ev.availableModels.length > 0) {
          onModelsDiscovered?.(ev.availableModels, ev.model);
        }

        switch (ev.type) {
          case 'status':
            updateThreadAndLast(last => ({ last: { ...last, statusMsg: ev.message } }));
            break;
          case 'session_started':
            updateThreadAndLast(last => ({
              last: {
                ...last,
                modelId: ev.model ?? last.modelId,
                statusMsg: last.text ? '' : 'Đang tra cứu dữ liệu lá số…',
              },
            }));
            break;
          case 'tool_call':
            updateThreadAndLast(last => ({
              last: {
                ...last,
                statusMsg: ev.titleVi,
                tools: upsertToolItem(last.tools ?? [], ev),
              },
            }));
            break;
          case 'tool_call_update':
            updateThreadAndLast(last => ({
              last: {
                ...last,
                tools: updateToolItem(last.tools ?? [], ev),
              },
            }));
            break;
          case 'agent_text':
            updateThreadAndLast(last => ({
              last: {
                ...last,
                statusMsg: '',
                text: last.text + ev.text,
              },
            }));
            break;
          case 'replace_text':
            updateThreadAndLast(last => ({
              last: {
                ...last,
                text: ev.text,
              },
            }));
            break;
          case 'notice':
            updateThreadAndLast(last => ({
              last: {
                ...last,
                errorMsg: ev.level === 'error' ? ev.message : last.errorMsg,
              },
            }));
            break;
          case 'turn_ended':
            if (ev.stopReason === 'end_turn') chatCompletedOk = true;
            updateThreadAndLast(last => ({
              streaming: false,
              last: {
                ...last,
                statusMsg: '',
                errorMsg:
                  ev.stopReason === 'cancelled' && !last.text
                    ? 'Đã dừng câu trả lời.'
                    : last.errorMsg,
              },
            }));
            break;
          default:
            break;
        }
      });
    } catch (err) {
      if (chatReqSeqsRef.current.get(targetThreadId) !== chatSeq) return;
      const aborted = err instanceof Error && err.name === 'AbortError';
      updateThreadAndLast(last => ({
        streaming: false,
        last: {
          ...last,
          statusMsg: '',
          errorMsg: aborted
            ? last.text
              ? ''
              : 'Đã dừng câu trả lời.'
            : err instanceof Error
              ? err.message
              : 'Lỗi kết nối chat.',
        },
      }));
    } finally {
      if (chatAbortsRef.current.get(targetThreadId) === controller) {
        chatAbortsRef.current.delete(targetThreadId);
      }
      if (chatReqSeqsRef.current.get(targetThreadId) === chatSeq) {
        setChatThreads(prev =>
          prev.map(t => (t.id === targetThreadId && t.streaming ? { ...t, streaming: false } : t)),
        );
        if (chatCompletedOk) {
          const pendingTitle = customThreadTitlesRef.current.get(targetThreadId);
          if (pendingTitle) {
            customThreadTitlesRef.current.delete(targetThreadId);
            fetch('/api/agent/chat', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chartKey,
                threadId: targetThreadId,
                title: pendingTitle,
              }),
            })
              .then(() => onHistoryChanged?.())
              .catch(() => {});
          } else {
            onHistoryChanged?.();
          }
        }
      }
    }
  };

  useEffect(() => {
    if (mode !== 'chat') {
      setThreadMenuOpen(false);
      setEditingThreadId(null);
    }
  }, [mode]);

  useEffect(() => {
    if (!threadMenuOpen) return;
    const handleOutsideMouseDown = (e: MouseEvent) => {
      if (pendingDeleteThread) return;
      if (threadMenuRef.current && !threadMenuRef.current.contains(e.target as Node)) {
        setThreadMenuOpen(false);
        setEditingThreadId(null);
      }
    };
    const handleEscapeCapture = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || pendingDeleteThread) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (editingThreadId) {
        setEditingThreadId(null);
      } else {
        setThreadMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideMouseDown);
    window.addEventListener('keydown', handleEscapeCapture, { capture: true });
    return () => {
      document.removeEventListener('mousedown', handleOutsideMouseDown);
      window.removeEventListener('keydown', handleEscapeCapture, { capture: true });
    };
  }, [threadMenuOpen, editingThreadId, pendingDeleteThread]);

  const stopChat = async (threadId?: string) => {
    const targetId = threadId || activeThreadId;
    if (!targetId) return;
    chatAbortsRef.current.get(targetId)?.abort();
    const safeThreadId = targetId.replace(/[^a-zA-Z0-9_-]/g, '_');
    await fetch('/api/agent/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionKey: `chat:${chartKey}:${safeThreadId}` }),
    }).catch(() => {});
  };

  const handleCreateNewThread = () => {
    setMode('chat');
    setActiveThreadId(null);
    setThreadMenuOpen(false);
    setEditingThreadId(null);
    setInput('');
  };

  const startEditThread = (thread: ChatThreadState) => {
    setEditingThreadId(thread.id);
    setDraftThreadTitle(thread.title);
  };

  const handleSaveThreadRename = async (threadId: string) => {
    if (savingThreadRename) return;
    const target = chatThreadsRef.current.find(t => t.id === threadId);
    if (!target) {
      setEditingThreadId(null);
      return;
    }

    const cleaned = draftThreadTitle.replace(/\s+/g, ' ').trim().slice(0, 100);
    const firstUser = target.messages.find(m => m.role === 'user');
    const optimisticTitle = cleaned || deriveLocalThreadTitle(firstUser?.text ?? '');

    setSavingThreadRename(true);
    setChatThreads(prev =>
      prev.map(t => (t.id === threadId ? { ...t, title: optimisticTitle } : t)),
    );
    if (target.streaming) {
      customThreadTitlesRef.current.set(threadId, optimisticTitle);
    }

    try {
      const res = await fetch('/api/agent/chat', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chartKey, threadId, title: cleaned }),
      });
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as
          | { ok?: boolean; title?: string }
          | null;
        if (data?.ok) {
          if (data.title) {
            setChatThreads(prev =>
              prev.map(t => (t.id === threadId ? { ...t, title: data.title! } : t)),
            );
          }
          customThreadTitlesRef.current.delete(threadId);
          onHistoryChanged?.();
        }
      }
    } catch {
      // Giữ tiêu đề đã cập nhật trên giao diện nếu lưu nền tạm lỗi
    } finally {
      setSavingThreadRename(false);
      setEditingThreadId(null);
    }
  };

  const handleDeleteThread = async (deletingId: string) => {
    if (!deletingId) return;
    const target = chatThreadsRef.current.find(t => t.id === deletingId);
    if (target?.streaming) return;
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
        className="flex-shrink-0 relative z-30 px-3 sm:px-3.5 pt-2.5 pb-2 space-y-2"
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12.5px] font-medium transition-colors"
              style={{
                background: mode === 'tabs' ? 'var(--ac-bg)' : 'transparent',
                color: mode === 'tabs' ? 'var(--ac-dim)' : 'var(--tx-2)',
              }}
            >
              <span>Luận giải ({cachedFixedCount}/6)</span>
              {streamingTabCount > 0 && (
                <span
                  className={PULSING_AMBER_DOT_CLASS}
                  title={`${streamingTabCount} mục đang luận giải song song`}
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMode('chat')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12.5px] font-medium transition-colors"
              style={{
                background: mode === 'chat' ? 'var(--ac-bg)' : 'transparent',
                color: mode === 'chat' ? 'var(--ac-dim)' : 'var(--tx-2)',
              }}
            >
              <span>Hỏi đáp AI{threadCount > 0 ? ` (${threadCount})` : ''}</span>
              {streamingThreadCount > 0 && (
                <span
                  className={PULSING_AMBER_DOT_CLASS}
                  title={`${streamingThreadCount} cuộc trò chuyện đang trả lời song song`}
                />
              )}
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
                        isLoadingTab
                          ? 'rgba(251,191,36,0.55)'
                          : isActive
                            ? 'var(--ac-bdr)'
                            : 'var(--bdr-med)'
                      }`,
                      color: isActive
                        ? 'var(--ac-dim)'
                        : hasCached
                          ? 'var(--tx-0)'
                          : 'var(--tx-2)',
                    }}
                  >
                    <span className="truncate">{TOPIC_LABELS_VI[topicKey]}</span>
                    {isLoadingTab ? (
                      <span
                        className={PULSING_AMBER_DOT_CLASS}
                        title="Đang luận giải"
                      />
                    ) : (
                      hasCached && (
                        <span
                          className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ background: '#22c55e' }}
                        />
                      )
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
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium truncate transition-colors"
                  style={{
                    background:
                      activeTabKey === dynamicTab.tabKey
                        ? 'var(--ac-bg)'
                        : 'var(--bg-1)',
                    border: `1px solid ${
                      tabsState[dynamicTab.tabKey]?.streaming
                        ? 'rgba(251,191,36,0.55)'
                        : activeTabKey === dynamicTab.tabKey
                          ? 'var(--ac-bdr)'
                          : 'var(--bdr-med)'
                    }`,
                    color:
                      activeTabKey === dynamicTab.tabKey
                        ? 'var(--ac-dim)'
                        : 'var(--tx-1)',
                  }}
                >
                  <span className="truncate">✦ {dynamicTab.labelVi}</span>
                  {tabsState[dynamicTab.tabKey]?.streaming ? (
                    <span className={PULSING_AMBER_DOT_CLASS} title="Đang luận giải" />
                  ) : (
                    tabsState[dynamicTab.tabKey]?.text && (
                      <span
                        className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ background: '#22c55e' }}
                      />
                    )
                  )}
                </button>
                <span
                  className={`text-[11px] shrink-0 ${
                    tabsState[dynamicTab.tabKey]?.streaming ? 'text-amber-400 font-medium animate-pulse' : ''
                  }`}
                  style={
                    tabsState[dynamicTab.tabKey]?.streaming ? undefined : { color: 'var(--tx-3)' }
                  }
                >
                  {tabsState[dynamicTab.tabKey]?.streaming
                    ? 'Đang luận…'
                    : tabsState[dynamicTab.tabKey]?.text
                      ? 'Đã luận'
                      : 'Chưa chạy'}
                </span>
              </div>
            )}
          </>
        )}

        {mode === 'chat' && (
          <div ref={threadMenuRef} className="relative">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-expanded={threadMenuOpen}
                aria-haspopup="dialog"
                aria-label="Mở danh sách hội thoại AI"
                onClick={() => {
                  setThreadMenuOpen(open => !open);
                  setEditingThreadId(null);
                }}
                className="flex-1 min-w-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[12px] transition-colors"
                style={{
                  background: threadMenuOpen ? 'var(--ac-bg)' : 'var(--bg-1)',
                  border: `1px solid ${
                    activeThreadStreaming
                      ? 'rgba(251,191,36,0.55)'
                      : threadMenuOpen
                        ? 'var(--ac-bdr)'
                        : 'var(--bdr-med)'
                  }`,
                  color: 'var(--tx-0)',
                }}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  {activeThreadStreaming ? (
                    <span className={PULSING_AMBER_DOT_CLASS} title="Đang trả lời" />
                  ) : activeThread ? (
                    <span
                      className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ background: '#22c55e' }}
                    />
                  ) : (
                    <span className="shrink-0 text-[11px]" style={{ color: 'var(--ac-dim)' }}>
                      ✦
                    </span>
                  )}
                  <span className="truncate font-medium">
                    {activeThread ? activeThread.title : 'Cuộc trò chuyện mới'}
                  </span>
                </span>

                <span className="flex items-center gap-1.5 shrink-0">
                  {streamingThreadCount > 0 && (
                    <span
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10.5px] font-semibold text-amber-400"
                      style={{
                        background: 'rgba(251,191,36,0.12)',
                        border: '1px solid rgba(251,191,36,0.35)',
                      }}
                      title={`${streamingThreadCount} hội thoại đang trả lời`}
                    >
                      <span className={PULSING_AMBER_DOT_CLASS} />
                      {streamingThreadCount}
                    </span>
                  )}
                  {threadCount > 0 && (
                    <span
                      className="px-1.5 py-0.5 rounded-md text-[10.5px] font-medium"
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--bdr)',
                        color: 'var(--tx-2)',
                      }}
                    >
                      {threadCount}
                    </span>
                  )}
                  <span className="text-[10px]" style={{ color: 'var(--tx-2)' }}>
                    {threadMenuOpen ? '▴' : '▾'}
                  </span>
                </span>
              </button>

              <button
                type="button"
                aria-label="Tạo cuộc trò chuyện AI mới"
                onClick={handleCreateNewThread}
                className="px-2.5 py-1.5 rounded-xl text-[12px] font-semibold shrink-0 transition-opacity hover:opacity-90"
                style={{
                  background: 'var(--ac-bg)',
                  border: '1px solid var(--ac-bdr)',
                  color: 'var(--ac-dim)',
                }}
              >
                + Cuộc mới
              </button>
            </div>

            {threadMenuOpen && (
              <div
                role="dialog"
                aria-label="Danh sách hội thoại AI"
                className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl p-2 space-y-1.5 max-h-[min(340px,46dvh)] overflow-y-auto overscroll-contain"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr-heavy)',
                  boxShadow: 'var(--sh-md)',
                }}
              >
                <div
                  className="flex items-center justify-between gap-2 px-1 pb-1.5"
                  style={{ borderBottom: '1px solid var(--bdr)' }}
                >
                  <span className="text-[11.5px] font-semibold" style={{ color: 'var(--tx-1)' }}>
                    Danh sách hội thoại ({threadCount})
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {streamingThreadCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400">
                        <span className={PULSING_AMBER_DOT_CLASS} />
                        {streamingThreadCount} đang trả lời
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label="Đóng danh sách hội thoại"
                      onClick={() => {
                        setThreadMenuOpen(false);
                        setEditingThreadId(null);
                      }}
                      className="px-1.5 py-0.5 rounded-md text-[11px] transition-colors"
                      style={{ color: 'var(--tx-2)' }}
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {chatThreads.length === 0 ? (
                  <p className="text-center text-[12px] py-4 px-2" style={{ color: 'var(--tx-3)' }}>
                    Chưa có hội thoại nào. Nhập câu hỏi bên dưới để bắt đầu.
                  </p>
                ) : (
                  chatThreads.map(t => {
                    const isCurrent = t.id === activeThreadId;
                    const isBusy = Boolean(t.streaming);
                    const isEditing = editingThreadId === t.id;
                    const updatedLabel = formatThreadUpdatedTime(t.updatedAt);
                    return (
                      <div
                        key={t.id}
                        className="rounded-xl px-2.5 py-2 transition-colors"
                        style={{
                          background: isCurrent ? 'var(--ac-bg)' : 'var(--bg-card)',
                          border: `1px solid ${
                            isBusy
                              ? 'rgba(251,191,36,0.55)'
                              : isCurrent
                                ? 'var(--ac-bdr)'
                                : 'var(--bdr)'
                          }`,
                        }}
                      >
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              autoFocus
                              maxLength={100}
                              aria-label="Tên mới cho hội thoại"
                              value={draftThreadTitle}
                              onChange={e => setDraftThreadTitle(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleSaveThreadRename(t.id);
                                } else if (e.key === 'Escape') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setEditingThreadId(null);
                                }
                              }}
                              placeholder="Nhập tên hội thoại…"
                              className="flex-1 min-w-0 rounded-lg px-2 py-1 text-[12px] outline-none"
                              style={{
                                background: 'var(--bg-0)',
                                border: '1px solid var(--ac-bdr)',
                                color: 'var(--tx-0)',
                              }}
                            />
                            <button
                              type="button"
                              disabled={savingThreadRename}
                              onClick={() => handleSaveThreadRename(t.id)}
                              className="px-2 py-1 rounded-lg text-[11px] font-semibold shrink-0 disabled:opacity-50"
                              style={{ background: 'var(--ac)', color: '#fff' }}
                            >
                              Lưu
                            </button>
                            <button
                              type="button"
                              disabled={savingThreadRename}
                              onClick={() => setEditingThreadId(null)}
                              className="px-2 py-1 rounded-lg text-[11px] font-medium shrink-0"
                              style={{
                                background: 'var(--bg-1)',
                                border: '1px solid var(--bdr-med)',
                                color: 'var(--tx-2)',
                              }}
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveThreadId(t.id);
                                setThreadMenuOpen(false);
                                setEditingThreadId(null);
                              }}
                              className="flex-1 min-w-0 text-left space-y-0.5"
                            >
                              <div className="flex items-start gap-1.5">
                                {isBusy ? (
                                  <span
                                    className={`${PULSING_AMBER_DOT_CLASS} mt-1`}
                                    title="Đang trả lời"
                                  />
                                ) : (
                                  <span
                                    className="inline-block w-1.5 h-1.5 rounded-full shrink-0 mt-1.5"
                                    style={{ background: '#22c55e' }}
                                  />
                                )}
                                <span
                                  className="text-[12.5px] font-medium leading-snug line-clamp-2 break-words"
                                  style={{ color: isCurrent ? 'var(--ac-dim)' : 'var(--tx-0)' }}
                                >
                                  {t.title}
                                </span>
                              </div>
                              <div
                                className="pl-3 text-[11px] flex items-center gap-1.5 flex-wrap"
                                style={{ color: 'var(--tx-3)' }}
                              >
                                {isBusy ? (
                                  <>
                                    <span className="text-amber-400 font-medium">
                                      Đang trả lời…
                                    </span>
                                    <span>·</span>
                                    <span>{Math.ceil(t.messages.length / 2)} lượt</span>
                                  </>
                                ) : (
                                  <>
                                    <span>{Math.ceil(t.messages.length / 2)} lượt</span>
                                    {updatedLabel && <span>· {updatedLabel}</span>}
                                  </>
                                )}
                              </div>
                            </button>

                            <div className="flex items-center gap-1 shrink-0 pt-0.5">
                              <button
                                type="button"
                                aria-label="Sửa tên hội thoại"
                                onClick={() => startEditThread(t)}
                                className="px-2 py-0.5 rounded-md text-[11px] font-medium transition-opacity hover:opacity-90"
                                style={{
                                  background: 'var(--bg-1)',
                                  border: '1px solid var(--bdr-med)',
                                  color: 'var(--tx-1)',
                                }}
                              >
                                Sửa tên
                              </button>
                              <button
                                type="button"
                                aria-label="Xóa hội thoại"
                                disabled={isBusy}
                                onClick={() => {
                                  setThreadMenuOpen(false);
                                  setEditingThreadId(null);
                                  setPendingDeleteThread(t);
                                }}
                                className="px-2 py-0.5 rounded-md text-[11px] font-medium transition-opacity disabled:opacity-40"
                                style={{
                                  background: 'rgba(239,68,68,0.08)',
                                  border: '1px solid rgba(239,68,68,0.35)',
                                  color: '#ef4444',
                                }}
                              >
                                Xóa
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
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
                    {activeTabState.streaming && (
                      <span
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium text-amber-400"
                        style={{
                          background: 'rgba(251,191,36,0.12)',
                          border: '1px solid rgba(251,191,36,0.35)',
                        }}
                      >
                        <span className={PULSING_AMBER_DOT_CLASS} />
                        Đang luận giải…
                      </span>
                    )}
                    {!activeTabState.streaming && activeTabState.fromCache && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-500">
                        Đã lưu
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeTabState.streaming ? (
                      <button
                        type="button"
                        onClick={() => stopActiveTab(activeTabState.tabKey)}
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
                        style={
                          activeTabState.text
                            ? {
                                border: '1px solid var(--bdr-med)',
                                background: 'var(--bg-card)',
                                color: 'var(--tx-1)',
                              }
                            : {
                                border: '1px solid var(--ac-bdr)',
                                background: 'var(--ac-bg)',
                                color: 'var(--ac-dim)',
                              }
                        }
                      >
                        {activeTabState.text ? 'Luận lại' : '✦ Chạy lại'}
                      </button>
                    )}
                  </div>
                </div>

                {activeTabState.tools.length > 0 && (
                  <ToolCallBadge items={activeTabState.tools} />
                )}

                {(activeTabState.statusMsg || (activeTabState.streaming && !activeTabState.text)) && (
                  <div
                    className="flex items-center gap-2 text-[13px] font-medium animate-pulse px-3 py-2 rounded-xl"
                    style={{
                      background: 'var(--ac-bg)',
                      border: '1px solid var(--ac-bdr)',
                      color: 'var(--ac-dim)',
                    }}
                  >
                    <span className={PULSING_AMBER_DOT_CLASS} />
                    <span>{activeTabState.statusMsg || 'Antigravity đang tổng hợp luận giải…'}</span>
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
                      <span>Antigravity Tử Vi</span>
                      {activeThreadStreaming && isLast && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-amber-400 font-medium">
                          <span className={PULSING_AMBER_DOT_CLASS} />
                          Đang trả lời…
                        </span>
                      )}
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

                  {(msg.statusMsg || (activeThreadStreaming && isLast && !msg.text && !msg.errorMsg)) && (
                    <div
                      className="flex items-center gap-2 text-[13px] animate-pulse"
                      style={{ color: 'var(--ac-dim)' }}
                    >
                      <span className={PULSING_AMBER_DOT_CLASS} />
                      <span>{msg.statusMsg || 'Antigravity đang tổng hợp câu trả lời…'}</span>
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
                      streaming={activeThreadStreaming && isLast}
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
                if (!(mode === 'chat' && activeThreadStreaming)) {
                  sendChatMessage(input, {
                    forceNewThread:
                      mode === 'tabs' &&
                      (activeThreadStreaming || (activeThread?.messages.length ?? 0) > 0),
                  });
                }
              }
            }}
            placeholder={
              mode === 'tabs'
                ? 'Hỏi nhanh (mở cuộc trò chuyện mới)…'
                : 'Nhập câu hỏi cho cuộc trò chuyện này…'
            }
            disabled={mode === 'chat' && activeThreadStreaming}
            className="flex-1 min-w-0 min-h-[40px] rounded-xl px-3 py-1.5 text-[13.5px] focus:outline-none transition-colors"
            style={{
              background: 'var(--bg-1)',
              border: '1px solid var(--bdr-med)',
              color: 'var(--tx-0)',
            }}
          />
          {mode === 'chat' && activeThreadStreaming ? (
            <button
              type="button"
              onClick={() => stopChat(activeThread?.id)}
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
              onClick={() =>
                sendChatMessage(input, {
                  forceNewThread:
                    mode === 'tabs' &&
                    (activeThreadStreaming || (activeThread?.messages.length ?? 0) > 0),
                })
              }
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
