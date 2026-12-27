import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { dataService } from '../services/dataService';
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
  const [phase, setPhase] = useState('loading');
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
      setLoadError(e?.message || 'Saved data could not be read.');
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
        persistProfile({ ...cur, savedPlaceIds: has ? cur.savedPlaceIds.filter((x) => x !== id) : [...cur.savedPlaceIds, id] });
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
          applySnapshot(await dataService.resetDemo());
          return { ok: true };
        }),
      clearDamagedData: async () => {
        await dataService.clearAllLocalData();
        await load();
      },
      reload: load,
    }),
    [persistProfile, session, applySnapshot, load]
  );

  const value = {
    phase,
    loadError,
    ready: phase === 'ready',
    meta: phase === 'ready' ? dataService.getCampusMeta() : null,
    mode: dataService.getMode(),
    buildings: snap?.buildings || [],
    classrooms: snap?.classrooms || [],
    graph: snap?.graph || { nodes: [], edges: [] },
    facilities,
    issues,
    profile,
    preferences: profile?.preferences || {},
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
