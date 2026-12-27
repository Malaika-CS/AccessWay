import { createContext, useContext, useEffect } from 'react';
import { useAppData } from './AppDataContext.jsx';

/**
 * Applies the saved accessibility preferences to the document
 * (high contrast, text scale, reduced motion) and exposes setters.
 * Preferences live in the persistent demo profile owned by AppDataContext.
 */
const AccessibilityContext = createContext(null);

export function AccessibilityProvider({ children }) {
  const { profile, preferences, updatePreferences, setMobilityProfile } = useAppData();

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-contrast', preferences.highContrast ? 'high' : 'standard');
    html.setAttribute('data-reduced-motion', preferences.reducedMotion ? 'true' : 'false');
    html.style.setProperty('--aw-font-scale', String(preferences.textScale || 1));
  }, [preferences.highContrast, preferences.reducedMotion, preferences.textScale]);

  return (
    <AccessibilityContext.Provider value={{ profile, preferences, updatePreferences, setMobilityProfile }}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error('useAccessibility must be used inside AccessibilityProvider');
  return ctx;
}
