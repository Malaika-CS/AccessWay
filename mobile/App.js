import React from 'react';
import { View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { AppDataProvider, useAppData } from './src/context/AppDataContext';
import { AccessibilityProvider, useAccessibility } from './src/context/AccessibilityContext';
import { ToastProvider } from './src/context/ToastContext';
import RootNavigator from './src/navigation/RootNavigator';
import BrandLogo from './src/components/BrandLogo';
import { Alert, AppText, Button, Loading } from './src/components/ui';

function Gate({ fontsReady }) {
  const { phase, loadError, reload, clearDamagedData } = useAppData();
  const { colors, preferences } = useAccessibility();

  if (phase === 'error') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: 24, justifyContent: 'center', gap: 14 }}>
        <BrandLogo />
        <Alert tone="error" title="AccessWay could not load your saved data">{`${loadError} Your saved demo data may be damaged. Try again, or clear the local demo data and start fresh.`}</Alert>
        <Button label="Try again" onPress={reload} />
        <Button label="Clear local demo data" variant="secondary" onPress={clearDamagedData} />
      </View>
    );
  }
  if (phase !== 'ready' || !fontsReady) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <BrandLogo size={56} />
        <Loading label="Loading AccessWay…" />
      </View>
    );
  }
  const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.surface, text: colors.ink, border: colors.border, primary: colors.navy } };
  return (
    <>
      <StatusBar style={preferences.highContrast ? 'light' : 'dark'} />
      <NavigationContainer theme={theme}>
        <RootNavigator />
      </NavigationContainer>
    </>
  );
}

export default function App() {
  const [loaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  return (
    <SafeAreaProvider>
      <AppDataProvider>
        <AccessibilityProvider>
          <ToastProvider>
            <Gate fontsReady={loaded || !!fontError} />
          </ToastProvider>
        </AccessibilityProvider>
      </AppDataProvider>
    </SafeAreaProvider>
  );
}
