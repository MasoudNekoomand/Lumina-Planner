import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import type { Translator } from '../lib/i18n';
import type { ToastItem } from '../types';

interface ToastsProps {
  toasts: ToastItem[];
  t: Translator;
  onDismiss: (id: string) => void;
}

export function Toasts({ toasts, t, onDismiss }: ToastsProps) {
  // Rendered in a body-level portal so toasts always sit above dialogs and their backdrop.
  return createPortal(
    <div className="toast-viewport">
      {toasts.map((toast) => {
        const Icon =
          toast.kind === 'success' ? CircleCheck : toast.kind === 'error' ? CircleAlert : Info;
        return (
          <div
            key={toast.id}
            className={`toast toast--${toast.kind}`}
            role={toast.kind === 'error' ? 'alert' : 'status'}
            aria-live={toast.kind === 'error' ? 'assertive' : 'polite'}
          >
            <span className="toast-icon" aria-hidden="true">
              <Icon size={19} strokeWidth={2.2} />
            </span>
            <div className="toast-copy">
              {toast.title && <strong className="toast-title">{toast.title}</strong>}
              <p className="toast-message">{toast.message}</p>
              {toast.detail && <span className="toast-detail">{toast.detail}</span>}
            </div>
            <button
              type="button"
              className="icon-btn toast-close"
              onClick={() => onDismiss(toast.id)}
              aria-label={t('action.gotIt')}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
