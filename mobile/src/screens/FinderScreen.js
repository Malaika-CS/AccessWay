import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { AppText, Button, Card, Chip, ChipRow, EmptyState, Field, Header, Row, Screen, Segmented, SectionTitle, SelectField, Tag, ToggleRow } from '../components/ui';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import { goRoute } from '../navigation/helpers';
import { AMENITY_LABELS, entranceNodeId, filterBuildings, filterClassrooms } from '../utils/domain.js';

export default function FinderScreen({ navigation, route }) {
  const { colors } = useAccessibility();
  const { buildings, classrooms, profile, toggleSavedPlace } = useAppData();
  const toast = useToast();
  const [query, setQuery] = useState(route?.params?.q || '');
  const [tab, setTab] = useState('all');
  const [category, setCategory] = useState('all');
  const [buildingId, setBuildingId] = useState('all');
  const [stepFreeOnly, setStepFree] = useState(false);
  const [adjustableDesk, setDesk] = useState(false);
  const [minScore, setMinScore] = useState(0);

  useEffect(() => { if (route?.params?.q !== undefined) setQuery(route.params.q); }, [route?.params?.q]);

  const categories = useMemo(() => [...new Set(buildings.map((b) => b.category))], [buildings]);
  const bRes = tab === 'rooms' ? [] : filterBuildings(buildings, { query, category, minScore });
  const rRes = tab === 'buildings' ? [] : filterClassrooms(classrooms, buildings, { query, buildingId, stepFreeOnly, adjustableDesk });
  const total = bRes.length + rRes.length;
  const reset = () => { setQuery(''); setCategory('all'); setBuildingId('all'); setStepFree(false); setDesk(false); setMinScore(0); };
  const bOf = (id) => buildings.find((b) => b.id === id);
  const save = (id, name) => toast.success(toggleSavedPlace(id) ? `${name} saved.` : `${name} removed from saved places.`);

  return (
    <Screen>
      <Header title="Building finder" subtitle="Search by name, code or room number." onBack={() => navigation.goBack()} />
      <Field testID="finder-query" label="Search" value={query} onChangeText={setQuery} placeholder="Try Turing, CCL, or room 204" />
      <Segmented value={tab} onChange={setTab} options={[{ value: 'all', label: 'All' }, { value: 'buildings', label: 'Buildings' }, { value: 'rooms', label: 'Classrooms' }]} />

      <Card>
        <AppText variant="label" weight="bold">Filters</AppText>
        <AppText variant="caption" color={colors.muted}>Category</AppText>
        <ChipRow>
          <Chip label="All" selected={category === 'all'} onPress={() => setCategory('all')} />
          {categories.map((c) => <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />)}
        </ChipRow>
        <AppText variant="caption" color={colors.muted}>Minimum accessibility score</AppText>
        <ChipRow>{[0, 4, 4.5, 4.8].map((s) => <Chip key={s} label={s === 0 ? 'Any' : `${s}+`} selected={minScore === s} onPress={() => setMinScore(s)} />)}</ChipRow>
        <SelectField label="Classroom building" value={buildingId} onChange={setBuildingId} options={[{ value: 'all', label: 'All buildings' }, ...buildings.map((b) => ({ value: b.id, label: b.name }))]} />
        <ToggleRow label="Step-free classrooms only" value={stepFreeOnly} onValueChange={setStepFree} />
        <ToggleRow label="Adjustable desks" value={adjustableDesk} onValueChange={setDesk} />
        <Button small variant="secondary" label="Clear filters and search" onPress={reset} />
      </Card>

      <AppText variant="small" color={colors.muted} accessibilityLiveRegion="polite" testID="finder-count">{total} result{total === 1 ? '' : 's'}</AppText>
      {total === 0 && <EmptyState icon="search" title="Nothing matches yet" action={<Button label="Clear filters and search" onPress={reset} />}>Try a shorter search, or remove a filter.</EmptyState>}

      {bRes.length > 0 && <SectionTitle>Buildings ({bRes.length})</SectionTitle>}
      {bRes.map((b) => (
        <Card key={b.id} testID={`finder-building-${b.code}`}>
          <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
            <AppText variant="title" style={{ flex: 1 }}>{b.name}</AppText><Tag label={`${b.accessibilityScore}/5`} />
          </Row>
          <AppText variant="small" color={colors.muted}>{b.code} · {b.category} · {b.floors} floors</AppText>
          <AppText variant="small">{b.summary}</AppText>
          <Row>{Object.entries(AMENITY_LABELS).map(([k, l]) => <Tag key={k} label={l} ok={b.amenities[k]} />)}</Row>
          <Row>
            <Button small label="Details" onPress={() => navigation.navigate('BuildingDetails', { buildingId: b.id })} />
            <Button small variant="teal" icon="flag" label="Route here" onPress={() => goRoute(navigation, { to: entranceNodeId(b) })} />
            <Button small variant="secondary" icon={profile.savedPlaceIds.includes(b.id) ? 'star' : 'star-outline'} label={profile.savedPlaceIds.includes(b.id) ? 'Saved' : 'Save'} accessibilityLabel={`${profile.savedPlaceIds.includes(b.id) ? 'Remove' : 'Save'} ${b.name}`} onPress={() => save(b.id, b.name)} />
          </Row>
        </Card>
      ))}

      {rRes.length > 0 && <SectionTitle>Classrooms ({rRes.length})</SectionTitle>}
      {rRes.map((r) => {
        const b = bOf(r.buildingId);
        return (
          <Card key={r.id}>
            <AppText variant="label" weight="bold">{r.roomNumber} · {r.name}</AppText>
            <AppText variant="small" color={colors.muted}>{b?.name} · Floor {r.floor}, {r.wing}</AppText>
            <AppText variant="small">Capacity {r.capacity}, {r.wheelchairSpaces} wheelchair space{r.wheelchairSpaces === 1 ? '' : 's'}</AppText>
            <Row><Tag label="Step-free" ok={r.stepFree} /><Tag label="Adjustable desk" ok={r.adjustableDesk} /><Tag label="Wide doorway" ok={r.wideDoorway} /></Row>
            <Row>
              <Button small label="Building" onPress={() => navigation.navigate('BuildingDetails', { buildingId: r.buildingId })} />
              <Button small variant="teal" icon="flag" label="Route to building" onPress={() => goRoute(navigation, { to: entranceNodeId(b) })} />
              <Button small variant="secondary" icon={profile.savedPlaceIds.includes(r.id) ? 'star' : 'star-outline'} label={profile.savedPlaceIds.includes(r.id) ? 'Saved' : 'Save'} accessibilityLabel={`${profile.savedPlaceIds.includes(r.id) ? 'Remove' : 'Save'} ${r.name}`} onPress={() => save(r.id, r.name)} />
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}
