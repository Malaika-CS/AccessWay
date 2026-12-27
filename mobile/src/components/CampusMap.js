import React, { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polyline, Rect, Text as SText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useAccessibility } from '../context/AccessibilityContext';
import { AppText } from './ui';
import { FONTS } from '../theme/tokens';

// Base view is cropped to the campus content (data space is 1000 x 620).
const X0 = 60;
const Y0 = 35;
const W = 880;
const H = 570;

const GLYPH = { operational: '✓', caution: '!', out_of_service: '×' };
const STATUS_COLOR = { operational: 'ok', caution: 'caution', out_of_service: 'blocked' };
const LETTER = { ramp: 'R', elevator: 'E', washroom: 'W' };

function wrapName(name, max = 22) {
  const lines = [];
  let cur = '';
  name.split(' ').forEach((w) => {
    if ((cur + ' ' + w).trim().length > max) {
      lines.push(cur.trim());
      cur = w;
    } else cur += ' ' + w;
  });
  if (cur.trim()) lines.push(cur.trim());
  return lines.slice(0, 3);
}

export default function CampusMap({
  buildings,
  nodes,
  edges,
  facilities = [],
  route = null,
  alternative = null,
  layers = { paths: true, ramp: true, elevator: true, washroom: true, labels: true },
  selected = null,
  onSelect,
  startNodeId,
  endNodeId,
  highlightBuildingId = null,
  label = 'Campus map. Use the lists below the map for an accessible alternative.',
}) {
  const { colors } = useAccessibility();
  const { width: screenW } = useWindowDimensions();
  const [zoom, setZoom] = useState(1);
  const frameW = Math.min(screenW - 32, 760);
  const frameH = Math.round((frameW * H) / W);
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const pts = (r) => r.nodeIds.map((id) => nodeMap.get(id)).map((n) => `${n.x},${n.y}`).join(' ');
  const start = startNodeId && nodeMap.get(startNodeId);
  const end = endNodeId && nodeMap.get(endNodeId);
  const select = (sel) => onSelect && onSelect(sel);

  return (
    <View style={{ gap: 8 }}>
      <View style={{ width: frameW, height: frameH, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', backgroundColor: colors.bg, alignSelf: 'center' }}>
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={zoom > 1} scrollEnabled={zoom > 1}>
          <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={zoom > 1} scrollEnabled={zoom > 1}>
            <Svg width={frameW * zoom} height={frameH * zoom} viewBox={`${X0} ${Y0} ${W} ${H}`} accessibilityLabel={label} testID="campus-map-svg">
              <Rect x={-200} y={-200} width={1400} height={1000} fill={colors.bg} />

              {layers.paths !== false &&
                edges.map((e) => {
                  const a = nodeMap.get(e.from);
                  const b = nodeMap.get(e.to);
                  if (e.hasStairs) return <Line key={e.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={colors.caution} strokeWidth={5} strokeDasharray="3,9" strokeLinecap="round" />;
                  return (
                    <G key={e.id}>
                      <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={colors.border} strokeWidth={16} strokeLinecap="round" />
                      <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={colors.surface} strokeWidth={10} strokeLinecap="round" />
                    </G>
                  );
                })}

              {buildings.map((b) => {
                const { x, y, width, height } = b.coordinates;
                const isSel = (selected?.type === 'building' && selected.id === b.id) || highlightBuildingId === b.id;
                const lines = wrapName(b.name);
                return (
                  <G key={b.id} onPress={() => select({ type: 'building', id: b.id })} testID={`map-building-${b.code}`}>
                    <Rect x={x} y={y} width={width} height={height} rx={14} fill={isSel ? colors.tealSoft : colors.surface} stroke={isSel ? colors.teal : colors.navy} strokeWidth={isSel ? 5 : 2.5} />
                    <SText x={x + width / 2} y={y + 32} textAnchor="middle" fontSize={26} fontFamily={FONTS.extrabold} fontWeight="800" fill={colors.navy}>{b.code}</SText>
                    {layers.labels !== false && lines.map((ln, i) => (
                      <SText key={i} x={x + width / 2} y={y + height - 12 - (lines.length - 1 - i) * 15} textAnchor="middle" fontSize={13} fontFamily={FONTS.semibold} fontWeight="600" fill={colors.ink}>{ln}</SText>
                    ))}
                  </G>
                );
              })}

              {layers.paths !== false &&
                nodes.map((n) =>
                  n.type === 'stairs' ? (
                    <Rect key={n.id} x={n.x - 9} y={n.y - 9} width={18} height={18} rotation={45} origin={`${n.x}, ${n.y}`} fill={colors.cautionBg} stroke={colors.caution} strokeWidth={3} />
                  ) : (
                    <Circle key={n.id} cx={n.x} cy={n.y} r={n.type === 'junction' ? 5 : 7} fill={n.type === 'junction' ? colors.muted : colors.navy} stroke={colors.surface} strokeWidth={n.type === 'junction' ? 2 : 3} />
                  )
                )}

              {alternative && <Polyline points={pts(alternative)} fill="none" stroke={colors.navy} strokeWidth={7} strokeDasharray="14,10" strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />}
              {route && (
                <G>
                  <Polyline points={pts(route)} fill="none" stroke={colors.surface} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
                  <Polyline points={pts(route)} fill="none" stroke={colors.teal} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
                </G>
              )}

              {facilities.filter((f) => layers[f.type]).map((f) => {
                const isSel = selected?.type === 'facility' && selected.id === f.id;
                const sc = colors[STATUS_COLOR[f.status]];
                return (
                  <G key={f.id} x={f.coordinates.x} y={f.coordinates.y} onPress={() => select({ type: 'facility', id: f.id })} testID={`map-facility-${f.id}`}>
                    <Circle r={26} fill="#000" fillOpacity={0} />
                    {isSel && <Circle r={21} fill="none" stroke={colors.teal} strokeWidth={5} />}
                    {f.type === 'ramp' && <Path d="M-14 12 L14 12 L14 -12 Z" fill={colors.surface} stroke={colors.navy} strokeWidth={3} strokeLinejoin="round" />}
                    {f.type === 'elevator' && <Rect x={-13} y={-13} width={26} height={26} rx={5} fill={colors.surface} stroke={colors.navy} strokeWidth={3} />}
                    {f.type === 'washroom' && <Circle r={14} fill={colors.surface} stroke={colors.navy} strokeWidth={3} />}
                    <SText x={f.type === 'ramp' ? 4 : 0} y={f.type === 'ramp' ? 9 : 5} textAnchor="middle" fontSize={13} fontFamily={FONTS.extrabold} fontWeight="800" fill={colors.ink}>{LETTER[f.type]}</SText>
                    <G x={13} y={-13}>
                      <Circle r={9} fill={sc} stroke={colors.surface} strokeWidth={2} />
                      <SText y={4.5} textAnchor="middle" fontSize={13} fontFamily={FONTS.extrabold} fontWeight="900" fill={colors.surface}>{GLYPH[f.status]}</SText>
                    </G>
                  </G>
                );
              })}

              {start && (
                <G x={start.x} y={start.y}>
                  <Circle r={17} fill={colors.ok} stroke={colors.surface} strokeWidth={4} />
                  <SText y={6} textAnchor="middle" fontSize={17} fontFamily={FONTS.extrabold} fontWeight="900" fill={colors.surface}>A</SText>
                </G>
              )}
              {end && (
                <G x={end.x} y={end.y}>
                  <Circle r={17} fill={colors.navy} stroke={colors.surface} strokeWidth={4} />
                  <SText y={6} textAnchor="middle" fontSize={17} fontFamily={FONTS.extrabold} fontWeight="900" fill={colors.onNavy}>B</SText>
                </G>
              )}
            </Svg>
          </ScrollView>
        </ScrollView>
      </View>
      <View accessibilityRole="toolbar" style={{ flexDirection: 'row', alignSelf: 'center', gap: 8, alignItems: 'center' }}>
        {[['remove', 'Zoom out', () => setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1))), zoom <= 1], ['add', 'Zoom in', () => setZoom((z) => Math.min(3, +(z + 0.5).toFixed(1))), zoom >= 3], ['refresh', 'Reset map view', () => setZoom(1), zoom === 1]].map(([icon, lbl, fn, dis]) => (
          <Pressable key={lbl} onPress={fn} disabled={dis} accessibilityRole="button" accessibilityLabel={lbl} accessibilityState={{ disabled: dis }} style={{ height: 48, width: 48, borderRadius: 12, borderWidth: 1.5, borderColor: colors.field, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', opacity: dis ? 0.4 : 1 }}>
            <Ionicons name={icon} size={22} color={colors.navy} />
          </Pressable>
        ))}
        <AppText variant="caption" color={colors.muted}>Zoom {zoom}× · scroll to pan</AppText>
      </View>
    </View>
  );
}

export function MapLegend() {
  const { colors } = useAccessibility();
  const items = [['R', 'Ramp'], ['E', 'Elevator'], ['W', 'Washroom'], ['✓', 'Operational'], ['!', 'Caution'], ['×', 'Out of service']];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {items.map(([g, l]) => (
        <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ height: 20, width: 20, borderRadius: 6, borderWidth: 2, borderColor: colors.navy, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="caption" weight="extrabold" style={{ lineHeight: 14 }}>{g}</AppText>
          </View>
          <AppText variant="caption">{l}</AppText>
        </View>
      ))}
    </View>
  );
}
