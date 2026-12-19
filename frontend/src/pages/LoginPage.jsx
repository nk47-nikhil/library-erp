import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const user = await login(email.trim(), password);
      navigate(user.role === 'admin' ? '/dashboard' : '/my-pass');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f1f3fa]">
      <header className="border-b border-indigo-950/10 bg-white/90 px-4 py-3.5 backdrop-blur-md sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link to="/join" className="text-sm font-semibold text-brand-700 hover:underline">
            New student? Join now
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-indigo-950/10 bg-white shadow-xl shadow-brand-950/10 lg:grid-cols-12">
          <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-950 p-8 text-white lg:col-span-5 lg:flex">
            <img
              src="/counter-library.jpg"
              alt="LibraFlow Reading Room"
              className="absolute inset-0 h-full w-full object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-brand-950/90 via-brand-900/80 to-brand-700/75" />
            <div className="relative z-10">
              <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur-xs">
                Member &amp; Admin Portal
              </span>
              <h2 className="mt-4 text-2xl font-bold leading-snug">
                Your digital study pass, always ready.
              </h2>
              <p className="mt-2 text-sm text-indigo-100/85">
                Check your active subscription, expiry date, or renew your monthly/yearly pass in seconds.
              </p>
            </div>

            <ul className="relative z-10 space-y-3 text-sm text-indigo-50">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>View active pass validity &amp; expiry date</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>Instant online renewal via UPI or Card</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>Download payment receipts anytime</span>
              </li>
            </ul>
          </div>

          <div className="p-6 sm:p-10 lg:col-span-7">
            <h1 className="text-2xl font-bold text-brand-950">Welcome back</h1>
            <p className="mt-1 text-sm text-slate-500">Sign in with your email and password</p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-[#f4f5fc] py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-brand-600 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-slate-200 bg-[#f4f5fc] py-2.5 pl-10 pr-10 text-sm outline-none focus:border-brand-600 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-brand-600/20 hover:bg-brand-700 disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500">
              Don&apos;t have a membership yet?{' '}
              <Link to="/join" className="font-semibold text-brand-700 hover:underline">
                Choose a plan &amp; join
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
