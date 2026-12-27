import test from 'node:test';
import assert from 'node:assert/strict';
import { findAccessibleRoutes, buildRouteSteps, getBlockedFacilityIds } from '../src/utils/pathfinder.js';
import { getEffectiveFacilities, routeOptionsFromProfile } from '../src/utils/domain.js';
import * as D from '../src/data/campusData.js';

const base = { nodes: D.CAMPUS_NODES, edges: D.CAMPUS_EDGES, facilities: D.FACILITIES, issues: D.SAMPLE_ISSUES };
const plan = (start, end, options, over = {}) => findAccessibleRoutes({ ...base, ...over, startNodeId: start, endNodeId: end, options });

test('dataset counts match the documented AccessWay University dataset', () => {
  assert.equal(D.BUILDINGS.length, 7);
  assert.equal(D.CLASSROOMS.length, 18);
  assert.equal(D.FACILITIES.filter((f) => f.type === 'elevator').length, 6);
  assert.equal(D.FACILITIES.filter((f) => f.type === 'ramp').length, 7);
  assert.equal(D.FACILITIES.filter((f) => f.type === 'washroom').length, 7);
  assert.equal(D.CAMPUS_NODES.length, 17);
  assert.equal(D.CAMPUS_EDGES.length, 22);
  assert.equal(D.SAMPLE_ISSUES.length, 5);
});

test('normal route: Turing Hall to Solaris North is step-free and avoids the blocked west ramp', () => {
  const r = plan('node-thc-ent', 'node-sel-north');
  assert.equal(r.status, 'ok');
  assert.equal(r.primary.totalDistanceMeters, 405);
  assert.equal(r.primary.stepFree, true);
  assert.ok(r.primary.maxSlope <= 6);
  assert.ok(!r.primary.nodeIds.includes('node-stair-shortcut'));
});

test('outage reporting only names RELEVANT blocked facilities (no unrelated Curie elevator)', () => {
  const r = plan('node-thc-ent', 'node-sel-north');
  assert.deepEqual(r.avoidedOutages, [], 'no blocked facility lies on the shortest route to Solaris North');
  assert.deepEqual(r.blockedWarnings, []);
});

test('blocked ramp: Solaris West Ramp entrance is unreachable, with a clear reason and alternative entrance', () => {
  const r = plan('node-thc-ent', 'node-sel-ent');
  assert.equal(r.status, 'no_route');
  assert.equal(r.failure.code, 'blocked');
  assert.deepEqual(r.failure.blockedFacilities.map((f) => f.id), ['fac-rmp-sel']);
  assert.match(r.failure.message, /Solaris West Plaza Ramp/);
  assert.ok(r.failure.alternativeDestinations.some((a) => a.nodeId === 'node-sel-north'));
});

test('blocked ramp, detour case: outage on shortest path is avoided and reported', () => {
  // Block the library plaza ramp (fac-rmp-ccl) which is on e-2 between the quad and library.
  const facilities = D.FACILITIES.map((f) => (f.id === 'fac-rmp-ccl' ? { ...f, status: 'out_of_service' } : f));
  const r = plan('node-thc-ent', 'node-msu-ent', undefined, { facilities });
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.avoidedOutages.map((f) => f.id), ['fac-rmp-ccl']);
  assert.ok(!r.primary.nodeIds.includes('node-ccl-ent'));
});

test('blocked elevator: Curie North elevator lobby is unreachable and the elevator is named', () => {
  const r = plan('node-thc-ent', 'node-csp-elv');
  assert.equal(r.status, 'no_route');
  assert.equal(r.failure.code, 'blocked');
  assert.equal(r.failure.blockedFacilities[0].id, 'fac-elv-csp');
  assert.ok(r.failure.alternativeDestinations.some((a) => a.nodeId === 'node-csp-ent'), 'suggests the Curie entrance');
});

test('steep ramp: Hawthorne is blocked by the 6% default and explains the 7.8% slope', () => {
  const r = plan('node-thc-ent', 'node-hhb-ent');
  assert.equal(r.status, 'no_route');
  assert.equal(r.failure.code, 'slope');
  assert.equal(r.failure.requiredSlopePercent, 7.8);
  assert.match(r.failure.message, /7\.8%/);
  assert.ok(r.failure.suggestedRoute, 'offers the route that would exist if the limit were raised');
});

test('steep ramp: user can choose a 8.3% limit and gets a route with a caution', () => {
  const r = plan('node-thc-ent', 'node-hhb-ent', { maxAllowedSlope: 8.3 });
  assert.equal(r.status, 'ok');
  assert.equal(r.primary.maxSlope, 7.8);
  assert.deepEqual(r.cautions.map((c) => c.id), ['fac-rmp-hhb']);
});

test('inaccessible destination: stairs-only node cannot be reached step-free, but can when stairs allowed', () => {
  const blockedRun = plan('node-thc-ent', 'node-stair-shortcut');
  assert.equal(blockedRun.status, 'no_route');
  assert.equal(blockedRun.failure.code, 'stairs');
  const allowed = plan('node-thc-ent', 'node-stair-shortcut', { avoidStairs: false, avoidSteepSlopes: false });
  assert.equal(allowed.status, 'ok');
  assert.equal(allowed.primary.stepFree, false);
});

test('alternative route differs from the primary and is still step-free', () => {
  const r = plan('node-thc-ent', 'node-sel-north');
  assert.ok(r.alternative);
  assert.notDeepEqual(r.alternative.nodeIds, r.primary.nodeIds);
  assert.equal(r.alternative.stepFree, true);
  assert.ok(r.alternative.totalDistanceMeters >= r.primary.totalDistanceMeters);
});

test('same location and invalid ids are handled without crashing', () => {
  assert.equal(plan('node-thc-ent', 'node-thc-ent').status, 'same_location');
  assert.equal(plan('node-thc-ent', 'nope').status, 'invalid');
  assert.equal(plan('', 'node-thc-ent').status, 'invalid');
});

test('a resolved issue no longer blocks; an open high issue does', () => {
  const issues = [{ id: 'x', status: 'open', severity: 'high', facilityId: 'fac-rmp-thc' }];
  assert.ok(getBlockedFacilityIds([], issues).has('fac-rmp-thc'));
  assert.ok(!getBlockedFacilityIds([], [{ ...issues[0], status: 'resolved' }]).has('fac-rmp-thc'));
  const eff = getEffectiveFacilities(D.FACILITIES, issues).find((f) => f.id === 'fac-rmp-thc');
  assert.equal(eff.status, 'out_of_service');
  assert.equal(eff.statusSource, 'issue');
});

test('route steps are oriented and start/finish correctly (including reversed edges)', () => {
  const r = plan('node-sel-north', 'node-thc-ent'); // reverse direction of the sample route
  assert.equal(r.status, 'ok');
  const steps = buildRouteSteps(r.primary, { nodes: D.CAMPUS_NODES, facilities: D.FACILITIES });
  assert.equal(steps[0].kind, 'start');
  assert.equal(steps.at(-1).kind, 'arrive');
  assert.equal(steps.length, r.primary.segments.length + 2);
  assert.ok(steps.every((s) => s.text.length > 5));
});

test('profile options: general profile allows stairs, wheelchair does not', () => {
  assert.equal(routeOptionsFromProfile({ mobilityProfile: 'wheelchair', preferences: {} }).avoidStairs, true);
  assert.equal(routeOptionsFromProfile({ mobilityProfile: 'general', preferences: {} }).avoidStairs, false);
  assert.equal(routeOptionsFromProfile({ mobilityProfile: 'wheelchair', preferences: { maxSlopePercent: 8.3 } }).maxAllowedSlope, 8.3);
});
