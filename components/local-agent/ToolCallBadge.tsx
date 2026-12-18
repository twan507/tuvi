'use client';
import { useState } from 'react';
import type { ToolStatus } from '../../lib/local-agent/types';

export interface ToolCallItem {
  toolCallId: string;
  tool: string;
  titleVi: string;
  status: ToolStatus;
  outputPreview?: string;
}

const STATUS_STYLE: Record<ToolStatus, { label: string; color: string }> = {
  pending: { label: 'Chờ', color: 'var(--tx-3)' },
  running: { label: 'Đang tra…', color: 'var(--ac-dim)' },
  completed: { label: 'Xong', color: '#16a34a' },
  failed: { label: 'Lỗi', color: '#ef4444' },
  denied: { label: 'Đã chặn', color: '#ea580c' },
};

export default function ToolCallBadge({ items }: { items: ToolCallItem[] }) {
  const [expanded, setExpanded] = useState(false);

  // Ẩn bước nội bộ "Đọc mô tả công cụ nội bộ" khi đã có công cụ tra cứu Tử Vi thật
  const domainItems = items.filter(i => i.tool.startsWith('tuvi_'));
  const visibleItems = domainItems.length > 0 ? domainItems : items;
  if (visibleItems.length === 0) return null;

  const runningCount = visibleItems.filter(
    i => i.status === 'running' || i.status === 'pending',
  ).length;
  const activeItem =
    visibleItems.find(i => i.status === 'running') ??
    visibleItems[visibleItems.length - 1];

  return (
    <div
      className="rounded-xl px-3 py-2 text-[12px]"
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--bdr-med)',
      }}
    >
      <button
        type="button"
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between gap-2 text-left"
        style={{ color: 'var(--tx-2)' }}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-block w-2 h-2 rounded-full shrink-0 ${
              runningCount > 0 ? 'animate-pulse' : ''
            }`}
            style={{
              background: runningCount > 0 ? 'var(--ac)' : '#22c55e',
            }}
          />
          <span className="truncate font-medium" style={{ color: 'var(--tx-1)' }}>
            {runningCount > 0
              ? domainItems.length === 0
                ? 'Đang chuẩn bị công cụ tra cứu…'
                : activeItem.titleVi
              : `Đã đối chiếu ${visibleItems.length} nguồn dữ liệu`}
          </span>
        </span>
        <span className="shrink-0 text-[11px]" style={{ color: 'var(--tx-3)' }}>
          {expanded ? 'Thu gọn ▲' : 'Chi tiết ▼'}
        </span>
      </button>

      {expanded && (
        <div
          className="mt-2 pt-2 space-y-1.5"
          style={{ borderTop: '1px solid var(--bdr)' }}
        >
          {visibleItems.map(item => {
            const st = STATUS_STYLE[item.status] ?? STATUS_STYLE.pending;
            return (
              <div key={item.toolCallId} className="space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate" style={{ color: 'var(--tx-1)' }}>
                    {item.titleVi}
                  </span>
                  <span className="shrink-0 font-semibold text-[11px]" style={{ color: st.color }}>
                    {st.label}
                  </span>
                </div>
                {item.outputPreview && (
                  <div
                    className="text-[11px] leading-snug line-clamp-2 pl-2"
                    style={{ color: 'var(--tx-3)' }}
                  >
                    {item.outputPreview}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
