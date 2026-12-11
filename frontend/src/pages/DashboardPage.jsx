import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  ArrowLeftRight,
  AlertCircle,
  IndianRupee,
  Plus,
  Building2,
  Users,
  Clock,
  ChevronRight,
  FileText,
  BarChart3,
  TrendingUp,
  CreditCard,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

const weeklyPoints = [
  { day: 'Mon', val: 18 },
  { day: 'Tue', val: 32 },
  { day: 'Wed', val: 26 },
  { day: 'Thu', val: 48 },
  { day: 'Fri', val: 41 },
  { day: 'Sat', val: 64 },
  { day: 'Sun', val: 54 },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';
  const isStaff = user?.role === 'admin' || user?.role === 'librarian';
  const [activePoint, setActivePoint] = useState(5);

  const { data } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => apiFetch('/dashboard'),
  });

  const initials = (user?.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const stats = data?.stats || {};
  const recent = data?.recentTransactions || [];

  const cards = isSuperAdmin
    ? [
        {
          label: 'Total Libraries',
          value: String(stats.totalLibraries ?? 0),
          sub: 'Onboarded tenants',
          badge: 'Active',
          icon: Building2,
          bgGrad: 'from-white to-brand-50/60',
          iconBg: 'bg-brand-600 text-white',
        },
        {
          label: 'Total Users',
          value: String(stats.totalUsers ?? 0),
          sub: 'Across all libraries',
          badge: 'Synced',
          icon: Users,
          bgGrad: 'from-white to-emerald-50/60',
          iconBg: 'bg-brand-700 text-white',
        },
        {
          label: 'Total Books',
          value: String(stats.totalBooks ?? 0),
          sub: 'Platform catalog',
          badge: 'Live',
          icon: BookOpen,
          bgGrad: 'from-white to-teal-50/60',
          iconBg: 'bg-emerald-600 text-white',
        },
        {
          label: 'Active Loans',
          value: String(stats.activeCheckouts ?? 0),
          sub: 'Currently checked out',
          badge: 'Today',
          icon: ArrowLeftRight,
          bgGrad: 'from-white to-amber-50/60',
          iconBg: 'bg-amber-500 text-white',
        },
      ]
    : [
        {
          label: 'Total Books',
          value: String(stats.totalBooks ?? 0),
          sub: 'Cataloged titles',
          badge: 'Catalog',
          icon: BookOpen,
          bgGrad: 'from-white to-brand-50/60',
          iconBg: 'bg-brand-600 text-white',
        },
        {
          label: 'Active Checkouts',
          value: String(stats.activeCheckouts ?? 0),
          sub: 'Currently issued',
          badge: 'Live',
          icon: ArrowLeftRight,
          bgGrad: 'from-white to-emerald-50/60',
          iconBg: 'bg-emerald-600 text-white',
        },
        {
          label: 'Overdue Books',
          value: String(stats.overdueBooks ?? 0),
          sub: 'Pending return',
          badge: 'Alert',
          icon: AlertCircle,
          bgGrad: 'from-white to-amber-50/60',
          iconBg: 'bg-amber-500 text-white',
        },
        {
          label: 'Fines Collected',
          value: `₹${stats.finesCollected ?? 0}`,
          sub: 'This month',
          badge: 'INR',
          icon: IndianRupee,
          bgGrad: 'from-white to-teal-50/60',
          iconBg: 'bg-brand-700 text-white',
        },
      ];

  const utilizationPct =
    stats.totalBooks > 0
      ? Math.min(100, Math.round(((stats.activeCheckouts || 0) / stats.totalBooks) * 100))
      : 0;

  // Build smooth SVG curve coordinates (viewBox 0 0 420 110)
  const maxVal = 75;
  const coords = weeklyPoints.map((p, i) => ({
    ...p,
    x: 20 + i * 63,
    y: 95 - (p.val / maxVal) * 75,
  }));

  const linePath = coords
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = coords[i - 1];
      const cx = (prev.x + p.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
    })
    .join(' ');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} 105 L ${coords[0].x} 105 Z`;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Top Executive Analytics + Real-Photo Spotlight Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Analytics & Welcome Overview */}
        <div className="flex flex-col justify-between rounded-3xl border border-emerald-950/10 bg-gradient-to-br from-white via-white to-[#f2f7f4] p-5 shadow-sm shadow-brand-950/5 sm:p-6 lg:col-span-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-base font-bold text-white shadow-md shadow-brand-900/20">
                {initials}
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-brand-950 sm:text-xl">
                  Welcome back, {user?.name}
                </h1>
                <p className="text-xs text-slate-500 sm:text-sm">
                  {user?.memberCode} · {user?.library?.name || 'SaaS Platform Owner'}
                </p>
              </div>
            </div>

            {isSuperAdmin ? (
              <Link
                to="/libraries"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
              >
                <Building2 className="h-4 w-4" />
                <span>Manage Libraries</span>
              </Link>
            ) : (
              isStaff && (
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/circulation"
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>Issue / Return</span>
                  </Link>
                  <Link
                    to="/catalog"
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-950/15 bg-white px-4 py-2.5 text-sm font-semibold text-brand-950 shadow-xs hover:bg-brand-50"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Book</span>
                  </Link>
                </div>
              )
            )}
          </div>

          {/* Smooth Curved SVG Area Chart */}
          <div className="mt-6 rounded-2xl border border-emerald-950/10 bg-white/90 p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-brand-600" />
                <span className="text-xs font-semibold text-brand-950">
                  Circulation Activity Trend
                </span>
              </div>
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/70">
                {coords[activePoint].day}: {coords[activePoint].val} checkouts
              </span>
            </div>

            <div className="mt-3">
              <svg viewBox="0 0 420 115" className="h-28 w-full overflow-visible">
                <defs>
                  <linearGradient id="emeraldArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#116456" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#116456" stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                <path d={areaPath} fill="url(#emeraldArea)" />
                <path
                  d={linePath}
                  fill="none"
                  stroke="#116456"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {coords.map((p, i) => (
                  <g
                    key={p.day}
                    onMouseEnter={() => setActivePoint(i)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={activePoint === i ? 6 : 4}
                      fill={activePoint === i ? '#f59e0b' : '#ffffff'}
                      stroke="#116456"
                      strokeWidth="2.5"
                    />
                    <text
                      x={p.x}
                      y="112"
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px] font-medium"
                    >
                      {p.day}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>
        </div>

        {/* Right Real-Photo Spotlight Card */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-brand-950 p-6 text-white shadow-xl shadow-brand-950/15 lg:col-span-4">
          <img
            src="/hero-library.jpg"
            alt="Library workspace"
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/75 to-brand-900/60" />

          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300 ring-1 ring-amber-400/30">
                {user?.library?.plan ? `${user.library.plan} Plan` : 'Super Admin'}
              </span>
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 ring-4 ring-emerald-400/20" />
            </div>

            <h2 className="mt-4 text-xl font-bold tracking-tight">
              {user?.library?.name || 'LibraFlow Cloud'}
            </h2>
            <p className="mt-1 text-xs text-emerald-100/80">
              {isSuperAdmin
                ? 'Manage all onboarded libraries, trials, and subscription plans.'
                : 'Real-time catalog & borrower utilization overview.'}
            </p>

            {!isSuperAdmin && (
              <div className="mt-5 space-y-2 rounded-2xl bg-white/10 p-3.5 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-emerald-100/90">Catalog Utilization</span>
                  <span className="font-bold tabular-nums">{utilizationPct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    style={{ width: `${Math.max(utilizationPct, 6)}%` }}
                    className="h-full rounded-full bg-amber-400 transition-all"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="relative z-10 mt-6 pt-2">
            {user?.role === 'admin' ? (
              <Link
                to="/billing"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-brand-950 shadow-md hover:bg-amber-300 transition-colors"
              >
                <CreditCard className="h-4 w-4" />
                <span>Manage Plan &amp; Billing</span>
              </Link>
            ) : isSuperAdmin ? (
              <Link
                to="/plans"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-brand-950 shadow-md hover:bg-amber-300 transition-colors"
              >
                <span>Configure SaaS Plans</span>
              </Link>
            ) : (
              <Link
                to="/catalog"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
              >
                <span>Browse Library Catalog</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 4 KPI Cards with Soft Tinted Gradients */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`rounded-2xl border border-emerald-950/10 bg-gradient-to-br ${stat.bgGrad} p-5 shadow-sm shadow-brand-950/5 transition-all hover:-translate-y-0.5 hover:shadow-md`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-emerald-950/10">
                  {stat.badge}
                </span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl shadow-xs ${stat.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight text-brand-950 tabular-nums">
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {stat.label} · <span className="text-slate-400">{stat.sub}</span>
              </p>
            </div>
          );
        })}
      </div>

      {/* Bottom 2-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-emerald-950/10 bg-brand-50/70 px-5 py-4 sm:px-6">
            <h2 className="text-base font-semibold text-brand-950">Recent Circulation</h2>
            <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-semibold text-white">
              Live
            </span>
          </div>

          <div className="p-5 sm:p-6">
            {recent.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <Clock className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-slate-700">No checkouts recorded yet</p>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  Recent book issues and returns will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recent.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{t.copy.book.title}</p>
                      <p className="truncate text-xs text-slate-500">
                        {t.borrower.name} ({t.borrower.memberCode}) · {t.copy.accessionNo}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-brand-700">
                      {t.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 lg:col-span-5">
          <div className="border-b border-emerald-950/10 bg-brand-50/70 px-5 py-4 sm:px-6">
            <h2 className="text-base font-semibold text-brand-950">Quick Shortcuts</h2>
            <p className="mt-0.5 text-xs text-slate-500">Jump straight to core modules</p>
          </div>

          <div className="space-y-2.5 p-5 sm:p-6">
            {(isSuperAdmin
              ? [
                  {
                    to: '/libraries',
                    title: 'Onboard & Manage Libraries',
                    desc: 'Create library owners & trials',
                    icon: Building2,
                    color: 'bg-brand-50 text-brand-600',
                  },
                  {
                    to: '/plans',
                    title: 'Plans & Pricing',
                    desc: 'Update or propose SaaS plans',
                    icon: CreditCard,
                    color: 'bg-amber-50 text-amber-600',
                  },
                ]
              : [
                  {
                    to: '/catalog',
                    title: 'Book Catalog',
                    desc: 'Search books & edit records',
                    icon: BookOpen,
                    color: 'bg-brand-50 text-brand-600',
                  },
                  {
                    to: '/resources',
                    title: 'Digital Library',
                    desc: 'Question papers, notes & e-books',
                    icon: FileText,
                    color: 'bg-emerald-50 text-emerald-600',
                  },
                  ...(isStaff
                    ? [
                        {
                          to: '/members',
                          title: 'Members Directory',
                          desc: 'Students, faculty & CSV import',
                          icon: Users,
                          color: 'bg-brand-50 text-brand-700',
                        },
                        {
                          to: '/reports',
                          title: 'Reports & No-Dues',
                          desc: 'NAAC counts & WhatsApp reminders',
                          icon: BarChart3,
                          color: 'bg-amber-50 text-amber-600',
                        },
                      ]
                    : []),
                ]
            ).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center justify-between rounded-xl border border-emerald-950/10 bg-[#f4f7f4] px-3.5 py-3 hover:border-brand-500/30 hover:bg-brand-50/70 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
