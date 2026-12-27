import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, LogIn, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo.jsx';
import { Alert, Field } from '../components/common/ui.jsx';
import { useAppData } from '../context/AppDataContext.jsx';
import { DEMO_ACCOUNTS } from '../utils/demoStore.js';

export default function LoginPage() {
  const { session, signIn, meta } = useAppData();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const demo = DEMO_ACCOUNTS[0];
  const dest = location.state?.from || '/dashboard';

  if (session) return <Navigate to={dest} replace />;

  const submit = async (e, creds) => {
    e?.preventDefault();
    const c = creds || { email, password };
    setBusy(true);
    setError('');
    const r = await signIn(c);
    setBusy(false);
    if (r.ok) navigate(dest, { replace: true });
    else setError(r.error);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[1fr_1.1fr]">
      <a href="#login-form" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-brand-navy focus:text-brand-onnavy">Skip to sign-in form</a>
      <aside className="hidden lg:flex flex-col justify-between bg-brand-side text-brand-side-ink p-12">
        <BrandLogo tone="light" size={44} />
        <div className="max-w-md space-y-5">
          <h2 className="text-3xl font-display font-extrabold leading-tight !text-brand-side-ink">Plan the trip before you leave your desk. Follow it by voice when you are on the move.</h2>
          <p className="text-brand-side-muted">Routes avoid stairs, steep ramps and anything students have reported as blocked. Statuses update the moment a report comes in.</p>
        </div>
        <p className="text-xs text-brand-side-muted">{meta.disclaimer}</p>
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-navy hover:underline"><ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to AccessWay home</Link>
          <div className="lg:hidden"><BrandLogo /></div>
          <div>
            <h1 className="text-3xl font-display font-extrabold">Sign in</h1>
            <p className="mt-1.5 text-brand-muted">Use the demo account below. No Firebase project or real account is needed.</p>
          </div>

          {location.state?.from && <Alert tone="info">Sign in to open that page.</Alert>}
          {error && <Alert tone="error" title="Could not sign in">{error}</Alert>}

          <form id="login-form" onSubmit={submit} className="space-y-4" noValidate>
            <Field label="Email address" htmlFor="email" required>
              <input id="email" type="email" autoComplete="username" className="field" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(error)} placeholder="name@accessway-uni.edu" />
            </Field>
            <Field label="Password" htmlFor="password" required>
              <div className="relative">
                <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" className="field !pr-12" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={Boolean(error)} />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 grid place-items-center text-brand-muted" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
                  {show ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                </button>
              </div>
            </Field>
            <button type="submit" className="btn btn-primary w-full" disabled={busy}>
              <LogIn className="w-4 h-4" aria-hidden="true" /> {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <section className="card p-4 space-y-3" aria-labelledby="demo-creds">
            <h2 id="demo-creds" className="text-sm font-bold flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-teal" aria-hidden="true" /> Demo account</h2>
            <dl className="text-sm grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="text-brand-muted">Email</dt><dd className="font-mono break-all">{demo.email}</dd>
              <dt className="text-brand-muted">Password</dt><dd className="font-mono">{demo.password}</dd>
            </dl>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setEmail(demo.email); setPassword(demo.password); setError(''); }}>Fill in demo credentials</button>
              <button type="button" className="btn btn-teal btn-sm" disabled={busy} onClick={() => submit(null, { email: demo.email, password: demo.password })}>Continue as {demo.displayName}</button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
