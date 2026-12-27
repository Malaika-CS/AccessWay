import { Link } from 'react-router-dom';
import { Flag, MapPin, Megaphone } from 'lucide-react';
import { FacilityIcon, SpecList } from './ui.jsx';
import { StatusBadge } from './StatusBadge.jsx';
import { FACILITY_STATUSES, FACILITY_TYPE_LABELS, STATUS_LABELS, facilitySpecs } from '../../utils/domain.js';

export function FacilityCard({ facility: f, building, distance, onStatusChange, compact = false }) {
  return (
    <article className="card p-4 flex flex-col gap-3" aria-labelledby={`fac-${f.id}`}>
      <div className="flex items-start gap-3">
        <span className="h-11 w-11 shrink-0 rounded-xl bg-brand-teal-soft grid place-items-center text-brand-teal-dark"><FacilityIcon type={f.type} /></span>
        <div className="min-w-0 flex-1">
          <h3 id={`fac-${f.id}`} className="font-display font-bold leading-snug">{f.name}</h3>
          <p className="text-sm text-brand-muted">{building?.name} · {f.floor}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={f.status} />
        <span className="tag">{FACILITY_TYPE_LABELS[f.type]}</span>
        {f.statusSource === 'issue' && <span className="tag">Blocked by an open report</span>}
        {distance !== undefined && <span className="tag font-semibold">{distance === null ? 'No step-free route from your start' : `${distance} m by step-free route`}</span>}
      </div>
      {!compact && <SpecList specs={facilitySpecs(f)} />}
      <div className="flex flex-wrap gap-2 mt-auto pt-1">
        <Link className="btn btn-secondary btn-sm" to={`/map?facility=${f.id}`}><MapPin className="w-4 h-4" aria-hidden="true" /> Show on map</Link>
        <Link className="btn btn-secondary btn-sm" to={`/route?to=${f.nodeId}`}><Flag className="w-4 h-4" aria-hidden="true" /> Route here</Link>
        <Link className="btn btn-secondary btn-sm" to={`/report?facility=${f.id}`}><Megaphone className="w-4 h-4" aria-hidden="true" /> Report a problem</Link>
      </div>
      {onStatusChange && (
        <div className="border-t border-brand-border pt-3">
          <label htmlFor={`st-${f.id}`} className="text-xs font-semibold text-brand-muted">Facilities staff: update status</label>
          <select id={`st-${f.id}`} className="field mt-1" value={f.statusSource === 'issue' ? 'out_of_service' : f.status} onChange={(e) => onStatusChange(f, e.target.value)} disabled={f.statusSource === 'issue'}>
            {FACILITY_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
          {f.statusSource === 'issue' && <p className="hint">Resolve the open high-severity report in Alerts to restore this facility.</p>}
        </div>
      )}
    </article>
  );
}
