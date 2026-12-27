import React from 'react';
import { View } from 'react-native';
import CampusMap from '../components/CampusMap';
import FacilityCard from '../components/FacilityCard';
import StatusBadge, { SeverityBadge } from '../components/StatusBadge';
import { AppText, Button, Card, EmptyState, Header, Row, Screen, SectionTitle, Tag } from '../components/ui';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import { goReport, goRoute } from '../navigation/helpers';
import { AMENITY_LABELS, entranceNodeId, formatDateTime } from '../utils/domain.js';

export default function BuildingDetailsScreen({ navigation, route }) {
  const { colors } = useAccessibility();
  const { buildings, classrooms, facilities, issues, graph, profile, toggleSavedPlace } = useAppData();
  const toast = useToast();
  const b = buildings.find((x) => x.id === route.params?.buildingId);
  if (!b) {
    return (
      <Screen><Header title="Building not found" onBack={() => navigation.goBack()} />
        <EmptyState icon="business" title="Building not found" action={<Button label="Open the finder" onPress={() => navigation.navigate('Finder')} />}>There is no building with that address in the AccessWay University map.</EmptyState>
      </Screen>
    );
  }
  const rooms = classrooms.filter((r) => r.buildingId === b.id);
  const facs = facilities.filter((f) => f.buildingId === b.id);
  const bIssues = issues.filter((i) => i.buildingId === b.id && i.status !== 'resolved');
  const saved = profile.savedPlaceIds.includes(b.id);

  return (
    <Screen>
      <Header title={b.name} subtitle={`${b.code} · ${b.category} · ${b.floors} floors · score ${b.accessibilityScore}/5`} onBack={() => navigation.goBack()} />
      <Row>
        <Button small variant="teal" icon="flag" label="Route here" onPress={() => goRoute(navigation, { to: entranceNodeId(b) })} />
        <Button small variant="secondary" icon={saved ? 'star' : 'star-outline'} label={saved ? 'Saved' : 'Save place'} onPress={() => toast.success(toggleSavedPlace(b.id) ? `${b.name} saved.` : `${b.name} removed.`)} />
        <Button small variant="secondary" icon="megaphone" label="Report" onPress={() => goReport(navigation, { tab: 'report', buildingId: b.id })} />
      </Row>
      <Card><AppText variant="small">{b.summary}</AppText><Row>{Object.entries(AMENITY_LABELS).map(([k, l]) => <Tag key={k} label={`${l}: ${b.amenities[k] ? 'yes' : 'no'}`} ok={b.amenities[k]} />)}</Row></Card>
      <CampusMap buildings={buildings} nodes={graph.nodes} edges={graph.edges} facilities={facs} highlightBuildingId={b.id} layers={{ paths: true, ramp: true, elevator: true, washroom: true, labels: false }} />

      <SectionTitle>Accessible entrances</SectionTitle>
      {b.accessibleEntrances.map((e) => (
        <Card key={e.id}>
          <AppText variant="label" weight="bold">{e.name}</AppText>
          <AppText variant="small" color={colors.muted}>{e.side} side · {e.hasAutoDoor ? 'Automatic door' : 'Manual door'} · {e.rampAttached ? 'Ramp attached' : 'Level entry'}</AppText>
          <Button small variant="secondary" label="Route to this entrance" onPress={() => goRoute(navigation, { to: e.nodeId })} />
        </Card>
      ))}

      <SectionTitle>Classrooms ({rooms.length})</SectionTitle>
      {rooms.map((r) => (
        <Card key={r.id}>
          <AppText variant="label" weight="bold">{r.roomNumber} · {r.name}</AppText>
          <AppText variant="small" color={colors.muted}>Floor {r.floor}, {r.wing} · {r.capacity} seats · {r.wheelchairSpaces} wheelchair spaces</AppText>
          <Row><Tag label="Step-free" ok={r.stepFree} /><Tag label="Adjustable desk" ok={r.adjustableDesk} /><Tag label="Wide doorway" ok={r.wideDoorway} /></Row>
        </Card>
      ))}

      <SectionTitle>Open reports here</SectionTitle>
      {bIssues.length === 0 ? <AppText variant="small" color={colors.muted}>No open reports for this building.</AppText> : bIssues.map((i) => (
        <Card key={i.id}><AppText variant="label" weight="bold">{i.title}</AppText><AppText variant="caption" color={colors.muted}>{formatDateTime(i.createdAt)}</AppText><Row><SeverityBadge severity={i.severity} /><StatusBadge status={i.status} /></Row></Card>
      ))}

      <SectionTitle>Ramps, elevators and washrooms ({facs.length})</SectionTitle>
      {facs.map((f) => <FacilityCard key={f.id} facility={f} building={b} compact onRoute={() => goRoute(navigation, { to: f.nodeId })} onReport={() => goReport(navigation, { tab: 'report', facilityId: f.id })} />)}
    </Screen>
  );
}
