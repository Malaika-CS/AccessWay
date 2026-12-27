import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import FacilityCard from '../components/FacilityCard';
import StatusBadge, { SeverityBadge } from '../components/StatusBadge';
import { Alert, AppText, Button, Card, Chip, ChipRow, ConfirmModal, EmptyState, Field, Header, Row, Screen, Segmented, SelectField } from '../components/ui';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../context/ToastContext';
import { goMap, goRoute } from '../navigation/helpers';
import { findAccessibleRoutes } from '../utils/pathfinder.js';
import { ISSUE_CATEGORIES, SEVERITIES, formatDateTime, getRouteLocations, routeOptionsFromProfile, sortIssues, validateIssue } from '../utils/domain.js';

const FEATURES = [['genderNeutral', 'Gender neutral'], ['grabBars', 'Grab bars'], ['pullCord', 'Pull cord'], ['changingTable', 'Changing table']];

function Washrooms({ navigation }) {
  const { colors } = useAccessibility();
  const { facilities, buildings, graph, issues, profile } = useAppData();
  const locations = useMemo(() => getRouteLocations(graph.nodes, buildings).map((l) => ({ value: l.nodeId, label: l.label, group: l.group })), [graph.nodes, buildings]);
  const [from, setFrom] = useState('node-thc-ent');
  const [needs, setNeeds] = useState({});
  const rows = useMemo(() => {
    const opts = routeOptionsFromProfile(profile);
    return facilities.filter((f) => f.type === 'washroom').filter((f) => Object.entries(needs).every(([k, on]) => !on || f.specs[k])).map((f) => {
      if (f.nodeId === from) return { f, distance: 0 };
      const r = findAccessibleRoutes({ startNodeId: from, endNodeId: f.nodeId, nodes: graph.nodes, edges: graph.edges, facilities, issues, options: opts });
      return { f, distance: r.primary ? r.primary.totalDistanceMeters : null };
    }).sort((a, b) => (a.distance ?? 1e9) - (b.distance ?? 1e9));
  }, [facilities, graph, issues, profile, from, needs]);
  return (
    <>
      <SelectField testID="wash-from" label="Nearest to" value={from} onChange={setFrom} options={locations} hint="Distances use your routing profile and avoid blocked facilities." />
      <ChipRow>{FEATURES.map(([k, l]) => <Chip key={k} label={l} selected={!!needs[k]} onPress={() => setNeeds((n) => ({ ...n, [k]: !n[k] }))} />)}</ChipRow>
      <AppText variant="small" color={colors.muted} accessibilityLiveRegion="polite" testID="wash-count">{rows.length} washroom{rows.length === 1 ? '' : 's'} match</AppText>
      {rows.length === 0 && <EmptyState icon="water" title="No washrooms match all of those needs" action={<Button label="Clear requirements" onPress={() => setNeeds({})} />}>Remove a requirement to see more options.</EmptyState>}
      {rows.map(({ f, distance }) => <FacilityCard key={f.id} facility={f} distance={distance} building={buildings.find((b) => b.id === f.buildingId)} onShowMap={() => goMap(navigation, { facilityId: f.id })} onRoute={() => goRoute(navigation, { to: f.nodeId })} />)}
    </>
  );
}

function ReportForm({ params, setTab }) {
  const { colors } = useAccessibility();
  const { buildings, facilities, reportIssue } = useAppData();
  const toast = useToast();
  const preFac = facilities.find((f) => f.id === params.facilityId);
  const preBld = preFac?.buildingId || params.buildingId || '';
  const make = () => ({ category: '', severity: '', buildingId: preBld, facilityId: preFac?.id || '', title: preFac ? `Problem with ${preFac.name}` : '', locationDescription: preFac ? `${buildings.find((b) => b.id === preFac.buildingId)?.name}, ${preFac.floor}` : '', description: '' });
  const [form, setForm] = useState(make);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [submitError, setSubmitError] = useState('');
  useEffect(() => { setForm(make()); setErrors({}); setDone(null); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [params.ts]);

  const set = (k) => (v) => { setForm((f) => ({ ...f, [k]: v, ...(k === 'buildingId' ? { facilityId: '' } : {}) })); if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined })); };
  const facOptions = [{ value: '', label: 'Not a specific facility' }, ...facilities.filter((f) => !form.buildingId || f.buildingId === form.buildingId).map((f) => ({ value: f.id, label: f.name }))];
  const sev = SEVERITIES.find((s) => s.value === form.severity);
  const facility = facilities.find((f) => f.id === form.facilityId);

  const submit = async () => {
    const errs = validateIssue(form);
    setErrors(errs);
    setSubmitError('');
    if (Object.keys(errs).length) return;
    setBusy(true);
    const r = await reportIssue(form);
    setBusy(false);
    if (r.ok) { setDone(r.issue); toast.success('Report submitted. Thank you for helping others.'); }
    else if (r.errors) setErrors(r.errors);
    else setSubmitError(r.error);
  };

  if (done) {
    return (
      <Card tone="ok" testID="report-success">
        <AppText variant="h2">Report submitted</AppText>
        <AppText variant="small">&quot;{done.title}&quot; is now open in the issue tracker.{done.severity === 'high' && done.facilityId ? ' Because it is high severity, routes now avoid this facility until the report is resolved.' : ''}</AppText>
        <AppText variant="caption" color={colors.muted}>Reference: {done.id}</AppText>
        <Row><Button label="View in tracker" onPress={() => setTab('tracker')} /><Button variant="secondary" label="Report another" onPress={() => { setDone(null); setForm(make()); }} /></Row>
      </Card>
    );
  }
  const errCount = Object.values(errors).filter(Boolean).length;
  return (
    <>
      {errCount > 0 && <Alert tone="error" title="Fix the highlighted fields">Complete the fields marked below, then submit again.</Alert>}
      {!!submitError && <Alert tone="error" title="Could not save your report">{submitError}</Alert>}
      <SelectField testID="report-category" label="What kind of problem is it? (required)" value={form.category} onChange={set('category')} options={ISSUE_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))} placeholder="Choose a category" error={errors.category} />
      <SelectField testID="report-severity" label="How much does it affect access? (required)" value={form.severity} onChange={set('severity')} options={SEVERITIES.map((s) => ({ value: s.value, label: s.label }))} placeholder="Choose severity" error={errors.severity} hint={sev?.hint} />
      <SelectField label="Building" value={form.buildingId} onChange={set('buildingId')} options={[{ value: '', label: 'Not in a building' }, ...buildings.map((b) => ({ value: b.id, label: b.name }))]} />
      <SelectField label="Ramp, elevator or washroom" value={form.facilityId} onChange={set('facilityId')} options={facOptions} />
      <Field testID="report-title" label="Short title (required)" value={form.title} onChangeText={set('title')} error={errors.title} maxLength={80} autoCapitalize="sentences" placeholder="For example: Door button does not work" />
      <Field testID="report-location" label="Where exactly? (required)" value={form.locationDescription} onChangeText={set('locationDescription')} error={errors.locationDescription} autoCapitalize="sentences" placeholder="Building, floor and landmark" />
      <Field testID="report-description" label="What did you see? (required)" value={form.description} onChangeText={set('description')} error={errors.description} multiline autoCapitalize="sentences" hint={`${form.description.length} characters`} />
      {form.severity === 'high' && facility && <Alert tone="warning" title="This will reroute people">{facility.name} will be treated as blocked in every route until this report is resolved.</Alert>}
      <Button testID="report-submit" label={busy ? 'Submitting…' : 'Submit report'} icon="send" disabled={busy} onPress={submit} />
    </>
  );
}

function Tracker({ setTab }) {
  const { colors } = useAccessibility();
  const { issues, facilities, session, confirmIssue, setIssueStatus, resolveIssue } = useAppData();
  const toast = useToast();
  const [view, setView] = useState('active');
  const [severity, setSeverity] = useState('all');
  const [confirming, setConfirming] = useState(null);
  const [open, setOpen] = useState({});
  const list = sortIssues(issues.filter((i) => (view === 'all' || (view === 'active' ? i.status !== 'resolved' : i.status === 'resolved')) && (severity === 'all' || i.severity === severity)));
  const counts = { active: issues.filter((i) => i.status !== 'resolved').length, resolved: issues.filter((i) => i.status === 'resolved').length };
  const act = async (fn, ok) => { const r = await fn(); r.ok ? toast.success(typeof ok === 'function' ? ok(r) : ok) : toast.error(r.error); };
  const facName = (id) => facilities.find((f) => f.id === id)?.name;
  const target = confirming && issues.find((i) => i.id === confirming);
  const catLabel = (v) => ISSUE_CATEGORIES.find((c) => c.value === v)?.label || v;

  return (
    <>
      <Segmented value={view} onChange={setView} options={[{ value: 'active', label: `Active (${counts.active})` }, { value: 'resolved', label: `Resolved (${counts.resolved})` }, { value: 'all', label: 'All' }]} />
      <ChipRow><Chip label="Any severity" selected={severity === 'all'} onPress={() => setSeverity('all')} />{SEVERITIES.map((s) => <Chip key={s.value} label={s.label} selected={severity === s.value} onPress={() => setSeverity(s.value)} />)}</ChipRow>
      <AppText variant="small" color={colors.muted} accessibilityLiveRegion="polite" testID="tracker-count">{list.length} report{list.length === 1 ? '' : 's'} shown</AppText>
      {list.length === 0 && <EmptyState icon="notifications" title="No reports match" action={<Button label="Report a problem" onPress={() => setTab('report')} />}>Adjust the filters, or report a new problem.</EmptyState>}
      {list.map((i) => {
        const confirmed = (i.confirmedBy || []).includes(session.uid);
        const fac = i.facilityId && facName(i.facilityId);
        return (
          <Card key={i.id} testID={`issue-${i.id}`}>
            <AppText variant="label" weight="bold">{i.title}</AppText>
            <AppText variant="small" color={colors.muted}>{catLabel(i.category)} · {i.locationDescription}</AppText>
            <Row><SeverityBadge severity={i.severity} /><StatusBadge status={i.status} /></Row>
            <AppText variant="small">{i.description}</AppText>
            {fac && i.status !== 'resolved' && i.severity === 'high' && <Alert tone="warning">{fac} is treated as blocked in route planning while this report is open.</Alert>}
            <AppText variant="caption" color={colors.muted}>Reported by {i.reportedBy} · {formatDateTime(i.createdAt)} · {i.confirmationsCount} confirmation{i.confirmationsCount === 1 ? '' : 's'}</AppText>
            <Row>
              <Button small variant="secondary" icon="thumbs-up" label={confirmed ? 'You confirmed this' : 'I see this too'} disabled={confirmed || i.status === 'resolved'} onPress={() => act(() => confirmIssue(i.id), 'Thanks, your confirmation was added.')} />
              {i.status === 'open' && <Button small variant="secondary" label="Mark in review" onPress={() => act(() => setIssueStatus(i.id, 'in_review'), 'Marked as in review.')} />}
              {i.status !== 'resolved' && <Button small icon="checkmark-circle" label="Resolve" onPress={() => setConfirming(i.id)} />}
              {i.status === 'resolved' && <Button small variant="secondary" label="Reopen" onPress={() => act(() => setIssueStatus(i.id, 'open'), 'Report reopened.')} />}
              {i.history?.length > 0 && <Button small variant="secondary" label={open[i.id] ? 'Hide history' : 'Show history'} onPress={() => setOpen((o) => ({ ...o, [i.id]: !o[i.id] }))} />}
            </Row>
            {open[i.id] && i.history.map((h, k) => <AppText key={k} variant="caption" color={colors.muted}>{formatDateTime(h.at)} · {h.text}</AppText>)}
          </Card>
        );
      })}
      <ConfirmModal visible={Boolean(target)} title="Resolve this report?" confirmLabel="Resolve report" onCancel={() => setConfirming(null)}
        onConfirm={() => { const id = confirming; setConfirming(null); act(() => resolveIssue(id), (r) => (r.restoredFacilityId ? `Resolved. ${facName(r.restoredFacilityId)} is operational again and routes can use it.` : 'Report resolved.')); }}
        message={target ? `"${target.title}" will be marked resolved.${target.facilityId && facilities.find((f) => f.id === target.facilityId)?.status === 'out_of_service' ? ` ${facName(target.facilityId)} will be set back to Operational, so routes may use it again. Only resolve this if it has really been fixed.` : ''}` : ''} />
    </>
  );
}

export default function WashroomsReportScreen({ navigation, route }) {
  const p = route?.params || {};
  const [tab, setTab] = useState(p.tab || 'washrooms');
  useEffect(() => { if (p.tab) setTab(p.tab); }, [p.tab, p.ts]);
  return (
    <Screen>
      <Header title="Washrooms and issues" subtitle="Find accessible washrooms, report barriers and follow their progress." onBack={() => navigation.goBack()} />
      <Segmented value={tab} onChange={setTab} options={[{ value: 'washrooms', label: 'Washrooms' }, { value: 'report', label: 'Report' }, { value: 'tracker', label: 'Tracker' }]} />
      {tab === 'washrooms' && <Washrooms navigation={navigation} />}
      {tab === 'report' && <ReportForm params={p} setTab={setTab} />}
      {tab === 'tracker' && <Tracker setTab={setTab} />}
    </Screen>
  );
}
