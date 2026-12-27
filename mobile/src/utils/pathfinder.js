/**
 * AccessWay Accessible Pathfinder (shared by web + mobile; keep both copies identical)
 * -----------------------------------------------------------------------------------
 * Dijkstra shortest path over the AccessWay University campus graph.
 *  - Avoids stairs and steep segments (user-selectable slope limit, default 6%).
 *  - Treats out-of-service facilities and facilities with an OPEN high-severity
 *    issue as blocked.
 *  - Only reports outages that are RELEVANT to the requested trip.
 *  - Explains WHY no route exists (slope / outage / stairs / disconnected) and
 *    suggests what the user can change.
 */

export const DEFAULT_MAX_SLOPE = 6.0;
export const STANDARD_RAMP_MAX_SLOPE = 8.3; // 1:12 gradient, common accessibility guidance
const WALK_METERS_PER_MIN = 55;

export function getBlockedFacilityIds(facilities = [], issues = []) {
  const ids = new Set();
  facilities.forEach((f) => {
    if (f.status === 'out_of_service') ids.add(f.id);
  });
  issues.forEach((iss) => {
    if (iss.status === 'open' && iss.severity === 'high' && iss.facilityId) ids.add(iss.facilityId);
  });
  return ids;
}

function edgeWeight(edge, opts) {
  let w = edge.distanceMeters;
  if (edge.maxSlopePercent > 5.0) w *= 1.25;
  if (opts.preferIndoor && edge.isIndoor) w *= 0.85;
  if (opts.preferTactile && edge.surfaceType === 'tactile') w *= 0.9;
  return w;
}

function dijkstra({ nodes, edges, startId, endId, allowEdge, opts }) {
  const adjacency = new Map(nodes.map((n) => [n.id, []]));
  edges.forEach((edge) => {
    if (!allowEdge(edge)) return;
    const weight = edgeWeight(edge, opts);
    adjacency.get(edge.from)?.push({ to: edge.to, edge, weight });
    adjacency.get(edge.to)?.push({ to: edge.from, edge, weight });
  });

  const dist = new Map(nodes.map((n) => [n.id, Infinity]));
  const prev = new Map();
  const visited = new Set();
  dist.set(startId, 0);

  while (visited.size < nodes.length) {
    let current = null;
    let best = Infinity;
    for (const [id, d] of dist) {
      if (!visited.has(id) && d < best) {
        best = d;
        current = id;
      }
    }
    if (current === null || current === endId) break;
    visited.add(current);
    for (const nb of adjacency.get(current) || []) {
      if (visited.has(nb.to)) continue;
      const cand = best + nb.weight;
      if (cand < dist.get(nb.to)) {
        dist.set(nb.to, cand);
        prev.set(nb.to, { from: current, edge: nb.edge });
      }
    }
  }

  if (!prev.has(endId)) return null;

  const nodeIds = [];
  const segments = [];
  let cursor = endId;
  while (cursor !== startId) {
    const step = prev.get(cursor);
    nodeIds.unshift(cursor);
    segments.unshift({ edge: step.edge, fromId: step.from, toId: cursor });
    cursor = step.from;
  }
  nodeIds.unshift(startId);

  const pathEdges = segments.map((s) => s.edge);
  const totalDistanceMeters = pathEdges.reduce((sum, e) => sum + e.distanceMeters, 0);
  return {
    nodeIds,
    segments,
    edges: pathEdges,
    totalDistanceMeters,
    estimatedMinutes: Math.max(1, Math.ceil(totalDistanceMeters / WALK_METERS_PER_MIN)),
    maxSlope: Math.max(0, ...pathEdges.map((e) => e.maxSlopePercent)),
    stepFree: pathEdges.every((e) => !e.hasStairs),
    facilityIds: [...new Set(pathEdges.map((e) => e.linkedFacilityId).filter(Boolean))],
    cost: dist.get(endId),
  };
}

const signature = (route) => route.nodeIds.join('>');

export function findAccessibleRoutes({
  startNodeId,
  endNodeId,
  nodes,
  edges,
  facilities = [],
  issues = [],
  options = {},
}) {
  const opts = {
    avoidStairs: options.avoidStairs !== false,
    avoidSteepSlopes: options.avoidSteepSlopes !== false,
    maxAllowedSlope: options.maxAllowedSlope ?? DEFAULT_MAX_SLOPE,
    preferIndoor: Boolean(options.preferIndoor),
    preferTactile: Boolean(options.preferTactile),
  };

  const empty = { primary: null, alternative: null, avoidedOutages: [], cautions: [], blockedWarnings: [], failure: null };
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  if (!nodeMap.has(startNodeId) || !nodeMap.has(endNodeId)) {
    return {
      ...empty,
      status: 'invalid',
      failure: { code: 'invalid', message: 'Choose both a start and a destination to plan a route.', blockedFacilities: [], alternativeDestinations: [] },
    };
  }
  if (startNodeId === endNodeId) {
    return {
      ...empty,
      status: 'same_location',
      failure: { code: 'same_location', message: 'Your start and destination are the same place. Choose a different destination.', blockedFacilities: [], alternativeDestinations: [] },
    };
  }

  const facilityMap = new Map(facilities.map((f) => [f.id, f]));
  const blocked = getBlockedFacilityIds(facilities, issues);
  const describe = (id) => {
    const f = facilityMap.get(id);
    return { id, name: f?.name || id, type: f?.type || 'facility', status: f?.status || 'out_of_service' };
  };

  const allowSlope = (e, limit) => !opts.avoidSteepSlopes || e.maxSlopePercent <= limit;
  const allowGeometry = (limit = opts.maxAllowedSlope) => (e) => (!opts.avoidStairs || !e.hasStairs) && allowSlope(e, limit);
  const allowOpen = (limit = opts.maxAllowedSlope) => (e) =>
    allowGeometry(limit)(e) && !(e.linkedFacilityId && blocked.has(e.linkedFacilityId));
  const run = (allowEdge, extra = () => true) =>
    dijkstra({ nodes, edges, startId: startNodeId, endId: endNodeId, allowEdge: (e) => allowEdge(e) && extra(e), opts });

  const baseline = run(allowGeometry()); // ignores outages
  const primary = run(allowOpen());

  if (primary) {
    const avoided = baseline
      ? baseline.facilityIds.filter((id) => blocked.has(id) && !primary.facilityIds.includes(id)).map(describe)
      : [];
    const cautions = primary.facilityIds
      .map((id) => facilityMap.get(id))
      .filter((f) => f && f.status === 'caution')
      .map((f) => describe(f.id));

    let alternative = null;
    if (primary.edges.length > 1) {
      for (const edge of primary.edges) {
        const cand = run(allowOpen(), (e) => e.id !== edge.id);
        if (cand && signature(cand) !== signature(primary) && (!alternative || cand.cost < alternative.cost)) alternative = cand;
      }
    }
    return {
      status: 'ok',
      primary,
      alternative,
      avoidedOutages: avoided,
      cautions,
      blockedWarnings: avoided.map((a) => a.name),
      failure: null,
    };
  }

  // ---- No route: work out why ----------------------------------------------
  const endNode = nodeMap.get(endNodeId);
  const alternativeDestinations = nodes
    .filter((n) => n.id !== endNodeId && n.id !== startNodeId && endNode.buildingId && n.buildingId === endNode.buildingId)
    .map((n) => ({ node: n, route: dijkstra({ nodes, edges, startId: startNodeId, endId: n.id, allowEdge: allowOpen(), opts }) }))
    .filter((x) => x.route)
    .map((x) => ({ nodeId: x.node.id, label: x.node.label, distanceMeters: x.route.totalDistanceMeters }));

  const fail = (failure) => ({ ...empty, status: 'no_route', failure: { blockedFacilities: [], alternativeDestinations, ...failure } });

  if (baseline) {
    const culprits = baseline.facilityIds.filter((id) => blocked.has(id)).map(describe);
    const names = culprits.map((c) => c.name).join(' and ');
    return fail({
      code: 'blocked',
      blockedFacilities: culprits,
      message: `No step-free route is available right now because ${names || 'a required facility'} ${culprits.length > 1 ? 'are' : 'is'} out of service or has an open high-severity report.`,
      suggestion: alternativeDestinations.length
        ? `You can still reach ${alternativeDestinations[0].label} (${alternativeDestinations[0].distanceMeters} m) at the same building.`
        : 'Check back after the facility is repaired, or report if it has been fixed.',
    });
  }

  // Not just outages: slope / stairs / disconnected. Find the smallest slope limit that works.
  if (opts.avoidSteepSlopes) {
    const slopes = [...new Set(edges.map((e) => e.maxSlopePercent))]
      .filter((s) => s > opts.maxAllowedSlope)
      .sort((a, b) => a - b);
    for (const limit of slopes) {
      const route = run(allowOpen(limit));
      if (route) {
        const steep = route.edges.filter((e) => e.maxSlopePercent > opts.maxAllowedSlope);
        const steepFacilities = steep.map((e) => e.linkedFacilityId && facilityMap.get(e.linkedFacilityId)?.name).filter(Boolean);
        return fail({
          code: 'slope',
          requiredSlopePercent: limit,
          steepSegmentNames: steepFacilities,
          suggestedRoute: route,
          message: `Every step-free path to this destination includes ${steepFacilities.length ? steepFacilities.join(', ') : 'a segment'} with a ${limit}% slope, which is steeper than your ${opts.maxAllowedSlope}% limit.`,
          suggestion:
            limit <= STANDARD_RAMP_MAX_SLOPE
              ? `${limit}% is within the common 1:12 (about ${STANDARD_RAMP_MAX_SLOPE}%) ramp guideline, but it is steeper than your preference. You can allow up to ${limit}% for this trip.`
              : `${limit}% is steeper than the common 1:12 (about ${STANDARD_RAMP_MAX_SLOPE}%) ramp guideline. Only allow it if you are comfortable with that gradient.`,
        });
      }
    }
  }
  if (opts.avoidStairs && run((e) => !(e.linkedFacilityId && blocked.has(e.linkedFacilityId)) )) {
    return fail({
      code: 'stairs',
      message: 'This destination can only be reached using stairs. No step-free path exists in the campus map.',
      suggestion: 'Turn off "Avoid stairs" only if stairs are safe for you.',
    });
  }
  return fail({ code: 'disconnected', message: 'No walking connection exists between these two places in the campus map.' });
}

/** Re-plan helper that tries the suggested relaxed slope limit (user chose it). */
export function routeOptionsWithSlope(options, slope) {
  return { ...options, avoidSteepSlopes: true, maxAllowedSlope: slope };
}

const round = (n) => Math.round(n);

/** Turn a route into oriented, human-readable steps (used by list + voice guidance). */
export function buildRouteSteps(route, { nodes, facilities = [] }) {
  if (!route) return [];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const facMap = new Map(facilities.map((f) => [f.id, f]));
  const steps = [];
  const first = nodeMap.get(route.nodeIds[0]);
  steps.push({ id: 'start', kind: 'start', text: `Start at ${first.label}.`, detail: 'Route begins here.', distanceMeters: 0 });

  route.segments.forEach((seg, i) => {
    const forward = seg.edge.from === seg.fromId;
    const to = nodeMap.get(seg.toId);
    const fac = seg.edge.linkedFacilityId ? facMap.get(seg.edge.linkedFacilityId) : null;
    let text = forward
      ? seg.edge.instruction
      : `Continue ${seg.edge.distanceMeters} meters to ${to.label}${fac ? `, using the ${fac.name}` : ''}.`;
    const warnings = [];
    if (seg.edge.maxSlopePercent > 5) warnings.push(`Slope up to ${seg.edge.maxSlopePercent}%`);
    if (fac && fac.status === 'caution') warnings.push(`${fac.name} is flagged for caution`);
    let kind = 'walk';
    if (fac?.type === 'ramp') kind = 'ramp';
    if (fac?.type === 'elevator') kind = 'elevator';
    steps.push({
      id: `seg-${i}`,
      kind,
      text,
      detail: `${seg.edge.distanceMeters} m · ${seg.edge.surfaceType} surface · slope ${seg.edge.maxSlopePercent}%${seg.edge.isIndoor ? ' · indoors' : ''}`,
      distanceMeters: seg.edge.distanceMeters,
      warnings,
      facilityId: fac?.id || null,
      toNodeId: seg.toId,
    });
  });

  const last = nodeMap.get(route.nodeIds[route.nodeIds.length - 1]);
  steps.push({ id: 'arrive', kind: 'arrive', text: `You have arrived at ${last.label}.`, detail: `${round(route.totalDistanceMeters)} meters in about ${route.estimatedMinutes} minutes.`, distanceMeters: 0 });
  return steps;
}

export function routeSummarySpeech(route, from, to) {
  if (!route) return 'No route available.';
  return `Step-free route from ${from} to ${to}. ${route.totalDistanceMeters} meters, about ${route.estimatedMinutes} minutes. Maximum slope ${route.maxSlope} percent.`;
}
