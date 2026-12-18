'use client';
import { useState } from 'react';
import type { ChartHistorySummary } from '../../lib/local-agent/types';
import { BRANCHES } from '../../lib/ziwei/constants';
import type { BirthInfo } from '../../lib/ziwei/types';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import { viTerm } from './TuviPalaceCell';
import { useHydratedTheme } from './useHydratedTheme';

interface TuviHistoryListProps {
  items: ChartHistorySummary[];
  loading?: boolean;
  activeChartKey?: string;
  onSelect: (birthInfo: BirthInfo) => void;
  onDelete: (chartKey: string) => void;
  onRename?: (chartKey: string, nextName: string) => Promise<void> | void;
  emptyMessage?: string;
  compact?: boolean;
}

function formatUpdatedAtVi(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts) || ts <= 0) return '';
  try {
    return new Date(ts).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatItemDateText(bi: BirthInfo): string {
  return `${String(bi.day).padStart(2, '0')}/${String(bi.month).padStart(2, '0')}/${bi.year}`;
}

export default function TuviHistoryList({
  items,
  loading = false,
  activeChartKey,
  onSelect,
  onDelete,
  onRename,
  emptyMessage = 'Chưa có lá số nào được luận giải hoặc hỏi đáp AI.',
  compact = false,
}: TuviHistoryListProps) {
  const { isDark } = useHydratedTheme();
  const [pendingDeleteItem, setPendingDeleteItem] = useState<ChartHistorySummary | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [savingRename, setSavingRename] = useState(false);

  if (loading && items.length === 0) {
    return (
      <div className="text-[13px] py-6 text-center" style={{ color: 'var(--tx-3)' }}>
        Đang tải danh sách lá số đã lưu…
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div
        className="text-[13px] py-6 px-4 text-center rounded-xl"
        style={{
          color: 'var(--tx-2)',
          background: 'var(--bg-card)',
          border: '1px dashed var(--bdr-med)',
        }}
      >
        {emptyMessage}
      </div>
    );
  }

  const commitRename = async (chartKey: string) => {
    if (!onRename || savingRename) return;
    setSavingRename(true);
    try {
      await onRename(chartKey, draftName);
      setEditingKey(null);
    } finally {
      setSavingRename(false);
    }
  };

  const pendingDate = pendingDeleteItem ? formatItemDateText(pendingDeleteItem.birthInfo) : '';
  const pendingLabel = pendingDeleteItem
    ? pendingDeleteItem.name
      ? `${pendingDeleteItem.name} · ${pendingDate}`
      : pendingDate
    : '';
  const pendingDescription = pendingDeleteItem
    ? `Hành động này sẽ xóa vĩnh viễn lá số khỏi lịch sử cùng ${pendingDeleteItem.tabCount} mục luận giải${
        pendingDeleteItem.chatThreadCount > 0
          ? ` và ${pendingDeleteItem.chatThreadCount} cuộc trò chuyện AI`
          : ''
      }. Không thể khôi phục sau khi xóa.`
    : '';

  return (
    <>
      <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
        {items.map(item => {
          const bi = item.birthInfo;
          const isCurrent = Boolean(activeChartKey && item.chartKey === activeChartKey);
          const branchName = viTerm(BRANCHES[bi.hour] ?? '');
          const genderLabel =
            (item.yinYangGender ? viTerm(item.yinYangGender) : '') ||
            (bi.gender === 'male' ? 'Nam' : 'Nữ');
          const dateText = formatItemDateText(bi);
          const mingBranchName =
            item.mingGongBranch !== undefined
              ? viTerm(BRANCHES[item.mingGongBranch] ?? '')
              : '';
          const placeText = [bi.city, bi.province].filter(Boolean).join(', ');
          const detailParts = [
            branchName ? `Giờ ${branchName}` : '',
            genderLabel,
            item.wuxingJuName ? viTerm(item.wuxingJuName) : '',
            mingBranchName ? `Cung Mệnh ${mingBranchName}` : '',
            placeText,
          ].filter(Boolean);

          const updatedText = formatUpdatedAtVi(item.updatedAt);
          const isEditing = editingKey === item.chartKey;

          return (
            <div
              key={item.chartKey}
              className="w-full rounded-xl p-3 transition-colors"
              style={{
                background: isCurrent ? 'var(--ac-bg)' : 'var(--bg-card)',
                border: `1px solid ${isCurrent ? 'var(--ac-bdr)' : 'var(--bdr-med)'}`,
              }}
            >
              {isEditing ? (
                <div className="space-y-2">
                  <div className="text-[12px] font-medium" style={{ color: 'var(--tx-2)' }}>
                    Đặt tên cho lá số <span className="font-mono">{dateText}</span>:
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={draftName}
                      onChange={e => setDraftName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitRename(item.chartKey);
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          setEditingKey(null);
                        }
                      }}
                      placeholder="Nhập họ tên người xem…"
                      autoFocus
                      disabled={savingRename}
                      className="flex-1 min-w-0 rounded-lg px-2.5 py-1.5 text-[13px] focus:outline-none"
                      style={{
                        background: 'var(--bg-0)',
                        border: '1px solid var(--ac-bdr)',
                        color: 'var(--tx-0)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => commitRename(item.chartKey)}
                      disabled={savingRename}
                      className="px-2.5 py-1.5 rounded-lg text-[12px] font-semibold shrink-0 disabled:opacity-50"
                      style={{
                        background: 'var(--ac)',
                        color: '#fff',
                      }}
                    >
                      Lưu
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingKey(null)}
                      disabled={savingRename}
                      className="px-2.5 py-1.5 rounded-lg text-[12px] font-medium shrink-0"
                      style={{
                        background: 'var(--bg-0)',
                        border: '1px solid var(--bdr-med)',
                        color: 'var(--tx-2)',
                      }}
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingDeleteItem(null);
                      onSelect(bi);
                    }}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {item.name ? (
                        <span
                          className="text-[13.5px] font-semibold truncate"
                          style={{ color: isCurrent ? 'var(--ac-dim)' : 'var(--tx-0)' }}
                        >
                          {item.name} · <span className="font-mono">{dateText}</span>
                        </span>
                      ) : (
                        <>
                          <span
                            className="text-[13.5px] font-semibold font-mono"
                            style={{ color: isCurrent ? 'var(--ac-dim)' : 'var(--tx-0)' }}
                          >
                            {dateText}
                          </span>
                          <span className="text-[11px]" style={{ color: 'var(--tx-3)' }}>
                            (Chưa đặt tên)
                          </span>
                        </>
                      )}
                      {isCurrent && (
                        <span
                          className="text-[10px] px-1.5 py-px rounded-full font-semibold shrink-0"
                          style={{
                            background: 'var(--bg-0)',
                            color: 'var(--ac-dim)',
                            border: '1px solid var(--ac-bdr)',
                          }}
                        >
                          Đang xem
                        </span>
                      )}
                    </div>

                    <div className="text-[11.5px] mt-0.5 leading-snug" style={{ color: 'var(--tx-2)' }}>
                      {detailParts.join(' · ')}
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2 flex-wrap text-[11px]">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.tabCount > 0 && (
                          <span
                            className="px-2 py-0.5 rounded-full font-medium"
                            style={{
                              background: 'var(--bg-0)',
                              border: '1px solid var(--bdr)',
                              color: 'var(--tx-1)',
                            }}
                            title={item.tabLabels.join(', ')}
                          >
                            {item.tabCount} mục luận
                          </span>
                        )}
                        {item.chatThreadCount > 0 && (
                          <span
                            className="px-2 py-0.5 rounded-full font-medium"
                            style={{
                              background: 'var(--bg-0)',
                              border: '1px solid var(--bdr)',
                              color: 'var(--ac-dim)',
                            }}
                          >
                            {item.chatThreadCount} cuộc trò chuyện
                          </span>
                        )}
                      </div>
                      {updatedText && (
                        <span className="font-mono text-[10.5px]" style={{ color: 'var(--tx-3)' }}>
                          {updatedText}
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {onRename && (
                      <button
                        type="button"
                        aria-label={`Sửa tên lá số ${dateText}`}
                        onClick={e => {
                          e.stopPropagation();
                          setPendingDeleteItem(null);
                          setDraftName(item.name ?? '');
                          setEditingKey(item.chartKey);
                        }}
                        className="text-[11px] px-2 py-1 rounded-lg font-medium transition-colors"
                        style={{
                          border: `1px solid ${
                            isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'
                          }`,
                          color: 'var(--tx-2)',
                        }}
                      >
                        Sửa tên
                      </button>
                    )}

                    <button
                      type="button"
                      aria-label={`Xóa lá số ${dateText}`}
                      onClick={e => {
                        e.stopPropagation();
                        setPendingDeleteItem(item);
                      }}
                      className="text-[11px] px-2 py-1 rounded-lg font-medium transition-colors hover:border-rose-500/40 hover:text-rose-400"
                      style={{
                        border: `1px solid ${
                          isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'
                        }`,
                        color: 'var(--tx-3)',
                      }}
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <ConfirmDeleteModal
        open={Boolean(pendingDeleteItem)}
        title="Xóa lá số khỏi lịch sử?"
        targetLabel={pendingLabel}
        description={pendingDescription}
        onCancel={() => setPendingDeleteItem(null)}
        onConfirm={() => {
          if (!pendingDeleteItem) return;
          const targetKey = pendingDeleteItem.chartKey;
          setPendingDeleteItem(null);
          onDelete(targetKey);
        }}
      />
    </>
  );
}
