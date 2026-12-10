import { Link } from 'react-router-dom';
import {
  BookOpen,
  ArrowLeftRight,
  AlertCircle,
  IndianRupee,
  Plus,
  Clock,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const stats = [
  {
    label: 'Total Books',
    value: '0',
    sub: 'Cataloged titles',
    icon: BookOpen,
    iconBg: 'bg-brand-50 text-brand-600',
  },
  {
    label: 'Issued Today',
    value: '0',
    sub: 'Active checkouts',
    icon: ArrowLeftRight,
    iconBg: 'bg-emerald-50 text-emerald-600',
  },
  {
    label: 'Overdue Books',
    value: '0',
    sub: 'Pending return',
    icon: AlertCircle,
    iconBg: 'bg-amber-50 text-amber-600',
  },
  {
    label: 'Fines Collected',
    value: '₹0',
    sub: 'This month',
    icon: IndianRupee,
    iconBg: 'bg-indigo-50 text-indigo-600',
  },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const isStaff = user?.role === 'admin' || user?.role === 'librarian';
  const initials = (user?.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      {/* Profile & Quick Actions Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-base font-bold text-white shadow-xs">
            {initials}
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              Welcome back, {user?.name}
            </h1>
            <p className="text-sm text-slate-500">
              {user?.memberCode} · {user?.department || 'Central Library'}
            </p>
          </div>
        </div>

        {isStaff && (
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/circulation"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-brand-700 transition-colors"
            >
              <ArrowLeftRight className="h-4 w-4" />
              <span>Issue / Return</span>
            </Link>
            <Link
              to="/catalog"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Add Book</span>
            </Link>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">{stat.label}</span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{stat.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Bottom 2-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Circulation</h2>
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
              Live
            </span>
          </div>

          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Clock className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-700">No checkouts recorded yet</p>
            <p className="mt-1 max-w-xs text-xs text-slate-400">
              Recent book issues, returns, and fine payments will appear here once Phase 1 &amp; 2 are connected.
            </p>
          </div>
        </div>

        {/* Quick Links / Navigation Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-semibold text-slate-900">Quick Shortcuts</h2>
            <p className="mt-0.5 text-xs text-slate-500">Jump straight to core modules</p>
          </div>

          <div className="mt-4 space-y-2.5">
            {[
              { to: '/catalog', title: 'Book Catalog', desc: 'Search books & print barcodes' },
              { to: '/resources', title: 'Digital Library', desc: 'Question papers, notes & e-books' },
              ...(isStaff
                ? [
                    { to: '/members', title: 'Members Directory', desc: 'Students, faculty & No-Dues' },
                    { to: '/reports', title: 'Reports & Audit', desc: 'NAAC counts & fine collection' },
                  ]
                : []),
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 hover:border-brand-100 hover:bg-brand-50/60 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
