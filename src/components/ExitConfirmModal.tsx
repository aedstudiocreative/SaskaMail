import { LogOut, X } from 'lucide-react';
import type { Translations } from '../lib/i18n';

interface ExitConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  t: Translations;
}

export function ExitConfirmModal({ open, onCancel, onConfirm, t }: ExitConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-dialog-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#111827]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
            <LogOut className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label={t.exitModal.cancel}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="exit-dialog-title"
          className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white"
        >
          {t.exitModal.title}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {t.exitModal.message}
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t.exitModal.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-9 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-500 dark:bg-rose-500 dark:hover:bg-rose-400"
          >
            {t.exitModal.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}
