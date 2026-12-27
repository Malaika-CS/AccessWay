import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoStore, DEMO_ACCOUNTS } from '../src/utils/demoStore.js';

const memory = () => {
  const m = new Map();
  return { getItem: async (k) => (m.has(k) ? m.get(k) : null), setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k), _m: m };
};
const valid = { title: 'Door will not open', category: 'door_malfunction', severity: 'medium', description: 'The button needs two presses.', locationDescription: 'Library floor 1', buildingId: 'bld-library', facilityId: null };

test('demo sign in: accepts demo account, rejects wrong password and bad email', async () => {
  const s = createDemoStore(memory());
  assert.equal((await s.signIn({ email: 'x', password: 'y' })).ok, false);
  assert.equal((await s.signIn({ email: DEMO_ACCOUNTS[0].email, password: 'wrong' })).ok, false);
  const ok = await s.signIn({ email: ' ALEX.RIVERA@accessway-uni.edu ', password: DEMO_ACCOUNTS[0].password });
  assert.equal(ok.ok, true);
  assert.equal((await s.loadSnapshot()).session.displayName, 'Alex Rivera');
  await s.signOut();
  assert.equal((await s.loadSnapshot()).session, null);
});

test('issue lifecycle persists across store instances (same storage): create, confirm once, review, resolve', async () => {
  const storage = memory();
  const s = createDemoStore(storage);
  const bad = await s.createIssue({ ...valid, title: 'x' }, 'Alex');
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.title);
  const created = await s.createIssue(valid, 'Alex');
  assert.equal(created.ok, true);
  const id = created.issue.id;

  const s2 = createDemoStore(storage); // simulates an app restart
  let issues = await s2.getIssues();
  assert.equal(issues.length, 6);
  assert.equal(issues[0].id, id);

  assert.equal((await s2.confirmIssue(id, 'u1')).ok, true);
  assert.equal((await s2.confirmIssue(id, 'u1')).ok, false, 'cannot confirm twice');
  assert.equal((await s2.setIssueStatus(id, 'in_review')).ok, true);
  assert.equal((await s2.resolveIssue(id)).ok, true);
  issues = await s2.getIssues();
  const mine = issues.find((i) => i.id === id);
  assert.equal(mine.status, 'resolved');
  assert.equal(mine.confirmationsCount, 2);
  assert.ok(mine.history.length >= 4);
});

test('resolving the Solaris ramp report restores the out-of-service ramp', async () => {
  const s = createDemoStore(memory());
  assert.equal((await s.getFacilities()).find((f) => f.id === 'fac-rmp-sel').status, 'out_of_service');
  const r = await s.resolveIssue('iss-102');
  assert.equal(r.restoredFacilityId, 'fac-rmp-sel');
  assert.equal((await s.getFacilities()).find((f) => f.id === 'fac-rmp-sel').status, 'operational');
});

test('facility status updates persist and can be reset', async () => {
  const storage = memory();
  const s = createDemoStore(storage);
  assert.equal((await s.setFacilityStatus('fac-elv-thc', 'caution')).ok, true);
  assert.equal((await s.setFacilityStatus('nope', 'caution')).ok, false);
  assert.equal((await s.setFacilityStatus('fac-elv-thc', 'broken')).ok, false);
  assert.equal((await createDemoStore(storage).getFacilities()).find((f) => f.id === 'fac-elv-thc').status, 'caution');
  await s.setFacilityStatus('fac-elv-thc', 'operational');
  assert.equal(storage._m.get('accessway_demo_facility_status_v1'), '{}', 'returning to the original status removes the override');
});

test('profile, saved places and recent routes persist; resetDemo restores sample data but keeps the session', async () => {
  const storage = memory();
  const s = createDemoStore(storage);
  await s.signIn({ email: DEMO_ACCOUNTS[0].email, password: DEMO_ACCOUNTS[0].password });
  const snap = await s.loadSnapshot();
  await s.saveProfile({ ...snap.profile, savedPlaceIds: ['bld-curie'], preferences: { ...snap.profile.preferences, highContrast: true, textScale: 1.2 } });
  await s.addRecentRoute({ fromId: 'a', toId: 'b', fromLabel: 'A', toLabel: 'B' });
  await s.addRecentRoute({ fromId: 'a', toId: 'b', fromLabel: 'A', toLabel: 'B' });
  await s.createIssue(valid, 'Alex');

  const again = await createDemoStore(storage).loadSnapshot();
  assert.equal(again.profile.preferences.highContrast, true);
  assert.deepEqual(again.profile.savedPlaceIds, ['bld-curie']);
  assert.equal(again.recentRoutes.length, 1, 'duplicate routes are merged');
  assert.equal(again.profile.preferences.maxSlopePercent, 6, 'default slope limit is 6%');

  const reset = await s.resetDemo();
  assert.equal(reset.issues.length, 5);
  assert.equal(reset.profile.preferences.highContrast, false);
  assert.equal(reset.recentRoutes.length, 0);
  assert.ok(reset.session, 'session survives reset');
});

test('storage failure surfaces a clear error instead of silently losing data', async () => {
  const storage = memory();
  storage.setItem = async () => { throw new Error('quota'); };
  await assert.rejects(() => createDemoStore(storage).createIssue(valid, 'Alex'), /could not save/i);
});
