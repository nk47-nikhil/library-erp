import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Sparkles,
  Wifi,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

const API_URL = import.meta.env.VITE_API_URL || '';

const FALLBACK_PLANS = [
  {
    id: 1,
    code: 'monthly',
    name: 'Monthly Pass',
    priceInr: 999,
    durationDays: 30,
    shiftLabel: 'Full Day · 6 AM – 11 PM',
    description: 'Ideal for monthly exam prep with quiet AC seating and WiFi.',
    features: [
      'Silent AC reading hall access',
      'High-speed dual-band WiFi',
      'Individual desk power socket',
      'RO drinking water & washrooms',
    ],
    isPopular: false,
  },
  {
    id: 2,
    code: 'quarterly',
    name: 'Quarterly Saver',
    priceInr: 2699,
    durationDays: 90,
    shiftLabel: 'Full Day · Reserved Seat',
    description: 'Save ₹300 with a fixed seat for 3 months of uninterrupted focus.',
    features: [
      'Reserved fixed desk for 90 days',
      'High-speed WiFi & power backup',
      '24×7 CCTV monitored study zone',
      'Priority locker availability',
    ],
    isPopular: true,
  },
  {
    id: 3,
    code: 'yearly',
    name: 'Yearly Scholar',
    priceInr: 8999,
    durationDays: 365,
    shiftLabel: 'All Access · Dedicated Desk + Locker',
    description: 'Best value for UPSC, NEET, JEE, and CA aspirants.',
    features: [
      'Dedicated personal desk all year',
      'Complimentary personal storage locker',
      'Full 365-day uninterrupted access',
      'Zero renewal hassle & priority support',
    ],
    isPopular: false,
  },
];

const FACILITIES = [
  {
    icon: Wind,
    title: 'Silent AC Study Hall',
    desc: 'Pin-drop quiet, climate-controlled reading zones designed for deep concentration.',
    accent: 'bg-indigo-50 text-indigo-700',
  },
  {
    icon: Wifi,
    title: 'High-Speed Fiber WiFi',
    desc: 'Dual-band uninterrupted internet for online lectures, mock tests, and PDFs.',
    accent: 'bg-violet-50 text-violet-700',
  },
  {
    icon: Zap,
    title: 'Ergonomic Desks & Power',
    desc: 'Spacious partitioned desks with personal charging sockets and study lamps.',
    accent: 'bg-amber-50 text-amber-700',
  },
  {
    icon: Lock,
    title: 'Personal Storage Lockers',
    desc: 'Keep your heavy books and notes safely at the library without carrying them daily.',
    accent: 'bg-indigo-50 text-indigo-700',
  },
  {
    icon: ShieldCheck,
    title: '24×7 CCTV & Safe Campus',
    desc: 'Monitored entry, clean washrooms, and dedicated staff support throughout the day.',
    accent: 'bg-emerald-50 text-emerald-700',
  },
  {
    icon: Clock,
    title: 'Flexible Study Hours',
    desc: 'Open 6:00 AM to 11:00 PM all 7 days with Monthly, Quarterly & Yearly passes.',
    accent: 'bg-violet-50 text-violet-700',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [plans, setPlans] = useState(FALLBACK_PLANS);
  const [library, setLibrary] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const portalPath = user?.role === 'admin' ? '/dashboard' : '/my-pass';

  useEffect(() => {
    if (!API_URL) return;
    fetch(`${API_URL}/plans/public`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.plans?.length) setPlans(data.plans);
      })
      .catch(() => {});

    fetch(`${API_URL}/auth/library-info`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.library) {
          setLibrary(data.library);
          if (data.library.logoUrl) {
            let link = document.querySelector("link[rel='icon']");
            if (!link) {
              link = document.createElement('link');
              link.rel = 'icon';
              document.head.appendChild(link);
            }
            link.href = data.library.logoUrl;
          }
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#f1f3fa] text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-indigo-950/10 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2">
            <BrandLogo logoUrl={library?.logoUrl} />
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#facilities" className="transition-colors hover:text-brand-700">
              Facilities
            </a>
            <a href="#plans" className="transition-colors hover:text-brand-700">
              Plans
            </a>
            <a href="#visit" className="transition-colors hover:text-brand-700">
              Timings & Location
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <Link
                to={portalPath}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
              >
                {user.role === 'admin' ? 'Admin Dashboard' : 'My Study Pass'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Login
                </Link>
                <Link
                  to="/join"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
                >
                  Join Library
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="space-y-3 border-t border-slate-100 bg-white px-4 py-4 md:hidden">
            <a
              href="#facilities"
              onClick={() => setMenuOpen(false)}
              className="block py-1 text-sm font-medium text-slate-700"
            >
              Facilities
            </a>
            <a
              href="#plans"
              onClick={() => setMenuOpen(false)}
              className="block py-1 text-sm font-medium text-slate-700"
            >
              Plans
            </a>
            <a
              href="#visit"
              onClick={() => setMenuOpen(false)}
              className="block py-1 text-sm font-medium text-slate-700"
            >
              Timings & Location
            </a>
            <div className="flex flex-col gap-2 pt-2">
              <Link
                to={user ? portalPath : '/login'}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-700"
              >
                {user ? 'Open My Portal' : 'Login'}
              </Link>
              {!user && (
                <Link
                  to="/join"
                  className="rounded-xl bg-brand-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Join Library
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#f7f8fe] via-[#eef0fb] to-[#e3e6fa] py-14 lg:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="animate-fade-up lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-600/20 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              {library?.name || 'LibraFlow Reading Room'} · {library?.city || 'Study Hall'}
            </span>

            <h1 className="mt-5 text-4xl font-bold tracking-tight text-brand-950 sm:text-5xl lg:leading-[1.12]">
              Your quiet space to <span className="text-brand-600">focus, study</span> &amp; crack
              your goals.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {library?.tagline ||
                'Pick a Monthly, Quarterly, or Yearly study pass, walk in with your digital pass, and enjoy AC seating, high-speed WiFi, and zero distractions.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <a
                href="#plans"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition-all hover:-translate-y-0.5 hover:bg-brand-700"
              >
                View Membership Plans
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                to={user ? portalPath : '/login'}
                className="inline-flex items-center rounded-xl border border-indigo-950/15 bg-white px-6 py-3.5 text-sm font-semibold text-brand-950 shadow-xs transition-colors hover:bg-brand-50"
              >
                {user ? 'Open My Pass' : 'Login'}
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-brand-600" /> Instant digital study pass
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-brand-600" /> AC + High-speed WiFi
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-brand-600" /> UPI, Cards &amp; Netbanking
              </span>
            </div>
          </div>

          <div className="relative animate-fade-up lg:col-span-6" style={{ animationDelay: '90ms' }}>
            <div className="relative overflow-hidden rounded-3xl border border-white/80 bg-white p-2 shadow-2xl shadow-brand-950/15">
              <img
                src={library?.heroImageUrl || '/hero-library.jpg'}
                alt="Students studying in a peaceful reading room"
                className="h-[340px] w-full rounded-2xl object-cover transition-transform duration-500 hover:scale-[1.02] sm:h-[420px]"
              />
              <div className="pointer-events-none absolute inset-2 rounded-2xl bg-gradient-to-t from-brand-950/50 via-transparent to-transparent" />
            </div>

            <div className="absolute -bottom-4 left-4 rounded-2xl border border-indigo-950/10 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-md sm:left-6">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Open Daily
              </p>
              <p className="text-sm font-bold text-brand-950">
                {library?.timings || '6:00 AM – 11:00 PM · All 7 Days'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Facilities */}
      <section id="facilities" className="py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Built for Serious Aspirants
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-brand-950 sm:text-4xl">
              Everything you need for uninterrupted study
            </h2>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FACILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="group rounded-2xl border border-indigo-950/10 bg-white p-6 shadow-sm shadow-brand-950/5 transition-all duration-200 hover:-translate-y-1 hover:border-brand-500/40 hover:shadow-lg"
                >
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-brand-950">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works + Real Reading Room Photo */}
      <section className="border-y border-indigo-950/10 bg-white py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-indigo-950/10 shadow-xl shadow-brand-950/10">
              <img
                src="/counter-library.jpg"
                alt="Library reception desk and study hall"
                className="h-[320px] w-full object-cover transition-transform duration-500 hover:scale-[1.02] sm:h-[380px]"
              />
            </div>
          </div>
          <div className="space-y-6 lg:col-span-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
                Simple 3-Step Onboarding
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-brand-950">
                Join online in 60 seconds, walk in &amp; start studying
              </h2>
            </div>

            <div className="space-y-4">
              {[
                {
                  step: '01',
                  title: 'Pick a Monthly, Quarterly, or Yearly Plan',
                  desc: 'Compare transparent pricing and choose the duration that fits your exam schedule.',
                },
                {
                  step: '02',
                  title: 'Verify Email & Pay Securely',
                  desc: 'Sign up with instant OTP verification and pay via UPI, Cards, or Netbanking.',
                },
                {
                  step: '03',
                  title: 'Show Your Digital Pass & Study',
                  desc: 'Access your active pass anytime from your phone and renew with a single tap.',
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className="flex items-start gap-4 rounded-2xl border border-indigo-950/10 bg-[#f4f5fc] p-5 transition-colors hover:bg-brand-50/70"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-xs font-bold text-white shadow-xs">
                    {s.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-brand-950">{s.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Student Membership Plans */}
      <section id="plans" className="bg-gradient-to-b from-[#eef0fb] via-[#f5f6fd] to-[#eef0fb] py-16 text-slate-900 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-block rounded-full border border-brand-600/20 bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-700 shadow-xs">
              Membership Plans
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-brand-950 sm:text-4xl">
              Choose your study subscription
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Subscribe online in 60 seconds and start studying from today.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.code}
                className={`relative flex flex-col justify-between rounded-3xl p-7 transition-all duration-200 hover:-translate-y-1 ${
                  plan.isPopular
                    ? 'border-2 border-brand-600 bg-white text-slate-900 shadow-2xl shadow-brand-600/15'
                    : 'border border-indigo-950/10 bg-white/95 text-slate-900 shadow-md shadow-brand-950/5 hover:border-brand-500/40 hover:shadow-xl'
                }`}
              >
                {plan.isPopular && (
                  <span className="absolute -top-3.5 right-6 rounded-full bg-gradient-to-r from-brand-600 to-violet-600 px-3.5 py-1 text-xs font-bold text-white shadow-sm">
                    Most Popular
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-brand-950">{plan.name}</h3>
                    {plan.shiftLabel && (
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                        {plan.shiftLabel}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-brand-950">₹{plan.priceInr}</span>
                    <span className="text-sm text-slate-500">/ {plan.durationDays} days</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{plan.description}</p>

                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    {(plan.features || []).map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={user ? '/my-pass' : `/join?plan=${plan.code}`}
                  className={`mt-7 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                    plan.isPopular
                      ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20 hover:bg-brand-700'
                      : 'border border-indigo-950/15 bg-[#f4f5fc] text-brand-950 hover:bg-brand-600 hover:text-white'
                  }`}
                >
                  {user ? 'Renew / Upgrade' : 'Buy Plan'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Visit & Timings */}
      <section id="visit" className="border-t border-indigo-950/10 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 rounded-3xl border border-indigo-950/10 bg-gradient-to-br from-[#f7f8fe] via-white to-[#eef0fb] p-6 shadow-sm sm:p-8 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-4">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
                Visit Our Reading Room
              </p>
              <h2 className="text-2xl font-bold text-brand-950">
                Walk in anytime during study hours
              </h2>
              <p className="text-xs leading-relaxed text-slate-600">
                Drop by for a quick tour or activate your pass online and start studying right away.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
              <div className="rounded-2xl border border-indigo-950/10 bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2 text-brand-700">
                  <Clock className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wide">Opening Hours</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-brand-950">
                  {library?.timings || '6:00 AM – 11:00 PM (Open All 7 Days)'}
                </p>
              </div>
              <div className="rounded-2xl border border-indigo-950/10 bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2 text-brand-700">
                  <MapPin className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wide">Address</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-brand-950">
                  {library?.address || '2nd Floor, Knowledge Hub, New Delhi'}
                </p>
              </div>
              <div className="rounded-2xl border border-indigo-950/10 bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2 text-brand-700">
                  <Phone className="h-4 w-4" />
                  <span className="text-xs font-bold uppercase tracking-wide">Front Desk</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-brand-950">
                  {library?.phone || '+91 98765 43210'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#0b0a22] pt-14 pb-8 text-indigo-100/75">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 pb-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <BrandLogo light logoUrl={library?.logoUrl} />
              <p className="max-w-xs text-xs leading-relaxed text-indigo-100/70">
                {library?.name || 'LibraFlow Reading Room'} — a calm, AC, WiFi-enabled study space
                built for focused exam preparation.
              </p>
              <span className="inline-block rounded-full border border-indigo-400/20 bg-indigo-950/60 px-3 py-1 text-[11px] font-medium text-indigo-300">
                Open All 7 Days
              </span>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Explore</h4>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <a href="#facilities" className="hover:text-white">
                    Facilities
                  </a>
                </li>
                <li>
                  <a href="#plans" className="hover:text-white">
                    Membership Plans
                  </a>
                </li>
                <li>
                  <a href="#visit" className="hover:text-white">
                    Timings &amp; Location
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Members</h4>
              <ul className="mt-3 space-y-2 text-xs">
                <li>
                  <Link to="/join" className="hover:text-white">
                    Buy a Study Pass
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-white">
                    Login
                  </Link>
                </li>
                <li>
                  <Link to="/my-pass" className="hover:text-white">
                    My Digital Pass
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Visit Us</h4>
              <ul className="mt-3 space-y-2 text-xs text-indigo-100/70">
                <li>{library?.timings || '6:00 AM – 11:00 PM'}</li>
                <li>{library?.address || '2nd Floor, Knowledge Hub, New Delhi'}</li>
                <li>{library?.phone || '+91 98765 43210'}</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs sm:flex-row">
            <p>
              © {new Date().getFullYear()} {library?.name || 'LibraFlow Reading Room'}. All rights
              reserved.
            </p>
            <p className="text-indigo-100/50">Study Hall &amp; Subscription Portal</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
