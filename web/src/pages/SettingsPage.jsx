import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, LogOut, RotateCcw, Trash2, Volume2 } from 'lucide-react';
import { Alert, ConfirmDialog, Field, PageHeader, Switch } from '../components/common/ui.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useVoice } from '../hooks/useVoice.js';
import { DEMO_ACCOUNTS } from '../utils/demoStore.js';
import { MOBILITY_PROFILES, SLOPE_CHOICES, resolvePlace } from '../utils/domain.js';

const FAQ = [
  ['How does AccessWay choose a route?', 'It searches the campus walkway graph for the shortest path that avoids stairs, segments steeper than your slope limit (6% by default) and any ramp or elevator that is out of service or has an open high-severity report. It also offers a second route when one exists.'],
  ['Why does it say there is no route?', 'Either a required facility is blocked, every path includes a slope steeper than your limit, or the place is only reachable by stairs. The message names the cause and offers a choice, such as allowing a slightly steeper ramp for one trip.'],
  ['What does a high-severity report do?', 'If it names a specific ramp or elevator and is still open, that facility is treated as blocked for everyone. Resolving the report restores it.'],
  ['How do I use voice guidance?', 'Open the route planner, choose a destination and select Start guidance. Each step is spoken and shown as text. Change speed or turn it off in Settings. Voice needs a browser that supports speech synthesis.'],
  ['Where is my data stored?', 'In Demo Mode everything stays in this browser (local storage). Nothing is sent anywhere. Clearing site data or using Reset demo data restores the original sample campus.'],
];

export default function SettingsPage() {
  const { profile, preferences, session, buildings, classrooms, meta, mode, updatePreferences, setMobilityProfile, updateProfile, toggleSavedPlace, resetDemo, signOut } = useAppData();
  const toast = useToast();
  const navigate = useNavigate();
  const voice = useVoice();
  const [name, setName] = useState(profile.displayName);
  const [nameErr, setNameErr] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const saved = profile.savedPlaceIds.map((id) => resolvePlace(id, buildings, classrooms)).filter(Boolean);
  const demo = DEMO_ACCOUNTS[0];

  const saveName = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return setNameErr('Enter at least 2 characters.');
    setNameErr('');
    const r = await updateProfile({ displayName: name.trim() });
    r.ok ? toast.success('Profile name saved.') : toast.error(r.error);
  };
  const pref = (patch, msg) => updatePreferences(patch).then((r) => { if (!r.ok) toast.error(r.error); else if (msg) toast.success(msg); });

  return (
    <>
      <PageHeader title="Settings and help" description="Your preferences are saved on this device and applied across the whole app." />
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <section className="card p-5 space-y-4" aria-labelledby="s-prof">
            <h2 id="s-prof" className="font-bold text-lg">Profile and mobility needs</h2>
            <form onSubmit={saveName} className="flex flex-wrap gap-2 items-end">
              <div className="flex-1 min-w-[200px]"><Field label="Display name" htmlFor="dn" error={nameErr}><input id="dn" className="field" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(nameErr)} /></Field></div>
              <button type="submit" className="btn btn-secondary">Save name</button>
            </form>
            <fieldset><legend className="label">Routing profile</legend>
              <div className="space-y-2">
                {MOBILITY_PROFILES.map((p) => (
                  <label key={p.value} className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer ${profile.mobilityProfile === p.value ? 'border-brand-teal bg-brand-teal-soft' : 'border-brand-border'}`}>
                    <input type="radio" name="mobility" className="mt-1 h-5 w-5 accent-[rgb(var(--aw-teal))]" checked={profile.mobilityProfile === p.value} onChange={() => { setMobilityProfile(p.value); updatePreferences({ avoidStairs: p.routing.avoidStairs, preferIndoor: p.routing.preferIndoor }); toast.success(`Profile set to ${p.label}.`); }} />
                    <span><span className="block font-semibold">{p.label}</span><span className="block text-sm text-brand-muted">{p.description}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="card p-5" aria-labelledby="s-route">
            <h2 id="s-route" className="font-bold text-lg mb-2">Route defaults</h2>
            <Field label="Default steepest slope" htmlFor="ds" hint="6% is the default. Higher limits allow steeper ramps such as Hawthorne Courtyard (7.8%).">
              <select id="ds" className="field" value={preferences.maxSlopePercent} onChange={(e) => pref({ maxSlopePercent: Number(e.target.value), avoidSteepSlopes: true }, 'Default slope limit saved.')}>
                {SLOPE_CHOICES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
            <div className="divide-y divide-brand-border">
              <Switch id="s-stairs" checked={preferences.avoidStairs} onChange={(v) => pref({ avoidStairs: v })} label="Avoid stairs" description="Only use step-free connections." />
              <Switch id="s-indoor" checked={preferences.preferIndoor} onChange={(v) => pref({ preferIndoor: v })} label="Prefer indoor links" description="Favor sheltered passages when distances are close." />
            </div>
          </section>

          <section className="card p-5" aria-labelledby="s-saved">
            <h2 id="s-saved" className="font-bold text-lg mb-3">Saved places</h2>
            {saved.length === 0 ? <p className="text-sm text-brand-muted">Nothing saved. Save places from the finder, map or building pages.</p> : (
              <ul className="divide-y divide-brand-border">{saved.map((p) => <li key={p.id} className="py-2 flex items-center gap-3"><span className="flex-1 min-w-0"><span className="block font-semibold text-sm">{p.name}</span><span className="block text-xs text-brand-muted truncate">{p.sub}</span></span><button type="button" className="btn btn-secondary btn-sm" aria-label={`Remove ${p.name}`} onClick={() => { toggleSavedPlace(p.id); toast.info(`${p.name} removed.`); }}><Trash2 className="w-4 h-4" aria-hidden="true" /> Remove</button></li>)}</ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-5" aria-labelledby="s-disp">
            <h2 id="s-disp" className="font-bold text-lg">Display</h2>
            <div className="divide-y divide-brand-border">
              <Switch id="s-hc" checked={preferences.highContrast} onChange={(v) => pref({ highContrast: v })} label="High contrast" description="Black background, white text and yellow accents (AAA contrast)." />
              <Switch id="s-rm" checked={preferences.reducedMotion} onChange={(v) => pref({ reducedMotion: v })} label="Reduce motion" description="Turns off animations such as the drawing route line." />
            </div>
            <div className="pt-3">
              <label htmlFor="ts" className="label">Text size: {Math.round(preferences.textScale * 100)}%</label>
              <input id="ts" type="range" min="1" max="1.6" step="0.1" value={preferences.textScale} onChange={(e) => pref({ textScale: Number(e.target.value) })} className="w-full h-11 accent-[rgb(var(--aw-teal))]" aria-valuetext={`${Math.round(preferences.textScale * 100)} percent`} />
              <p className="hint">Everything on every page scales with this setting.</p>
            </div>
          </section>

          <section className="card p-5" aria-labelledby="s-voice">
            <h2 id="s-voice" className="font-bold text-lg">Voice guidance</h2>
            {!voice.supported && <Alert tone="info" className="mt-2">This browser does not support speech synthesis. Directions will still be shown as text.</Alert>}
            <Switch id="s-voice-on" checked={preferences.voiceEnabled} onChange={(v) => pref({ voiceEnabled: v })} label="Speak directions" description="Reads route steps aloud during guidance." />
            <Field label="Speech speed" htmlFor="sr">
              <select id="sr" className="field" value={preferences.speechRate} onChange={(e) => pref({ speechRate: Number(e.target.value) })}>
                {[[0.75, 'Slow'], [1, 'Normal'], [1.25, 'Fast'], [1.5, 'Very fast']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <button type="button" className="btn btn-secondary mt-3" onClick={() => voice.speak('Voice guidance is working. In fifty meters, follow the covered ramp to the library.')} disabled={!voice.supported || !voice.enabled}><Volume2 className="w-4 h-4" aria-hidden="true" /> Play test sentence</button>
          </section>

          <section className="card p-5 space-y-3" aria-labelledby="s-data">
            <h2 id="s-data" className="font-bold text-lg flex items-center gap-2"><Database className="w-5 h-5 text-brand-teal" aria-hidden="true" /> Data and account</h2>
            <dl className="text-sm grid grid-cols-[auto_1fr] gap-x-3 gap-y-1"><dt className="text-brand-muted">Mode</dt><dd className="font-semibold">{mode === 'demo' ? 'Demo Mode (local storage)' : 'Firebase'}</dd><dt className="text-brand-muted">Dataset</dt><dd>{meta.lastSyncedLabel}</dd><dt className="text-brand-muted">Signed in</dt><dd>{session.email}</dd></dl>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => setConfirmReset(true)}><RotateCcw className="w-4 h-4" aria-hidden="true" /> Reset demo data</button>
              <button type="button" className="btn btn-secondary" onClick={async () => { await signOut(); navigate('/'); }}><LogOut className="w-4 h-4" aria-hidden="true" /> Sign out</button>
            </div>
          </section>
        </div>
      </div>

      <section className="mt-8" aria-labelledby="help-h">
        <h2 id="help-h" className="text-2xl font-display font-extrabold mb-4">Help</h2>
        <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6">
          <div className="card divide-y divide-brand-border">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group p-4"><summary className="cursor-pointer font-semibold min-h-[32px] list-none flex justify-between gap-3">{q}<span aria-hidden="true" className="text-brand-teal group-open:rotate-45 transition-transform text-xl leading-none">+</span></summary><p className="mt-2 text-sm text-brand-muted">{a}</p></details>
            ))}
          </div>
          <div className="space-y-4">
            <div className="card p-5"><h3 className="font-bold mb-2">Keyboard shortcuts</h3><ul className="text-sm space-y-1.5"><li><kbd className="tag">Tab</kbd> move between controls and map items</li><li><kbd className="tag">Enter</kbd> or <kbd className="tag">Space</kbd> activate a map item</li><li><kbd className="tag">Esc</kbd> close menus and dialogs</li><li>Use the first Tab on any page to reach &quot;Skip to main content&quot;</li></ul></div>
            <div className="card p-5 text-sm space-y-2"><h3 className="font-bold">About the data</h3><p>{meta.disclaimer}</p><p className="text-brand-muted">Demo login: <span className="font-mono">{demo.email}</span> / <span className="font-mono">{demo.password}</span></p></div>
          </div>
        </div>
      </section>

      <ConfirmDialog open={confirmReset} title="Reset all demo data?" tone="danger" confirmLabel="Reset demo data" onCancel={() => setConfirmReset(false)}
        onConfirm={async () => { setConfirmReset(false); const r = await resetDemo(); r.ok ? toast.success('Demo data restored to the original AccessWay University sample.') : toast.error(r.error); }}>
        This restores the original reports, facility statuses, saved places, recent routes and settings. You will stay signed in.
      </ConfirmDialog>
    </>
  );
}
