import React, { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import BrandLogo from '../components/BrandLogo';
import { AppText, Button, Card } from '../components/ui';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';

const SLIDES = [
  { icon: 'navigate', title: 'Step-free routes, planned for you', text: 'AccessWay avoids stairs and steep ramps, using the slope limit you choose. You always get a clear reason if there is no route.' },
  { icon: 'shield-checkmark', title: 'Know it is open before you go', text: 'Every ramp, elevator and washroom shows Operational, Caution or Out of Service with an icon and a label, so routes avoid outages.' },
  { icon: 'volume-high', title: 'Voice guidance and live reports', text: 'Hear each step as you walk. See a barrier? Report it in under a minute and it updates routes for everyone.' },
];

export default function WelcomeScreen({ navigation }) {
  const { colors } = useAccessibility();
  const { meta } = useAppData();
  const [i, setI] = useState(0);
  const s = SLIDES[i];
  const last = i === SLIDES.length - 1;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: 20, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <BrandLogo subtitle="Accessible campus navigation" />
        {!last && <Button small variant="secondary" label="Skip" onPress={() => navigation.navigate('Login')} accessibilityHint="Skip the introduction" />}
      </View>

      <View style={{ gap: 18 }} accessibilityLiveRegion="polite">
        <View style={{ height: 96, width: 96, borderRadius: 28, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={s.icon} size={48} color={colors.onNavy} />
        </View>
        <AppText variant="h1" style={{ fontSize: 32, lineHeight: 38 }}>{s.title}</AppText>
        <AppText variant="body" color={colors.muted}>{s.text}</AppText>
        <View style={{ flexDirection: 'row', gap: 8 }} accessibilityLabel={`Step ${i + 1} of ${SLIDES.length}`} accessible>
          {SLIDES.map((_, k) => <View key={k} style={{ height: 8, width: k === i ? 28 : 8, borderRadius: 4, backgroundColor: k === i ? colors.teal : colors.field }} />)}
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {i > 0 && <Button label="Back" variant="secondary" onPress={() => setI(i - 1)} style={{ flex: 1 }} />}
          <Button label={last ? 'Get started' : 'Next'} icon={last ? 'log-in' : 'arrow-forward'} onPress={() => (last ? navigation.navigate('Login') : setI(i + 1))} style={{ flex: 2 }} />
        </View>
        <AppText variant="caption" color={colors.muted} style={{ textAlign: 'center' }}>{meta?.disclaimer}</AppText>
      </View>
    </SafeAreaView>
  );
}
