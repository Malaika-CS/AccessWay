import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Armchair, Building2, Check, DoorOpen, Flag, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { EmptyState, PageHeader, Tabs } from '../components/common/ui.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AMENITY_LABELS, entranceNodeId, filterBuildings, filterClassrooms } from '../utils/domain.js';

const Flagged = ({ ok, children }) => (
  <span className="tag">{ok ? <Check className="w-3 h-3 text-status-ok" aria-label="Yes" /> : <X className="w-3 h-3 text-status-caution" aria-label="No" />}{children}</span>
);

export default function FinderPage() {
  const { buildings, classrooms, profile, toggleSavedPlace } = useAppData();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const [tab, setTab] = useState('all');
  const [category, setCategory] = useState('all');
  const [minScore, setMinScore] = useState(0);
  const [amenity, setAmenity] = useState('all');
  const [buildingId, setBuildingId] = useState('all');
  const [floor, setFloor] = useState('all');
  const [stepFreeOnly, setStepFreeOnly] = useState(false);
  const [adjustableDesk, setAdjustableDesk] = useState(false);
  const [wideDoorway, setWideDoorway] = useState(false);
  const [minWheelchairSpaces, setMinWC] = useState(0);

  const categories = useMemo(() => [...new Set(buildings.map((b) => b.category))], [buildings]);
  const floors = useMemo(() => [...new Set(classrooms.map((c) => c.floor))].sort((a, b) => a - b), [classrooms]);

  const bResults = useMemo(() => (tab === 'rooms' ? [] : filterBuildings(buildings, { query, category, minScore, amenity })), [buildings, query, category, minScore, amenity, tab]);
  const rResults = useMemo(() => (tab === 'buildings' ? [] : filterClassrooms(classrooms, buildings, { query, buildingId, floor, stepFreeOnly, adjustableDesk, wideDoorway, minWheelchairSpaces })), [classrooms, buildings, query, buildingId, floor, stepFreeOnly, adjustableDesk, wideDoorway, minWheelchairSpaces, tab]);
  const total = bResults.length + rResults.length;
  const activeFilters = [category !== 'all', minScore > 0, amenity !== 'all', buildingId !== 'all', floor !== 'all', stepFreeOnly, adjustableDesk, wideDoorway, minWheelchairSpaces > 0].filter(Boolean).length;
  const reset = () => { setCategory('all'); setMinScore(0); setAmenity('all'); setBuildingId('all'); setFloor('all'); setStepFreeOnly(false); setAdjustableDesk(false); setWideDoorway(false); setMinWC(0); setParams({}); };
  const bName = (id) => buildings.find((b) => b.id === id);
  const save = (id, name) => { const on = toggleSavedPlace(id); toast.success(on ? `${name} saved.` : `${name} removed from saved places.`); };
  const SaveBtn = ({ id, name }) => {
    const on = profile.savedPlaceIds.includes(id);
    return <button type="button" className="btn btn-secondary btn-sm" aria-pressed={on} aria-label={`${on ? 'Remove' : 'Save'} ${name}`} onClick={() => save(id, name)}><Star className={`w-4 h-4 ${on ? 'fill-current' : ''}`} aria-hidden="true" /> {on ? 'Saved' : 'Save'}</button>;
  };

  return (
    <>
      <PageHeader title="Building and classroom finder" description="Search by name, code or room number, then filter by the accessibility features you need." />
      <div className="grid lg:grid-cols-[300px_1fr] gap-6">
        <aside className="card p-5 space-y-4 self-start" aria-label="Filters">
          <h2 className="font-bold flex items-center gap-2"><SlidersHorizontal className="w-4 h-4" aria-hidden="true" /> Filters {activeFilters > 0 && <span className="tag">{activeFilters} active</span>}</h2>
          <fieldset className="space-y-3"><legend className="text-xs font-bold text-brand-muted mb-1">Buildings</legend>
            <div><label className="label" htmlFor="f-cat">Category</label><select id="f-cat" className="field" value={category} onChange={(e) => setCategory(e.target.value)}><option value="all">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label className="label" htmlFor="f-score">Minimum accessibility score</label><select id="f-score" className="field" value={minScore} onChange={(e) => setMinScore(Number(e.target.value))}>{[0, 4, 4.5, 4.8].map((s) => <option key={s} value={s}>{s === 0 ? 'Any score' : `${s} or higher`}</option>)}</select></div>
            <div><label className="label" htmlFor="f-am">Must have</label><select id="f-am" className="field" value={amenity} onChange={(e) => setAmenity(e.target.value)}><option value="all">No requirement</option>{Object.entries(AMENITY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          </fieldset>
          <fieldset className="space-y-3"><legend className="text-xs font-bold text-brand-muted mb-1">Classrooms</legend>
            <div><label className="label" htmlFor="f-bld">Building</label><select id="f-bld" className="field" value={buildingId} onChange={(e) => setBuildingId(e.target.value)}><option value="all">All buildings</option>{buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div><label className="label" htmlFor="f-floor">Floor</label><select id="f-floor" className="field" value={floor} onChange={(e) => setFloor(e.target.value)}><option value="all">Any floor</option>{floors.map((f) => <option key={f} value={f}>Floor {f}</option>)}</select></div>
            <div><label className="label" htmlFor="f-wc">Wheelchair spaces</label><select id="f-wc" className="field" value={minWheelchairSpaces} onChange={(e) => setMinWC(Number(e.target.value))}>{[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n === 0 ? 'Any' : `At least ${n}`}</option>)}</select></div>
            {[['Step-free access only', stepFreeOnly, setStepFreeOnly, 'f-sf'], ['Adjustable desks', adjustableDesk, setAdjustableDesk, 'f-ad'], ['Wide doorway', wideDoorway, setWideDoorway, 'f-wd']].map(([l, v, s, id]) => (
              <label key={id} htmlFor={id} className="flex items-center gap-3 min-h-[44px] cursor-pointer text-sm font-medium"><input id={id} type="checkbox" className="h-5 w-5 accent-[rgb(var(--aw-teal))]" checked={v} onChange={(e) => s(e.target.checked)} />{l}</label>
            ))}
          </fieldset>
          <button type="button" className="btn btn-secondary w-full" onClick={reset} disabled={!activeFilters && !query}>Clear filters and search</button>
        </aside>

        <div className="space-y-4 min-w-0">
          <div className="card p-3 flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[220px]">
              <label htmlFor="finder-q" className="sr-only">Search buildings and classrooms</label>
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" aria-hidden="true" />
              <input id="finder-q" type="search" className="field !pl-9" placeholder="Try Turing, CCL, or room 204" value={query} onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })} />
            </div>
            <Tabs label="Result type" value={tab} onChange={setTab} tabs={[{ value: 'all', label: 'All' }, { value: 'buildings', label: 'Buildings' }, { value: 'rooms', label: 'Classrooms' }]} />
          </div>
          <p className="text-sm text-brand-muted" role="status" aria-live="polite">{total} result{total === 1 ? '' : 's'}{query ? ` for “${query}”` : ''}</p>

          {total === 0 && <EmptyState icon={Search} title="Nothing matches yet" action={<button type="button" className="btn btn-primary" onClick={reset}>Clear filters and search</button>}>Try a shorter search, or remove a filter. Names, codes like THC, and room numbers all work.</EmptyState>}

          {bResults.length > 0 && (
            <section aria-label="Buildings"><h2 className="font-bold mb-2 flex items-center gap-2"><Building2 className="w-5 h-5 text-brand-teal" aria-hidden="true" /> Buildings ({bResults.length})</h2>
              <ul className="grid md:grid-cols-2 gap-4">
                {bResults.map((b) => (
                  <li key={b.id} className="card p-4 flex flex-col gap-3">
                    <div className="flex justify-between gap-3"><div><h3 className="font-display font-bold text-lg leading-snug"><Link to={`/buildings/${b.id}`} className="hover:underline">{b.name}</Link></h3><p className="text-sm text-brand-muted">{b.code} · {b.category} · {b.floors} floors</p></div><span className="tag h-fit font-bold">{b.accessibilityScore}/5</span></div>
                    <p className="text-sm">{b.summary}</p>
                    <div className="flex flex-wrap gap-1.5">{Object.entries(AMENITY_LABELS).map(([k, l]) => <Flagged key={k} ok={b.amenities[k]}>{l}</Flagged>)}</div>
                    <div className="flex flex-wrap gap-2 mt-auto"><Link to={`/buildings/${b.id}`} className="btn btn-primary btn-sm">Details</Link><Link to={`/route?to=${entranceNodeId(b)}`} className="btn btn-secondary btn-sm"><Flag className="w-4 h-4" aria-hidden="true" /> Route here</Link><SaveBtn id={b.id} name={b.name} /></div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {rResults.length > 0 && (
            <section aria-label="Classrooms"><h2 className="font-bold mb-2 flex items-center gap-2"><DoorOpen className="w-5 h-5 text-brand-teal" aria-hidden="true" /> Classrooms ({rResults.length})</h2>
              <ul className="grid md:grid-cols-2 gap-4">
                {rResults.map((r) => {
                  const b = bName(r.buildingId);
                  return (
                    <li key={r.id} className="card p-4 flex flex-col gap-3">
                      <div><h3 className="font-display font-bold leading-snug">{r.roomNumber} · {r.name}</h3><p className="text-sm text-brand-muted">{b?.name} · Floor {r.floor}, {r.wing}</p></div>
                      <p className="text-sm flex items-center gap-1.5"><Armchair className="w-4 h-4 text-brand-teal" aria-hidden="true" /> Capacity {r.capacity}, {r.wheelchairSpaces} wheelchair space{r.wheelchairSpaces === 1 ? '' : 's'}</p>
                      <div className="flex flex-wrap gap-1.5"><Flagged ok={r.stepFree}>Step-free</Flagged><Flagged ok={r.adjustableDesk}>Adjustable desk</Flagged><Flagged ok={r.wideDoorway}>Wide doorway</Flagged></div>
                      <div className="flex flex-wrap gap-2 mt-auto"><Link to={`/buildings/${r.buildingId}`} className="btn btn-primary btn-sm">Building details</Link><Link to={`/route?to=${entranceNodeId(b)}`} className="btn btn-secondary btn-sm"><Flag className="w-4 h-4" aria-hidden="true" /> Route to building</Link><SaveBtn id={r.id} name={r.name} /></div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
