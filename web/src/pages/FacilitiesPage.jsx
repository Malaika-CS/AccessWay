import { useMemo, useState } from 'react';
import { Layers, Search } from 'lucide-react';
import { EmptyState, PageHeader, Tabs } from '../components/common/ui.jsx';
import { FacilityCard } from '../components/common/FacilityCard.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { FACILITY_STATUSES, STATUS_LABELS, filterFacilities } from '../utils/domain.js';

export default function FacilitiesPage() {
  const { facilities, buildings, setFacilityStatus } = useAppData();
  const toast = useToast();
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [buildingId, setBuildingId] = useState('all');
  const [query, setQuery] = useState('');

  const base = useMemo(() => facilities.filter((f) => f.type !== 'washroom'), [facilities]);
  const list = useMemo(() => filterFacilities(base, buildings, { type, status, buildingId, query }), [base, buildings, type, status, buildingId, query]);
  const count = (t) => base.filter((f) => t === 'all' || f.type === t).length;

  const change = async (f, next) => {
    const r = await setFacilityStatus(f.id, next);
    if (r.ok) toast.success(`${f.name} is now ${STATUS_LABELS[next]}. Routes have been updated.`);
    else toast.error(r.error);
  };

  return (
    <>
      <PageHeader title="Ramps and elevators" description="Current status and specifications for every step-free connection on campus." />
      <div className="card p-3 mb-4 flex flex-wrap gap-3 items-end">
        <Tabs label="Facility type" value={type} onChange={setType} tabs={[{ value: 'all', label: 'All', count: count('all') }, { value: 'ramp', label: 'Ramps', count: count('ramp') }, { value: 'elevator', label: 'Elevators', count: count('elevator') }]} />
        <div className="min-w-[160px]"><label htmlFor="fs" className="label">Status</label><select id="fs" className="field" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">Any status</option>{FACILITY_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}</select></div>
        <div className="min-w-[200px]"><label htmlFor="fb" className="label">Building</label><select id="fb" className="field" value={buildingId} onChange={(e) => setBuildingId(e.target.value)}><option value="all">All buildings</option>{buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
        <div className="flex-1 min-w-[200px] relative"><label htmlFor="fq" className="label">Search</label><Search className="w-4 h-4 absolute left-3 bottom-3.5 text-brand-muted" aria-hidden="true" /><input id="fq" type="search" className="field !pl-9" placeholder="Name or building" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
      </div>
      <p className="text-sm text-brand-muted mb-3" role="status" aria-live="polite">{list.length} of {base.length} shown</p>
      {list.length === 0 ? (
        <EmptyState icon={Layers} title="No ramps or elevators match" action={<button className="btn btn-primary" onClick={() => { setType('all'); setStatus('all'); setBuildingId('all'); setQuery(''); }}>Clear filters</button>}>Try a different status or building.</EmptyState>
      ) : (
        <ul className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{list.map((f) => <li key={f.id} className="flex"><div className="w-full"><FacilityCard facility={f} building={buildings.find((b) => b.id === f.buildingId)} onStatusChange={change} /></div></li>)}</ul>
      )}
    </>
  );
}
