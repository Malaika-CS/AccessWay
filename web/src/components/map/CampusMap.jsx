import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Minus, Plus, RotateCcw } from 'lucide-react';

// Base view is cropped to the campus content (the data space is 1000 x 620).
const X0 = 60;
const Y0 = 35;
const W = 880;
const H = 570;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const STATUS_GLYPH = { operational: '✓', caution: '!', out_of_service: '×' };
const STATUS_FILL = { operational: 'fill-status-ok', caution: 'fill-status-caution', out_of_service: 'fill-status-blocked' };
const STATUS_TEXT = { operational: 'operational', caution: 'caution', out_of_service: 'out of service' };
const TYPE_LETTER = { ramp: 'R', elevator: 'E', washroom: 'W' };
const TYPE_NAME = { ramp: 'Ramp', elevator: 'Elevator', washroom: 'Accessible washroom' };

function wrapName(name, max = 22) {
  const words = name.split(' ');
  const lines = [];
  let cur = '';
  words.forEach((w) => {
    if ((cur + ' ' + w).trim().length > max) {
      lines.push(cur.trim());
      cur = w;
    } else cur += ' ' + w;
  });
  if (cur.trim()) lines.push(cur.trim());
  return lines.slice(0, 3);
}

const activate = (fn) => (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fn();
  }
};

function FacilityMarker({ f, selected, onSelect }) {
  const { x, y } = f.coordinates;
  const label = `${TYPE_NAME[f.type]}: ${f.name}, ${STATUS_TEXT[f.status]}. Press Enter for details.`;
  return (
    <g transform={`translate(${x} ${y})`} tabIndex={0} role="button" aria-label={label} aria-pressed={selected} onClick={onSelect} onKeyDown={activate(onSelect)} className="cursor-pointer outline-none">
      <circle r="26" className="fill-transparent" />
      <circle r="21" className={`focus-ring fill-none stroke-transparent ${selected ? '!stroke-brand-teal' : ''}`} strokeWidth="5" />
      {f.type === 'ramp' && <path d="M-14 12 L14 12 L14 -12 Z" className="fill-brand-surface stroke-brand-navy" strokeWidth="3" strokeLinejoin="round" />}
      {f.type === 'elevator' && <rect x="-13" y="-13" width="26" height="26" rx="5" className="fill-brand-surface stroke-brand-navy" strokeWidth="3" />}
      {f.type === 'washroom' && <circle r="14" className="fill-brand-surface stroke-brand-navy" strokeWidth="3" />}
      <text y={f.type === 'ramp' ? 9 : 5} x={f.type === 'ramp' ? 4 : 0} textAnchor="middle" fontSize="13" fontWeight="800" className="fill-brand-ink pointer-events-none">{TYPE_LETTER[f.type]}</text>
      <g transform="translate(13 -13)">
        <circle r="9" className={`${STATUS_FILL[f.status]} stroke-brand-surface`} strokeWidth="2" />
        <text y="4.5" textAnchor="middle" fontSize="13" fontWeight="900" className="fill-brand-surface pointer-events-none">{STATUS_GLYPH[f.status]}</text>
      </g>
    </g>
  );
}

export function CampusMap({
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
  height = 'h-[420px] sm:h-[520px]',
  label = 'Interactive map of AccessWay University',
  highlightBuildingId = null,
  animateRoute = true,
}) {
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState({ x: X0 + W / 2, y: Y0 + H / 2 });
  const svgRef = useRef(null);
  const drag = useRef(null);
  const moved = useRef(false);

  const vw = W / zoom;
  const vh = H / zoom;
  const vx = clamp(center.x - vw / 2, X0, X0 + W - vw);
  const vy = clamp(center.y - vh / 2, Y0, Y0 + H - vh);
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const pan = (dx, dy) => setCenter((c) => ({ x: clamp(c.x + dx, X0 + vw / 2, X0 + W - vw / 2), y: clamp(c.y + dy, Y0 + vh / 2, Y0 + H - vh / 2) }));
  const setZ = (z) => {
    setZoom(z);
    if (z === 1) setCenter({ x: X0 + W / 2, y: Y0 + H / 2 });
  };

  // Center on the selected building/facility when zoomed in.
  useEffect(() => {
    if (!selected || zoom === 1) return;
    let p = null;
    if (selected.type === 'building') {
      const b = buildings.find((x) => x.id === selected.id);
      if (b) p = { x: b.coordinates.x + b.coordinates.width / 2, y: b.coordinates.y + b.coordinates.height / 2 };
    } else {
      const f = facilities.find((x) => x.id === selected.id);
      if (f) p = f.coordinates;
    }
    if (p) setCenter(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  const onPointerDown = (e) => {
    if (zoom === 1) return;
    drag.current = { x: e.clientX, y: e.clientY, c: { ...center } };
    moved.current = false;
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scale = vw / rect.width;
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) moved.current = true;
    if (moved.current) setCenter({ x: clamp(drag.current.c.x - dx * scale, X0 + vw / 2, X0 + W - vw / 2), y: clamp(drag.current.c.y - dy * scale, Y0 + vh / 2, Y0 + H - vh / 2) });
  };
  const endDrag = () => {
    drag.current = null;
  };
  const guard = (fn) => () => {
    if (!moved.current) fn();
  };

  const pts = (r) => r.nodeIds.map((id) => nodeMap.get(id)).map((n) => `${n.x},${n.y}`).join(' ');
  const visibleFacilities = facilities.filter((f) => layers[f.type]);
  const start = startNodeId && nodeMap.get(startNodeId);
  const end = endNodeId && nodeMap.get(endNodeId);

  return (
    <div className={`relative ${height} rounded-2xl overflow-hidden border border-brand-border bg-brand-bg`}>
      <svg
        ref={svgRef}
        viewBox={`${vx} ${vy} ${vw} ${vh}`}
        role="group"
        aria-label={label}
        className={`w-full h-full select-none ${zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
        style={{ touchAction: zoom > 1 ? 'none' : 'auto' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
      >
        <defs>
          <pattern id="aw-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.4" className="fill-brand-border" />
          </pattern>
        </defs>
        <rect x="-200" y="-200" width="1400" height="1000" className="fill-brand-bg" />
        <rect x="-200" y="-200" width="1400" height="1000" fill="url(#aw-grid)" opacity="0.7" />

        {layers.paths !== false && (
          <g aria-hidden="true">
            {edges.map((e) => {
              const a = nodeMap.get(e.from);
              const b = nodeMap.get(e.to);
              if (e.hasStairs) {
                return <line key={e.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-status-caution" strokeWidth="5" strokeDasharray="3 9" strokeLinecap="round" />;
              }
              return (
                <g key={e.id}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-brand-border" strokeWidth="16" strokeLinecap="round" />
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-brand-surface" strokeWidth="10" strokeLinecap="round" />
                </g>
              );
            })}
          </g>
        )}

        {buildings.map((b) => {
          const { x, y, width, height: bh } = b.coordinates;
          const isSel = (selected?.type === 'building' && selected.id === b.id) || highlightBuildingId === b.id;
          const lines = wrapName(b.name);
          const clickable = Boolean(onSelect);
          const props = clickable
            ? { tabIndex: 0, role: 'button', 'aria-label': `${b.name}, ${b.code}, accessibility score ${b.accessibilityScore} out of 5. Press Enter for details.`, 'aria-pressed': isSel, onClick: guard(() => onSelect({ type: 'building', id: b.id })), onKeyDown: activate(() => onSelect({ type: 'building', id: b.id })) }
            : { 'aria-label': b.name, role: 'img' };
          return (
            <g key={b.id} {...props} className={`group outline-none ${clickable ? 'cursor-pointer' : ''}`}>
              <rect x={x - 4} y={y - 4} width={width + 8} height={bh + 8} rx="18" className="focus-ring fill-none stroke-transparent" strokeWidth="5" />
              <rect x={x} y={y} width={width} height={bh} rx="14" className={`${isSel ? 'fill-brand-teal-soft stroke-brand-teal' : 'fill-brand-surface stroke-brand-navy group-hover:fill-brand-teal-soft'}`} strokeWidth={isSel ? 5 : 2.5} />
              <text x={x + width / 2} y={y + 32} textAnchor="middle" fontSize="26" fontWeight="800" className="fill-brand-navy pointer-events-none" fontFamily="Plus Jakarta Sans, Inter, sans-serif">{b.code}</text>
              {layers.labels !== false && lines.map((ln, i) => (
                <text key={i} x={x + width / 2} y={y + bh - 12 - (lines.length - 1 - i) * 15} textAnchor="middle" fontSize="13" fontWeight="600" className="fill-brand-ink pointer-events-none">{ln}</text>
              ))}
            </g>
          );
        })}

        {layers.paths !== false && (
          <g aria-hidden="true">
            {nodes.filter((n) => n.type !== 'junction').map((n) => (
              n.type === 'stairs'
                ? <rect key={n.id} x={n.x - 9} y={n.y - 9} width="18" height="18" transform={`rotate(45 ${n.x} ${n.y})`} className="fill-status-caution-bg stroke-status-caution" strokeWidth="3" />
                : <circle key={n.id} cx={n.x} cy={n.y} r="7" className="fill-brand-navy stroke-brand-surface" strokeWidth="3" />
            ))}
            {nodes.filter((n) => n.type === 'junction').map((n) => <circle key={n.id} cx={n.x} cy={n.y} r="5" className="fill-brand-muted stroke-brand-surface" strokeWidth="2" />)}
          </g>
        )}

        {alternative && <polyline points={pts(alternative)} fill="none" className="stroke-brand-navy" strokeWidth="7" strokeDasharray="14 10" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" aria-hidden="true" />}
        {route && (
          <g aria-hidden="true">
            <polyline points={pts(route)} fill="none" className="stroke-brand-surface" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
            <polyline key={route.nodeIds.join('')} points={pts(route)} fill="none" className={`stroke-brand-teal ${animateRoute ? 'route-line-anim' : ''}`} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" pathLength="1200" />
          </g>
        )}

        {visibleFacilities.map((f) => (
          <FacilityMarker key={f.id} f={f} selected={selected?.type === 'facility' && selected.id === f.id} onSelect={guard(() => onSelect?.({ type: 'facility', id: f.id }))} />
        ))}

        {start && (
          <g transform={`translate(${start.x} ${start.y})`} role="img" aria-label={`Route start: ${start.label}`}>
            <circle r="17" className="fill-status-ok stroke-brand-surface" strokeWidth="4" />
            <text y="6" textAnchor="middle" fontSize="17" fontWeight="900" className="fill-brand-surface">A</text>
          </g>
        )}
        {end && (
          <g transform={`translate(${end.x} ${end.y})`} role="img" aria-label={`Route destination: ${end.label}`}>
            <circle r="17" className="fill-brand-navy stroke-brand-surface" strokeWidth="4" />
            <text y="6" textAnchor="middle" fontSize="17" fontWeight="900" className="fill-brand-onnavy">B</text>
          </g>
        )}
      </svg>

      <div className="absolute top-3 right-3 flex flex-col gap-1.5 no-print" role="group" aria-label="Map zoom and pan controls">
        {[
          { l: 'Zoom in', i: Plus, f: () => setZ(Math.min(3, +(zoom + 0.5).toFixed(1))), d: zoom >= 3 },
          { l: 'Zoom out', i: Minus, f: () => setZ(Math.max(1, +(zoom - 0.5).toFixed(1))), d: zoom <= 1 },
          { l: 'Reset map view', i: RotateCcw, f: () => setZ(1), d: zoom === 1 },
        ].map(({ l, i: I, f, d }) => (
          <button key={l} type="button" onClick={f} disabled={d} aria-label={l} title={l} className="h-11 w-11 rounded-xl bg-brand-surface border border-brand-field text-brand-navy grid place-items-center shadow-card disabled:opacity-40 hover:bg-brand-bg">
            <I className="w-5 h-5" aria-hidden="true" />
          </button>
        ))}
      </div>
      {zoom > 1 && (
        <div className="absolute bottom-3 right-3 grid grid-cols-3 gap-1 no-print" role="group" aria-label="Pan map">
          {[null, [ArrowUp, 'Pan up', () => pan(0, -80)], null, [ArrowLeft, 'Pan left', () => pan(-80, 0)], null, [ArrowRight, 'Pan right', () => pan(80, 0)], null, [ArrowDown, 'Pan down', () => pan(0, 80)], null].map((cell, idx) => {
            if (!cell) return <span key={idx} />;
            const [Icon, lbl, fn] = cell;
            return (
              <button key={idx} type="button" onClick={fn} aria-label={lbl} className="h-10 w-10 rounded-lg bg-brand-surface border border-brand-field text-brand-navy grid place-items-center shadow-card hover:bg-brand-bg">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MapLegend() {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-brand-ink" aria-label="Map legend">
      <span className="inline-flex items-center gap-1.5"><span className="inline-grid place-items-center h-5 w-5 rounded border-2 border-brand-navy text-[10px] font-extrabold">R</span> Ramp</span>
      <span className="inline-flex items-center gap-1.5"><span className="inline-grid place-items-center h-5 w-5 rounded border-2 border-brand-navy text-[10px] font-extrabold">E</span> Elevator</span>
      <span className="inline-flex items-center gap-1.5"><span className="inline-grid place-items-center h-5 w-5 rounded-full border-2 border-brand-navy text-[10px] font-extrabold">W</span> Accessible washroom</span>
      <span className="inline-flex items-center gap-1.5"><span className="inline-grid place-items-center h-4 w-4 rounded-full bg-status-ok text-brand-surface text-[10px] font-black">✓</span> Operational</span>
      <span className="inline-flex items-center gap-1.5"><span className="inline-grid place-items-center h-4 w-4 rounded-full bg-status-caution text-brand-surface text-[10px] font-black">!</span> Caution</span>
      <span className="inline-flex items-center gap-1.5"><span className="inline-grid place-items-center h-4 w-4 rounded-full bg-status-blocked text-brand-surface text-[10px] font-black">×</span> Out of service</span>
      <span className="inline-flex items-center gap-1.5"><span className="inline-block w-6 border-t-[5px] border-dotted border-status-caution" aria-hidden="true" /> Stairs only (avoided)</span>
    </div>
  );
}
