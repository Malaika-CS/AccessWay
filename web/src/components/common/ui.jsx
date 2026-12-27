import { useEffect, useRef } from 'react';
import { AlertTriangle, ArrowUpDown, CheckCircle2, Info, Toilet, TrendingUp, XOctagon, Check, X as XIcon } from 'lucide-react';

export function PageHeader({ title, description, actions, id = 'page-title' }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="max-w-2xl">
        <h1 id={id} className="text-2xl sm:text-3xl font-display font-extrabold leading-tight">{title}</h1>
        {description && <p className="mt-1.5 text-brand-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function EmptyState({ icon: Icon = Info, title, children, action }) {
  return (
    <div className="card p-8 text-center">
      <div className="mx-auto mb-3 h-12 w-12 rounded-2xl bg-brand-teal-soft grid place-items-center">
        <Icon className="w-6 h-6 text-brand-teal-dark" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold">{title}</h2>
      {children && <p className="mt-1 text-sm text-brand-muted max-w-md mx-auto">{children}</p>}
      {action && <div className="mt-4 flex justify-center gap-2 flex-wrap">{action}</div>}
    </div>
  );
}

const ALERT_TONES = {
  info: { Icon: Info, cls: 'border-brand-teal bg-brand-teal-soft text-brand-ink' },
  success: { Icon: CheckCircle2, cls: 'border-status-ok bg-status-ok-bg text-brand-ink' },
  warning: { Icon: AlertTriangle, cls: 'border-status-caution bg-status-caution-bg text-brand-ink' },
  error: { Icon: XOctagon, cls: 'border-status-blocked bg-status-blocked-bg text-brand-ink' },
};
const ICON_TONE = { info: 'text-brand-teal-dark', success: 'text-status-ok', warning: 'text-status-caution', error: 'text-status-blocked' };

export function Alert({ tone = 'info', title, children, action, className = '' }) {
  const { Icon, cls } = ALERT_TONES[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-xl border-l-4 border p-3.5 ${cls} ${className}`}>
      <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${ICON_TONE[tone]}`} aria-hidden="true" />
      <div className="flex-1 text-sm">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
        {action && <div className="mt-2.5 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}

export function Field({ label, htmlFor, error, hint, children, required }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">
        {label}
        {required && <span className="text-brand-muted font-normal"> (required)</span>}
      </label>
      {children}
      {hint && !error && <p className="hint" id={`${htmlFor}-hint`}>{hint}</p>}
      {error && (
        <p className="mt-1 text-xs font-semibold text-status-blocked flex items-center gap-1" id={`${htmlFor}-error`} role="alert">
          <XOctagon className="w-3.5 h-3.5" aria-hidden="true" /> {error}
        </p>
      )}
    </div>
  );
}

export function Switch({ checked, onChange, label, description, id }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p id={`${id}-label`} className="font-semibold text-sm">{label}</p>
        {description && <p id={`${id}-desc`} className="text-xs text-brand-muted mt-0.5">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-desc` : undefined}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 h-8 w-14 rounded-full border-2 transition-colors ${checked ? 'bg-brand-teal border-brand-teal' : 'bg-brand-surface border-brand-field'}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full grid place-items-center transition-all ${checked ? 'left-[26px] bg-brand-onteal text-brand-teal' : 'left-0.5 bg-brand-field text-brand-surface'}`}>
          {checked ? <Check className="w-4 h-4" aria-hidden="true" /> : <XIcon className="w-4 h-4" aria-hidden="true" />}
        </span>
        <span className="sr-only">{checked ? 'On' : 'Off'}</span>
      </button>
    </div>
  );
}

/** Toggle button whose on-state shows a check icon as well as a fill (never color alone). */
export function ToggleChip({ pressed, onClick, children }) {
  return (
    <button type="button" className="chip" aria-pressed={pressed} onClick={onClick}>
      {pressed && <Check className="w-4 h-4" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Tabs({ tabs, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-brand-surface border border-brand-border">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          type="button"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={`min-h-[40px] px-3.5 rounded-lg text-sm font-semibold transition-colors ${value === t.value ? 'bg-brand-navy text-brand-onnavy' : 'text-brand-ink hover:bg-brand-bg'}`}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 opacity-80">({t.count})</span>}
        </button>
      ))}
    </div>
  );
}

export function ConfirmDialog({ open, title, children, confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'primary', onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  const boxRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel();
      if (e.key === 'Tab' && boxRef.current) {
        const els = [...boxRef.current.querySelectorAll('button, [href], input, select, textarea')].filter((el) => !el.disabled);
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/60" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div ref={boxRef} role="dialog" aria-modal="true" aria-labelledby="dlg-title" className="aw-pop card w-full max-w-md p-6 shadow-elevated">
        <h2 id="dlg-title" className="text-lg font-bold">{title}</h2>
        <div className="mt-2 text-sm text-brand-muted">{children}</div>
        <div className="mt-5 flex justify-end gap-2 flex-wrap">
          <button ref={cancelRef} type="button" className="btn btn-secondary" onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex items-center gap-2 text-sm text-brand-muted" role="status">
      <span className="h-4 w-4 rounded-full border-2 border-brand-teal border-t-transparent animate-spin" aria-hidden="true" />
      {label}
    </div>
  );
}

const TYPE_ICON = { ramp: TrendingUp, elevator: ArrowUpDown, washroom: Toilet };
export function FacilityIcon({ type, className = 'w-5 h-5' }) {
  const Icon = TYPE_ICON[type] || Info;
  return <Icon className={className} aria-hidden="true" />;
}

export function SpecList({ specs }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {specs.map((s) => (
        <li key={s.label} className="tag">
          {s.ok ? <Check className="w-3 h-3 text-status-ok" aria-label="Yes" /> : <XIcon className="w-3 h-3 text-status-caution" aria-label="No or limited" />}
          {s.label}
        </li>
      ))}
    </ul>
  );
}

export function StatTile({ icon: Icon, label, value, note, to }) {
  const body = (
    <div className="card p-5 h-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-brand-muted">{label}</span>
        <Icon className="w-5 h-5 text-brand-teal" aria-hidden="true" />
      </div>
      <p className="text-3xl font-display font-extrabold text-brand-navy">{value}</p>
      {note && <p className="text-xs text-brand-muted mt-1">{note}</p>}
    </div>
  );
  return to ? body : body;
}
