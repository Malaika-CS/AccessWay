import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BrandLogo from '../components/BrandLogo';
import StatusBadge, { SeverityBadge } from '../components/StatusBadge';
import { AppText, Button, Card, Chip, Field, Row, Screen, SectionTitle } from '../components/ui';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import { goReport, goRoute } from '../navigation/helpers';
import { resolvePlace, sortIssues } from '../utils/domain.js';

export default function HomeScreen({ navigation }) {
  const { colors } = useAccessibility();
  const { session, issues, profile, buildings, classrooms, recentRoutes } = useAppData();
  const [q, setQ] = useState('');
  const open = sortIssues(issues.filter((i) => i.status !== 'resolved'));
  const worst = open[0];
  const saved = profile.savedPlaceIds.map((id) => resolvePlace(id, buildings, classrooms)).filter((p) => p?.nodeId);

  const ACTIONS = [
    ['navigate', 'Plan a route', () => goRoute(navigation)],
    ['search', 'Find a building', () => navigation.navigate('Finder')],
    ['layers', 'Ramps & elevators', () => navigation.navigate('Facilities')],
    ['water', 'Washrooms', () => navigation.navigate('WashroomsReport', { tab: 'washrooms' })],
    ['megaphone', 'Report an issue', () => goReport(navigation, { tab: 'report' })],
    ['volume-high', 'Voice navigation', () => navigation.navigate('VoiceNavigation', { from: 'node-thc-ent', to: 'node-sel-north' })],
  ];

  return (
    <Screen>
      <BrandLogo subtitle="Accessible campus navigation" />
      <View>
        <AppText variant="h1">Hello, {session.displayName.split(' ')[0]}</AppText>
        <AppText variant="small" color={colors.muted}>Where would you like to go today?</AppText>
      </View>

      <Field testID="home-search" label="Search buildings or rooms" value={q} onChangeText={setQ} placeholder="Try Turing, CCL, or room 204" autoCapitalize="none" />
      <Button label="Search" icon="search" onPress={() => navigation.navigate('Finder', { q: q.trim() })} />

      {worst && (
        <Pressable onPress={() => navigation.navigate('WashroomsReport', { tab: 'tracker' })} accessibilityRole="button" accessibilityLabel={`Top alert: ${worst.title}. Open the issue tracker.`}>
          <Card tone={worst.severity === 'high' ? 'blocked' : 'caution'}>
            <Row><Ionicons name="warning" size={20} color={colors.blocked} /><AppText variant="label" weight="bold">{open.length} active alerts</AppText></Row>
            <AppText variant="small">{worst.title}</AppText>
            <Row><SeverityBadge severity={worst.severity} /><StatusBadge status={worst.status} /></Row>
          </Card>
        </Pressable>
      )}

      <SectionTitle>Quick actions</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {ACTIONS.map(([icon, label, fn]) => (
          <Pressable key={label} onPress={fn} accessibilityRole="button" accessibilityLabel={label} style={{ width: '48%', minHeight: 96, padding: 14, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 8 }}>
            <View style={{ height: 40, width: 40, borderRadius: 12, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={22} color={colors.onNavy} /></View>
            <AppText variant="label" weight="bold">{label}</AppText>
          </Pressable>
        ))}
      </View>

      <SectionTitle>Saved places</SectionTitle>
      {saved.length === 0 ? <AppText variant="small" color={colors.muted}>Save places from the finder to reach them in one tap.</AppText> : (
        <Row>{saved.map((p) => <Chip key={p.id} label={p.name} onPress={() => goRoute(navigation, { to: p.nodeId })} accessibilityLabel={`Route to ${p.name}`} />)}</Row>
      )}

      <SectionTitle>Recent routes</SectionTitle>
      {recentRoutes.length === 0 ? <AppText variant="small" color={colors.muted}>Routes you plan or follow appear here.</AppText> : recentRoutes.slice(0, 3).map((r) => (
        <Pressable key={r.fromId + r.toId} onPress={() => goRoute(navigation, { from: r.fromId, to: r.toId })} accessibilityRole="button" accessibilityLabel={`Plan again: ${r.fromLabel} to ${r.toLabel}`}>
          <Card><AppText variant="label" weight="bold">{r.fromLabel}</AppText><AppText variant="small" color={colors.muted}>to {r.toLabel}{r.distanceMeters ? ` · ${r.distanceMeters} m` : ''}</AppText></Card>
        </Pressable>
      ))}
    </Screen>
  );
}
