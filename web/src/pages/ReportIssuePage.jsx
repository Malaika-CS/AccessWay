import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Send } from 'lucide-react';
import { Alert, Field, PageHeader } from '../components/common/ui.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ISSUE_CATEGORIES, SEVERITIES, validateIssue } from '../utils/domain.js';

export default function ReportIssuePage() {
  const { buildings, facilities, reportIssue } = useAppData();
  const toast = useToast();
  const [params] = useSearchParams();
  const preFac = facilities.find((f) => f.id === params.get('facility'));
  const preBld = preFac?.buildingId || (buildings.some((b) => b.id === params.get('building')) ? params.get('building') : '');
  const empty = { category: '', severity: '', buildingId: preBld, facilityId: preFac?.id || '', title: preFac ? `Problem with ${preFac.name}` : '', locationDescription: preFac ? `${buildings.find((b) => b.id === preFac.buildingId)?.name}, ${preFac.floor}` : '', description: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [submitError, setSubmitError] = useState('');

  const facOptions = useMemo(() => facilities.filter((f) => !form.buildingId || f.buildingId === form.buildingId), [facilities, form.buildingId]);
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value, ...(k === 'buildingId' ? { facilityId: '' } : {}) })); if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined })); };
  const sev = SEVERITIES.find((s) => s.value === form.severity);
  const facility = facilities.find((f) => f.id === form.facilityId);

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateIssue(form);
    setErrors(errs);
    setSubmitError('');
    if (Object.keys(errs).length) {
      document.getElementById(`r-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    const r = await reportIssue(form);
    setBusy(false);
    if (r.ok) {
      setDone(r.issue);
      toast.success('Report submitted. Thank you for helping others.');
    } else if (r.errors) setErrors(r.errors);
    else setSubmitError(r.error);
  };

  if (done) {
    return (
      <>
        <PageHeader title="Report an issue" />
        <section className="card p-8 max-w-2xl text-center space-y-3" aria-live="polite">
          <CheckCircle2 className="w-12 h-12 mx-auto text-status-ok" aria-hidden="true" />
          <h2 className="text-2xl font-display font-extrabold">Report submitted</h2>
          <p className="text-brand-muted">&quot;{done.title}&quot; is now open in the issue tracker.{done.severity === 'high' && done.facilityId ? ' Because it is high severity, routes now avoid this facility until the report is resolved.' : ''}</p>
          <p className="text-sm text-brand-muted">Reference: <span className="font-mono">{done.id}</span></p>
          <div className="flex flex-wrap gap-2 justify-center pt-2">
            <Link to="/alerts" className="btn btn-primary">View in tracker</Link>
            <button type="button" className="btn btn-secondary" onClick={() => { setDone(null); setForm(empty); setErrors({}); }}>Report another issue</button>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Report an issue" description="Tell us about a barrier. Reports show up in the tracker immediately, and high-severity reports on a ramp or elevator reroute everyone." />
      <form onSubmit={submit} noValidate className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="card p-5 space-y-4">
          {Object.keys(errors).filter((k) => errors[k]).length > 0 && <Alert tone="error" title="Fix the highlighted fields">Complete the fields marked below, then submit again.</Alert>}
          {submitError && <Alert tone="error" title="Could not save your report">{submitError}</Alert>}
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="What kind of problem is it?" htmlFor="r-category" error={errors.category} required>
              <select id="r-category" className="field" value={form.category} onChange={set('category')} aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? 'r-category-error' : undefined}><option value="">Choose a category</option>{ISSUE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
            </Field>
            <Field label="How much does it affect access?" htmlFor="r-severity" error={errors.severity} hint={sev?.hint} required>
              <select id="r-severity" className="field" value={form.severity} onChange={set('severity')} aria-invalid={Boolean(errors.severity)} aria-describedby={errors.severity ? 'r-severity-error' : sev ? 'r-severity-hint' : undefined}><option value="">Choose severity</option>{SEVERITIES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
            </Field>
            <Field label="Building" htmlFor="r-buildingId" hint="Optional, but helps others find it.">
              <select id="r-buildingId" className="field" value={form.buildingId} onChange={set('buildingId')}><option value="">Not in a building</option>{buildings.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
            </Field>
            <Field label="Ramp, elevator or washroom" htmlFor="r-facilityId" hint="Pick one if the problem is with a specific facility.">
              <select id="r-facilityId" className="field" value={form.facilityId} onChange={set('facilityId')}><option value="">Not a specific facility</option>{facOptions.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
            </Field>
          </div>
          <Field label="Short title" htmlFor="r-title" error={errors.title} required>
            <input id="r-title" className="field" value={form.title} onChange={set('title')} maxLength={80} aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'r-title-error' : undefined} placeholder="For example: Door button does not work" />
          </Field>
          <Field label="Where exactly?" htmlFor="r-locationDescription" error={errors.locationDescription} required>
            <input id="r-locationDescription" className="field" value={form.locationDescription} onChange={set('locationDescription')} aria-invalid={Boolean(errors.locationDescription)} aria-describedby={errors.locationDescription ? 'r-locationDescription-error' : undefined} placeholder="Building, floor and landmark" />
          </Field>
          <Field label="What did you see?" htmlFor="r-description" error={errors.description} hint={`${form.description.length} characters`} required>
            <textarea id="r-description" rows={5} className="field" value={form.description} onChange={set('description')} aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? 'r-description-error' : 'r-description-hint'} />
          </Field>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="submit" className="btn btn-primary" disabled={busy}><Send className="w-4 h-4" aria-hidden="true" /> {busy ? 'Submitting…' : 'Submit report'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setForm(empty); setErrors({}); }}>Clear form</button>
          </div>
        </div>
        <aside className="card p-5 space-y-3 text-sm" aria-label="What happens next">
          <h2 className="font-bold text-lg">What happens next</h2>
          <p>Your report appears in the issue tracker straight away. Others can confirm it, and staff can mark it in review or resolved.</p>
          {form.severity === 'high' && facility ? <Alert tone="warning" title="This will reroute people">{facility.name} will be treated as blocked in every route until this report is resolved.</Alert> : <p className="text-brand-muted">Only high-severity reports that name a specific ramp or elevator change routes.</p>}
        </aside>
      </form>
    </>
  );
}
