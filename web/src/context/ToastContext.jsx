import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, X, XOctagon } from 'lucide-react';

const ToastContext = createContext(null);
const ICONS = { success: CheckCircle2, error: XOctagon, info: Info };
const TONES = {
  success: 'border-status-ok text-status-ok',
  error: 'border-status-blocked text-status-blocked',
  info: 'border-brand-teal text-brand-teal',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (tone, message) => {
      const id = ++idRef.current;
      setToasts((t) => [...t.slice(-2), { id, tone, message }]);
      setTimeout(() => dismiss(id), tone === 'error' ? 8000 : 5000);
    },
    [dismiss]
  );
  const api = useMemo(
    () => ({
      success: (m) => push('success', m),
      error: (m) => push('error', m),
      info: (m) => push('info', m),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-[60] space-y-2 no-print" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => {
          const Icon = ICONS[t.tone];
          return (
            <div key={t.id} role={t.tone === 'error' ? 'alert' : 'status'} className={`aw-pop flex items-start gap-3 bg-brand-surface border-2 rounded-xl shadow-elevated p-3 ${TONES[t.tone]}`}>
              <Icon className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
              <p className="flex-1 text-sm font-medium text-brand-ink">{t.message}</p>
              <button type="button" onClick={() => dismiss(t.id)} className="p-1 -m-1 min-w-[32px] min-h-[32px] grid place-items-center text-brand-muted" aria-label="Dismiss message">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
