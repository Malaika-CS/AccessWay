import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeftRight, ArrowUpDown, Check, ChevronLeft, ChevronRight, Footprints, Flag, Play, Square, Star, TrendingUp, Volume2, Navigation } from 'lucide-react';
import { CampusMap, MapLegend } from '../components/map/CampusMap.jsx';
import { Alert, EmptyState, Field, PageHeader, Switch } from '../components/common/ui.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useVoice } from '../hooks/useVoice.js';
import { buildRouteSteps, findAccessibleRoutes, routeSummarySpeech } from '../utils/pathfinder.js';
import { SLOPE_CHOICES, getRouteLocations, resolvePlace, routeOptionsFromProfile } from '../utils/domain.js';

const KIND_ICON = { start: Navigation, walk: Footprints, ramp: TrendingUp, elevator: ArrowUpDown, arrive: Flag };

export default function RoutePlannerPage() {
  const { buildings, classrooms, graph, facilities, issues, profile, addRecentRoute, toggleSavedPlace, updatePreferences } = useAppData();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const voice = useVoice();
  const locations = useMemo(() => getRouteLocations(graph.nodes, buildings), [graph.nodes, buildings]);
  const groups = useMemo(() => [...new Set(locations.map((l) => l.group))], [locations]);
  const valid = (id) => locations.some((l) => l.nodeId === id);

  const [from, setFrom] = useState(valid(params.get('from')) ? params.get('from') : 'node-thc-ent');
  const [to, setTo] = useState(valid(params.get('to')) ? params.get('to') : '');
  const [opts, setOpts] = useState(() => routeOptionsFromProfile(profile));
  const [which, setWhich] = useState('primary');
  const [guided, setGuided] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const f = params.get('from');
    const t = params.get('to');
    if (valid(f)) setFrom(f);
    if (valid(t)) setTo(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const plan = useMemo(
    () => (to ? findAccessibleRoutes({ startNodeId: from, endNodeId: to, nodes: graph.nodes, edges: graph.edges, facilities, issues, options: opts }) : null),
    [from, to, opts, graph, facilities, issues]
  );
  const route = plan?.status === 'ok' ? (which === 'alternative' && plan.alternative ? plan.alternative : plan.primary) : null;
  const steps = useMemo(() => (route ? buildRouteSteps(route, { nodes: graph.nodes, facilities }) : []), [route, graph.nodes, facilities]);
  const label = (id) => locations.find((l) => l.nodeId === id)?.label || id;

  useEffect(() => {
    setWhich('primary');
    setGuided(false);
    setStepIdx(0);
    voice.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, opts]);

  const remember = () => {
    if (route) addRecentRoute({ fromId: from, toId: to, fromLabel: label(from), toLabel: label(to), distanceMeters: route.totalDistanceMeters, minutes: route.estimatedMinutes });
  };
  const speakStep = (i) => voice.speak(steps[i].text + (steps[i].warnings?.length ? ` Note: ${steps[i].warnings.join('. ')}.` : ''));

  const startGuidance = () => {
    remember();
    setGuided(true);
    setStepIdx(0);
    if (voice.enabled && voice.supported) speakStep(0);
    else voice.speak(steps[0].text);
  };
  const goStep = (i) => {
    const n = Math.min(steps.length - 1, Math.max(0, i));
    setStepIdx(n);
    speakStep(n);
  };
  const readAll = () => {
    remember();
    voice.speak(`${routeSummarySpeech(route, label(from), label(to))} ${steps.map((s) => s.text).join(' ')}`);
  };

  const setPair = (f, t) => {
    setFrom(f);
    setTo(t);
    const next = new URLSearchParams();
    if (f) next.set('from', f);
    if (t) next.set('to', t);
    setParams(next, { replace: true });
  };
  const savedPlaces = profile.savedPlaceIds.map((id) => resolvePlace(id, buildings, classrooms)).filter((p) => p?.nodeId);
  const toBuildingId = graph.nodes.find((n) => n.id === to)?.buildingId;
  const f = plan?.failure;

  const Select = ({ id, label: l, value, onChange }) => (
    <Field label={l} htmlFor={id} required>
      <select id={id} className="field" value={value} onChange={(e) => { setTouched(true); onChange(e.target.value); }}>
        <option value="">Choose a place…</option>
        {groups.map((g) => (
          <optgroup key={g} label={g}>{locations.filter((x) => x.group === g).map((x) => <option key={x.nodeId} value={x.nodeId}>{x.label}</option>)}</optgroup>
        ))}
      </select>
    </Field>
  );

  return (
    <>
      <PageHeader title="Route planner" description="Pick two places. AccessWay finds the shortest route that avoids stairs, steep slopes and anything currently blocked." />
      <div className="grid xl:grid-cols-[400px_1fr] gap-6">
        <div className="space-y-4">
          <section className="card p-5 space-y-4" aria-labelledby="where-h">
            <h2 id="where-h" className="font-bold text-lg">Where to?</h2>
            <Select id="from" label="Start" value={from} onChange={(v) => setPair(v, to)} />
            <div className="flex justify-center -my-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPair(to, from)} disabled={!to} aria-label="Swap start and destination"><ArrowLeftRight className="w-4 h-4 rotate-90" aria-hidden="true" /> Swap</button>
            </div>
            <Select id="to" label="Destination" value={to} onChange={(v) => setPair(from, v)} />
            {touched && !to && <p className="text-xs font-semibold text-status-blocked" role="alert">Choose a destination to see a route.</p>}
            {savedPlaces.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-brand-muted mb-1.5">Saved places</p>
                <div className="flex flex-wrap gap-1.5">{savedPlaces.map((p) => <button key={p.id} type="button" className="chip !min-h-[36px] text-xs" onClick={() => setPair(from, p.nodeId)}><Star className="w-3.5 h-3.5" aria-hidden="true" />{p.name}</button>)}</div>
              </div>
            )}
          </section>

          <section className="card p-5 space-y-1" aria-labelledby="opts-h">
            <h2 id="opts-h" className="font-bold text-lg mb-2">Route preferences</h2>
            <Field label="Steepest slope allowed" htmlFor="slope" hint="Applies to this trip. Change your default in Settings.">
              <select id="slope" className="field" value={opts.maxAllowedSlope} onChange={(e) => setOpts((o) => ({ ...o, maxAllowedSlope: Number(e.target.value), avoidSteepSlopes: true }))}>
                {[...SLOPE_CHOICES, ...(SLOPE_CHOICES.some((c) => c.value === opts.maxAllowedSlope) ? [] : [{ value: opts.maxAllowedSlope, label: `${opts.maxAllowedSlope}% (custom)` }])].map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
            <Switch id="o-stairs" checked={opts.avoidStairs} onChange={(v) => setOpts((o) => ({ ...o, avoidStairs: v }))} label="Avoid stairs" description="Only use step-free connections." />
            <Switch id="o-indoor" checked={opts.preferIndoor} onChange={(v) => setOpts((o) => ({ ...o, preferIndoor: v }))} label="Prefer indoor links" description="Favor sheltered, indoor passages." />
          </section>
        </div>

        <div className="space-y-4 min-w-0">
          {!plan && <EmptyState icon={Navigation} title="Choose a destination">Select where you are going and your route will appear here, with directions you can listen to.</EmptyState>}

          {plan && f && (
            <Alert tone={f.code === 'same_location' || f.code === 'invalid' ? 'info' : 'error'} title={f.code === 'same_location' || f.code === 'invalid' ? 'Check your start and destination' : 'No route with your current settings'}
              action={
                <>
                  {f.code === 'slope' && <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpts((o) => ({ ...o, maxAllowedSlope: f.requiredSlopePercent }))}>Allow up to {f.requiredSlopePercent}% for this trip</button>}
                  {f.code === 'stairs' && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpts((o) => ({ ...o, avoidStairs: false, avoidSteepSlopes: false }))}>Allow stairs for this trip</button>}
                  {f.alternativeDestinations?.slice(0, 3).map((a) => <button key={a.nodeId} type="button" className="btn btn-primary btn-sm" onClick={() => setPair(from, a.nodeId)}>Go to {a.label} ({a.distanceMeters} m)</button>)}
                  {toBuildingId && <Link to={`/report?building=${toBuildingId}`} className="btn btn-secondary btn-sm">Report a problem</Link>}
                </>
              }>
              <p>{f.message}</p>
              {f.suggestion && <p className="mt-1">{f.suggestion}</p>}
            </Alert>
          )}

          {route && (
            <>
              <section className="card p-5" aria-labelledby="res-h">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 id="res-h" className="font-display font-extrabold text-xl">{label(from)} to {label(to)}</h2>
                  {plan.alternative && (
                    <div role="tablist" aria-label="Route options" className="inline-flex p-1 rounded-xl bg-brand-bg border border-brand-border">
                      {[['primary', 'Recommended'], ['alternative', 'Alternative']].map(([k, l]) => (
                        <button key={k} role="tab" type="button" aria-selected={which === k} onClick={() => setWhich(k)} className={`min-h-[40px] px-3.5 rounded-lg text-sm font-semibold ${which === k ? 'bg-brand-navy text-brand-onnavy' : ''}`}>{l}</button>
                      ))}
                    </div>
                  )}
                </div>
                <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[['Distance', `${route.totalDistanceMeters} m`], ['Walking time', `about ${route.estimatedMinutes} min`], ['Steepest slope', `${route.maxSlope}%`], ['Step-free', route.stepFree ? 'Yes' : 'No, uses stairs']].map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-brand-bg border border-brand-border p-3"><dt className="text-xs font-semibold text-brand-muted">{k}</dt><dd className="font-display font-extrabold text-lg flex items-center gap-1.5">{k === 'Step-free' && route.stepFree && <Check className="w-5 h-5 text-status-ok" aria-hidden="true" />}{v}</dd></div>
                  ))}
                </dl>
                {plan.avoidedOutages.length > 0 && which === 'primary' && (
                  <Alert tone="warning" title="Routed around an outage" className="mt-4">{plan.avoidedOutages.map((o) => `${o.name} is out of service`).join('. ')}. This route avoids it.</Alert>
                )}
                {plan.cautions.length > 0 && (
                  <Alert tone="warning" title="Use caution on this route" className="mt-3">{plan.cautions.map((c) => c.name).join(', ')}: flagged for caution. Take extra care or choose the alternative if one is shown.</Alert>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {!guided ? <button type="button" className="btn btn-primary" onClick={startGuidance}><Play className="w-4 h-4" aria-hidden="true" /> Start guidance</button> : <button type="button" className="btn btn-secondary" onClick={() => { setGuided(false); voice.stop(); }}><Square className="w-4 h-4" aria-hidden="true" /> End guidance</button>}
                  <button type="button" className="btn btn-secondary" onClick={readAll} disabled={!voice.supported || !voice.enabled}><Volume2 className="w-4 h-4" aria-hidden="true" /> Read route aloud</button>
                  {voice.speaking && <button type="button" className="btn btn-secondary" onClick={voice.stop}>Stop speaking</button>}
                  <button type="button" className="btn btn-secondary" onClick={() => { remember(); toast.success('Route saved to recent routes.'); }}><Star className="w-4 h-4" aria-hidden="true" /> Save route</button>
                </div>
                {!voice.supported && <Alert tone="info" className="mt-3">This browser does not support speech. Directions are still shown as text below.</Alert>}
                {voice.supported && !voice.enabled && (
                  <Alert tone="info" className="mt-3" action={<button type="button" className="btn btn-secondary btn-sm" onClick={() => updatePreferences({ voiceEnabled: true })}>Turn on voice guidance</button>}>Voice guidance is off, so directions will not be spoken.</Alert>
                )}
              </section>

              {guided && (
                <section className="card p-5 border-2 border-brand-teal" aria-labelledby="guide-h">
                  <h2 id="guide-h" className="text-sm font-bold text-brand-teal-dark">Guidance, step {stepIdx + 1} of {steps.length}</h2>
                  <p className="mt-2 text-2xl font-display font-extrabold leading-snug" data-testid="guided-step">{steps[stepIdx].text}</p>
                  <p className="mt-1 text-sm text-brand-muted">{steps[stepIdx].detail}</p>
                  {steps[stepIdx].warnings?.map((w) => <p key={w} className="mt-2 text-sm font-semibold text-status-caution flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" aria-hidden="true" /> {w}</p>)}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" className="btn btn-secondary" onClick={() => goStep(stepIdx - 1)} disabled={stepIdx === 0}><ChevronLeft className="w-4 h-4" aria-hidden="true" /> Previous</button>
                    <button type="button" className="btn btn-primary" onClick={() => goStep(stepIdx + 1)} disabled={stepIdx === steps.length - 1}>Next step <ChevronRight className="w-4 h-4" aria-hidden="true" /></button>
                    <button type="button" className="btn btn-secondary" onClick={() => speakStep(stepIdx)}><Volume2 className="w-4 h-4" aria-hidden="true" /> Repeat</button>
                  </div>
                  <p className="sr-only" aria-live="polite" data-testid="voice-live">{voice.lastSpoken}</p>
                </section>
              )}

              <section className="card p-5" aria-labelledby="steps-h">
                <h2 id="steps-h" className="font-bold text-lg mb-3">Directions</h2>
                <ol className="space-y-3">
                  {steps.map((s, i) => {
                    const Icon = KIND_ICON[s.kind] || Footprints;
                    const active = guided && i === stepIdx;
                    return (
                      <li key={s.id} aria-current={active ? 'step' : undefined} className={`flex gap-3 rounded-xl p-3 border ${active ? 'border-brand-teal bg-brand-teal-soft' : 'border-brand-border'}`}>
                        <span className="h-9 w-9 shrink-0 rounded-lg bg-brand-navy text-brand-onnavy grid place-items-center"><Icon className="w-4 h-4" aria-hidden="true" /></span>
                        <div><p className="font-semibold">{s.text}</p><p className="text-sm text-brand-muted">{s.detail}</p>{s.warnings?.map((w) => <p key={w} className="text-sm font-semibold text-status-caution flex items-center gap-1 mt-0.5"><AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> {w}</p>)}</div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            </>
          )}

          <section className="card p-3 space-y-3" aria-label="Route map">
            <CampusMap buildings={buildings} nodes={graph.nodes} edges={graph.edges} facilities={facilities} route={route} alternative={route && plan.alternative && which === 'primary' ? plan.alternative : null} startNodeId={from} endNodeId={to || null} height="h-[360px] sm:h-[460px]" layers={{ paths: true, ramp: true, elevator: true, washroom: false, labels: true }} label="Map showing the planned route" />
            <MapLegend />
            {route && <p className="text-xs text-brand-muted">Solid teal line is the selected route{plan.alternative && which === 'primary' ? '; the dashed line is the alternative' : ''}. Text directions above describe the same route.</p>}
          </section>
        </div>
      </div>
    </>
  );
}
