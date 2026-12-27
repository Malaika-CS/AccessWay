import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CampusMap, { MapLegend } from '../components/CampusMap';
import FacilityCard from '../components/FacilityCard';
import StatusBadge from '../components/StatusBadge';
import { AppText, Button, Card, Chip, ChipRow, EmptyState, Header, Row, Screen, SectionTitle, Tag } from '../components/ui';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import { goReport, goRoute } from '../navigation/helpers';
import { AMENITY_LABELS, entranceNodeId } from '../utils/domain.js';

const LAYERS = [['paths', 'Walkways'], ['ramp', 'Ramps'], ['elevator', 'Elevators'], ['washroom', 'Washrooms'], ['labels', 'Names']];

export default function MapScreen({ navigation, route }) {
  const { colors } = useAccessibility();
  const { buildings, graph, facilities, profile, toggleSavedPlace } = useAppData();
  const toast = useToast();
  const [selected, setSelected] = useState(null);
  const [layers, setLayers] = useState({ paths: true, ramp: true, elevator: true, washroom: true, labels: true });
  const p = route?.params || {};

  useEffect(() => {
    if (p.facilityId) {
      const f = facilities.find((x) => x.id === p.facilityId);
      if (f) {
        setLayers((l) => ({ ...l, [f.type]: true }));
        setSelected({ type: 'facility', id: f.id });
      }
    } else if (p.buildingId) setSelected({ type: 'building', id: p.buildingId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.ts]);

  const building = selected?.type === 'building' ? buildings.find((b) => b.id === selected.id) : null;
  const facility = selected?.type === 'facility' ? facilities.find((f) => f.id === selected.id) : null;
  const attention = facilities.filter((f) => f.status !== 'operational');

  return (
    <Screen>
      <Header title="Campus map" subtitle="Tap a building or marker. Zoom, then scroll to pan." />
      <ChipRow>
        {LAYERS.map(([k, l]) => <Chip key={k} label={l} selected={layers[k]} onPress={() => setLayers((s) => ({ ...s, [k]: !s[k] }))} />)}
      </ChipRow>
      <CampusMap buildings={buildings} nodes={graph.nodes} edges={graph.edges} facilities={facilities} layers={layers} selected={selected} onSelect={setSelected} />
      <Card><MapLegend /></Card>

      {building && (
        <Card testID="map-selected-building">
          <AppText variant="title" testID="map-selected-name">{building.name}</AppText>
          <AppText variant="small" color={colors.muted}>{building.code} · {building.category} · {building.floors} floors · score {building.accessibilityScore}/5</AppText>
          <AppText variant="small">{building.summary}</AppText>
          <Row>{Object.entries(AMENITY_LABELS).map(([k, l]) => <Tag key={k} label={l} ok={building.amenities[k]} />)}</Row>
          <Row>
            <Button small label="Details" icon="information-circle" onPress={() => navigation.navigate('BuildingDetails', { buildingId: building.id })} />
            <Button small variant="teal" label="Route here" icon="flag" onPress={() => goRoute(navigation, { to: entranceNodeId(building) })} />
            <Button small variant="secondary" label={profile.savedPlaceIds.includes(building.id) ? 'Saved' : 'Save'} icon={profile.savedPlaceIds.includes(building.id) ? 'star' : 'star-outline'} onPress={() => toast.success(toggleSavedPlace(building.id) ? `${building.name} saved.` : `${building.name} removed.`)} />
          </Row>
        </Card>
      )}
      {facility && (
        <FacilityCard facility={facility} building={buildings.find((b) => b.id === facility.buildingId)} onRoute={() => goRoute(navigation, { to: facility.nodeId })} onReport={() => goReport(navigation, { tab: 'report', facilityId: facility.id })} />
      )}
      {!selected && <EmptyState icon="location" title="Nothing selected">Tap a building or a ramp, elevator or washroom marker. The lists below do the same without the map.</EmptyState>}

      <SectionTitle>Buildings</SectionTitle>
      <ChipRow>{buildings.map((b) => <Chip key={b.id} label={b.name} selected={selected?.id === b.id} onPress={() => setSelected({ type: 'building', id: b.id })} accessibilityLabel={`Select ${b.name}`} />)}</ChipRow>

      <SectionTitle>Needs attention</SectionTitle>
      {attention.length === 0 ? <AppText variant="small" color={colors.muted}>Everything is operational.</AppText> : attention.map((f) => (
        <Card key={f.id}>
          <AppText variant="label" weight="bold">{f.name}</AppText>
          <Row><StatusBadge status={f.status} /><Button small variant="secondary" label="Select" onPress={() => { setLayers((l) => ({ ...l, [f.type]: true })); setSelected({ type: 'facility', id: f.id }); }} /></Row>
        </Card>
      ))}
    </Screen>
  );
}
