import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Alert, AppText, Button, Card, Header, Row, Screen } from '../components/ui';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import { useVoice } from '../hooks/useVoice';
import { goReport } from '../navigation/helpers';
import { buildRouteSteps, findAccessibleRoutes } from '../utils/pathfinder.js';
import { routeOptionsFromProfile } from '../utils/domain.js';

export default function VoiceNavigationScreen({ navigation, route }) {
  const { colors } = useAccessibility();
  const { graph, facilities, issues, profile, preferences, updatePreferences } = useAppData();
  const voice = useVoice();
  const { from = 'node-thc-ent', to, which = 'primary', opts } = route.params || {};
  const [idx, setIdx] = useState(0);
  const started = useRef(false);

  const plan = useMemo(
    () => (to ? findAccessibleRoutes({ startNodeId: from, endNodeId: to, nodes: graph.nodes, edges: graph.edges, facilities, issues, options: opts || routeOptionsFromProfile(profile) }) : null),
    [from, to, opts, graph, facilities, issues, profile]
  );
  const r = plan?.status === 'ok' ? (which === 'alternative' && plan.alternative ? plan.alternative : plan.primary) : null;
  const steps = useMemo(() => (r ? buildRouteSteps(r, { nodes: graph.nodes, facilities }) : []), [r, graph.nodes, facilities]);
  const step = steps[idx];
  const say = (i) => steps[i] && voice.speak(steps[i].text + (steps[i].warnings?.length ? ` Note: ${steps[i].warnings.join('. ')}.` : ''));

  useEffect(() => {
    if (steps.length && !started.current) {
      started.current = true;
      say(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps.length]);

  const go = (i) => { const n = Math.min(steps.length - 1, Math.max(0, i)); setIdx(n); say(n); };
  const nameOf = (id) => graph.nodes.find((n) => n.id === id)?.label || id;

  if (!r) {
    return (
      <Screen>
        <Header title="Voice navigation" onBack={() => navigation.goBack()} />
        <Alert tone="error" title="No route to guide">{plan?.failure?.message || 'Choose a destination in the route planner first.'}</Alert>
        <Button label="Open the route planner" onPress={() => navigation.navigate('Main', { screen: 'Routes' })} />
      </Screen>
    );
  }
  const arrived = idx === steps.length - 1;
  const progress = steps.length > 1 ? idx / (steps.length - 1) : 1;

  return (
    <Screen>
      <Header title="Voice navigation" subtitle={`${nameOf(from)} to ${nameOf(to)}`} onBack={() => { voice.stop(); navigation.goBack(); }} />
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length, now: idx + 1 }} style={{ height: 10, borderRadius: 5, backgroundColor: colors.border, overflow: 'hidden' }}>
        <View style={{ height: 10, width: `${Math.max(4, progress * 100)}%`, backgroundColor: colors.teal }} />
      </View>
      <AppText variant="small" color={colors.muted} testID="voice-progress">Step {idx + 1} of {steps.length} · {r.totalDistanceMeters} m · about {r.estimatedMinutes} min</AppText>

      <Card tone="teal" style={{ paddingVertical: 22 }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <View style={{ height: 52, width: 52, borderRadius: 16, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={arrived ? 'flag' : 'navigate'} size={28} color={colors.onNavy} />
          </View>
          <View style={{ flex: 1, gap: 4 }} accessibilityLiveRegion="polite">
            <AppText variant="h2" testID="voice-step" style={{ fontSize: 24, lineHeight: 31 }}>{step.text}</AppText>
            <AppText variant="small" color={colors.muted}>{step.detail}</AppText>
            {step.warnings?.map((w) => <AppText key={w} variant="small" weight="bold" color={colors.caution}>⚠ {w}</AppText>)}
          </View>
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Previous" icon="chevron-back" variant="secondary" disabled={idx === 0} onPress={() => go(idx - 1)} style={{ flex: 1 }} />
        <Button label={arrived ? 'Arrived' : 'Next step'} icon={arrived ? 'checkmark' : 'chevron-forward'} disabled={arrived} onPress={() => go(idx + 1)} style={{ flex: 1.4 }} />
      </View>
      <Row>
        <Button small variant="secondary" icon="volume-high" label="Repeat" onPress={() => say(idx)} disabled={!voice.enabled} />
        {voice.speaking && <Button small variant="secondary" icon="stop" label="Stop speaking" onPress={voice.stop} />}
        <Button small variant="secondary" icon={preferences.voiceEnabled ? 'volume-mute' : 'volume-high'} label={preferences.voiceEnabled ? 'Mute voice' : 'Turn voice on'} onPress={() => { voice.stop(); updatePreferences({ voiceEnabled: !preferences.voiceEnabled }); }} />
      </Row>
      {!voice.enabled && <Alert tone="info">Voice is off. Directions are shown on screen only.</Alert>}
      {arrived && <Alert tone="success" title="You have arrived">{`You made it to ${nameOf(to)}. Found a barrier on the way?`}</Alert>}
      <Row>
        <Button small variant="secondary" icon="megaphone" label="Report a problem here" onPress={() => goReport(navigation, { tab: 'report', buildingId: graph.nodes.find((n) => n.id === to)?.buildingId })} />
        <Button small variant="secondary" icon="close" label="End navigation" onPress={() => { voice.stop(); navigation.goBack(); }} />
      </Row>
      <Card><AppText variant="caption" weight="bold" color={colors.muted}>Last spoken (also shown as text)</AppText><AppText variant="small" testID="voice-last">{voice.lastSpoken || 'Nothing spoken yet.'}</AppText></Card>
    </Screen>
  );
}
