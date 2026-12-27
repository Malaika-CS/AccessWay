import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccessibility } from './AccessibilityContext';
import { AppText } from '../components/ui';

const ToastContext = createContext(null);
const ICON = { success: ['checkmark-circle', 'ok'], error: ['close-circle', 'blocked'], info: ['information-circle', 'teal'] };

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const insets = useSafeAreaInsets();
  const { colors } = useAccessibility();
  const push = useCallback((tone, message) => {
    clearTimeout(timer.current);
    setToast({ tone, message, id: Date.now() });
    AccessibilityInfo.announceForAccessibility?.(message);
    timer.current = setTimeout(() => setToast(null), tone === 'error' ? 7000 : 4000);
  }, []);
  const api = useMemo(() => ({ success: (m) => push('success', m), error: (m) => push('error', m), info: (m) => push('info', m) }), [push]);
  const [icon, tone] = toast ? ICON[toast.tone] : [];
  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast && (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: insets.bottom + 78 }}>
          <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderColor: colors[tone], borderWidth: 2, borderRadius: 14, padding: 12, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, elevation: 6 }}>
            <Ionicons name={icon} size={22} color={colors[tone]} />
            <AppText variant="small" weight="semibold" style={{ flex: 1 }}>{toast.message}</AppText>
            <Pressable onPress={() => setToast(null)} accessibilityRole="button" accessibilityLabel="Dismiss message" style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={20} color={colors.muted} />
            </Pressable>
          </View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
