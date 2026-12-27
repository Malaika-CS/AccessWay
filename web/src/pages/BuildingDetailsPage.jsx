import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, DoorOpen, Flag, Megaphone, Star, X } from 'lucide-react';
import { CampusMap } from '../components/map/CampusMap.jsx';
import { FacilityCard } from '../components/common/FacilityCard.jsx';
import { SeverityBadge, StatusBadge } from '../components/common/StatusBadge.jsx';
import { EmptyState, PageHeader } from '../components/common/ui.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AMENITY_LABELS, entranceNodeId, formatDateTime } from '../utils/domain.js';

export default function BuildingDetailsPage() {
  const { buildingId } = useParams();
  const { buildings, classrooms, facilities, issues, graph, profile, toggleSavedPlace } = useAppData();
  const toast = useToast();
  const b = buildings.find((x) => x.id === buildingId);

  if (!b) {
    return <EmptyState icon={DoorOpen} title="Building not found" action={<Link to="/finder" className="btn btn-primary">Back to the finder</Link>}>There is no building with that address in the AccessWay University map.</EmptyState>;
  }
  const rooms = classrooms.filter((r) => r.buildingId === b.id);
  const facs = facilities.filter((f) => f.buildingId === b.id);
  const bIssues = issues.filter((i) => i.buildingId === b.id && i.status !== 'resolved');
  const saved = profile.savedPlaceIds.includes(b.id);

  return (
    <>
      <Link to="/finder" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-navy hover:underline mb-3"><ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to finder</Link>
      <PageHeader
        title={b.name}
        description={`${b.code} · ${b.category} · ${b.floors} floors · accessibility score ${b.accessibilityScore} out of 5`}
        actions={<>
          <Link to={`/route?to=${entranceNodeId(b)}`} className="btn btn-primary"><Flag className="w-4 h-4" aria-hidden="true" /> Route here</Link>
          <button type="button" className="btn btn-secondary" aria-pressed={saved} onClick={() => { const on = toggleSavedPlace(b.id); toast.success(on ? `${b.name} saved.` : `${b.name} removed from saved places.`); }}><Star className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} aria-hidden="true" /> {saved ? 'Saved' : 'Save place'}</button>
          <Link to={`/report?building=${b.id}`} className="btn btn-secondary"><Megaphone className="w-4 h-4" aria-hidden="true" /> Report an issue</Link>
        </>}
      />
      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6">
        <div className="space-y-6 min-w-0">
          <section className="card p-5 space-y-4" aria-labelledby="ov-h">
            <h2 id="ov-h" className="font-bold text-lg">Overview</h2>
            <p>{b.summary}</p>
            <ul className="grid sm:grid-cols-2 gap-2">
              {Object.entries(AMENITY_LABELS).map(([k, l]) => (
                <li key={k} className="flex items-center gap-2 rounded-xl border border-brand-border p-3 text-sm font-semibold">
                  {b.amenities[k] ? <Check className="w-5 h-5 text-status-ok" aria-hidden="true" /> : <X className="w-5 h-5 text-status-caution" aria-hidden="true" />}
                  {l}: {b.amenities[k] ? 'Available' : 'Not available'}
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5" aria-labelledby="ent-h">
            <h2 id="ent-h" className="font-bold text-lg mb-3">Accessible entrances</h2>
            <ul className="space-y-2">
              {b.accessibleEntrances.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-border p-3">
                  <div><p className="font-semibold">{e.name}</p><p className="text-sm text-brand-muted">{e.side} side · {e.hasAutoDoor ? 'Automatic door' : 'Manual door'} · {e.rampAttached ? 'Ramp attached' : 'Level entry'}</p></div>
                  <Link to={`/route?to=${e.nodeId}`} className="btn btn-secondary btn-sm">Route to this entrance</Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5" aria-labelledby="rm-h">
            <h2 id="rm-h" className="font-bold text-lg mb-3">Classrooms ({rooms.length})</h2>
            {rooms.length === 0 ? <p className="text-sm text-brand-muted">No classrooms are indexed for this building.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Classrooms in {b.name}</caption>
                  <thead><tr className="text-left text-brand-muted border-b border-brand-border"><th scope="col" className="py-2 pr-3">Room</th><th scope="col" className="pr-3">Floor</th><th scope="col" className="pr-3">Seats</th><th scope="col" className="pr-3">Wheelchair spaces</th><th scope="col">Features</th></tr></thead>
                  <tbody>
                    {rooms.map((r) => (
                      <tr key={r.id} className="border-b border-brand-border last:border-0 align-top">
                        <th scope="row" className="py-2.5 pr-3 text-left font-semibold">{r.roomNumber}<span className="block font-normal text-brand-muted">{r.name}</span></th>
                        <td className="pr-3">{r.floor}</td><td className="pr-3">{r.capacity}</td><td className="pr-3">{r.wheelchairSpaces}</td>
                        <td><div className="flex flex-wrap gap-1">{[['Step-free', r.stepFree], ['Adjustable desk', r.adjustableDesk], ['Wide doorway', r.wideDoorway]].map(([l, ok]) => <span key={l} className="tag">{ok ? <Check className="w-3 h-3 text-status-ok" aria-label="Yes" /> : <X className="w-3 h-3 text-status-caution" aria-label="No" />}{l}</span>)}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6 min-w-0">
          <section className="card p-3" aria-label="Building location">
            <CampusMap buildings={buildings} nodes={graph.nodes} edges={graph.edges} facilities={facs} highlightBuildingId={b.id} height="h-[300px]" label={`Map highlighting ${b.name}`} layers={{ paths: true, ramp: true, elevator: true, washroom: true, labels: false }} animateRoute={false} />
          </section>
          <section aria-labelledby="bi-h" className="card p-5">
            <h2 id="bi-h" className="font-bold text-lg mb-3">Open reports here</h2>
            {bIssues.length === 0 ? <p className="text-sm text-brand-muted">No open reports for this building.</p> : (
              <ul className="space-y-3">{bIssues.map((i) => <li key={i.id}><p className="font-semibold text-sm">{i.title}</p><p className="text-xs text-brand-muted mb-1">{formatDateTime(i.createdAt)}</p><div className="flex gap-2 flex-wrap"><SeverityBadge severity={i.severity} /><StatusBadge status={i.status} /></div></li>)}</ul>
            )}
            <Link to="/alerts" className="btn btn-secondary btn-sm mt-3">Open issue tracker</Link>
          </section>
          <section aria-labelledby="bf-h" className="space-y-3">
            <h2 id="bf-h" className="font-bold text-lg">Ramps, elevators and washrooms ({facs.length})</h2>
            {facs.length === 0 ? <p className="text-sm text-brand-muted">No facilities are indexed for this building.</p> : facs.map((f) => <FacilityCard key={f.id} facility={f} building={b} compact />)}
          </section>
        </div>
      </div>
    </>
  );
}
