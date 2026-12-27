import React, { createContext, useContext, useMemo } from 'react';
import { useAppData } from './AppDataContext';
import { getThemeColors } from '../theme/tokens';

/** Theme + accessibility preferences derived from the persistent demo profile. */
const AccessibilityContext = createContext(null);

export function AccessibilityProvider({ children }) {
  const { profile, preferences, updatePreferences, setMobilityProfile } = useAppData();
  const value = useMemo(() => {
    const scale = preferences.textScale || 1;
    return {
      profile,
      preferences,
      colors: getThemeColors(Boolean(preferences.highContrast)),
      scaleFont: (size) => Math.round(size * scale),
      reducedMotion: Boolean(preferences.reducedMotion),
      updatePreferences,
      setMobilityProfile,
    };
  }, [profile, preferences, updatePreferences, setMobilityProfile]);
  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error('useAccessibility must be used inside AccessibilityProvider');
  return ctx;
}
