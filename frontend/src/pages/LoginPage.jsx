import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

const highlights = [
  'Instant ISBN scan & barcode sticker printing',
  '2-second issue, return & automated fine calculation',
  'Student self-service portal, No-Dues & digital library',
];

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
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#eef2ee]">
      {/* Header */}
      <header className="border-b border-emerald-950/10 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandLogo darkText />
          </Link>

          <div className="flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Staff &amp; Student Portal</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-emerald-950/10 bg-white shadow-xl shadow-brand-950/10 lg:grid-cols-12">
          {/* Left Real Photo Panel with Emerald Overlay */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-brand-950 p-6 text-white sm:p-8 lg:col-span-6 lg:p-10">
            <img
              src="/hero-library.jpg"
              alt="Modern library"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div className="relative z-10">
              <span className="inline-block rounded-full bg-amber-400/20 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30">
                Smart Library Management
              </span>
              <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                Manage your entire library in one place.
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-emerald-100/85">
                Built for modern campuses and reading rooms — fast counter checkouts,
                real-time book availability, and effortless audit reports.
              </p>
            </div>

            <ul className="relative z-10 mt-6 space-y-3 border-t border-white/15 pt-6 lg:mt-10">
              {highlights.map((text) => (
                <li key={text} className="flex items-start gap-2.5 text-sm text-emerald-50">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Sign-In Form */}
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6 lg:p-10">
            <div className="mb-6">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                Sign in to your account
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your email and password to continue
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoFocus
                  placeholder="e.g. admin@library.local"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-brand-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-brand-700 disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500">
              New library owner?{' '}
              <a href="/signup" className="font-semibold text-brand-600 hover:underline">
                Create a free trial account
              </a>
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-brand-950 py-4 text-brand-100/70">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>&copy; {new Date().getFullYear()} LibraFlow. All rights reserved.</p>
          <p>Central Library Management System</p>
        </div>
      </footer>
    </div>
  );
}
