import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Contrast, Footprints, Megaphone, Route as RouteIcon, ShieldCheck, Volume2 } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo.jsx';
import { CampusMap } from '../components/map/CampusMap.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { findAccessibleRoutes } from '../utils/pathfinder.js';

const FEATURES = [
  { icon: RouteIcon, title: 'Step-free routes that respect your limits', text: 'Pick your slope limit and mobility profile. AccessWay finds the shortest path that avoids stairs and steep ramps, plus a second option.' },
  { icon: ShieldCheck, title: 'Live status for every ramp, elevator and washroom', text: 'Each facility shows Operational, Caution or Out of Service with an icon and a label. Routes reroute around outages automatically.' },
  { icon: Volume2, title: 'Voice guidance, step by step', text: 'Listen to directions or read them on screen. Speech speed is adjustable, and every spoken line is also shown as text.' },
  { icon: Megaphone, title: 'Reports that change routes', text: 'A high-severity report on a ramp or elevator blocks it for everyone until it is resolved, so nobody arrives at a barrier.' },
];

export default function LandingPage() {
  const { buildings, graph, facilities, issues, classrooms, session, preferences, updatePreferences, meta } = useAppData();
  const demo = useMemo(
    () => findAccessibleRoutes({ startNodeId: 'node-thc-ent', endNodeId: 'node-sel-north', nodes: graph.nodes, edges: graph.edges, facilities, issues }),
    [graph, facilities, issues]
  );
  const outages = facilities.filter((f) => f.status === 'out_of_service');
  const cta = session ? { to: '/dashboard', label: 'Open your dashboard' } : { to: '/login', label: 'Try the demo' };

  return (
    <div className="min-h-screen bg-brand-bg">
      <a href="#landing-main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-brand-navy focus:text-brand-onnavy">Skip to main content</a>
      <header className="bg-brand-surface border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[68px] flex items-center justify-between gap-4">
          <BrandLogo subtitle="Accessible campus navigation" />
          <nav aria-label="Landing" className="hidden md:flex items-center gap-6 text-sm font-semibold">
            <a href="#features" className="hover:underline">What it does</a>
            <a href="#how" className="hover:underline">How it works</a>
            <a href="#campus" className="hover:underline">The demo campus</a>
          </nav>
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-secondary !px-3" onClick={() => updatePreferences({ highContrast: !preferences.highContrast })} aria-pressed={preferences.highContrast}>
              <Contrast className="w-4 h-4" aria-hidden="true" /> <span className="hidden sm:inline">{preferences.highContrast ? 'Standard view' : 'High contrast'}</span>
            </button>
            <Link to={cta.to} className="btn btn-primary">{session ? 'Dashboard' : 'Sign in'}</Link>
          </div>
        </div>
      </header>

      <main id="landing-main">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 grid lg:grid-cols-[0.9fr_1.1fr] gap-10 items-center">
          <div className="space-y-6">
            <h1 className="text-4xl sm:text-5xl font-display font-extrabold leading-[1.08]">Find the step-free way across campus, and know it is open before you go.</h1>
            <p className="text-lg text-brand-muted max-w-xl">AccessWay plans routes around stairs, steep ramps and broken elevators using live reports from students and staff. Plan on your desktop. Follow by voice on your phone.</p>
            <div className="flex flex-wrap gap-3">
              <Link to={cta.to} className="btn btn-primary !min-h-[52px] !px-6 text-base">{cta.label} <ArrowRight className="w-4 h-4" aria-hidden="true" /></Link>
              <a href="#how" className="btn btn-secondary !min-h-[52px] !px-6 text-base">See how it works</a>
            </div>
            <p className="text-sm text-brand-muted">Demo Mode runs entirely in your browser with the fictional {meta.universityName}. No account or Firebase setup needed.</p>
          </div>

          <figure className="card p-3 sm:p-4 shadow-elevated" aria-label="Live example route">
            <CampusMap buildings={buildings} nodes={graph.nodes} edges={graph.edges} facilities={facilities} route={demo.primary} alternative={demo.alternative} startNodeId="node-thc-ent" endNodeId="node-sel-north" height="h-[300px] sm:h-[400px]" label="Example step-free route from Turing Hall to Solaris Engineering" layers={{ paths: true, ramp: true, elevator: true, washroom: false, labels: true }} />
            <figcaption className="mt-3 px-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <span className="font-bold">Turing Hall to Solaris North Entry</span>
              {demo.primary && <span className="text-brand-muted">{demo.primary.totalDistanceMeters} m, about {demo.primary.estimatedMinutes} min, step-free, max slope {demo.primary.maxSlope}%</span>}
              {outages.length > 0 && <span className="inline-flex items-center gap-2"><StatusBadge status="out_of_service" label={`${outages.length} facilities out of service`} /></span>}
            </figcaption>
          </figure>
        </section>

        <section id="features" className="bg-brand-surface border-y border-brand-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid lg:grid-cols-[0.8fr_1.2fr] gap-10">
            <div className="lg:sticky lg:top-8 self-start">
              <h2 className="text-3xl font-display font-extrabold">Built around the barriers that actually stop people.</h2>
              <p className="mt-3 text-brand-muted">An HCI semester project that applies Nielsen&apos;s usability heuristics and WCAG guidelines to campus wayfinding.</p>
            </div>
            <ul className="divide-y divide-brand-border">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="py-5 flex gap-4">
                  <span className="h-11 w-11 shrink-0 rounded-xl bg-brand-teal-soft grid place-items-center"><Icon className="w-5 h-5 text-brand-teal-dark" aria-hidden="true" /></span>
                  <div><h3 className="font-display font-bold text-lg">{title}</h3><p className="text-brand-muted mt-1">{text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="how" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <h2 className="text-3xl font-display font-extrabold mb-8">From question to arrival in three steps</h2>
          <ol className="grid md:grid-cols-3 gap-6">
            {[
              { n: 1, t: 'Choose where you are going', d: 'Search a building or classroom, or pick two points on the route planner.' },
              { n: 2, t: 'Review the route and warnings', d: 'See distance, time, steepest slope, cautions and any outage AccessWay routed around.' },
              { n: 3, t: 'Follow it, hear it, report problems', d: 'Step through directions with voice guidance. Found a blocked ramp? Report it in under a minute.' },
            ].map((s) => (
              <li key={s.n} className="border-t-4 border-brand-teal pt-4">
                <span className="text-sm font-bold text-brand-teal-dark">Step {s.n}</span>
                <h3 className="font-display font-bold text-xl mt-1">{s.t}</h3>
                <p className="text-brand-muted mt-1.5">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="campus" className="bg-brand-navy text-brand-onnavy">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid md:grid-cols-[1.2fr_1fr] gap-8 items-center">
            <div>
              <h2 className="text-3xl font-display font-extrabold !text-brand-onnavy">A fictional campus with real-world problems</h2>
              <p className="mt-3 opacity-90 max-w-xl">{meta.universityName} is invented for this project. It includes {buildings.length} buildings, {classrooms.length} classrooms, {facilities.filter((f) => f.type !== 'washroom').length} ramps and elevators, {facilities.filter((f) => f.type === 'washroom').length} accessible washrooms and {issues.filter((i) => i.status !== 'resolved').length} active reports, including a blocked ramp and an elevator outage.</p>
            </div>
            <div className="flex md:justify-end"><Link to={cta.to} className="btn !min-h-[52px] !px-6 text-base bg-brand-surface text-brand-navy hover:opacity-90"><Footprints className="w-5 h-5" aria-hidden="true" /> {cta.label}</Link></div>
          </div>
        </section>
      </main>

      <footer className="bg-brand-surface border-t border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-sm text-brand-muted flex flex-wrap justify-between gap-3">
          <span>AccessWay – HCI semester project.</span>
          <span>{meta.disclaimer}</span>
        </div>
      </footer>
    </div>
  );
}
