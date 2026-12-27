/**
 * AccessWay shared domain helpers (web + mobile copies must stay identical).
 * Pure functions only: labels, search, filtering and routing option mapping.
 */
import { DEFAULT_MAX_SLOPE, getBlockedFacilityIds } from './pathfinder.js';

export const STATUS_LABELS = {
  operational: 'Operational',
  caution: 'Caution',
  out_of_service: 'Out of Service',
  open: 'Open',
  in_review: 'In Review',
  resolved: 'Resolved',
};

export const FACILITY_STATUSES = ['operational', 'caution', 'out_of_service'];
export const ISSUE_STATUSES = ['open', 'in_review', 'resolved'];

export const FACILITY_TYPE_LABELS = { ramp: 'Ramp', elevator: 'Elevator', washroom: 'Accessible washroom' };

export const ISSUE_CATEGORIES = [
  { value: 'elevator_outage', label: 'Elevator outage' },
  { value: 'blocked_ramp', label: 'Blocked or damaged ramp' },
  { value: 'door_malfunction', label: 'Automatic door problem' },
  { value: 'surface_hazard', label: 'Surface or path hazard' },
  { value: 'washroom_issue', label: 'Washroom problem' },
  { value: 'signage_issue', label: 'Missing or unclear signage' },
  { value: 'other', label: 'Something else' },
];

export const SEVERITIES = [
  { value: 'high', label: 'High', hint: 'Blocks access. Routes will avoid this facility until resolved.' },
  { value: 'medium', label: 'Medium', hint: 'Harder to use, but still passable with care.' },
  { value: 'low', label: 'Low', hint: 'Minor annoyance or cosmetic problem.' },
];

export const MOBILITY_PROFILES = [
  { value: 'wheelchair', label: 'Wheelchair user', description: 'Step-free routes, gentle slopes.', routing: { avoidStairs: true, preferIndoor: false, preferTactile: false } },
  { value: 'walker', label: 'Walker or cane', description: 'Step-free routes that favor sheltered indoor links.', routing: { avoidStairs: true, preferIndoor: true, preferTactile: false } },
  { value: 'low_vision', label: 'Blind or low vision', description: 'Step-free routes that favor tactile-paved paths.', routing: { avoidStairs: true, preferIndoor: false, preferTactile: true } },
  { value: 'general', label: 'No mobility needs', description: 'Shortest route, stairs allowed.', routing: { avoidStairs: false, preferIndoor: false, preferTactile: false } },
];

export const SLOPE_CHOICES = [
  { value: 4, label: '4% (very gentle)' },
  { value: 6, label: '6% (default)' },
  { value: 8.3, label: '8.3% (1:12 ramp guideline)' },
  { value: 10, label: '10% (steep)' },
];

export function getProfileMeta(value) {
  return MOBILITY_PROFILES.find((p) => p.value === value) || MOBILITY_PROFILES[0];
}

/** Map saved profile + preferences into pathfinder options. */
export function routeOptionsFromProfile(profile) {
  const prefs = profile?.preferences || {};
  const meta = getProfileMeta(profile?.mobilityProfile);
  return {
    avoidStairs: prefs.avoidStairs ?? meta.routing.avoidStairs,
    avoidSteepSlopes: prefs.avoidSteepSlopes !== false,
    maxAllowedSlope: Number(prefs.maxSlopePercent ?? DEFAULT_MAX_SLOPE),
    preferIndoor: prefs.preferIndoor ?? meta.routing.preferIndoor,
    preferTactile: meta.routing.preferTactile,
  };
}

/** Facilities with a blocking open high-severity issue are shown as out of service. */
export function getEffectiveFacilities(facilities, issues) {
  const blocked = getBlockedFacilityIds([], issues);
  return facilities.map((f) =>
    blocked.has(f.id) && f.status !== 'out_of_service'
      ? { ...f, status: 'out_of_service', statusSource: 'issue' }
      : f
  );
}

/** Every walkable node a person can choose as a start or destination. */
export function getRouteLocations(nodes, buildings) {
  const bMap = new Map(buildings.map((b) => [b.id, b]));
  return nodes
    .filter((n) => n.type !== 'stairs')
    .map((n) => ({
      nodeId: n.id,
      label: n.label,
      type: n.type,
      buildingId: n.buildingId,
      group: n.buildingId ? bMap.get(n.buildingId)?.name || 'Buildings' : 'Campus walkways',
    }));
}

export function entranceNodeId(building) {
  return building?.accessibleEntrances?.[0]?.nodeId || null;
}

export function findBuilding(buildings, id) {
  return buildings.find((b) => b.id === id) || null;
}

const norm = (s) => String(s || '').toLowerCase().trim();

export function filterBuildings(buildings, { query = '', category = 'all', minScore = 0, amenity = 'all' } = {}) {
  const q = norm(query);
  return buildings.filter((b) => {
    if (category !== 'all' && b.category !== category) return false;
    if (b.accessibilityScore < minScore) return false;
    if (amenity !== 'all' && !b.amenities?.[amenity]) return false;
    if (!q) return true;
    return [b.name, b.code, b.category, b.summary].some((v) => norm(v).includes(q));
  });
}

export function filterClassrooms(classrooms, buildings, f = {}) {
  const q = norm(f.query);
  const bMap = new Map(buildings.map((b) => [b.id, b]));
  return classrooms.filter((r) => {
    if (f.buildingId && f.buildingId !== 'all' && r.buildingId !== f.buildingId) return false;
    if (f.floor && f.floor !== 'all' && r.floor !== Number(f.floor)) return false;
    if (f.stepFreeOnly && !r.stepFree) return false;
    if (f.adjustableDesk && !r.adjustableDesk) return false;
    if (f.wideDoorway && !r.wideDoorway) return false;
    if (f.minWheelchairSpaces && r.wheelchairSpaces < f.minWheelchairSpaces) return false;
    if (!q) return true;
    return [r.name, r.roomNumber, r.wing, bMap.get(r.buildingId)?.name].some((v) => norm(v).includes(q));
  });
}

export function filterFacilities(facilities, buildings, f = {}) {
  const q = norm(f.query);
  const bMap = new Map(buildings.map((b) => [b.id, b]));
  return facilities.filter((x) => {
    if (f.type && f.type !== 'all' && x.type !== f.type) return false;
    if (f.status && f.status !== 'all' && x.status !== f.status) return false;
    if (f.buildingId && f.buildingId !== 'all' && x.buildingId !== f.buildingId) return false;
    if (!q) return true;
    return [x.name, x.floor, bMap.get(x.buildingId)?.name].some((v) => norm(v).includes(q));
  });
}

/** Spec rows for a facility so every attribute is text + icon, never color alone. */
export function facilitySpecs(f) {
  const s = f.specs || {};
  if (f.type === 'elevator') {
    return [
      { label: `Door width ${s.doorWidthCm} cm`, ok: s.doorWidthCm >= 100 },
      { label: 'Braille buttons', ok: !!s.brailleButtons },
      { label: 'Audio announcements', ok: !!s.audioAnnouncements },
    ];
  }
  if (f.type === 'ramp') {
    return [
      { label: `Slope ${s.slopePercent}%`, ok: s.slopePercent <= 6 },
      { label: `Width ${s.widthCm} cm`, ok: s.widthCm >= 150 },
      { label: 'Handrails', ok: !!s.handrails },
      { label: s.covered ? 'Covered' : 'Uncovered', ok: !!s.covered },
    ];
  }
  return [
    { label: 'Gender neutral', ok: !!s.genderNeutral },
    { label: 'Grab bars', ok: !!s.grabBars },
    { label: 'Turning space', ok: !!s.turningRadiusOk },
    { label: 'Pull cord', ok: !!s.pullCord },
    { label: 'Changing table', ok: !!s.changingTable },
  ];
}

export function formatDateTime(iso) {
  try {
    return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return String(iso);
  }
}

export function validateIssue(input) {
  const errors = {};
  if (!input.category) errors.category = 'Choose what kind of problem this is.';
  if (!input.severity) errors.severity = 'Choose how much this affects access.';
  if (!input.title || input.title.trim().length < 5) errors.title = 'Add a short title (at least 5 characters).';
  if (!input.description || input.description.trim().length < 10) errors.description = 'Describe what you saw (at least 10 characters).';
  if (!input.locationDescription || input.locationDescription.trim().length < 3) errors.locationDescription = 'Say where this is, for example the building and floor.';
  return errors;
}

/** Resolve a saved place id (building or classroom) to display info. */
export function resolvePlace(id, buildings, classrooms) {
  const b = buildings.find((x) => x.id === id);
  if (b) return { id, kind: 'building', name: b.name, sub: `${b.code} · ${b.category}`, buildingId: b.id, nodeId: entranceNodeId(b) };
  const r = classrooms.find((x) => x.id === id);
  if (r) {
    const rb = buildings.find((x) => x.id === r.buildingId);
    return { id, kind: 'classroom', name: `${r.roomNumber} ${r.name}`, sub: `${rb?.name || ''} · Floor ${r.floor}`, buildingId: r.buildingId, nodeId: entranceNodeId(rb) };
  }
  return null;
}

export const AMENITY_LABELS = {
  hasElevator: 'Elevator',
  hasAccessibleWashroom: 'Accessible washroom',
  hasTactileSignage: 'Tactile signage',
  hasAssistiveListening: 'Assistive listening',
};

export const sortIssues = (issues) => {
  const sev = { high: 0, medium: 1, low: 2 };
  const stat = { open: 0, in_review: 1, resolved: 2 };
  return [...issues].sort((a, b) => stat[a.status] - stat[b.status] || sev[a.severity] - sev[b.severity] || b.createdAt.localeCompare(a.createdAt));
};
