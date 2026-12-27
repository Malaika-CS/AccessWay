import { CheckCircle2, AlertTriangle, XOctagon, Clock } from 'lucide-react';
import { STATUS_LABELS } from '../../utils/domain.js';

/** Status is always conveyed by icon + text label, never by color alone. */
const STATUS_MAP = {
  operational: { Icon: CheckCircle2, classes: 'bg-status-ok-bg text-status-ok border-status-ok' },
  caution: { Icon: AlertTriangle, classes: 'bg-status-caution-bg text-status-caution border-status-caution' },
  out_of_service: { Icon: XOctagon, classes: 'bg-status-blocked-bg text-status-blocked border-status-blocked' },
  open: { Icon: XOctagon, classes: 'bg-status-blocked-bg text-status-blocked border-status-blocked', label: 'Open' },
  in_review: { Icon: Clock, classes: 'bg-status-caution-bg text-status-caution border-status-caution' },
  resolved: { Icon: CheckCircle2, classes: 'bg-status-ok-bg text-status-ok border-status-ok' },
};

export function StatusBadge({ status, label }) {
  const { Icon, classes, label: fixed } = STATUS_MAP[status] || STATUS_MAP.operational;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${classes}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label || fixed || STATUS_LABELS[status]}</span>
    </span>
  );
}

const SEV = {
  high: { Icon: XOctagon, label: 'High severity', classes: 'bg-status-blocked-bg text-status-blocked border-status-blocked' },
  medium: { Icon: AlertTriangle, label: 'Medium severity', classes: 'bg-status-caution-bg text-status-caution border-status-caution' },
  low: { Icon: CheckCircle2, label: 'Low severity', classes: 'bg-status-ok-bg text-status-ok border-status-ok' },
};
export function SeverityBadge({ severity }) {
  const { Icon, label, classes } = SEV[severity] || SEV.low;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${classes}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}
