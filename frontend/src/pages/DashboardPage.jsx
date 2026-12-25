import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  IndianRupee,
  AlertTriangle,
  BadgeCheck,
  MessageCircle,
  Mail,
  CreditCard,
  Settings,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import SendMailModal from '../components/SendMailModal';
import PaymentSettingsModal from '../components/PaymentSettingsModal';

function buildChartPaths(points) {
  const w = 640;
  const h = 180;
  const padX = 24;
  const padY = 20;
  const maxVal = Math.max(...points.map((p) => p.amount), 100);
  const stepX = points.length > 1 ? (w - padX * 2) / (points.length - 1) : 0;

  const coords = points.map((p, i) => ({
    x: padX + i * stepX,
    y: h - padY - ((p.amount / maxVal) * (h - padY * 2)),
    ...p,
  }));

  if (!coords.length) return { linePath: '', areaPath: '', coords: [] };

  let linePath = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cx = (prev.x + curr.x) / 2;
    linePath += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${h} L ${coords[0].x} ${h} Z`;
  return { linePath, areaPath, coords };
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activePoint, setActivePoint] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [paySettingsOpen, setPaySettingsOpen] = useState(false);
  const [libForm, setLibForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [mailTarget, setMailTarget] = useState(null);
  const [toast, setToast] = useState('');

  async function load() {
    try {
      const res = await apiFetch('/dashboard');
      setData(res);
      if (res.library) {
        setLibForm({
          name: res.library.name || '',
          tagline: res.library.tagline || '',
          city: res.library.city || '',
          phone: res.library.phone || '',
          address: res.library.address || '',
          timings: res.library.timings || '',
          logoUrl: res.library.logoUrl || '',
          heroImageUrl: res.library.heroImageUrl || '',
          totalSeats: res.library.totalSeats || 100,
        });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function handleImageUpload(field, file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLibForm((prev) => ({ ...prev, [field]: reader.result }));
    reader.readAsDataURL(file);
  }

  async function handleSaveLibrary(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/dashboard/library', {
        method: 'PATCH',
        body: JSON.stringify({
          ...libForm,
          tagline: libForm.tagline || null,
          logoUrl: libForm.logoUrl || null,
          heroImageUrl: libForm.heroImageUrl || null,
        }),
      });
      setEditOpen(false);
      setToast('Library branding & settings saved');
      await load();
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Loading dashboard...</div>;
  }

  const kpis = data?.kpis || {};
  const chart = buildChartPaths(data?.revenueChart || []);

  const cards = [
    {
      label: 'Active Members',
      value: kpis.activeMembers ?? 0,
      sub: `Out of ${kpis.totalStudents ?? 0} registered`,
      icon: Users,
      accent: 'bg-indigo-600 text-white',
    },
    {
      label: 'Monthly Revenue',
      value: `₹${(kpis.monthlyRevenue ?? 0).toLocaleString('en-IN')}`,
      sub: 'Collected this month',
      icon: IndianRupee,
      accent: 'bg-violet-600 text-white',
    },
    {
      label: 'Expiring (7 Days)',
      value: kpis.expiringSoonCount ?? 0,
      sub: 'Send WhatsApp reminders',
      icon: AlertTriangle,
      accent: 'bg-amber-500 text-white',
    },
    {
      label: 'Total Registered',
      value: kpis.totalStudents ?? 0,
      sub: 'All student accounts',
      icon: BadgeCheck,
      accent: 'bg-indigo-950 text-white',
    },
  ];

  return (
    <div className="space-y-6">
      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {toast}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-950">Library Dashboard</h1>
          <p className="text-sm text-slate-500">
            Track active student passes, monthly collections, and upcoming renewals.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setPaySettingsOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-950/15 bg-white px-4 py-2 text-xs font-semibold text-brand-950 shadow-xs hover:bg-brand-50"
          >
            <CreditCard className="h-4 w-4 text-brand-600" />
            Payment Settings
          </button>
          <button
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-950/15 bg-white px-4 py-2 text-xs font-semibold text-brand-950 shadow-xs hover:bg-brand-50"
          >
            <Settings className="h-4 w-4" />
            Library Settings
          </button>
          <Link
            to="/members"
            className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700"
          >
            Manage Students
          </Link>
        </div>
      </div>

      {/* Spotlight Banner + KPI Cards */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-3xl border border-indigo-950/10 bg-brand-950 shadow-lg lg:col-span-4">
          <img
            src="/hero-library.jpg"
            alt="Study hall"
            className="h-full min-h-[160px] w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-brand-950 via-brand-950/50 to-transparent p-5 text-white">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 backdrop-blur-xs">
              Live Study Hall
            </span>
            <p className="mt-2 text-lg font-bold">{data?.library?.name || 'LibraFlow Reading Room'}</p>
            <p className="text-xs text-indigo-200">{data?.library?.timings || '6:00 AM – 11:00 PM'}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="rounded-2xl border border-indigo-950/10 bg-white p-5 shadow-sm shadow-brand-950/5 transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500">{c.label}</p>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${c.accent}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold text-brand-950">{c.value}</p>
                <p className="mt-1 text-xs text-slate-500">{c.sub}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chart + Expiring Soon */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-indigo-950/10 bg-gradient-to-br from-white via-white to-[#eef0fb] p-5 shadow-sm sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-brand-950">7-Day Fee Collections</h2>
              <p className="text-xs text-slate-500">Online Razorpay + Counter Cash/UPI</p>
            </div>
            {activePoint !== null && chart.coords[activePoint] && (
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                {chart.coords[activePoint].label}: ₹{chart.coords[activePoint].amount}
              </span>
            )}
          </div>

          <div className="mt-4">
            <svg viewBox="0 0 640 180" className="h-44 w-full overflow-visible">
              <defs>
                <linearGradient id="indigoArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              {chart.areaPath && <path d={chart.areaPath} fill="url(#indigoArea)" />}
              {chart.linePath && (
                <path d={chart.linePath} fill="none" stroke="#4f46e5" strokeWidth="3" />
              )}
              {chart.coords.map((pt, i) => (
                <g
                  key={pt.key}
                  onMouseEnter={() => setActivePoint(i)}
                  onMouseLeave={() => setActivePoint(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={activePoint === i ? 6 : 4}
                    fill={activePoint === i ? '#f59e0b' : '#ffffff'}
                    stroke="#4f46e5"
                    strokeWidth="2.5"
                  />
                  <text
                    x={pt.x}
                    y={174}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] font-medium"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Expiring Soon */}
        <div className="rounded-3xl border border-indigo-950/10 bg-white p-5 shadow-sm sm:p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-brand-950">Expiring in Next 7 Days</h2>
          <p className="text-xs text-slate-500">Remind students on WhatsApp to renew</p>

          <div className="mt-4 space-y-2.5">
            {(data?.expiringSoon || []).length === 0 ? (
              <p className="rounded-xl bg-[#f4f5fc] p-4 text-xs text-slate-500">
                No memberships expiring in the next 7 days.
              </p>
            ) : (
              data.expiringSoon.map((s) => {
                const phone = (s.user?.phone || '').replace(/\D/g, '');
                const endStr = new Date(s.endsAt).toLocaleDateString('en-IN');
                const waText = encodeURIComponent(
                  `Hi ${s.user?.name}, your ${s.planName} at ${data?.library?.name || 'our library'} expires on ${endStr}. Please renew your pass to continue uninterrupted access.`
                );
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-indigo-950/10 bg-[#f4f5fc] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-brand-950">
                        {s.user?.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {s.planName} · Ends {endStr}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {s.user?.email && (
                        <button
                          onClick={() =>
                            setMailTarget({
                              student: s.user,
                              subject: `Renewal Reminder: ${s.planName}`,
                              message: `Your ${s.planName} at ${data?.library?.name || 'our library'} expires on ${endStr}.\n\nPlease renew your study pass from your portal (/my-pass) or at the library desk.`,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-950/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-950 hover:bg-brand-600 hover:text-white"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          Mail
                        </button>
                      )}
                      {phone && (
                        <a
                          href={`https://wa.me/${phone.length === 10 ? `91${phone}` : phone}?text=${waText}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Recent Subscriptions */}
      <div className="rounded-2xl border border-indigo-950/10 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-brand-950">Recent Subscriptions</h2>
          <Link to="/payments" className="text-xs font-semibold text-brand-700 hover:underline">
            View all payments →
          </Link>
        </div>
        {(data?.recentSubscriptions || []).length === 0 ? (
          <p className="text-sm text-slate-500">No subscriptions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Student</th>
                  <th className="py-2 pr-4">Plan</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Valid Until</th>
                  <th className="py-2">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentSubscriptions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-4 font-semibold text-brand-950">
                      {s.user?.name}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        ({s.user?.memberCode})
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">{s.planName}</td>
                    <td className="py-2.5 pr-4 font-semibold">₹{s.amount}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600">
                      {new Date(s.endsAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-2.5">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-brand-700">
                        {s.paymentMode}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Library Info Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-indigo-950/10 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-brand-950">Library Website Settings</h2>
              <button onClick={() => setEditOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveLibrary} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Library Name</label>
                <input
                  required
                  value={libForm.name}
                  onChange={(e) => setLibForm({ ...libForm, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Tagline (Hero &amp; Footer)</label>
                <input
                  value={libForm.tagline || ''}
                  onChange={(e) => setLibForm({ ...libForm, tagline: e.target.value })}
                  placeholder="Pick a Monthly, Quarterly, or Yearly study pass..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Icon / Favicon (URL or Upload)</label>
                <div className="flex gap-2">
                  <input
                    value={libForm.logoUrl || ''}
                    onChange={(e) => setLibForm({ ...libForm, logoUrl: e.target.value })}
                    placeholder="https://... or upload image"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <label className="cursor-pointer rounded-xl border border-indigo-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-950 hover:bg-brand-100">
                    Upload
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload('logoUrl', e.target.files?.[0])} />
                  </label>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Front Hero Image (URL or Upload)</label>
                <div className="flex gap-2">
                  <input
                    value={libForm.heroImageUrl || ''}
                    onChange={(e) => setLibForm({ ...libForm, heroImageUrl: e.target.value })}
                    placeholder="https://... or upload image"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <label className="cursor-pointer rounded-xl border border-indigo-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-950 hover:bg-brand-100">
                    Upload
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload('heroImageUrl', e.target.files?.[0])} />
                  </label>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">City</label>
                <input
                  value={libForm.city}
                  onChange={(e) => setLibForm({ ...libForm, city: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Timings</label>
                <input
                  value={libForm.timings}
                  onChange={(e) => setLibForm({ ...libForm, timings: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Phone</label>
                <input
                  value={libForm.phone}
                  onChange={(e) => setLibForm({ ...libForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Address</label>
                <input
                  value={libForm.address}
                  onChange={(e) => setLibForm({ ...libForm, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {mailTarget && (
        <SendMailModal
          student={mailTarget.student}
          defaultSubject={mailTarget.subject}
          defaultMessage={mailTarget.message}
          onClose={() => setMailTarget(null)}
          onSent={(m) => setToast(m)}
        />
      )}
      <PaymentSettingsModal
        open={paySettingsOpen}
        onClose={() => setPaySettingsOpen(false)}
        onSaved={(m) => setToast(m)}
      />
    </div>
  );
}
