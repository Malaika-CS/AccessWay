import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Alert, AppText, Button, Card, Chip, ChipRow, ConfirmModal, Field, Header, Row, Screen, SectionTitle, ToggleRow } from '../components/ui';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import { useVoice } from '../hooks/useVoice';
import { DEMO_ACCOUNTS } from '../utils/demoStore.js';
import { MOBILITY_PROFILES, SLOPE_CHOICES, resolvePlace } from '../utils/domain.js';

const FAQ = [
  ['How does AccessWay choose a route?', 'It finds the shortest path that avoids stairs, slopes steeper than your limit (6% by default) and any ramp or elevator that is out of service or has an open high-severity report. A second route is offered when one exists.'],
  ['Why does it say there is no route?', 'A required facility is blocked, every path has a slope above your limit, or the place is only reachable by stairs. The message names the cause and offers a choice, such as allowing a steeper ramp for one trip.'],
  ['How do I use voice navigation?', 'Plan a route, then tap Start voice navigation. Each step is spoken and shown as text. Change the speed or turn it off here.'],
  ['Where is my data stored?', 'In Demo Mode everything stays on this device. Nothing is sent anywhere. Reset demo data restores the original sample campus.'],
];

function Faq({ q, a }) {
  const { colors } = useAccessibility();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <AppText variant="label" style={{ flex: 1 }}>{q}</AppText><Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.teal} />
      </Pressable>
      {open && <AppText variant="small" color={colors.muted} style={{ paddingBottom: 12 }}>{a}</AppText>}
    </View>
  );
}

export default function ProfileScreen() {
  const { colors } = useAccessibility();
  const { profile, preferences, session, buildings, classrooms, meta, mode, updatePreferences, setMobilityProfile, updateProfile, toggleSavedPlace, resetDemo, signOut } = useAppData();
  const toast = useToast();
  const voice = useVoice();
  const [name, setName] = useState(profile.displayName);
  const [nameErr, setNameErr] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const saved = profile.savedPlaceIds.map((id) => resolvePlace(id, buildings, classrooms)).filter(Boolean);
  const demo = DEMO_ACCOUNTS[0];
  const pref = (patch, msg) => updatePreferences(patch).then((r) => { if (!r.ok) toast.error(r.error); else if (msg) toast.success(msg); });
  const scale = preferences.textScale || 1;
  const setScale = (n) => pref({ textScale: Math.min(1.6, Math.max(1, Number(n.toFixed(1)))) });

  return (
    <Screen>
      <Header title="Profile and settings" subtitle={session.email} />

      <SectionTitle>Profile</SectionTitle>
      <Card>
        <Field testID="profile-name" label="Display name" value={name} onChangeText={setName} error={nameErr} autoCapitalize="words" />
        <Button small variant="secondary" label="Save name" onPress={async () => { if (name.trim().length < 2) return setNameErr('Enter at least 2 characters.'); setNameErr(''); const r = await updateProfile({ displayName: name.trim() }); r.ok ? toast.success('Profile name saved.') : toast.error(r.error); }} />
        <AppText variant="label" weight="bold">Routing profile</AppText>
        {MOBILITY_PROFILES.map((m) => {
          const sel = profile.mobilityProfile === m.value;
          return (
            <Pressable key={m.value} onPress={() => { setMobilityProfile(m.value); updatePreferences({ avoidStairs: m.routing.avoidStairs, preferIndoor: m.routing.preferIndoor }); toast.success(`Profile set to ${m.label}.`); }} accessibilityRole="radio" accessibilityState={{ selected: sel, checked: sel }} aria-checked={sel} accessibilityLabel={`${m.label}. ${m.description}`} style={{ minHeight: 56, padding: 12, borderRadius: 14, borderWidth: sel ? 2.5 : 1.5, borderColor: sel ? colors.teal : colors.border, backgroundColor: sel ? colors.tealSoft : colors.surface, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Ionicons name={sel ? 'radio-button-on' : 'radio-button-off'} size={22} color={sel ? colors.teal : colors.muted} />
              <View style={{ flex: 1 }}><AppText variant="label" weight="bold">{m.label}</AppText><AppText variant="caption" color={colors.muted}>{m.description}</AppText></View>
            </Pressable>
          );
        })}
      </Card>

      <SectionTitle>Display</SectionTitle>
      <Card>
        <ToggleRow testID="toggle-contrast" label="High contrast" description="Black background, white text, yellow accents." value={!!preferences.highContrast} onValueChange={(v) => pref({ highContrast: v })} />
        <ToggleRow testID="toggle-motion" label="Reduce motion" description="Turns off screen transition animations." value={!!preferences.reducedMotion} onValueChange={(v) => pref({ reducedMotion: v })} />
        <AppText variant="label">Text size: {Math.round(scale * 100)}%</AppText>
        <Row>
          <Button small variant="secondary" icon="remove" label="Smaller" disabled={scale <= 1} onPress={() => setScale(scale - 0.1)} accessibilityLabel="Decrease text size" />
          <Button small variant="secondary" icon="add" label="Larger" disabled={scale >= 1.6} onPress={() => setScale(scale + 0.1)} accessibilityLabel="Increase text size" />
          <Button small variant="secondary" label="Reset" disabled={scale === 1} onPress={() => setScale(1)} />
        </Row>
      </Card>

      <SectionTitle>Voice guidance</SectionTitle>
      <Card>
        <ToggleRow testID="toggle-voice" label="Speak directions" description="Reads route steps aloud during voice navigation." value={!!preferences.voiceEnabled} onValueChange={(v) => pref({ voiceEnabled: v })} />
        <AppText variant="label">Speech speed</AppText>
        <ChipRow>{[[0.75, 'Slow'], [1, 'Normal'], [1.25, 'Fast'], [1.5, 'Very fast']].map(([v, l]) => <Chip key={v} label={l} selected={preferences.speechRate === v} onPress={() => pref({ speechRate: v })} />)}</ChipRow>
        <Button small variant="secondary" icon="volume-high" label="Play test sentence" disabled={!voice.enabled} onPress={() => voice.speak('Voice guidance is working. In fifty meters, follow the covered ramp to the library.')} />
      </Card>

      <SectionTitle>Route defaults</SectionTitle>
      <Card>
        <AppText variant="label">Default steepest slope</AppText>
        <ChipRow>{SLOPE_CHOICES.map((c) => <Chip key={c.value} label={c.label} selected={preferences.maxSlopePercent === c.value} onPress={() => pref({ maxSlopePercent: c.value, avoidSteepSlopes: true }, 'Default slope limit saved.')} />)}</ChipRow>
        <AppText variant="caption" color={colors.muted}>6% is the default. Higher limits allow steeper ramps such as Hawthorne Courtyard (7.8%).</AppText>
        <ToggleRow label="Avoid stairs" value={!!preferences.avoidStairs} onValueChange={(v) => pref({ avoidStairs: v })} />
        <ToggleRow label="Prefer indoor links" value={!!preferences.preferIndoor} onValueChange={(v) => pref({ preferIndoor: v })} />
      </Card>

      <SectionTitle>Saved places</SectionTitle>
      {saved.length === 0 ? <AppText variant="small" color={colors.muted}>Nothing saved yet.</AppText> : saved.map((p) => (
        <Card key={p.id}><AppText variant="label" weight="bold">{p.name}</AppText><AppText variant="caption" color={colors.muted}>{p.sub}</AppText><Button small variant="secondary" icon="trash" label="Remove" accessibilityLabel={`Remove ${p.name}`} onPress={() => { toggleSavedPlace(p.id); toast.info(`${p.name} removed.`); }} /></Card>
      ))}

      <SectionTitle>Data and account</SectionTitle>
      <Card>
        <AppText variant="small">Mode: <AppText variant="small" weight="bold">{mode === 'demo' ? 'Demo Mode (saved on this device)' : 'Firebase'}</AppText></AppText>
        <AppText variant="small" color={colors.muted}>Dataset: {meta.lastSyncedLabel}</AppText>
        <Row>
          <Button small variant="secondary" icon="refresh" label="Reset demo data" onPress={() => setConfirmReset(true)} />
          <Button small variant="secondary" icon="log-out" label="Sign out" onPress={signOut} />
        </Row>
      </Card>

      <SectionTitle>Help</SectionTitle>
      <Card>{FAQ.map(([q, a]) => <Faq key={q} q={q} a={a} />)}</Card>
      <Card><AppText variant="label" weight="bold">About the data</AppText><AppText variant="small">{meta.disclaimer}</AppText><AppText variant="caption" color={colors.muted}>Demo login: {demo.email} / {demo.password}</AppText></Card>

      <ConfirmModal visible={confirmReset} title="Reset all demo data?" tone="danger" confirmLabel="Reset demo data" message="This restores the original reports, facility statuses, saved places, recent routes and settings. You will stay signed in." onCancel={() => setConfirmReset(false)}
        onConfirm={async () => { setConfirmReset(false); const r = await resetDemo(); r.ok ? toast.success('Demo data restored to the original AccessWay University sample.') : toast.error(r.error); }} />
    </Screen>
  );
}
