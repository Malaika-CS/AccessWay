import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Building2, History, Layers, Map as MapIcon, Megaphone, Route as RouteIcon, Search, Star, Toilet, Trash2 } from 'lucide-react';
import { PageHeader, EmptyState, StatTile } from '../components/common/ui.jsx';
import { StatusBadge, SeverityBadge } from '../components/common/StatusBadge.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDateTime, getProfileMeta, resolvePlace, sortIssues } from '../utils/domain.js';

export default function DashboardPage() {
  const { session, profile, preferences, buildings, classrooms, facilities, issues, recentRoutes, toggleSavedPlace, clearRecentRoutes } = useAppData();
  const toast = useToast();
  const open = sortIssues(issues.filter((i) => i.status !== 'resolved'));
  const lifts = facilities.filter((f) => f.type !== 'washroom');
  const lifts_ok = lifts.filter((f) => f.status === 'operational').length;
  const wash = facilities.filter((f) => f.type === 'washroom');
  const problems = facilities.filter((f) => f.status !== 'operational' && f.type !== 'washroom');
  const saved = profile.savedPlaceIds.map((id) => resolvePlace(id, buildings, classrooms)).filter(Boolean);
  const meta = getProfileMeta(profile.mobilityProfile);

  return (
    <>
      <PageHeader title={`Welcome back, ${session.displayName.split(' ')[0]}`} description="Here is what is open, what is blocked and where you were headed." />

      <section aria-label="Quick actions" className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          { to: '/route', icon: RouteIcon, label: 'Plan a route', sub: 'Step-free directions' },
          { to: '/finder', icon: Search, label: 'Find a building', sub: 'Or a classroom' },
          { to: '/map', icon: MapIcon, label: 'Open the map', sub: 'Ramps, lifts, washrooms' },
          { to: '/report', icon: Megaphone, label: 'Report an issue', sub: 'Help others avoid it' },
        ].map(({ to, icon: Icon, label, sub }) => (
          <Link key={to} to={to} className="card p-4 flex items-center gap-3 hover:border-brand-teal transition-colors">
            <span className="h-11 w-11 rounded-xl bg-brand-navy text-brand-onnavy grid place-items-center shrink-0"><Icon className="w-5 h-5" aria-hidden="true" /></span>
            <span><span className="block font-bold leading-tight">{label}</span><span className="text-xs text-brand-muted">{sub}</span></span>
          </Link>
        ))}
      </section>

      <section aria-label="Campus summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatTile icon={Building2} label="Buildings" value={buildings.length} note={`${classrooms.length} classrooms indexed`} />
        <StatTile icon={Layers} label="Ramps & elevators" value={`${lifts_ok}/${lifts.length}`} note="currently operational" />
        <StatTile icon={Toilet} label="Accessible washrooms" value={wash.filter((w) => w.status === 'operational').length} note={`of ${wash.length} in service`} />
        <StatTile icon={AlertTriangle} label="Active alerts" value={open.length} note={`${open.filter((i) => i.severity === 'high').length} high severity`} />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6 min-w-0">
          <section className="card p-5" aria-labelledby="alerts-h">
            <div className="flex items-center justify-between mb-3">
              <h2 id="alerts-h" className="text-lg font-bold">Active alerts</h2>
              <Link to="/alerts" className="text-sm font-semibold text-brand-teal-dark hover:underline inline-flex items-center gap-1">All alerts <ArrowRight className="w-4 h-4" aria-hidden="true" /></Link>
            </div>
            {open.length === 0 ? <p className="text-sm text-brand-muted">No open alerts. Every reported problem has been resolved.</p> : (
              <ul className="divide-y divide-brand-border">
                {open.slice(0, 4).map((i) => (
                  <li key={i.id} className="py-3 flex flex-wrap items-start gap-x-3 gap-y-1.5">
                    <div className="flex-1 min-w-0 basis-48">
                      <p className="font-semibold">{i.title}</p>
                      <p className="text-sm text-brand-muted">{i.locationDescription} · {formatDateTime(i.createdAt)}</p>
                    </div>
                    <div className="flex gap-2 flex-wrap"><SeverityBadge severity={i.severity} /><StatusBadge status={i.status} /></div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5" aria-labelledby="saved-h">
            <h2 id="saved-h" className="text-lg font-bold mb-3 flex items-center gap-2"><Star className="w-5 h-5 text-brand-teal" aria-hidden="true" /> Saved places</h2>
            {saved.length === 0 ? (
              <EmptyState icon={Star} title="No saved places yet" action={<Link className="btn btn-primary" to="/finder">Find a place to save</Link>}>Save buildings and classrooms from the finder to reach them in one tap.</EmptyState>
            ) : (
              <ul className="divide-y divide-brand-border">
                {saved.map((p) => (
                  <li key={p.id} className="py-2.5 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <Link to={`/buildings/${p.buildingId}`} className="font-semibold hover:underline">{p.name}</Link>
                      <p className="text-sm text-brand-muted truncate">{p.sub}</p>
                    </div>
                    <Link to={`/route?to=${p.nodeId}`} className="btn btn-secondary btn-sm">Route here</Link>
                    <button type="button" className="btn btn-secondary btn-sm !px-2.5" aria-label={`Remove ${p.name} from saved places`} onClick={() => { toggleSavedPlace(p.id); toast.info(`${p.name} removed from saved places.`); }}><Trash2 className="w-4 h-4" aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6 min-w-0">
          <section className="card p-5" aria-labelledby="recent-h">
            <div className="flex items-center justify-between mb-3">
              <h2 id="recent-h" className="text-lg font-bold flex items-center gap-2"><History className="w-5 h-5 text-brand-teal" aria-hidden="true" /> Recent routes</h2>
              {recentRoutes.length > 0 && <button type="button" className="text-sm font-semibold text-brand-teal-dark hover:underline" onClick={() => { clearRecentRoutes(); toast.info('Recent routes cleared.'); }}>Clear</button>}
            </div>
            {recentRoutes.length === 0 ? <p className="text-sm text-brand-muted">Routes you plan or follow appear here.</p> : (
              <ul className="space-y-2">
                {recentRoutes.map((r) => (
                  <li key={r.fromId + r.toId}>
                    <Link to={`/route?from=${r.fromId}&to=${r.toId}`} className="block rounded-xl border border-brand-border p-3 hover:border-brand-teal">
                      <span className="block text-sm font-semibold">{r.fromLabel}</span>
                      <span className="block text-sm text-brand-muted">to {r.toLabel}</span>
                      {r.distanceMeters && <span className="block text-xs text-brand-muted mt-1">{r.distanceMeters} m · about {r.minutes} min</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5" aria-labelledby="status-h">
            <h2 id="status-h" className="text-lg font-bold mb-3">Ramps and elevators needing attention</h2>
            {problems.length === 0 ? <p className="text-sm text-brand-muted">All ramps and elevators are operational.</p> : (
              <ul className="space-y-3">
                {problems.map((f) => (
                  <li key={f.id}><p className="text-sm font-semibold">{f.name}</p><div className="mt-1"><StatusBadge status={f.status} /></div></li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5" aria-labelledby="prof-h">
            <h2 id="prof-h" className="text-lg font-bold">Your routing profile</h2>
            <p className="mt-1 font-semibold">{meta.label}</p>
            <p className="text-sm text-brand-muted">{meta.description} Slope limit {preferences.maxSlopePercent}%.</p>
            <Link to="/settings" className="btn btn-secondary btn-sm mt-3">Change in settings</Link>
          </section>
        </div>
      </div>
    </>
  );
}
