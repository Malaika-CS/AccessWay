import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { dataService } from '../services/dataService.js';
import { getEffectiveFacilities } from '../utils/domain.js';

const AppDataContext = createContext(null);

const safe = async (fn) => {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, error: e?.message || 'Something went wrong. Try again.' };
  }
};

export function AppDataProvider({ children }) {
  const [phase, setPhase] = useState('loading'); // loading | ready | error
  const [loadError, setLoadError] = useState('');
  const [snap, setSnap] = useState(null);
  const [facilitiesRaw, setFacilitiesRaw] = useState([]);
  const [issues, setIssues] = useState([]);
  const [profile, setProfile] = useState(null);
  const [session, setSession] = useState(null);
  const [recentRoutes, setRecentRoutes] = useState([]);
  const profileRef = useRef(null);

  const applySnapshot = useCallback((s) => {
    setSnap(s);
    setFacilitiesRaw(s.facilities);
    setIssues(s.issues);
    setProfile(s.profile);
    profileRef.current = s.profile;
    setSession(s.session);
    setRecentRoutes(s.recentRoutes);
  }, []);

  const load = useCallback(async () => {
    setPhase('loading');
    try {
      applySnapshot(await dataService.loadSnapshot());
      setPhase('ready');
    } catch (e) {
      setLoadError(e?.message || 'Local data could not be read.');
      setPhase('error');
    }
  }, [applySnapshot]);

  useEffect(() => {
    load();
  }, [load]);

  const facilities = useMemo(() => getEffectiveFacilities(facilitiesRaw, issues), [facilitiesRaw, issues]);

  const persistProfile = useCallback(async (next) => {
    profileRef.current = next;
    setProfile(next);
    return safe(async () => {
      await dataService.saveProfile(next);
      return { ok: true };
    });
  }, []);

  const actions = useMemo(
    () => ({
      signIn: (creds) =>
        safe(async () => {
          const r = await dataService.signIn(creds);
          if (r.ok) setSession(r.session);
          return r;
        }),
      signOut: async () => {
        await dataService.signOut();
        setSession(null);
      },
      updatePreferences: (patch) => {
        const cur = profileRef.current;
        return persistProfile({ ...cur, preferences: { ...cur.preferences, ...patch } });
      },
      setMobilityProfile: (mobilityProfile) => persistProfile({ ...profileRef.current, mobilityProfile }),
      updateProfile: (patch) => persistProfile({ ...profileRef.current, ...patch }),
      toggleSavedPlace: (id) => {
        const cur = profileRef.current;
        const has = cur.savedPlaceIds.includes(id);
        const savedPlaceIds = has ? cur.savedPlaceIds.filter((x) => x !== id) : [...cur.savedPlaceIds, id];
        persistProfile({ ...cur, savedPlaceIds });
        return !has;
      },
      reportIssue: (input) =>
        safe(async () => {
          const r = await dataService.createIssue(input, `${session?.displayName || 'Demo user'} (Student)`);
          if (r.ok) setIssues(r.issues);
          return r;
        }),
      setIssueStatus: (id, status) =>
        safe(async () => {
          const r = await dataService.setIssueStatus(id, status, session?.displayName);
          if (r.ok) setIssues(r.issues);
          return r;
        }),
      confirmIssue: (id) =>
        safe(async () => {
          const r = await dataService.confirmIssue(id, session?.uid || 'guest');
          if (r.ok) setIssues(r.issues);
          return r;
        }),
      resolveIssue: (id, restoreFacility = true) =>
        safe(async () => {
          const r = await dataService.resolveIssue(id, { restoreFacility, by: session?.displayName });
          if (r.ok) {
            setIssues(r.issues);
            setFacilitiesRaw(await dataService.getFacilities());
          }
          return r;
        }),
      setFacilityStatus: (id, status) =>
        safe(async () => {
          const r = await dataService.setFacilityStatus(id, status);
          if (r.ok) setFacilitiesRaw(r.facilities);
          return r;
        }),
      addRecentRoute: (route) => dataService.addRecentRoute(route).then(setRecentRoutes).catch(() => {}),
      clearRecentRoutes: () => dataService.clearRecentRoutes().then(setRecentRoutes).catch(() => {}),
      resetDemo: () =>
        safe(async () => {
          const s = await dataService.resetDemo();
          applySnapshot(s);
          return { ok: true };
        }),
      reload: load,
    }),
    [persistProfile, session, applySnapshot, load]
  );

  if (phase === 'loading') {
    return (
      <div className="min-h-screen grid place-items-center bg-brand-bg text-brand-ink" role="status" aria-live="polite">
        <div className="flex items-center gap-3 font-semibold">
          <span className="h-5 w-5 rounded-full border-[3px] border-brand-teal border-t-transparent animate-spin" aria-hidden="true" />
          Loading AccessWay…
        </div>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="min-h-screen grid place-items-center bg-brand-bg p-6">
        <div className="card max-w-md p-6 space-y-3" role="alert">
          <h1 className="text-xl font-extrabold">AccessWay could not load your saved data</h1>
          <p className="text-sm text-brand-muted">{loadError} Your saved demo data may be damaged. You can try again, or clear the local demo data and start fresh.</p>
          <div className="flex gap-2 flex-wrap">
            <button className="btn btn-primary" onClick={load}>Try again</button>
            <button
              className="btn btn-secondary"
              onClick={() => {
                Object.keys(window.localStorage).filter((k) => k.startsWith('accessway_')).forEach((k) => window.localStorage.removeItem(k));
                load();
              }}
            >
              Clear local demo data
            </button>
          </div>
        </div>
      </div>
    );
  }

  const value = {
    meta: dataService.getCampusMeta(),
    mode: dataService.getMode(),
    buildings: snap.buildings,
    classrooms: snap.classrooms,
    graph: snap.graph,
    facilities,
    issues,
    profile,
    preferences: profile.preferences,
    session,
    recentRoutes,
    ...actions,
  };
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
