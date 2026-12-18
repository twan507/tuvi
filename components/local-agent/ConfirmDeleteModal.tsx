'use client';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useHydratedTheme } from './useHydratedTheme';

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  targetLabel?: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDeleteModal({
  open,
  title,
  targetLabel,
  description,
  confirmLabel = 'Xóa vĩnh viễn',
  onConfirm,
  onCancel,
}: ConfirmDeleteModalProps) {
  const { isDark } = useHydratedTheme();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onCancel]);

  if (!open || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      data-vi-skip="true"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="tuvi-confirm-delete-title"
        aria-describedby="tuvi-confirm-delete-desc"
        className="max-w-md w-full rounded-2xl p-5 space-y-4"
        style={{
          background: 'var(--bg-1)',
          border: '1px solid var(--bdr-heavy)',
          boxShadow: 'var(--sh-md)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-[18px] font-bold shrink-0"
            style={{
              background: isDark ? 'rgba(239, 68, 68, 0.16)' : 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: isDark ? '#f87171' : '#dc2626',
            }}
            aria-hidden="true"
          >
            ⚠
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <h3
              id="tuvi-confirm-delete-title"
              className="text-[15.5px] font-bold leading-snug"
              style={{ color: 'var(--tx-0)' }}
            >
              {title}
            </h3>
            {targetLabel && (
              <div
                className="px-3 py-1.5 rounded-xl text-[13px] font-semibold truncate"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--bdr-med)',
                  color: 'var(--tx-0)',
                }}
                title={targetLabel}
              >
                {targetLabel}
              </div>
            )}
            <p
              id="tuvi-confirm-delete-desc"
              className="text-[13px] leading-relaxed"
              style={{ color: 'var(--tx-2)' }}
            >
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--bdr-med)',
              color: 'var(--tx-1)',
            }}
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            autoFocus
            className="px-4 py-2 rounded-xl text-[13px] font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
