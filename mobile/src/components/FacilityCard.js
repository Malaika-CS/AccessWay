import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAccessibility } from '../context/AccessibilityContext';
import StatusBadge from './StatusBadge';
import { AppText, Button, Card, Chip, Row, Tag } from './ui';
import { FACILITY_STATUSES, FACILITY_TYPE_LABELS, STATUS_LABELS, facilitySpecs } from '../utils/domain.js';

const ICON = { ramp: 'trending-up', elevator: 'swap-vertical', washroom: 'water' };

export default function FacilityCard({ facility: f, building, distance, onShowMap, onRoute, onReport, onStatusChange, compact }) {
  const { colors } = useAccessibility();
  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <View style={{ height: 46, width: 46, borderRadius: 14, backgroundColor: colors.tealSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={ICON[f.type]} size={24} color={colors.tealDark} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="label" weight="bold">{f.name}</AppText>
          <AppText variant="small" color={colors.muted}>{building?.name} · {f.floor}</AppText>
        </View>
      </View>
      <Row>
        <StatusBadge status={f.status} />
        <Tag label={FACILITY_TYPE_LABELS[f.type]} />
        {f.statusSource === 'issue' && <Tag label="Blocked by an open report" />}
        {distance !== undefined && <Tag label={distance === null ? 'No step-free route' : `${distance} m by step-free route`} />}
      </Row>
      {!compact && <Row>{facilitySpecs(f).map((s) => <Tag key={s.label} label={s.label} ok={s.ok} />)}</Row>}
      <Row>
        {onShowMap && <Button small variant="secondary" icon="location" label="Show on map" onPress={onShowMap} />}
        {onRoute && <Button small variant="secondary" icon="flag" label="Route here" onPress={onRoute} />}
        {onReport && <Button small variant="secondary" icon="megaphone" label="Report a problem" onPress={onReport} />}
      </Row>
      {onStatusChange && (
        <View style={{ gap: 6, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 }}>
          <AppText variant="caption" weight="bold" color={colors.muted}>Facilities staff: update status</AppText>
          {f.statusSource === 'issue' ? (
            <AppText variant="caption" color={colors.muted}>Resolve the open high-severity report to restore this facility.</AppText>
          ) : (
            <Row>{FACILITY_STATUSES.map((s) => <Chip key={s} label={STATUS_LABELS[s]} selected={f.status === s} onPress={() => onStatusChange(f, s)} />)}</Row>
          )}
        </View>
      )}
    </Card>
  );
}
