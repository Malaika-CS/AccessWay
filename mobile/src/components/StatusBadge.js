import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAccessibility } from '../context/AccessibilityContext';
import { AppText } from './ui';
import { STATUS_LABELS } from '../utils/domain.js';

/** Status is always icon + text label, never color alone. */
const MAP = {
  operational: { icon: 'checkmark-circle', fg: 'ok', bg: 'okBg' },
  caution: { icon: 'warning', fg: 'caution', bg: 'cautionBg' },
  out_of_service: { icon: 'close-circle', fg: 'blocked', bg: 'blockedBg' },
  open: { icon: 'close-circle', fg: 'blocked', bg: 'blockedBg' },
  in_review: { icon: 'time', fg: 'caution', bg: 'cautionBg' },
  resolved: { icon: 'checkmark-circle', fg: 'ok', bg: 'okBg' },
};
const SEV = {
  high: { icon: 'close-circle', fg: 'blocked', bg: 'blockedBg', label: 'High severity' },
  medium: { icon: 'warning', fg: 'caution', bg: 'cautionBg', label: 'Medium severity' },
  low: { icon: 'checkmark-circle', fg: 'ok', bg: 'okBg', label: 'Low severity' },
};

function Pill({ icon, fg, bg, label }) {
  const { colors } = useAccessibility();
  return (
    <View accessible accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: colors[fg], backgroundColor: colors[bg], alignSelf: 'flex-start' }}>
      <Ionicons name={icon} size={14} color={colors[fg]} />
      <AppText variant="caption" weight="bold" color={colors[fg]}>{label}</AppText>
    </View>
  );
}

export default function StatusBadge({ status, label }) {
  const m = MAP[status] || MAP.operational;
  return <Pill {...m} label={label || STATUS_LABELS[status]} />;
}
export function SeverityBadge({ severity }) {
  const m = SEV[severity] || SEV.low;
  return <Pill {...m} />;
}
