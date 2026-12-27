import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, Contrast, Database, LayoutDashboard, Layers, LogOut, Map as MapIcon, Megaphone, Menu, Route as RouteIcon, Search, Settings, Toilet, Volume2, VolumeX, X } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo.jsx';
import { useAppData } from '../../context/AppDataContext.jsx';

export const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, title: 'Dashboard' },
  { to: '/map', label: 'Campus map', icon: MapIcon, title: 'Campus map' },
  { to: '/route', label: 'Route planner', icon: RouteIcon, title: 'Route planner' },
  { to: '/finder', label: 'Building finder', icon: Search, title: 'Building and classroom finder' },
  { to: '/facilities', label: 'Ramps & elevators', icon: Layers, title: 'Ramps and elevators' },
  { to: '/washrooms', label: 'Washrooms', icon: Toilet, title: 'Accessible washrooms' },
  { to: '/report', label: 'Report an issue', icon: Megaphone, title: 'Report an issue' },
  { to: '/alerts', label: 'Alerts & tracker', icon: AlertTriangle, title: 'Alerts and issue tracker' },
  { to: '/settings', label: 'Settings & help', icon: Settings, title: 'Settings and help' },
];

function titleFor(pathname) {
  if (pathname.startsWith('/buildings/')) return 'Building details';
  return NAV.find((n) => pathname.startsWith(n.to))?.title || 'AccessWay';
}

function SideNav({ onNavigate }) {
  const { issues, session, signOut } = useAppData();
  const navigate = useNavigate();
  const openCount = issues.filter((i) => i.status !== 'resolved').length;
  return (
    <div className="flex flex-col h-full bg-brand-side text-brand-side-ink">
      <div className="px-5 pt-5 pb-4">
        <BrandLogo tone="light" subtitle="Accessible campus navigation" />
      </div>
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 space-y-0.5">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 min-h-[44px] px-3 rounded-xl text-sm font-semibold transition-colors ${isActive ? 'bg-brand-teal text-brand-onteal' : 'text-brand-side-ink hover:bg-white/10'}`
            }
          >
            <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="flex-1">{label}</span>
            {to === '/alerts' && openCount > 0 && (
              <span className="min-w-[24px] px-1.5 h-6 rounded-full bg-brand-surface text-brand-navy text-xs font-extrabold grid place-items-center" aria-label={`${openCount} open alerts`}>{openCount}</span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="p-3 border-t border-white/15">
        <div className="flex items-center gap-3 px-2 py-2">
          <span className="h-9 w-9 rounded-full bg-brand-teal text-brand-onteal grid place-items-center text-sm font-extrabold" aria-hidden="true">{session?.displayName?.[0] || '?'}</span>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{session?.displayName}</p>
            <p className="text-xs text-brand-side-muted truncate">{session?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            await signOut();
            navigate('/');
          }}
          className="w-full flex items-center gap-3 min-h-[44px] px-3 rounded-xl text-sm font-semibold text-brand-side-ink hover:bg-white/10"
        >
          <LogOut className="w-5 h-5" aria-hidden="true" /> Sign out
        </button>
      </div>
    </div>
  );
}

export function AppShell() {
  const { meta, preferences, updatePreferences } = useAppData();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState(false);
  const [query, setQuery] = useState('');
  const mainRef = useRef(null);
  const menuBtn = useRef(null);
  const first = useRef(true);
  const title = titleFor(location.pathname);

  useEffect(() => {
    document.title = `${title} – AccessWay`;
    setDrawer(false);
    if (first.current) {
      first.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [location.pathname, title]);

  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setDrawer(false);
        menuBtn.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer]);

  const scale = preferences.textScale || 1;
  const setScale = (n) => updatePreferences({ textScale: Math.min(1.6, Math.max(1, Number(n.toFixed(1)))) });

  return (
    <div className="min-h-screen">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-brand-navy focus:text-brand-onnavy focus:font-semibold">
        Skip to main content
      </a>

      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-30" aria-label="Sidebar">
        <SideNav />
      </aside>

      {drawer && (
        <div className="lg:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="w-72 max-w-[85%] shadow-elevated aw-pop"><SideNav onNavigate={() => setDrawer(false)} /></div>
          <button type="button" className="flex-1 bg-black/60" aria-label="Close menu" onClick={() => setDrawer(false)} />
        </div>
      )}

      <div className="lg:pl-64">
        <div role="region" aria-label="Demo mode notice" className="bg-brand-side text-brand-side-ink px-4 py-1.5 text-xs">
          <div className="max-w-7xl mx-auto flex items-center gap-2">
            <Database className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span><strong>{meta.universityName} is a fictional campus.</strong> Demo Mode: everything you do is saved on this device only.</span>
          </div>
        </div>

        <header className="sticky top-0 z-20 bg-brand-surface/95 backdrop-blur border-b border-brand-border no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[64px] flex items-center gap-3">
            <button ref={menuBtn} type="button" className="lg:hidden btn btn-secondary !px-3" onClick={() => setDrawer(true)} aria-label="Open navigation menu" aria-expanded={drawer}>
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <form
              role="search"
              className="flex-1 max-w-md relative"
              onSubmit={(e) => {
                e.preventDefault();
                navigate(`/finder?q=${encodeURIComponent(query.trim())}`);
                setQuery('');
              }}
            >
              <label htmlFor="global-search" className="sr-only">Search buildings and classrooms</label>
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" aria-hidden="true" />
              <input id="global-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search buildings or rooms" className="field !pl-9" />
            </form>
            <div className="ml-auto flex items-center gap-1.5" role="toolbar" aria-label="Accessibility quick controls">
              <button type="button" className="btn btn-secondary !px-3" onClick={() => updatePreferences({ highContrast: !preferences.highContrast })} aria-pressed={preferences.highContrast} title="Toggle high contrast">
                <Contrast className="w-4 h-4" aria-hidden="true" />
                <span className="hidden md:inline">{preferences.highContrast ? 'Standard view' : 'High contrast'}</span>
                <span className="sr-only md:hidden">High contrast</span>
              </button>
              <div className="hidden sm:flex items-center rounded-xl border border-brand-field overflow-hidden" role="group" aria-label={`Text size ${Math.round(scale * 100)} percent`}>
                <button type="button" className="min-h-[42px] min-w-[44px] text-sm font-bold hover:bg-brand-bg disabled:opacity-40" disabled={scale <= 1} onClick={() => setScale(scale - 0.1)} aria-label="Decrease text size">A−</button>
                <span className="px-2 text-xs font-semibold text-brand-muted tabular-nums" aria-hidden="true">{Math.round(scale * 100)}%</span>
                <button type="button" className="min-h-[42px] min-w-[44px] text-base font-bold hover:bg-brand-bg disabled:opacity-40" disabled={scale >= 1.6} onClick={() => setScale(scale + 0.1)} aria-label="Increase text size">A+</button>
              </div>
              <button type="button" className="btn btn-secondary !px-3" onClick={() => updatePreferences({ voiceEnabled: !preferences.voiceEnabled })} aria-pressed={preferences.voiceEnabled} title="Toggle voice guidance">
                {preferences.voiceEnabled ? <Volume2 className="w-4 h-4" aria-hidden="true" /> : <VolumeX className="w-4 h-4" aria-hidden="true" />}
                <span className="sr-only">Voice guidance {preferences.voiceEnabled ? 'on' : 'off'}</span>
              </button>
            </div>
          </div>
        </header>

        <main id="main-content" ref={mainRef} tabIndex={-1} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 outline-none">
          <p className="sr-only" role="status" aria-live="polite">{title} page loaded</p>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
