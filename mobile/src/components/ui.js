import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAccessibility } from '../context/AccessibilityContext';
import { FONTS, MIN_TOUCH_TARGET, RADII } from '../theme/tokens';

const SIZES = { caption: 12, small: 13.5, body: 15.5, label: 14.5, title: 19, h2: 22, h1: 28 };

export function AppText({ variant = 'body', weight, color, style, children, ...rest }) {
  const { colors, scaleFont } = useAccessibility();
  const w = weight || (variant === 'h1' || variant === 'h2' ? 'extrabold' : variant === 'title' ? 'bold' : variant === 'label' ? 'semibold' : 'regular');
  const size = SIZES[variant] || SIZES.body;
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      {...rest}
      accessibilityRole={rest.accessibilityRole || (variant === 'h1' || variant === 'h2' ? 'header' : undefined)}
      style={[{ fontFamily: FONTS[w], fontSize: scaleFont(size), lineHeight: Math.round(scaleFont(size) * 1.4), color: color || (variant === 'h1' || variant === 'h2' ? colors.navy : colors.ink) }, style]}
    >
      {children}
    </Text>
  );
}

export function Screen({ children, scroll = true, edges = ['top'], contentStyle }) {
  const { colors } = useAccessibility();
  const Body = scroll ? ScrollView : View;
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Body style={{ flex: 1 }} contentContainerStyle={scroll ? [{ padding: 16, paddingBottom: 32, gap: 14 }, contentStyle] : undefined} keyboardShouldPersistTaps="handled">
        {children}
      </Body>
    </SafeAreaView>
  );
}

export function Header({ title, subtitle, onBack, right }) {
  const { colors } = useAccessibility();
  return (
    <View style={{ gap: 6 }}>
      {onBack && (
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Go back" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: MIN_TOUCH_TARGET, alignSelf: 'flex-start' }}>
          <Ionicons name="arrow-back" size={22} color={colors.navy} />
          <AppText variant="label" color={colors.navy}>Back</AppText>
        </Pressable>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <AppText variant="h1">{title}</AppText>
          {!!subtitle && <AppText variant="small" color={colors.muted} style={{ marginTop: 2 }}>{subtitle}</AppText>}
        </View>
        {right}
      </View>
    </View>
  );
}

export function Card({ children, style, tone, testID }) {
  const { colors } = useAccessibility();
  return <View testID={testID} style={[{ backgroundColor: colors.surface, borderRadius: RADII.xl, borderWidth: 1, borderColor: tone ? colors[tone] : colors.border, padding: 16, gap: 10 }, style]}>{children}</View>;
}

export function Button({ label, onPress, variant = 'primary', icon, disabled, small, style, accessibilityHint, accessibilityLabel, testID }) {
  const { colors } = useAccessibility();
  const V = {
    primary: { bg: colors.navy, fg: colors.onNavy, border: colors.navy },
    teal: { bg: colors.teal, fg: colors.onTeal, border: colors.teal },
    secondary: { bg: colors.surface, fg: colors.navy, border: colors.field },
    danger: { bg: colors.blocked, fg: colors.onBlocked, border: colors.blocked },
  }[variant];
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      aria-disabled={!!disabled}
      style={({ pressed }) => [{ minHeight: small ? 44 : MIN_TOUCH_TARGET, paddingHorizontal: small ? 12 : 18, borderRadius: RADII.md, backgroundColor: V.bg, borderWidth: 1.5, borderColor: V.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }, style]}
    >
      {icon && <Ionicons name={icon} size={small ? 16 : 18} color={V.fg} />}
      <AppText variant={small ? 'small' : 'label'} weight="bold" color={V.fg}>{label}</AppText>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, accessibilityLabel }) {
  const { colors } = useAccessibility();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ selected: !!selected }}
      aria-selected={!!selected}
      style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: RADII.full, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: selected ? colors.navy : colors.field, backgroundColor: selected ? colors.navy : colors.surface }}
    >
      {selected && <Ionicons name="checkmark" size={16} color={colors.onNavy} />}
      <AppText variant="small" weight="semibold" color={selected ? colors.onNavy : colors.ink}>{label}</AppText>
    </Pressable>
  );
}

export function ChipRow({ children }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

export function Tag({ label, ok }) {
  const { colors } = useAccessibility();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border }}>
      {ok !== undefined && <Ionicons name={ok ? 'checkmark' : 'close'} size={12} color={ok ? colors.ok : colors.caution} accessibilityLabel={ok ? 'Yes' : 'No'} />}
      <AppText variant="caption" weight="medium">{label}</AppText>
    </View>
  );
}

const TONES = { info: ['information-circle', 'teal', 'tealSoft'], success: ['checkmark-circle', 'ok', 'okBg'], warning: ['warning', 'caution', 'cautionBg'], error: ['close-circle', 'blocked', 'blockedBg'] };
export function Alert({ tone = 'info', title, children, actions }) {
  const { colors } = useAccessibility();
  const [icon, fg, bg] = TONES[tone];
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'} style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: RADII.md, borderWidth: 1.5, borderColor: colors[fg], backgroundColor: colors[bg] }}>
      <Ionicons name={icon} size={22} color={colors[fg]} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 4 }}>
        {!!title && <AppText variant="label" weight="bold">{title}</AppText>}
        {typeof children === 'string' ? <AppText variant="small">{children}</AppText> : children}
        {actions && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>{actions}</View>}
      </View>
    </View>
  );
}

export function EmptyState({ icon = 'information-circle', title, children, action }) {
  const { colors } = useAccessibility();
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
      <View style={{ height: 52, width: 52, borderRadius: 16, backgroundColor: colors.tealSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={26} color={colors.tealDark} />
      </View>
      <AppText variant="title" style={{ textAlign: 'center' }}>{title}</AppText>
      {!!children && <AppText variant="small" color={colors.muted} style={{ textAlign: 'center' }}>{children}</AppText>}
      {action}
    </Card>
  );
}

export function Loading({ label = 'Loading…' }) {
  const { colors } = useAccessibility();
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 }}>
      <ActivityIndicator color={colors.teal} />
      <AppText variant="small" color={colors.muted}>{label}</AppText>
    </View>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
      <AppText variant="title">{children}</AppText>
      {action}
    </View>
  );
}

export function Field({ label, value, onChangeText, error, hint, placeholder, secureTextEntry, multiline, keyboardType, autoCapitalize = 'none', maxLength, testID, right }) {
  const { colors, scaleFont } = useAccessibility();
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label">{label}</AppText>
      <View>
        <TextInput
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          secureTextEntry={secureTextEntry}
          multiline={multiline}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          maxLength={maxLength}
          accessibilityLabel={label}
          accessibilityHint={error || hint}
          style={{ minHeight: multiline ? 110 : MIN_TOUCH_TARGET, textAlignVertical: multiline ? 'top' : 'center', paddingHorizontal: 12, paddingVertical: 10, paddingRight: right ? 52 : 12, borderRadius: RADII.md, borderWidth: error ? 2.5 : 1.5, borderColor: error ? colors.blocked : colors.field, backgroundColor: colors.surface, color: colors.ink, fontFamily: FONTS.regular, fontSize: scaleFont(15.5) }}
        />
        {right && <View style={{ position: 'absolute', right: 2, top: 0, bottom: 0, justifyContent: 'center' }}>{right}</View>}
      </View>
      {error ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
          <Ionicons name="close-circle" size={14} color={colors.blocked} />
          <AppText variant="caption" weight="bold" color={colors.blocked}>{error}</AppText>
        </View>
      ) : !!hint ? <AppText variant="caption" color={colors.muted}>{hint}</AppText> : null}
    </View>
  );
}

/** Mobile replacement for <select>: opens a searchable list in a modal. */
export function SelectField({ label, value, options, onChange, placeholder = 'Choose…', error, hint, testID }) {
  const { colors } = useAccessibility();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const groups = [...new Set(options.map((o) => o.group || ''))];
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        testID={testID}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current ? current.label : 'not chosen'}`}
        accessibilityHint="Opens a list of choices"
        style={{ minHeight: MIN_TOUCH_TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 12, borderRadius: RADII.md, borderWidth: error ? 2.5 : 1.5, borderColor: error ? colors.blocked : colors.field, backgroundColor: colors.surface }}
      >
        <AppText variant="body" color={current ? colors.ink : colors.muted} style={{ flex: 1 }} numberOfLines={1}>{current ? current.label : placeholder}</AppText>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      {error ? <AppText variant="caption" weight="bold" color={colors.blocked}>{error}</AppText> : !!hint ? <AppText variant="caption" color={colors.muted}>{hint}</AppText> : null}
      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' }}>
          <SafeAreaView edges={['bottom']} style={{ maxHeight: '80%', backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}>
            <View style={{ padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <AppText variant="title">{label}</AppText>
              <Pressable onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Close choices" style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="close" size={26} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}>
              {groups.map((g) => (
                <View key={g || 'none'}>
                  {!!g && <AppText variant="caption" weight="bold" color={colors.muted} style={{ marginTop: 10, marginBottom: 2 }}>{g}</AppText>}
                  {options.filter((o) => (o.group || '') === g).map((o) => {
                    const sel = o.value === value;
                    return (
                      <Pressable key={String(o.value)} onPress={() => { onChange(o.value); setOpen(false); }} accessibilityRole="button" accessibilityState={{ selected: sel }} aria-selected={sel} accessibilityLabel={o.label} style={{ minHeight: MIN_TOUCH_TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }}>
                        <AppText variant="body" weight={sel ? 'bold' : 'regular'} style={{ flex: 1 }}>{o.label}</AppText>
                        {sel && <Ionicons name="checkmark-circle" size={22} color={colors.teal} />}
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

export function ToggleRow({ label, description, value, onValueChange, testID }) {
  const { colors } = useAccessibility();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: MIN_TOUCH_TARGET, paddingVertical: 6 }}>
      <View style={{ flex: 1 }}>
        <AppText variant="label">{label}</AppText>
        {!!description && <AppText variant="caption" color={colors.muted}>{description}</AppText>}
      </View>
      <Switch testID={testID} value={value} onValueChange={onValueChange} accessibilityLabel={label} accessibilityRole="switch" accessibilityState={{ checked: value }} trackColor={{ false: colors.border, true: colors.teal }} thumbColor={value ? colors.onTeal : '#FFFFFF'} />
    </View>
  );
}

export function Segmented({ options, value, onChange }) {
  const { colors } = useAccessibility();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', padding: 4, gap: 4, borderRadius: RADII.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityState={{ selected: sel }} aria-selected={sel} accessibilityLabel={o.label} style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: sel ? colors.navy : 'transparent', paddingHorizontal: 4 }}>
            <AppText variant="small" weight="bold" color={sel ? colors.onNavy : colors.ink} style={{ textAlign: 'center' }}>{o.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ConfirmModal({ visible, title, message, confirmLabel = 'Confirm', tone = 'primary', onConfirm, onCancel }) {
  const { colors } = useAccessibility();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 }}>
        <View accessibilityViewIsModal style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 20, gap: 10, borderWidth: 1, borderColor: colors.border }}>
          <AppText variant="title">{title}</AppText>
          <AppText variant="small" color={colors.muted}>{message}</AppText>
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', marginTop: 8, flexWrap: 'wrap' }}>
            <Button label="Cancel" variant="secondary" onPress={onCancel} />
            <Button label={confirmLabel} variant={tone === 'danger' ? 'danger' : 'primary'} onPress={onConfirm} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function Row({ children, style }) {
  return <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }, style]}>{children}</View>;
}
