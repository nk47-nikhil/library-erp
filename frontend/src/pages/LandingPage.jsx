import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Menu,
  X,
  Sparkles,
  ArrowLeftRight,
  Building2,
  FileText,
  CheckCircle2,
  BarChart3,
  ShieldCheck,
  Check,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import BrandLogo from '../components/BrandLogo';

const features = [
  {
    icon: Sparkles,
    title: 'ISBN Auto-Cataloging',
    desc: 'Scan any book ISBN to auto-fill title, author, publisher, and generate sequential accession barcodes.',
  },
  {
    icon: ArrowLeftRight,
    title: '2-Second Issue & Return',
    desc: 'Counter-ready barcode workflow with automatic rule limits, hold queues, and late fine calculation.',
  },
  {
    icon: ShieldCheck,
    title: 'One-Click No-Dues',
    desc: 'Verify zero active books and zero pending fines to print an instant No-Dues clearance slip.',
  },
  {
    icon: FileText,
    title: 'Digital Library (R2)',
    desc: 'Store previous year question papers, lecture notes, and e-books securely on Cloudflare R2.',
  },
  {
    icon: Building2,
    title: 'Multi-Library SaaS',
    desc: 'Each college, school, or reading room gets its own isolated catalog, members, and staff roles.',
  },
  {
    icon: BarChart3,
    title: 'NAAC & Audit Reports',
    desc: 'Real-time Titles vs. Copies counts, Cash/UPI fine totals, overdue defaulters, and audit logs.',
  },
];

const steps = [
  {
    num: '01',
    title: 'Create your library workspace',
    desc: 'Sign up with Email OTP in 30 seconds and get your isolated library with borrowing rules ready.',
  },
  {
    num: '02',
    title: 'Import books & students',
    desc: 'Scan ISBNs to auto-fill books and bulk-import up to 500 students from CSV in one click.',
  },
  {
    num: '03',
    title: 'Run your counter effortlessly',
    desc: 'Issue, return, collect Cash/UPI fines, send WhatsApp reminders, and print No-Dues slips.',
  },
];

const defaultPlans = [
  {
    name: 'Trial',
    priceInr: 0,
    durationDays: 14,
    description: 'Test full library operations with your team.',
    features: ['Up to 500 books', '100 members', 'Issue, Return & Fines', 'No-Dues Certificates'],
    isPopular: false,
  },
  {
    name: 'Basic',
    priceInr: 999,
    durationDays: 30,
    description: 'Ideal for schools and private reading rooms.',
    features: ['Up to 5,000 books', '1,000 members', 'ISBN Auto-Fill', 'Cash & UPI Fine Tracking'],
    isPopular: false,
  },
  {
    name: 'Pro',
    priceInr: 2499,
    durationDays: 30,
    description: 'Built for colleges, universities & multi-branch libraries.',
    features: [
      'Unlimited books & members',
      'Digital Library (R2 PDFs)',
      'Bulk CSV Student Import',
      'NAAC & Staff Audit Reports',
    ],
    isPopular: true,
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const { data: plansData } = useQuery({
    queryKey: ['public-plans'],
    queryFn: () => apiFetch('/plans'),
  });

  const plans = plansData?.plans?.length ? plansData.plans : defaultPlans;

  return (
    <div className="min-h-screen bg-[#eef2ee] text-slate-900">
      {/* Clean Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandLogo darkText />
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-brand-700 transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-brand-700 transition-colors">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-brand-700 transition-colors">
              Pricing
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-brand-700 transition-colors"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-brand-700 transition-colors"
                >
                  <span>Start Free Trial</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="rounded-lg p-2 text-slate-700 hover:bg-brand-50 md:hidden"
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-emerald-950/10 bg-white px-4 py-4 space-y-3 md:hidden">
            <a href="#features" onClick={() => setMenuOpen(false)} className="block py-1 text-sm font-medium text-slate-700">
              Features
            </a>
            <a href="#workflow" onClick={() => setMenuOpen(false)} className="block py-1 text-sm font-medium text-slate-700">
              How It Works
            </a>
            <a href="#pricing" onClick={() => setMenuOpen(false)} className="block py-1 text-sm font-medium text-slate-700">
              Pricing
            </a>
            <div className="flex flex-col gap-2 pt-2">
              <Link
                to={user ? '/dashboard' : '/signup'}
                onClick={() => setMenuOpen(false)}
                className="block w-full rounded-xl bg-brand-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
              >
                {user ? 'Go to Dashboard' : 'Start Free Trial'}
              </Link>
              {!user && (
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="block w-full rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-700"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Editorial Hero with Real Photography */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#f8faf7] via-[#edf3ef] to-[#e1ece6] py-14 lg:py-20">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
          <div className="animate-fade-up lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs font-semibold text-amber-800">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Built for Modern Indian Libraries
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-brand-950 sm:text-5xl sm:leading-[1.12]">
              A smarter way to{' '}
              <span className="text-brand-600 underline decoration-amber-400 decoration-4 underline-offset-4">
                manage
              </span>{' '}
              your entire library.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
              Replace paper registers and slow spreadsheets with instant ISBN cataloging, 2-second
              barcode issue &amp; return, automated fines, digital notes, and one-click No-Dues
              certificates.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={user ? '/dashboard' : '/signup'}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-900/20 hover:bg-brand-700 hover:-translate-y-0.5 transition-all"
              >
                <span>{user ? 'Open Dashboard' : 'Start 14-Day Free Trial'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center rounded-xl border border-emerald-950/15 bg-white px-6 py-3.5 text-sm font-semibold text-brand-950 shadow-xs hover:bg-brand-50 transition-colors"
              >
                Staff &amp; Student Login
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-brand-600" /> 14-day free trial
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-brand-600" /> Works with any USB scanner
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-brand-600" /> Mobile &amp; Laptop ready
              </span>
            </div>
          </div>

          {/* Real Library Photo + Floating Info Cards */}
          <div className="relative animate-fade-up lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border-4 border-white bg-white shadow-2xl shadow-brand-950/15">
              <img
                src="/hero-library.jpg"
                alt="Students studying in a modern sunlit university library"
                className="h-72 w-full object-cover sm:h-96"
              />
            </div>

            {/* Floating Stat Pill 1 */}
            <div className="absolute -bottom-4 left-4 rounded-2xl border border-emerald-950/10 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-md sm:left-6">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Checkout Speed</p>
                  <p className="text-sm font-bold text-brand-950">2 Seconds / Book</p>
                </div>
              </div>
            </div>

            {/* Floating Stat Pill 2 */}
            <div className="hidden sm:flex absolute -top-4 right-6 items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50/95 px-4 py-2.5 shadow-lg backdrop-blur-md">
              <CheckCircle2 className="h-4 w-4 text-amber-600" />
              <span className="text-xs font-bold text-amber-900">1-Click No-Dues Ready</span>
            </div>
          </div>
        </div>
      </section>

      {/* Audience / Category Strip */}
      <div className="border-y border-emerald-950/10 bg-white py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-3 px-4 sm:justify-between sm:px-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Built For
          </span>
          {[
            'Engineering & Degree Colleges',
            'CBSE / ICSE Schools',
            'UPSC & Coaching Reading Rooms',
            'Public Municipal Libraries',
          ].map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-emerald-950/10 bg-[#f4f7f4] px-3.5 py-1.5 text-xs font-semibold text-brand-900"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-700">
            Complete ERP Suite
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-brand-950 sm:text-3xl">
            Everything a library needs, out of the box
          </h2>
          <p className="mt-2.5 text-sm text-slate-600">
            Designed for librarians, college admins, and students on both laptop and mobile.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="group rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm shadow-brand-950/5 transition-all duration-200 hover:-translate-y-1 hover:border-brand-500/40 hover:shadow-lg"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-brand-950">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works (With Real Librarian Photo) */}
      <section id="workflow" className="border-y border-emerald-950/10 bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-emerald-950/10 shadow-xl shadow-brand-950/10">
              <img
                src="/counter-library.jpg"
                alt="Librarian at a modern library front desk"
                className="h-80 w-full object-cover sm:h-[420px]"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-800">
              Fast Onboarding
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-brand-950 sm:text-3xl">
              Go live in under 10 minutes
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Zero complex setup — your staff can start scanning and issuing books the same day.
            </p>

            <div className="mt-8 space-y-4">
              {steps.map((s) => (
                <div
                  key={s.num}
                  className="flex items-start gap-4 rounded-2xl border border-emerald-950/10 bg-[#f5f8f5] p-5 transition-colors hover:bg-brand-50/60"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-xs font-bold text-white shadow-xs">
                    {s.num}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-brand-950">{s.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section (Deep Forest Emerald Contrast Band) */}
      <section id="pricing" className="bg-gradient-to-b from-brand-950 to-brand-900 py-16 text-white lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300">
              Transparent Pricing
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Simple SaaS Pricing
            </h2>
            <p className="mt-2 text-sm text-emerald-100/80">
              Start with a 14-day free trial, upgrade only when your team is ready.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`relative flex flex-col justify-between rounded-2xl p-7 transition-all duration-200 hover:-translate-y-1 ${
                  plan.isPopular
                    ? 'bg-white text-brand-950 shadow-2xl ring-2 ring-amber-400'
                    : 'border border-white/15 bg-white/5 text-white backdrop-blur-xs hover:bg-white/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold">{plan.name}</h3>
                    {plan.isPopular && (
                      <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-brand-950">
                        Most Popular
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="text-4xl font-bold tracking-tight tabular-nums">
                      ₹{plan.priceInr}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        plan.isPopular ? 'text-slate-500' : 'text-emerald-100/70'
                      }`}
                    >
                      / {plan.durationDays} days
                    </span>
                  </div>
                  <p
                    className={`mt-2 text-sm ${
                      plan.isPopular ? 'text-slate-600' : 'text-emerald-100/80'
                    }`}
                  >
                    {plan.description}
                  </p>

                  <ul className="mt-6 space-y-3 border-t border-current/10 pt-6 text-sm">
                    {(plan.features || []).map((item) => (
                      <li key={item} className="flex items-center gap-2.5">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            plan.isPopular ? 'text-brand-600' : 'text-amber-400'
                          }`}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={`/signup?plan=${encodeURIComponent(plan.code || plan.name.toLowerCase())}`}
                  className={`mt-8 block w-full rounded-xl px-4 py-3 text-center text-sm font-semibold transition-colors ${
                    plan.isPopular
                      ? 'bg-brand-600 text-white hover:bg-brand-700'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Convincing Multi-Column SaaS Footer */}
      <footer className="border-t border-white/10 bg-[#031915] pt-14 pb-8 text-emerald-100/75">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-10 pb-10 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-3">
              <BrandLogo />
              <p className="text-xs leading-relaxed text-emerald-100/70 max-w-xs">
                The all-in-one cloud Library ERP built for Indian colleges, schools, and reading
                rooms. Fast counter checkouts, digital notes, and automated billing.
              </p>
              <span className="inline-block rounded-full border border-emerald-400/20 bg-emerald-950/60 px-3 py-1 text-[11px] font-medium text-emerald-300">
                99.9% Uptime · Cloud Backed
              </span>
            </div>

            <div className="lg:col-span-2 space-y-2.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-white">Product</p>
              <a href="#features" className="block hover:text-white">Features</a>
              <a href="#workflow" className="block hover:text-white">How It Works</a>
              <a href="#pricing" className="block hover:text-white">Pricing</a>
              <Link to="/signup?plan=trial" className="block hover:text-white">Start Free Trial</Link>
            </div>

            <div className="lg:col-span-3 space-y-2.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-white">Built For</p>
              <p>Degree &amp; Engineering Colleges</p>
              <p>CBSE / ICSE School Libraries</p>
              <p>Competitive Exam Reading Rooms</p>
              <p>Public &amp; Municipal Libraries</p>
            </div>

            <div className="lg:col-span-3 space-y-2.5 text-xs">
              <p className="font-semibold uppercase tracking-wider text-white">Support &amp; Access</p>
              <p>Email: <span className="text-white">support@libraflow.in</span></p>
              <p>Onboarding: Under 10 minutes</p>
              <Link to="/login" className="inline-block font-semibold text-amber-400 hover:text-amber-300">
                Staff &amp; Student Login →
              </Link>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs sm:flex-row">
            <p>&copy; {new Date().getFullYear()} LibraFlow. All rights reserved.</p>
            <p className="text-emerald-100/50">Built in India · Multi-Tenant Library ERP</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
