import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, Search, ThumbsUp } from 'lucide-react';
import { Alert, ConfirmDialog, EmptyState, PageHeader, Tabs } from '../components/common/ui.jsx';
import { SeverityBadge, StatusBadge } from '../components/common/StatusBadge.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ISSUE_CATEGORIES, SEVERITIES, formatDateTime, sortIssues } from '../utils/domain.js';

export default function AlertsPage() {
  const { issues, buildings, facilities, session, confirmIssue, setIssueStatus, resolveIssue } = useAppData();
  const toast = useToast();
  const [tab, setTab] = useState('active');
  const [severity, setSeverity] = useState('all');
  const [category, setCategory] = useState('all');
  const [buildingId, setBuildingId] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('priority');
  const [confirming, setConfirming] = useState(null);
  const [expanded, setExpanded] = useState({});

  const counts = { active: issues.filter((i) => i.status !== 'resolved').length, resolved: issues.filter((i) => i.status === 'resolved').length };
  const list = useMemo(() => {
    const q = query.toLowerCase().trim();
    const f = issues.filter((i) => (tab === 'all' || (tab === 'active' ? i.status !== 'resolved' : i.status === 'resolved')) && (severity === 'all' || i.severity === severity) && (category === 'all' || i.category === category) && (buildingId === 'all' || i.buildingId === buildingId) && (!q || `${i.title} ${i.description} ${i.locationDescription}`.toLowerCase().includes(q)));
    return sort === 'newest' ? [...f].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : sort === 'confirmed' ? [...f].sort((a, b) => b.confirmationsCount - a.confirmationsCount) : sortIssues(f);
  }, [issues, tab, severity, category, buildingId, query, sort]);

  const act = async (fn, ok) => { const r = await fn(); if (r.ok) toast.success(typeof ok === 'function' ? ok(r) : ok); else toast.error(r.error); };
  const facName = (id) => facilities.find((f) => f.id === id)?.name;
  const catLabel = (v) => ISSUE_CATEGORIES.find((c) => c.value === v)?.label || v;
  const target = confirming && issues.find((i) => i.id === confirming);

  return (
    <>
      <PageHeader title="Alerts and issue tracker" description="Every report from students and staff. Confirm what you have seen, move reports along, and resolve them when fixed." actions={<Link to="/report" className="btn btn-primary">Report an issue</Link>} />
      <div className="card p-3 mb-4 space-y-3">
        <div className="flex flex-wrap gap-3 items-center">
          <Tabs label="Report status" value={tab} onChange={setTab} tabs={[{ value: 'active', label: 'Active', count: counts.active }, { value: 'resolved', label: 'Resolved', count: counts.resolved }, { value: 'all', label: 'All', count: issues.length }]} />
          <div className="relative flex-1 min-w-[200px]"><label htmlFor="aq" className="sr-only">Search reports</label><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" aria-hidden="true" /><input id="aq" type="search" className="field !pl-9" placeholder="Search reports" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div><label className="label" htmlFor="as">Severity</label><select id="as" className="field" value={severity} onChange={(e) => setSeverity(e.target.value)}><option value="all">Any severity</option>{SEVERITIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
          <div><label className="label" htmlFor="ac">Category</label><select id="ac" className="field" value={category} onChange={(e) => setCategory(e.target.value)}><option value="all">Any category</option>{ISSUE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
          <div><label className="label" htmlFor="ab">Building</label><select id="ab" className="field" value={buildingId} onChange={(e) => setBuildingId(e.target.value)}><option value="all">All buildings</option>{buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
          <div><label className="label" htmlFor="so">Sort by</label><select id="so" className="field" value={sort} onChange={(e) => setSort(e.target.value)}><option value="priority">Priority</option><option value="newest">Newest first</option><option value="confirmed">Most confirmed</option></select></div>
        </div>
      </div>
      <p className="text-sm text-brand-muted mb-3" role="status" aria-live="polite">{list.length} report{list.length === 1 ? '' : 's'} shown</p>

      {list.length === 0 ? (
        <EmptyState icon={tab === 'resolved' ? CheckCircle2 : Bell} title={tab === 'active' ? 'No active reports match' : 'No reports match'}>Adjust the filters, or report a new problem if you have found one.</EmptyState>
      ) : (
        <ul className="space-y-4">
          {list.map((i) => {
            const confirmed = (i.confirmedBy || []).includes(session.uid);
            const fac = i.facilityId && facName(i.facilityId);
            return (
              <li key={i.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display font-bold text-lg leading-snug">{i.title}</h2>
                    <p className="text-sm text-brand-muted">{catLabel(i.category)} · {i.locationDescription}</p>
                  </div>
                  <div className="flex flex-wrap gap-2"><SeverityBadge severity={i.severity} /><StatusBadge status={i.status} /></div>
                </div>
                <p className="mt-2 text-sm">{i.description}</p>
                {fac && i.status !== 'resolved' && i.severity === 'high' && <Alert tone="warning" className="mt-3">{fac} is treated as blocked in route planning while this report is open.</Alert>}
                <p className="mt-2 text-xs text-brand-muted">Reported by {i.reportedBy} · {formatDateTime(i.createdAt)} · {i.confirmationsCount} confirmation{i.confirmationsCount === 1 ? '' : 's'}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className="btn btn-secondary btn-sm" disabled={confirmed || i.status === 'resolved'} onClick={() => act(() => confirmIssue(i.id), 'Thanks, your confirmation was added.')}><ThumbsUp className="w-4 h-4" aria-hidden="true" /> {confirmed ? 'You confirmed this' : 'I see this too'}</button>
                  {i.status === 'open' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => act(() => setIssueStatus(i.id, 'in_review'), 'Marked as in review.')}>Mark in review</button>}
                  {i.status !== 'resolved' && <button type="button" className="btn btn-primary btn-sm" onClick={() => setConfirming(i.id)}><CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Resolve</button>}
                  {i.status === 'resolved' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => act(() => setIssueStatus(i.id, 'open'), 'Report reopened.')}>Reopen</button>}
                  {i.buildingId && <Link to={`/buildings/${i.buildingId}`} className="btn btn-secondary btn-sm">Building</Link>}
                  {i.history?.length > 0 && <button type="button" className="btn btn-secondary btn-sm" aria-expanded={Boolean(expanded[i.id])} onClick={() => setExpanded((e) => ({ ...e, [i.id]: !e[i.id] }))}>{expanded[i.id] ? 'Hide history' : 'Show history'}</button>}
                </div>
                {expanded[i.id] && <ol className="mt-3 border-l-2 border-brand-teal pl-4 space-y-1.5 text-sm">{i.history.map((h, k) => <li key={k}><span className="text-brand-muted">{formatDateTime(h.at)}</span> · {h.text}</li>)}</ol>}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog open={Boolean(target)} title="Resolve this report?" confirmLabel="Resolve report" onCancel={() => setConfirming(null)}
        onConfirm={() => { const id = confirming; setConfirming(null); act(() => resolveIssue(id), (r) => (r.restoredFacilityId ? `Resolved. ${facName(r.restoredFacilityId)} is operational again and routes can use it.` : 'Report resolved.')); }}>
        {target && <p>&quot;{target.title}&quot; will be marked resolved.{target.facilityId && facilities.find((f) => f.id === target.facilityId)?.status === 'out_of_service' ? ` ${facName(target.facilityId)} will be set back to Operational, so routes may use it again. Only resolve this if it has really been fixed.` : ''}</p>}
      </ConfirmDialog>
    </>
  );
}
