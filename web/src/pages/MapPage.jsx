import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Flag, Info, MapPin, Navigation, Search, Star } from 'lucide-react';
import { CampusMap, MapLegend } from '../components/map/CampusMap.jsx';
import { PageHeader, EmptyState, ToggleChip } from '../components/common/ui.jsx';
import { FacilityCard } from '../components/common/FacilityCard.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AMENITY_LABELS, entranceNodeId, filterBuildings } from '../utils/domain.js';
import { Check, X } from 'lucide-react';

const LAYERS = [
  { key: 'paths', label: 'Walkways' },
  { key: 'ramp', label: 'Ramps' },
  { key: 'elevator', label: 'Elevators' },
  { key: 'washroom', label: 'Washrooms' },
  { key: 'labels', label: 'Names' },
];

export default function MapPage() {
  const { buildings, graph, facilities, profile, toggleSavedPlace } = useAppData();
  const toast = useToast();
  const [params] = useSearchParams();
  const [selected, setSelected] = useState(null);
  const [layers, setLayers] = useState({ paths: true, ramp: true, elevator: true, washroom: true, labels: true });
  const [query, setQuery] = useState('');

  useEffect(() => {
    const f = params.get('facility');
    const b = params.get('building');
    if (f && facilities.some((x) => x.id === f)) {
      const fac = facilities.find((x) => x.id === f);
      setLayers((l) => ({ ...l, [fac.type]: true }));
      setSelected({ type: 'facility', id: f });
    } else if (b && buildings.some((x) => x.id === b)) setSelected({ type: 'building', id: b });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const matches = useMemo(() => (query.trim() ? filterBuildings(buildings, { query }) : []), [buildings, query]);
  const building = selected?.type === 'building' ? buildings.find((b) => b.id === selected.id) : null;
  const facility = selected?.type === 'facility' ? facilities.find((f) => f.id === selected.id) : null;
  const outages = facilities.filter((f) => f.status !== 'operational');

  return (
    <>
      <PageHeader title="Interactive campus map" description="Select a building, ramp, elevator or washroom for details. Zoom and drag to explore, or use the arrow buttons." />
      <div className="grid xl:grid-cols-[1fr_360px] gap-6">
        <div className="space-y-3 min-w-0">
          <div className="card p-3 space-y-3">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-[220px]">
                <label htmlFor="map-search" className="sr-only">Find a building on the map</label>
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" aria-hidden="true" />
                <input id="map-search" type="search" className="field !pl-9" placeholder="Find a building" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Map layers">
                {LAYERS.map((l) => (
                  <ToggleChip key={l.key} pressed={layers[l.key]} onClick={() => setLayers((s) => ({ ...s, [l.key]: !s[l.key] }))}>{l.label}</ToggleChip>
                ))}
              </div>
            </div>
            {query.trim() && (
              <ul className="flex flex-wrap gap-2" aria-label="Matching buildings">
                {matches.length === 0 && <li className="text-sm text-brand-muted">No buildings match &quot;{query}&quot;.</li>}
                {matches.map((b) => (
                  <li key={b.id}><button type="button" className="chip" onClick={() => { setSelected({ type: 'building', id: b.id }); setQuery(''); }}>{b.name}</button></li>
                ))}
              </ul>
            )}
          </div>
          <CampusMap buildings={buildings} nodes={graph.nodes} edges={graph.edges} facilities={facilities} layers={layers} selected={selected} onSelect={setSelected} height="h-[440px] sm:h-[560px]" animateRoute={false} />
          <div className="card p-3"><MapLegend /></div>
        </div>

        <aside aria-label="Map details" className="space-y-4" aria-live="polite">
          {building && (
            <section className="card p-5 space-y-3" aria-labelledby="sel-b">
              <div>
                <h2 id="sel-b" className="text-xl font-display font-extrabold">{building.name}</h2>
                <p className="text-sm text-brand-muted">{building.code} · {building.category} · {building.floors} floors</p>
              </div>
              <p className="text-sm">{building.summary}</p>
              <p className="text-sm font-semibold">Accessibility score {building.accessibilityScore} out of 5</p>
              <ul className="grid grid-cols-1 gap-1 text-sm">
                {Object.entries(AMENITY_LABELS).map(([k, label]) => (
                  <li key={k} className="flex items-center gap-2">{building.amenities[k] ? <Check className="w-4 h-4 text-status-ok" aria-label="Available" /> : <X className="w-4 h-4 text-status-caution" aria-label="Not available" />} {label}</li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link to={`/buildings/${building.id}`} className="btn btn-primary btn-sm"><Info className="w-4 h-4" aria-hidden="true" /> Full details</Link>
                <Link to={`/route?to=${entranceNodeId(building)}`} className="btn btn-teal btn-sm"><Flag className="w-4 h-4" aria-hidden="true" /> Route here</Link>
                <Link to={`/route?from=${entranceNodeId(building)}`} className="btn btn-secondary btn-sm"><Navigation className="w-4 h-4" aria-hidden="true" /> Route from here</Link>
                <button type="button" className="btn btn-secondary btn-sm" aria-pressed={profile.savedPlaceIds.includes(building.id)} onClick={() => { const on = toggleSavedPlace(building.id); toast.success(on ? `${building.name} saved.` : `${building.name} removed from saved places.`); }}>
                  <Star className="w-4 h-4" aria-hidden="true" /> {profile.savedPlaceIds.includes(building.id) ? 'Saved' : 'Save place'}
                </button>
              </div>
            </section>
          )}
          {facility && <FacilityCard facility={facility} building={buildings.find((b) => b.id === facility.buildingId)} />}
          {!selected && (
            <EmptyState icon={MapPin} title="Nothing selected">Choose a building or a facility marker on the map. You can also press Tab to move between map items and Enter to select.</EmptyState>
          )}
          <section className="card p-5" aria-labelledby="attn-h">
            <h2 id="attn-h" className="font-bold mb-2">Needs attention</h2>
            <ul className="space-y-2">
              {outages.length === 0 && <li className="text-sm text-brand-muted">Everything is operational.</li>}
              {outages.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center justify-between gap-2">
                  <button type="button" className="text-sm font-semibold text-left hover:underline" onClick={() => setSelected({ type: 'facility', id: f.id })}>{f.name}</button>
                  <StatusBadge status={f.status} />
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
