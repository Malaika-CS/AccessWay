import React, { useMemo, useState } from 'react';
import FacilityCard from '../components/FacilityCard';
import { AppText, Button, ChipRow, Chip, EmptyState, Header, Screen, Segmented } from '../components/ui';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import { goMap, goReport, goRoute } from '../navigation/helpers';
import { FACILITY_STATUSES, STATUS_LABELS, filterFacilities } from '../utils/domain.js';

export default function FacilitiesScreen({ navigation }) {
  const { colors } = useAccessibility();
  const { facilities, buildings, setFacilityStatus } = useAppData();
  const toast = useToast();
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const base = useMemo(() => facilities.filter((f) => f.type !== 'washroom'), [facilities]);
  const list = filterFacilities(base, buildings, { type, status });

  const change = async (f, next) => {
    const r = await setFacilityStatus(f.id, next);
    r.ok ? toast.success(`${f.name} is now ${STATUS_LABELS[next]}. Routes have been updated.`) : toast.error(r.error);
  };

  return (
    <Screen>
      <Header title="Ramps and elevators" subtitle="Current status of every step-free connection." onBack={() => navigation.goBack()} />
      <Segmented value={type} onChange={setType} options={[{ value: 'all', label: `All (${base.length})` }, { value: 'ramp', label: 'Ramps' }, { value: 'elevator', label: 'Elevators' }]} />
      <ChipRow>
        <Chip label="Any status" selected={status === 'all'} onPress={() => setStatus('all')} />
        {FACILITY_STATUSES.map((s) => <Chip key={s} label={STATUS_LABELS[s]} selected={status === s} onPress={() => setStatus(s)} />)}
      </ChipRow>
      <AppText variant="small" color={colors.muted} accessibilityLiveRegion="polite" testID="fac-count">{list.length} of {base.length} shown</AppText>
      {list.length === 0 && <EmptyState icon="layers" title="No ramps or elevators match" action={<Button label="Clear filters" onPress={() => { setType('all'); setStatus('all'); }} />}>Try a different status.</EmptyState>}
      {list.map((f) => (
        <FacilityCard key={f.id} facility={f} building={buildings.find((b) => b.id === f.buildingId)} onShowMap={() => goMap(navigation, { facilityId: f.id })} onRoute={() => goRoute(navigation, { to: f.nodeId })} onReport={() => goReport(navigation, { tab: 'report', facilityId: f.id })} onStatusChange={change} />
      ))}
    </Screen>
  );
}
