import { useMemo, useState } from 'react';
import { Toilet } from 'lucide-react';
import { EmptyState, PageHeader, ToggleChip } from '../components/common/ui.jsx';
import { FacilityCard } from '../components/common/FacilityCard.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { findAccessibleRoutes } from '../utils/pathfinder.js';
import { getRouteLocations, routeOptionsFromProfile } from '../utils/domain.js';

const FEATURES = [
  ['genderNeutral', 'Gender neutral'],
  ['grabBars', 'Grab bars'],
  ['pullCord', 'Emergency pull cord'],
  ['changingTable', 'Adult changing table'],
  ['turningRadiusOk', 'Wheelchair turning space'],
];

export default function WashroomsPage() {
  const { facilities, buildings, graph, issues, profile } = useAppData();
  const locations = useMemo(() => getRouteLocations(graph.nodes, buildings), [graph.nodes, buildings]);
  const [from, setFrom] = useState('node-thc-ent');
  const [needs, setNeeds] = useState({});
  const [inServiceOnly, setInService] = useState(false);

  const rows = useMemo(() => {
    const opts = routeOptionsFromProfile(profile);
    return facilities
      .filter((f) => f.type === 'washroom')
      .filter((f) => !inServiceOnly || f.status !== 'out_of_service')
      .filter((f) => Object.entries(needs).every(([k, on]) => !on || f.specs[k]))
      .map((f) => {
        if (f.nodeId === from) return { f, distance: 0 };
        const r = findAccessibleRoutes({ startNodeId: from, endNodeId: f.nodeId, nodes: graph.nodes, edges: graph.edges, facilities, issues, options: opts });
        return { f, distance: r.primary ? r.primary.totalDistanceMeters : null };
      })
      .sort((a, b) => (a.distance ?? 1e9) - (b.distance ?? 1e9));
  }, [facilities, graph, issues, profile, from, needs, inServiceOnly]);

  return (
    <>
      <PageHeader title="Accessible washrooms" description="Sorted by step-free walking distance from the place you choose." />
      <div className="card p-4 mb-4 grid lg:grid-cols-[320px_1fr] gap-5">
        <div><label htmlFor="near" className="label">Nearest to</label><select id="near" className="field" value={from} onChange={(e) => setFrom(e.target.value)}>{locations.map((l) => <option key={l.nodeId} value={l.nodeId}>{l.label}</option>)}</select><p className="hint">Distances use your routing profile and avoid blocked facilities.</p></div>
        <fieldset><legend className="label">Must have</legend>
          <div className="flex flex-wrap gap-2">
            {FEATURES.map(([k, l]) => <ToggleChip key={k} pressed={Boolean(needs[k])} onClick={() => setNeeds((n) => ({ ...n, [k]: !n[k] }))}>{l}</ToggleChip>)}
            <ToggleChip pressed={inServiceOnly} onClick={() => setInService((v) => !v)}>Hide out of service</ToggleChip>
          </div>
        </fieldset>
      </div>
      <p className="text-sm text-brand-muted mb-3" role="status" aria-live="polite">{rows.length} washroom{rows.length === 1 ? '' : 's'} match</p>
      {rows.length === 0 ? (
        <EmptyState icon={Toilet} title="No washrooms match all of those needs" action={<button className="btn btn-primary" onClick={() => { setNeeds({}); setInService(false); }}>Clear requirements</button>}>Remove one or more requirements to see more options.</EmptyState>
      ) : (
        <ul className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{rows.map(({ f, distance }, i) => <li key={f.id} className="flex"><div className="w-full relative">{i === 0 && distance !== null && <span className="absolute -top-2.5 left-4 z-10 tag !bg-brand-navy !text-brand-onnavy font-bold">Nearest</span>}<FacilityCard facility={f} building={buildings.find((b) => b.id === f.buildingId)} distance={distance} /></div></li>)}</ul>
      )}
    </>
  );
}
