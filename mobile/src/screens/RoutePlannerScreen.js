import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CampusMap, { MapLegend } from '../components/CampusMap';
import { Alert, AppText, Button, Card, Chip, ChipRow, EmptyState, Header, Row, Screen, Segmented, SectionTitle, SelectField, Tag, ToggleRow } from '../components/ui';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import { useVoice } from '../hooks/useVoice';
import { goReport } from '../navigation/helpers';
import { buildRouteSteps, findAccessibleRoutes, routeSummarySpeech } from '../utils/pathfinder.js';
import { SLOPE_CHOICES, getRouteLocations, routeOptionsFromProfile } from '../utils/domain.js';

const KIND_ICON = { start: 'navigate', walk: 'walk', ramp: 'trending-up', elevator: 'swap-vertical', arrive: 'flag' };

export default function RoutePlannerScreen({ navigation, route: navRoute }) {
  const { colors } = useAccessibility();
  const { buildings, graph, facilities, issues, profile, addRecentRoute } = useAppData();
  const toast = useToast();
  const voice = useVoice();
  const locations = useMemo(() => getRouteLocations(graph.nodes, buildings), [graph.nodes, buildings]);
  const options = useMemo(() => locations.map((l) => ({ value: l.nodeId, label: l.label, group: l.group })), [locations]);
  const p = navRoute?.params || {};
  const [from, setFrom] = useState('node-thc-ent');
  const [to, setTo] = useState('');
  const [opts, setOpts] = useState(() => routeOptionsFromProfile(profile));
  const [which, setWhich] = useState('primary');

  useEffect(() => {
    if (p.from) setFrom(p.from);
    if (p.to) setTo(p.to);
    setWhich('primary');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.ts]);
  useEffect(() => { setWhich('primary'); voice.stop(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [from, to, opts]);

  const plan = useMemo(() => (to ? findAccessibleRoutes({ startNodeId: from, endNodeId: to, nodes: graph.nodes, edges: graph.edges, facilities, issues, options: opts }) : null), [from, to, opts, graph, facilities, issues]);
  const selectedRoute = plan?.status === 'ok' ? (which === 'alternative' && plan.alternative ? plan.alternative : plan.primary) : null;
  const steps = useMemo(() => (selectedRoute ? buildRouteSteps(selectedRoute, { nodes: graph.nodes, facilities }) : []), [selectedRoute, graph.nodes, facilities]);
  const label = (id) => locations.find((l) => l.nodeId === id)?.label || id;
  const f = plan?.failure;
  const remember = () => selectedRoute && addRecentRoute({ fromId: from, toId: to, fromLabel: label(from), toLabel: label(to), distanceMeters: selectedRoute.totalDistanceMeters, minutes: selectedRoute.estimatedMinutes });
  const slopeOptions = [...SLOPE_CHOICES, ...(SLOPE_CHOICES.some((c) => c.value === opts.maxAllowedSlope) ? [] : [{ value: opts.maxAllowedSlope, label: `${opts.maxAllowedSlope}% (custom)` }])];

  return (
    <Screen>
      <Header title="Route planner" subtitle="Step-free routes that avoid steep slopes and anything blocked." />
      <Card>
        <SelectField testID="route-from" label="Start" value={from} onChange={setFrom} options={options} />
        <Button small variant="secondary" icon="swap-vertical" label="Swap start and destination" disabled={!to} onPress={() => { setFrom(to); setTo(from); }} />
        <SelectField testID="route-to" label="Destination" value={to} onChange={setTo} options={options} placeholder="Choose a destination" />
      </Card>

      <Card>
        <AppText variant="label" weight="bold">Steepest slope allowed</AppText>
        <ChipRow>{slopeOptions.map((c) => <Chip key={c.value} label={c.label} selected={opts.maxAllowedSlope === c.value} onPress={() => setOpts((o) => ({ ...o, maxAllowedSlope: c.value, avoidSteepSlopes: true }))} />)}</ChipRow>
        <ToggleRow label="Avoid stairs" description="Only use step-free connections." value={opts.avoidStairs} onValueChange={(v) => setOpts((o) => ({ ...o, avoidStairs: v }))} />
        <ToggleRow label="Prefer indoor links" value={opts.preferIndoor} onValueChange={(v) => setOpts((o) => ({ ...o, preferIndoor: v }))} />
      </Card>

      {!plan && <EmptyState icon="navigate" title="Choose a destination">Pick where you are going and the route appears here, with directions you can listen to.</EmptyState>}

      {plan && f && (
        <Alert
          tone={f.code === 'same_location' || f.code === 'invalid' ? 'info' : 'error'}
          title={f.code === 'same_location' || f.code === 'invalid' ? 'Check your start and destination' : 'No route with your current settings'}
          actions={<>
            {f.code === 'slope' && <Button small label={`Allow up to ${f.requiredSlopePercent}% for this trip`} onPress={() => setOpts((o) => ({ ...o, maxAllowedSlope: f.requiredSlopePercent }))} />}
            {f.code === 'stairs' && <Button small variant="secondary" label="Allow stairs for this trip" onPress={() => setOpts((o) => ({ ...o, avoidStairs: false, avoidSteepSlopes: false }))} />}
            {f.alternativeDestinations?.slice(0, 3).map((a) => <Button key={a.nodeId} small label={`Go to ${a.label} (${a.distanceMeters} m)`} onPress={() => setTo(a.nodeId)} />)}
            {f.code !== 'same_location' && f.code !== 'invalid' && <Button small variant="secondary" label="Report a problem" onPress={() => goReport(navigation, { tab: 'report', buildingId: graph.nodes.find((n) => n.id === to)?.buildingId })} />}
          </>}
        >
          <AppText variant="small">{f.message}</AppText>
          {!!f.suggestion && <AppText variant="small">{f.suggestion}</AppText>}
        </Alert>
      )}

      {selectedRoute && (
        <>
          <Card testID="route-result">
            <AppText variant="title">{label(from)} to {label(to)}</AppText>
            {plan.alternative && <Segmented value={which} onChange={setWhich} options={[{ value: 'primary', label: 'Recommended' }, { value: 'alternative', label: 'Alternative' }]} />}
            <Row>
              <Tag label={`${selectedRoute.totalDistanceMeters} m`} />
              <Tag label={`about ${selectedRoute.estimatedMinutes} min`} />
              <Tag label={`steepest ${selectedRoute.maxSlope}%`} />
              <Tag label={selectedRoute.stepFree ? 'Step-free' : 'Uses stairs'} ok={selectedRoute.stepFree} />
            </Row>
            {plan.avoidedOutages.length > 0 && which === 'primary' && <Alert tone="warning" title="Routed around an outage">{plan.avoidedOutages.map((o) => `${o.name} is out of service`).join('. ')}. This route avoids it.</Alert>}
            {plan.cautions.length > 0 && <Alert tone="warning" title="Use caution on this route">{plan.cautions.map((c) => c.name).join(', ')}: flagged for caution.</Alert>}
            <Button label="Start voice navigation" icon="volume-high" onPress={() => { remember(); navigation.navigate('VoiceNavigation', { from, to, which, opts }); }} />
            <Row>
              <Button small variant="secondary" icon="volume-medium" label="Read route aloud" disabled={!voice.enabled} onPress={() => { remember(); voice.speak(`${routeSummarySpeech(selectedRoute, label(from), label(to))} ${steps.map((s) => s.text).join(' ')}`); }} />
              {voice.speaking && <Button small variant="secondary" label="Stop speaking" onPress={voice.stop} />}
              <Button small variant="secondary" icon="star-outline" label="Save route" onPress={() => { remember(); toast.success('Route saved to recent routes.'); }} />
            </Row>
            {!voice.enabled && <AppText variant="caption" color={colors.muted}>Voice guidance is off. Turn it on in Profile and settings to hear directions.</AppText>}
          </Card>

          <SectionTitle>Directions</SectionTitle>
          {steps.map((s) => (
            <Card key={s.id}>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ height: 36, width: 36, borderRadius: 10, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={KIND_ICON[s.kind] || 'walk'} size={18} color={colors.onNavy} /></View>
                <View style={{ flex: 1 }}>
                  <AppText variant="label" weight="bold">{s.text}</AppText>
                  <AppText variant="small" color={colors.muted}>{s.detail}</AppText>
                  {s.warnings?.map((w) => <AppText key={w} variant="small" weight="bold" color={colors.caution}>⚠ {w}</AppText>)}
                </View>
              </View>
            </Card>
          ))}
        </>
      )}

      <SectionTitle>Route map</SectionTitle>
      <CampusMap buildings={buildings} nodes={graph.nodes} edges={graph.edges} facilities={facilities} route={selectedRoute} alternative={selectedRoute && plan.alternative && which === 'primary' ? plan.alternative : null} startNodeId={from} endNodeId={to || null} layers={{ paths: true, ramp: true, elevator: true, washroom: false, labels: true }} />
      <Card><MapLegend /></Card>
    </Screen>
  );
}
