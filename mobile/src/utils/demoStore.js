/**
 * AccessWay Demo Store (shared by web + mobile; keep both copies identical)
 * -------------------------------------------------------------------------
 * Persistent local Demo Mode on top of any async key-value storage
 * (localStorage on web, AsyncStorage on mobile). No Firebase required.
 * The returned API mirrors what a Firestore-backed service would expose, so
 * Firebase can be added later behind the same method names.
 */
import {
  BUILDINGS,
  CAMPUS_EDGES,
  CAMPUS_META,
  CAMPUS_NODES,
  CLASSROOMS,
  DEFAULT_USER_PROFILE,
  FACILITIES,
  SAMPLE_ISSUES,
} from '../data/campusData.js';
import { FACILITY_STATUSES, ISSUE_STATUSES, validateIssue } from './domain.js';

export const DEMO_ACCOUNTS = [
  { uid: 'demo-student-01', email: 'alex.rivera@accessway-uni.edu', password: 'AccessWay2026!', displayName: 'Alex Rivera' },
];

export const STORAGE_KEYS = {
  issues: 'accessway_demo_issues_v1',
  profile: 'accessway_demo_profile_v1',
  facilityStatus: 'accessway_demo_facility_status_v1',
  session: 'accessway_demo_session_v1',
  recentRoutes: 'accessway_demo_recent_routes_v1',
};

const PREFERENCE_EXTRAS = { maxSlopePercent: 6, avoidStairs: true, preferIndoor: false };

export function mergeProfile(saved) {
  return {
    ...DEFAULT_USER_PROFILE,
    ...(saved || {}),
    preferences: { ...DEFAULT_USER_PROFILE.preferences, ...PREFERENCE_EXTRAS, ...(saved?.preferences || {}) },
  };
}

export function createDemoStore(storage) {
  async function read(key, fallback) {
    try {
      const raw = await storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  async function write(key, value) {
    try {
      await storage.setItem(key, JSON.stringify(value));
    } catch {
      throw new Error('Your device could not save this change. Free up storage space and try again.');
    }
  }

  const getIssues = () => read(STORAGE_KEYS.issues, SAMPLE_ISSUES);

  async function getFacilities() {
    const overrides = await read(STORAGE_KEYS.facilityStatus, {});
    return FACILITIES.map((f) => (overrides[f.id] ? { ...f, status: overrides[f.id].status, statusUpdatedAt: overrides[f.id].updatedAt } : f));
  }

  const getProfileRaw = async () => mergeProfile(await read(STORAGE_KEYS.profile, null));

  async function loadSnapshot() {
    const [facilities, issues, profile, session, recentRoutes] = await Promise.all([
      getFacilities(),
      getIssues(),
      getProfileRaw(),
      read(STORAGE_KEYS.session, null),
      read(STORAGE_KEYS.recentRoutes, []),
    ]);
    return {
      meta: CAMPUS_META,
      buildings: BUILDINGS,
      classrooms: CLASSROOMS,
      graph: { nodes: CAMPUS_NODES, edges: CAMPUS_EDGES },
      facilities,
      issues,
      profile,
      session,
      recentRoutes,
    };
  }

  return {
    loadSnapshot,
    getIssues,
    getFacilities,

    async signIn({ email, password }) {
      const e = String(email || '').trim().toLowerCase();
      if (!e || !password) return { ok: false, error: 'Enter your email address and password.' };
      if (!/^\S+@\S+\.\S+$/.test(e)) return { ok: false, error: 'Enter a valid email address, for example name@accessway-uni.edu.' };
      const account = DEMO_ACCOUNTS.find((a) => a.email === e && a.password === password);
      if (!account) return { ok: false, error: 'That email and password do not match the demo account. Use the demo credentials shown below the form.' };
      const session = { uid: account.uid, email: account.email, displayName: account.displayName, signedInAt: new Date().toISOString() };
      await write(STORAGE_KEYS.session, session);
      return { ok: true, session };
    },

    async signOut() {
      try {
        await storage.removeItem(STORAGE_KEYS.session);
      } catch {
        /* ignore */
      }
    },

    async saveProfile(profile) {
      await write(STORAGE_KEYS.profile, profile);
      return profile;
    },

    async createIssue(input, reporter) {
      const errors = validateIssue(input);
      if (Object.keys(errors).length) return { ok: false, errors };
      const now = new Date().toISOString();
      const issue = {
        id: `iss-${Date.now()}`,
        title: input.title.trim(),
        category: input.category,
        severity: input.severity,
        status: 'open',
        buildingId: input.buildingId || null,
        facilityId: input.facilityId || null,
        locationDescription: input.locationDescription.trim(),
        description: input.description.trim(),
        reportedBy: reporter || 'Demo user',
        confirmationsCount: 1,
        confirmedBy: [],
        createdAt: now,
        history: [{ at: now, text: 'Reported by ' + (reporter || 'Demo user') }],
      };
      const next = [issue, ...(await getIssues())];
      await write(STORAGE_KEYS.issues, next);
      return { ok: true, issue, issues: next };
    },

    async setIssueStatus(id, status, by = 'Demo user') {
      if (!ISSUE_STATUSES.includes(status)) return { ok: false, error: 'Unknown status.' };
      const issues = await getIssues();
      const at = new Date().toISOString();
      let found = false;
      const next = issues.map((i) => {
        if (i.id !== id) return i;
        found = true;
        return { ...i, status, history: [...(i.history || []), { at, text: `Marked ${status.replace('_', ' ')} by ${by}` }] };
      });
      if (!found) return { ok: false, error: 'That report no longer exists.' };
      await write(STORAGE_KEYS.issues, next);
      return { ok: true, issues: next };
    },

    async confirmIssue(id, uid) {
      const issues = await getIssues();
      const issue = issues.find((i) => i.id === id);
      if (!issue) return { ok: false, error: 'That report no longer exists.' };
      if ((issue.confirmedBy || []).includes(uid)) return { ok: false, error: 'You already confirmed this report.' };
      const at = new Date().toISOString();
      const next = issues.map((i) =>
        i.id === id
          ? { ...i, confirmationsCount: i.confirmationsCount + 1, confirmedBy: [...(i.confirmedBy || []), uid], history: [...(i.history || []), { at, text: 'Another user confirmed this problem' }] }
          : i
      );
      await write(STORAGE_KEYS.issues, next);
      return { ok: true, issues: next };
    },

    /** Resolve a report. Optionally restores an out-of-service facility when nothing else blocks it. */
    async resolveIssue(id, { restoreFacility = true, by = 'Demo user' } = {}) {
      const issues = await getIssues();
      const issue = issues.find((i) => i.id === id);
      if (!issue) return { ok: false, error: 'That report no longer exists.' };
      const at = new Date().toISOString();
      const next = issues.map((i) =>
        i.id === id ? { ...i, status: 'resolved', history: [...(i.history || []), { at, text: `Resolved by ${by}` }] } : i
      );
      await write(STORAGE_KEYS.issues, next);

      let restoredFacilityId = null;
      if (restoreFacility && issue.facilityId) {
        const stillBlocked = next.some((i) => i.id !== id && i.facilityId === issue.facilityId && i.status === 'open' && i.severity === 'high');
        const facilities = await getFacilities();
        const fac = facilities.find((f) => f.id === issue.facilityId);
        if (!stillBlocked && fac && fac.status === 'out_of_service') {
          await this.setFacilityStatus(fac.id, 'operational');
          restoredFacilityId = fac.id;
        }
      }
      return { ok: true, issues: next, restoredFacilityId };
    },

    async setFacilityStatus(id, status) {
      if (!FACILITY_STATUSES.includes(status)) return { ok: false, error: 'Unknown status.' };
      if (!FACILITIES.some((f) => f.id === id)) return { ok: false, error: 'Unknown facility.' };
      const overrides = await read(STORAGE_KEYS.facilityStatus, {});
      const base = FACILITIES.find((f) => f.id === id);
      const nextOverrides = { ...overrides };
      if (base.status === status) delete nextOverrides[id];
      else nextOverrides[id] = { status, updatedAt: new Date().toISOString() };
      await write(STORAGE_KEYS.facilityStatus, nextOverrides);
      return { ok: true, facilities: await getFacilities() };
    },

    async addRecentRoute(route) {
      const existing = await read(STORAGE_KEYS.recentRoutes, []);
      const next = [{ ...route, at: new Date().toISOString() }, ...existing.filter((r) => !(r.fromId === route.fromId && r.toId === route.toId))].slice(0, 6);
      await write(STORAGE_KEYS.recentRoutes, next);
      return next;
    },

    async clearRecentRoutes() {
      await write(STORAGE_KEYS.recentRoutes, []);
      return [];
    },

    /** Restore the original AccessWay University sample data. The signed-in session is kept. */
    async resetDemo() {
      for (const key of [STORAGE_KEYS.issues, STORAGE_KEYS.profile, STORAGE_KEYS.facilityStatus, STORAGE_KEYS.recentRoutes]) {
        try {
          await storage.removeItem(key);
        } catch {
          /* ignore */
        }
      }
      return loadSnapshot();
    },
  };
}
