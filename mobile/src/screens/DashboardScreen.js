import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StatusBadge, { SeverityBadge } from '../components/StatusBadge';
import { AppText, Button, Card, EmptyState, Header, Row, Screen, SectionTitle } from '../components/ui';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import { goRoute } from '../navigation/helpers';
import { formatDateTime, getProfileMeta, resolvePlace, sortIssues } from '../utils/domain.js';

function Stat({ icon, label, value, note }) {
  const { colors } = useAccessibility();
  return (
    <View accessible accessibilityLabel={`${label}: ${value}. ${note}`} style={{ width: '48%', padding: 14, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 2 }}>
      <Row style={{ justifyContent: 'space-between' }}><AppText variant="small" weight="semibold" color={colors.muted}>{label}</AppText><Ionicons name={icon} size={18} color={colors.teal} /></Row>
      <AppText variant="h1" style={{ fontSize: 30 }}>{value}</AppText>
      <AppText variant="caption" color={colors.muted}>{note}</AppText>
    </View>
  );
}

export default function DashboardScreen({ navigation }) {
  const { colors } = useAccessibility();
  const { buildings, classrooms, facilities, issues, profile, preferences, recentRoutes, clearRecentRoutes } = useAppData();
  const open = sortIssues(issues.filter((i) => i.status !== 'resolved'));
  const lifts = facilities.filter((f) => f.type !== 'washroom');
  const wash = facilities.filter((f) => f.type === 'washroom');
  const problems = lifts.filter((f) => f.status !== 'operational');
  const saved = profile.savedPlaceIds.map((id) => resolvePlace(id, buildings, classrooms)).filter(Boolean);
  const meta = getProfileMeta(profile.mobilityProfile);

  return (
    <Screen>
      <Header title="Dashboard" subtitle="Campus status at a glance" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat icon="business" label="Buildings" value={buildings.length} note={`${classrooms.length} classrooms`} />
        <Stat icon="layers" label="Ramps & lifts" value={`${lifts.filter((f) => f.status === 'operational').length}/${lifts.length}`} note="operational" />
        <Stat icon="water" label="Washrooms" value={wash.filter((w) => w.status === 'operational').length} note={`of ${wash.length} in service`} />
        <Stat icon="warning" label="Active alerts" value={open.length} note={`${open.filter((i) => i.severity === 'high').length} high severity`} />
      </View>

      <SectionTitle action={<Button small variant="secondary" label="All alerts" onPress={() => navigation.navigate('WashroomsReport', { tab: 'tracker' })} />}>Active alerts</SectionTitle>
      {open.length === 0 ? <AppText variant="small" color={colors.muted}>No open alerts.</AppText> : open.slice(0, 4).map((i) => (
        <Card key={i.id}>
          <AppText variant="label" weight="bold">{i.title}</AppText>
          <AppText variant="small" color={colors.muted}>{i.locationDescription} · {formatDateTime(i.createdAt)}</AppText>
          <Row><SeverityBadge severity={i.severity} /><StatusBadge status={i.status} /></Row>
        </Card>
      ))}

      <SectionTitle>Needs attention</SectionTitle>
      {problems.length === 0 ? <AppText variant="small" color={colors.muted}>All ramps and elevators are operational.</AppText> : problems.map((f) => (
        <Card key={f.id}><AppText variant="label" weight="bold">{f.name}</AppText><Row><StatusBadge status={f.status} /></Row></Card>
      ))}

      <SectionTitle>Your routing profile</SectionTitle>
      <Card>
        <AppText variant="label" weight="bold">{meta.label}</AppText>
        <AppText variant="small" color={colors.muted}>{meta.description} Slope limit {preferences.maxSlopePercent}%.</AppText>
        <Button small variant="secondary" label="Change in settings" onPress={() => navigation.navigate('Profile')} />
      </Card>

      <SectionTitle>Saved places</SectionTitle>
      {saved.length === 0 ? <EmptyState icon="star" title="No saved places yet">Save buildings and rooms from the finder.</EmptyState> : saved.map((p) => (
        <Card key={p.id}>
          <AppText variant="label" weight="bold">{p.name}</AppText>
          <AppText variant="small" color={colors.muted}>{p.sub}</AppText>
          <Row><Button small variant="secondary" label="Details" onPress={() => navigation.navigate('BuildingDetails', { buildingId: p.buildingId })} /><Button small variant="teal" icon="flag" label="Route here" onPress={() => goRoute(navigation, { to: p.nodeId })} /></Row>
        </Card>
      ))}

      <SectionTitle action={recentRoutes.length > 0 ? <Button small variant="secondary" label="Clear" onPress={clearRecentRoutes} /> : null}>Recent routes</SectionTitle>
      {recentRoutes.length === 0 ? <AppText variant="small" color={colors.muted}>Routes you plan or follow appear here.</AppText> : recentRoutes.map((r) => (
        <Card key={r.fromId + r.toId}>
          <AppText variant="label" weight="bold">{r.fromLabel}</AppText>
          <AppText variant="small" color={colors.muted}>to {r.toLabel}{r.distanceMeters ? ` · ${r.distanceMeters} m · about ${r.minutes} min` : ''}</AppText>
          <Button small variant="secondary" label="Plan again" onPress={() => goRoute(navigation, { from: r.fromId, to: r.toId })} />
        </Card>
      ))}
    </Screen>
  );
}
