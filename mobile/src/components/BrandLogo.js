import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useAccessibility } from '../context/AccessibilityContext';
import { AppText } from './ui';

export default function BrandLogo({ size = 40, showWordmark = true, subtitle = '', light = false }) {
  const { colors } = useAccessibility();
  const word = light ? '#FFFFFF' : colors.navy;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessible accessibilityRole="image" accessibilityLabel="AccessWay">
      <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        <Rect width="48" height="48" rx="14" fill="#123B67" />
        <Path d="M12 34C15.5 23.5 21 15 24 11C27 15 32.5 23.5 36 34" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M16.5 29.5C20.8 25.5 27.2 25.5 31.5 29.5" stroke="#167D8D" strokeWidth="3.6" strokeLinecap="round" />
        <Circle cx="24" cy="18.5" r="3.2" fill="#167D8D" stroke="#FFFFFF" strokeWidth="1.5" />
      </Svg>
      {showWordmark && (
        <View>
          <AppText variant="title" weight="extrabold" color={word} style={{ lineHeight: 24 }}>
            Access<AppText variant="title" weight="extrabold" color={light ? '#FFFFFF' : colors.teal}>Way</AppText>
          </AppText>
          {!!subtitle && <AppText variant="caption" color={light ? '#BED0E2' : colors.muted}>{subtitle}</AppText>}
        </View>
      )}
    </View>
  );
}
