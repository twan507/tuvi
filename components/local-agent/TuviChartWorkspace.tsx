'use client';
import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { TimeView } from '../TimeNav';
import { useHydratedTheme } from './useHydratedTheme';
import type { AgyModelOption, ChartHistorySummary } from '../../lib/local-agent/types';
import type { BirthInfo, Palace, ZiweiChart } from '../../lib/ziwei/types';
import { makeChartKeyClient } from './sseClient';
import TuviAgentPanel from './TuviAgentPanel';
import TuviBirthForm from './TuviBirthForm';
import TuviChartBoard from './TuviChartBoard';
import TuviHistoryList from './TuviHistoryList';
import { viBrightness, viPalaceName, viTerm } from './TuviPalaceCell';
import {
  EFFORT_LABELS_VI,
  groupModelFamilies,
  pickModelIdForFamily,
  resolveSelection,
  type EffortLevel,
} from './modelFamilies';
import {
  downloadChartHtml,
  downloadChartMarkdown,
  downloadChartPng,
  type ExportChatMessage,
  type ExportChatThread,
  type ExportTabItem,
} from './exportChart';

interface TuviChartWorkspaceProps {
  chart: ZiweiChart | null;
  onReset: () => void;
  onCreateChart?: (info: BirthInfo) => void;
  birthForm?: React.ReactNode;
}

const MODEL_STORAGE_KEY = 'tuvi-agy-model';
const PANEL_WIDTH_STORAGE_KEY = 'tuvi-panel-width-pct';
const DEFAULT_PANEL_WIDTH_PCT = 39;

export default function TuviChartWorkspace({
  chart,
  onReset,
  onCreateChart,
  birthForm,
}: TuviChartWorkspaceProps) {
  const { isDark, toggleTheme } = useHydratedTheme();

  const [selectedPalace, setSelectedPalace] = useState<Palace | null>(null);
  const [selectedSiHua, setSelectedSiHua] = useState<{
    starName: string;
    siHua: string;
    view: TimeView;
  } | null>(null);
  const [externalQuestion, setExternalQuestion] = useState<{
    id: number;
    text: string;
  } | null>(null);

  const [availableModels, setAvailableModels] = useState<AgyModelOption[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>('');
  const [exportData, setExportData] = useState<{
    completedTabs: ExportTabItem[];
    chatMessages: ExportChatMessage[];
    chatThreads: ExportChatThread[];
  }>({ completedTabs: [], chatMessages: [], chatThreads: [] });
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportNotice, setExportNotice] = useState<string>('');
  const [exportingPng, setExportingPng] = useState(false);

  const [historyItems, setHistoryItems] = useState<ChartHistorySummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [landingHistoryOpen, setLandingHistoryOpen] = useState(false);

  const [panelWidthPct, setPanelWidthPct] = useState<number>(DEFAULT_PANEL_WIDTH_PCT);
  const [isResizing, setIsResizing] = useState(false);
  const [panelExpanded, setPanelExpanded] = useState(false);

  const boardCaptureRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const panelWidthRef = useRef<number>(DEFAULT_PANEL_WIDTH_PCT);
  panelWidthRef.current = panelWidthPct;

  const refreshHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/agent/history');
      if (!res.ok) return;
      const data = (await res.json()) as { items?: ChartHistorySummary[] };
      if (Array.isArray(data.items)) {
        setHistoryItems(data.items);
      }
    } catch {
      // Giữ nguyên danh sách hiện tại nếu đọc lỗi
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // Nạp danh sách model & lịch sử đã lưu khi khởi tạo
  useEffect(() => {
    let active = true;
    const saved =
      typeof window !== 'undefined'
        ? localStorage.getItem(MODEL_STORAGE_KEY)?.trim() ?? ''
        : '';
    if (saved) setSelectedModelId(saved);

    if (typeof window !== 'undefined') {
      const savedPctRaw = Number(localStorage.getItem(PANEL_WIDTH_STORAGE_KEY));
      if (Number.isFinite(savedPctRaw) && savedPctRaw >= 26 && savedPctRaw <= 62) {
        setPanelWidthPct(savedPctRaw);
      }
    }

    refreshHistory();

    fetch('/api/agent/models')
      .then(r => r.json())
      .then((data: { defaultModelId?: string; availableModels?: AgyModelOption[] }) => {
        if (!active) return;
        const list = Array.isArray(data.availableModels) ? data.availableModels : [];
        if (list.length > 0) {
          setAvailableModels(list);
          setSelectedModelId(prev => {
            if (prev && list.some(m => m.modelId === prev)) return prev;
            if (data.defaultModelId && list.some(m => m.modelId === data.defaultModelId)) {
              return data.defaultModelId;
            }
            return list[0].modelId;
          });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [refreshHistory]);

  // Đóng menu tải về khi bấm ra ngoài
  useEffect(() => {
    if (!exportMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [exportMenuOpen]);

  // Phím Esc thoát chế độ mở rộng hoặc đóng ngăn lịch sử
  useEffect(() => {
    if (!panelExpanded && !historyDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (historyDrawerOpen) {
        setHistoryDrawerOpen(false);
      } else if (panelExpanded) {
        setPanelExpanded(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelExpanded, historyDrawerOpen]);

  const handleModelChange = useCallback((modelId: string) => {
    setSelectedModelId(modelId);
    if (typeof window !== 'undefined') {
      localStorage.setItem(MODEL_STORAGE_KEY, modelId);
    }
  }, []);

  const handleModelsDiscovered = useCallback(
    (models: AgyModelOption[], currentModel?: string) => {
      if (!models || models.length === 0) return;
      setAvailableModels(prev => (prev.length >= models.length ? prev : models));
      setSelectedModelId(prev => {
        if (prev && models.some(m => m.modelId === prev)) return prev;
        if (currentModel && models.some(m => m.modelId === currentModel)) return currentModel;
        return models[0].modelId;
      });
    },
    [],
  );

  const handleExportDataChange = useCallback(
    (data: {
      completedTabs: ExportTabItem[];
      chatMessages: ExportChatMessage[];
      chatThreads: ExportChatThread[];
    }) => {
      setExportData(data);
    },
    [],
  );

  const handleOpenHistoryChart = useCallback(
    (info: BirthInfo) => {
      setSelectedPalace(null);
      setSelectedSiHua(null);
      setExternalQuestion(null);
      setHistoryDrawerOpen(false);
      onCreateChart?.(info);
    },
    [onCreateChart],
  );

  const handleDeleteHistory = useCallback(async (targetKey: string) => {
    setHistoryItems(prev => prev.filter(item => item.chartKey !== targetKey));
    await fetch(`/api/agent/history?chartKey=${encodeURIComponent(targetKey)}`, {
      method: 'DELETE',
    }).catch(() => {});
  }, []);

  const handleRenameHistory = useCallback(
    async (targetKey: string, nextName: string) => {
      const cleanName = nextName.trim() || undefined;
      setHistoryItems(prev =>
        prev.map(item =>
          item.chartKey === targetKey
            ? {
                ...item,
                name: cleanName,
                birthInfo: { ...item.birthInfo, name: cleanName },
              }
            : item,
        ),
      );
      await fetch('/api/agent/history', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chartKey: targetKey, name: nextName }),
      }).catch(() => {});
    },
    [],
  );

  const startResizeSplit = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !splitContainerRef.current) return;
    e.preventDefault();
    const containerEl = splitContainerRef.current;
    setIsResizing(true);

    const onMove = (ev: PointerEvent) => {
      const rect = containerEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawRightPx = rect.right - ev.clientX;
      const minLeftPx = 460;
      const minRightPx = 340;
      const splitterW = 14;
      const maxRightPx = Math.max(minRightPx, rect.width - minLeftPx - splitterW);
      const clampedRightPx = Math.min(maxRightPx, Math.max(minRightPx, rawRightPx));
      const pct = Math.min(62, Math.max(26, (clampedRightPx / rect.width) * 100));
      setPanelWidthPct(Math.round(pct * 10) / 10);
    };

    const onUp = () => {
      setIsResizing(false);
      if (typeof window !== 'undefined') {
        localStorage.setItem(PANEL_WIDTH_STORAGE_KEY, String(panelWidthRef.current));
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }, []);

  const resetSplitWidth = useCallback(() => {
    setPanelWidthPct(DEFAULT_PANEL_WIDTH_PCT);
    if (typeof window !== 'undefined') {
      localStorage.setItem(PANEL_WIDTH_STORAGE_KEY, String(DEFAULT_PANEL_WIDTH_PCT));
    }
  }, []);

  const modelFamilies = useMemo(
    () => groupModelFamilies(availableModels),
    [availableModels],
  );
  const modelSelection = useMemo(
    () => resolveSelection(modelFamilies, selectedModelId),
    [modelFamilies, selectedModelId],
  );

  const showToast = (msg: string) => {
    setExportNotice(msg);
    setTimeout(() => setExportNotice(''), 3500);
  };

  if (!chart) {
    const hasHistory = historyItems.length > 0;
    return (
      <main className="min-h-screen px-4 py-5 sm:py-7">
        <div className="max-w-2xl mx-auto space-y-4">
          <div data-vi-skip="true" className="space-y-1.5">
            <div className="flex items-center justify-between gap-4">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--tx-0)' }}>
                Lập Lá Số Tử Vi Đẩu Số
              </h1>
              <button
                type="button"
                onClick={toggleTheme}
                className="min-w-[88px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-medium shrink-0 transition-colors"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr-med)',
                  color: 'var(--tx-1)',
                }}
              >
                {isDark ? '☀ Sáng' : '☾ Tối'}
              </button>
            </div>
            <p className="text-[14px] leading-relaxed" style={{ color: 'var(--tx-2)' }}>
              An sao chuẩn truyền thừa Nghê Hải Hạ · Luận giải tiếng Việt qua Antigravity và kho 518.400 lá số.
            </p>
          </div>

          <div>{onCreateChart ? <TuviBirthForm onSubmit={onCreateChart} /> : birthForm}</div>

          {hasHistory && (
            <section
              data-vi-skip="true"
              className="rounded-2xl overflow-hidden"
              style={{
                background: 'var(--bg-1)',
                border: '1px solid var(--bdr-med)',
                boxShadow: 'var(--sh-sm)',
              }}
            >
              <div className="flex items-center justify-between gap-2 px-4 py-3">
                <button
                  type="button"
                  aria-expanded={landingHistoryOpen}
                  onClick={() => setLandingHistoryOpen(v => !v)}
                  className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[14.5px] font-bold flex items-center gap-1.5" style={{ color: 'var(--tx-0)' }}>
                      <span>{landingHistoryOpen ? '▾' : '▸'}</span>
                      <span>Lá số đã luận ({historyItems.length})</span>
                    </div>
                    {!landingHistoryOpen && (
                      <div className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--tx-3)' }}>
                        Bấm để mở xem và chọn lại lá số cũ
                      </div>
                    )}
                  </div>
                  <span className="text-[12px] font-medium shrink-0" style={{ color: 'var(--ac-dim)' }}>
                    {landingHistoryOpen ? 'Thu gọn' : 'Mở xem'}
                  </span>
                </button>

                {landingHistoryOpen && (
                  <button
                    type="button"
                    onClick={refreshHistory}
                    className="text-[11.5px] px-2.5 py-1 rounded-lg font-medium shrink-0"
                    style={{
                      border: '1px solid var(--bdr-med)',
                      color: 'var(--tx-2)',
                      background: 'var(--bg-card)',
                    }}
                  >
                    Làm mới
                  </button>
                )}
              </div>

              {landingHistoryOpen && (
                <div
                  className="px-4 pb-4 pt-2 max-h-[460px] overflow-y-auto"
                  style={{ borderTop: '1px solid var(--bdr)' }}
                >
                  <TuviHistoryList
                    items={historyItems}
                    loading={historyLoading}
                    onSelect={handleOpenHistoryChart}
                    onDelete={handleDeleteHistory}
                    onRename={handleRenameHistory}
                    compact
                  />
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    );
  }

  const activeChartKey = makeChartKeyClient(chart);
  const completedCount = exportData.completedTabs.length;
  const completedThreadsCount = exportData.chatThreads.length;

  return (
    <main className="min-h-screen lg:h-[100dvh] lg:min-h-[680px] lg:overflow-hidden max-w-[1600px] mx-auto px-3 sm:px-5 pt-2 pb-6 lg:pb-2 flex flex-col">
      {/* Thanh công cụ trên cùng */}
      <header
        data-vi-skip="true"
        className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-1.5 mb-2"
        style={{ borderBottom: '1px solid var(--bdr-med)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              setSelectedPalace(null);
              setSelectedSiHua(null);
              setExternalQuestion(null);
              setPanelExpanded(false);
              onReset();
            }}
            className="px-3 py-1.5 rounded-xl text-[12.5px] font-medium shrink-0 transition-colors"
            style={{
              background: 'var(--bg-1)',
              border: '1px solid var(--bdr-med)',
              color: 'var(--tx-0)',
            }}
          >
            ← Lá số mới
          </button>

          <button
            type="button"
            onClick={() => {
              refreshHistory();
              setHistoryDrawerOpen(true);
            }}
            aria-label="Mở lịch sử lá số đã luận"
            className="px-2.5 py-1.5 rounded-xl text-[12.5px] font-medium shrink-0 inline-flex items-center gap-1 transition-colors"
            style={{
              background: 'var(--bg-1)',
              border: '1px solid var(--bdr-med)',
              color: 'var(--tx-1)',
            }}
          >
            <span>Lịch sử</span>
            <span
              className="text-[11px] px-1.5 py-px rounded-full font-semibold"
              style={{ background: 'var(--bg-card)', color: 'var(--ac-dim)' }}
            >
              {historyItems.length}
            </span>
          </button>

          <div className="hidden md:flex items-center gap-1.5 text-[12.5px] truncate" style={{ color: 'var(--tx-2)' }}>
            {chart.birthInfo.name && (
              <span className="font-semibold" style={{ color: 'var(--tx-0)' }}>
                {chart.birthInfo.name}
              </span>
            )}
            {chart.birthInfo.name && <span>·</span>}
            <span>{viTerm(chart.yinYangGender ?? '') || (chart.birthInfo.gender === 'male' ? 'Nam' : 'Nữ')}</span>
            <span>·</span>
            <span style={{ color: 'var(--ac-dim)' }}>{viTerm(chart.wuxingJuName)}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Chọn Model AI và mức suy luận (Effort) tách riêng 2 ô cạnh nhau trên desktop (mobile dùng cụm gọn trong bảng điều khiển) */}
          <div className="hidden lg:flex items-center gap-1.5">
            <label className="inline-flex items-center gap-1 text-[12px]" style={{ color: 'var(--tx-2)' }}>
              <span className="hidden sm:inline font-medium">Model:</span>
              <select
                aria-label="Chọn model AI"
                value={modelSelection.family?.id ?? ''}
                onChange={e => {
                  const nextFamily = modelFamilies.find(f => f.id === e.target.value);
                  if (!nextFamily) return;
                  const nextId = pickModelIdForFamily(nextFamily, modelSelection.effort);
                  if (nextId) handleModelChange(nextId);
                }}
                disabled={modelFamilies.length === 0}
                className="rounded-xl px-2.5 py-1.5 text-[12.5px] font-medium outline-none max-w-[175px] disabled:opacity-60"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr-med)',
                  color: 'var(--tx-0)',
                }}
              >
                {modelFamilies.length === 0 ? (
                  <option value="">Đang tải model…</option>
                ) : (
                  modelFamilies.map(family => (
                    <option key={family.id} value={family.id}>
                      {family.label}
                    </option>
                  ))
                )}
              </select>
            </label>

            {modelSelection.family && (
              <label className="inline-flex items-center gap-1 text-[12px]" style={{ color: 'var(--tx-2)' }}>
                <span className="hidden sm:inline font-medium">Effort:</span>
                <select
                  aria-label="Chọn mức suy luận"
                  value={modelSelection.effort}
                  disabled={modelSelection.family.efforts.length <= 1}
                  onChange={e => {
                    const nextEffort = e.target.value as EffortLevel;
                    const nextId = modelSelection.family?.variants[nextEffort];
                    if (nextId) handleModelChange(nextId);
                  }}
                  className="rounded-xl px-2 py-1.5 text-[12.5px] font-medium outline-none disabled:opacity-70"
                  style={{
                    background: 'var(--bg-1)',
                    border: '1px solid var(--bdr-med)',
                    color: 'var(--tx-0)',
                  }}
                >
                  {modelSelection.family.efforts.map(effort => (
                    <option key={effort} value={effort}>
                      {EFFORT_LABELS_VI[effort]}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {/* Nút Tải về lá số (lưu lá số + các mục đã luận giải xong) */}
          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setExportMenuOpen(v => !v)}
              className="px-3 py-1.5 rounded-xl text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors"
              style={{
                background: 'var(--ac-bg)',
                border: '1px solid var(--ac-bdr)',
                color: 'var(--ac-dim)',
              }}
            >
              <span>Tải về lá số</span>
              <span
                className="text-[11px] px-1.5 py-px rounded-full"
                style={{ background: 'var(--bg-0)', color: 'var(--tx-1)' }}
              >
                {completedCount} mục
              </span>
              <span className="text-[10px]">▾</span>
            </button>

            {exportMenuOpen && (
              <div
                className="absolute right-0 mt-2 w-72 rounded-2xl p-2 z-50 space-y-1"
                style={{
                  background: 'var(--bg-1)',
                  border: '1px solid var(--bdr-heavy)',
                  boxShadow: 'var(--sh-md)',
                }}
              >
                <div className="px-2.5 py-1.5 text-[11.5px]" style={{ color: 'var(--tx-3)' }}>
                  Lưu bảng 12 cung + {completedCount} mục đã luận giải
                  {completedThreadsCount > 0
                    ? ` + ${completedThreadsCount} cuộc trò chuyện`
                    : ''}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    downloadChartHtml(
                      chart,
                      exportData.completedTabs,
                      exportData.chatMessages,
                      exportData.chatThreads,
                    );
                    setExportMenuOpen(false);
                    showToast('Đã tải tệp HTML đầy đủ (mở trình duyệt để xem hoặc In PDF).');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] transition-colors hover:opacity-90"
                  style={{ background: 'var(--bg-card)', color: 'var(--tx-0)' }}
                >
                  <div className="font-semibold">Báo cáo đầy đủ (.html · In PDF)</div>
                  <div className="text-[11.5px]" style={{ color: 'var(--tx-2)' }}>
                    Lá số + toàn bộ mục đã chạy + nút In PDF
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    downloadChartMarkdown(
                      chart,
                      exportData.completedTabs,
                      exportData.chatMessages,
                      exportData.chatThreads,
                    );
                    setExportMenuOpen(false);
                    showToast('Đã tải tệp Markdown (.md).');
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] transition-colors hover:opacity-90"
                  style={{ background: 'var(--bg-card)', color: 'var(--tx-0)' }}
                >
                  <div className="font-semibold">Văn bản Markdown (.md)</div>
                  <div className="text-[11.5px]" style={{ color: 'var(--tx-2)' }}>
                    Tài liệu chữ sạch, dễ lưu trữ hoặc chỉnh sửa
                  </div>
                </button>

                <button
                  type="button"
                  disabled={exportingPng || !boardCaptureRef.current}
                  onClick={async () => {
                    if (!boardCaptureRef.current) return;
                    setExportingPng(true);
                    try {
                      await downloadChartPng(boardCaptureRef.current, chart);
                      setExportMenuOpen(false);
                      showToast('Đã tải ảnh lá số PNG.');
                    } catch {
                      showToast('Không thể tạo ảnh PNG; hãy dùng định dạng HTML/In PDF.');
                    } finally {
                      setExportingPng(false);
                    }
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-[13px] transition-colors hover:opacity-90 disabled:opacity-50"
                  style={{ background: 'var(--bg-card)', color: 'var(--tx-0)' }}
                >
                  <div className="font-semibold">
                    {exportingPng ? 'Đang xuất ảnh PNG…' : 'Ảnh lá số (.png)'}
                  </div>
                  <div className="text-[11.5px]" style={{ color: 'var(--tx-2)' }}>
                    Lưu riêng ảnh bàn 12 cung độ phân giải cao
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Đổi giao diện Sáng / Tối */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}
            className="min-w-[80px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl text-[12.5px] font-medium shrink-0 transition-colors"
            style={{
              background: 'var(--bg-1)',
              border: '1px solid var(--bdr-med)',
              color: 'var(--tx-1)',
            }}
          >
            {isDark ? '☀ Sáng' : '☾ Tối'}
          </button>
        </div>
      </header>

      {exportNotice && (
        <div
          data-vi-skip="true"
          className="shrink-0 mb-2.5 px-4 py-1.5 rounded-xl text-[12.5px] font-medium"
          style={{
            background: 'var(--ac-bg)',
            border: '1px solid var(--ac-bdr)',
            color: 'var(--ac-dim)',
          }}
        >
          {exportNotice}
        </div>
      )}

      {/* Bố cục đáp ứng 2 cột co kéo độ rộng trên desktop + chế độ mở rộng luận giải */}
      <div
        ref={splitContainerRef}
        className={`flex-1 min-h-0 flex flex-col lg:flex-row gap-3.5 lg:gap-0 items-stretch ${
          isResizing ? 'select-none' : ''
        }`}
      >
        <div
          className={`min-w-0 lg:h-full lg:min-h-0 ${
            panelExpanded ? 'hidden' : 'lg:flex-1'
          }`}
        >
          <TuviChartBoard
            chart={chart}
            onPalaceSelect={setSelectedPalace}
            onSiHuaClick={(starName, siHua, view) => setSelectedSiHua({ starName, siHua, view })}
            boardCaptureRef={boardCaptureRef}
            onAskAboutStar={(star, palace) => {
              const starVi = viTerm(star.name);
              const brVi = viBrightness(star.brightnessRaw);
              const palaceVi = viPalaceName(palace.name);
              setExternalQuestion({
                id: Date.now(),
                text: `Phân tích chi tiết sao ${starVi}${brVi ? ` (${brVi})` : ''} đóng tại cung ${palaceVi} trên lá số này và tác động tới tam phương tứ chính.`,
              });
            }}
          />
        </div>

        {!panelExpanded && (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Kéo để thay đổi tỷ lệ giữa lá số và khung luận giải"
            aria-valuemin={26}
            aria-valuemax={62}
            aria-valuenow={Math.round(panelWidthPct)}
            title="Kéo để co giãn khung · Nhấp đúp để đặt lại mặc định"
            onPointerDown={startResizeSplit}
            onDoubleClick={resetSplitWidth}
            onKeyDown={e => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                const next = Math.min(62, Math.round((panelWidthPct + 2) * 10) / 10);
                setPanelWidthPct(next);
                if (typeof window !== 'undefined') localStorage.setItem(PANEL_WIDTH_STORAGE_KEY, String(next));
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                const next = Math.max(26, Math.round((panelWidthPct - 2) * 10) / 10);
                setPanelWidthPct(next);
                if (typeof window !== 'undefined') localStorage.setItem(PANEL_WIDTH_STORAGE_KEY, String(next));
              }
            }}
            className="hidden lg:flex shrink-0 w-3.5 cursor-col-resize items-center justify-center group"
          >
            <div
              className="w-1 h-12 rounded-full transition-colors"
              style={{
                background: isResizing ? 'var(--ac)' : 'var(--bdr-med)',
              }}
            />
          </div>
        )}

        <div
          className={`min-w-0 w-full lg:h-full lg:min-h-0 ${
            panelExpanded
              ? 'flex-1'
              : 'lg:w-[var(--tuvi-panel-w)] lg:shrink-0'
          }`}
          style={
            !panelExpanded
              ? ({ '--tuvi-panel-w': `${panelWidthPct}%` } as React.CSSProperties)
              : undefined
          }
        >
          <TuviAgentPanel
            chart={chart}
            selectedPalace={selectedPalace}
            selectedSiHua={selectedSiHua}
            externalQuestion={externalQuestion}
            selectedModelId={selectedModelId}
            availableModels={availableModels}
            onModelChange={handleModelChange}
            onModelsDiscovered={handleModelsDiscovered}
            onExportDataChange={handleExportDataChange}
            isExpanded={panelExpanded}
            onToggleExpand={() => setPanelExpanded(v => !v)}
            onHistoryChanged={refreshHistory}
          />
        </div>
      </div>

      {/* Ngăn trượt Lịch sử lá số đã lưu */}
      {historyDrawerOpen && (
        <div
          data-vi-skip="true"
          className="fixed inset-0 z-50 flex justify-end"
          style={{ background: 'rgba(2, 6, 23, 0.55)' }}
          onClick={() => setHistoryDrawerOpen(false)}
        >
          <aside
            role="dialog"
            aria-label="Lịch sử lá số đã luận"
            className="w-full max-w-md h-full flex flex-col p-4 overflow-hidden"
            style={{
              background: 'var(--bg-1)',
              borderLeft: '1px solid var(--bdr-heavy)',
              boxShadow: 'var(--sh-md)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between gap-2 pb-3 mb-3 shrink-0"
              style={{ borderBottom: '1px solid var(--bdr-med)' }}
            >
              <div>
                <h2 className="text-[15.5px] font-bold" style={{ color: 'var(--tx-0)' }}>
                  Lịch sử lá số ({historyItems.length})
                </h2>
                <p className="text-[12px]" style={{ color: 'var(--tx-3)' }}>
                  Mở lại các lá số đã luận giải và cuộc trò chuyện AI đã lưu
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryDrawerOpen(false)}
                aria-label="Đóng lịch sử"
                className="px-2.5 py-1 rounded-lg text-[12.5px] font-medium shrink-0"
                style={{
                  border: '1px solid var(--bdr-med)',
                  background: 'var(--bg-card)',
                  color: 'var(--tx-1)',
                }}
              >
                Đóng
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
              <TuviHistoryList
                items={historyItems}
                loading={historyLoading}
                activeChartKey={activeChartKey}
                onSelect={handleOpenHistoryChart}
                onDelete={handleDeleteHistory}
                onRename={handleRenameHistory}
              />
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
