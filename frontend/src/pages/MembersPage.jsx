import { useEffect, useState } from 'react';
import { Plus, Search, IndianRupee, MessageCircle, Armchair, X } from 'lucide-react';
import { apiFetch } from '../lib/api';

const STATUS_BADGES = {
  active: 'bg-emerald-50 text-emerald-700',
  expiring: 'bg-amber-50 text-amber-700',
  expired: 'bg-red-50 text-red-700',
  none: 'bg-slate-100 text-slate-600',
};

export default function MembersPage() {
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', seatNo: '' });

  const [payStudent, setPayStudent] = useState(null);
  const [payPlanId, setPayPlanId] = useState('');
  const [payMode, setPayMode] = useState('cash');

  const [seatStudent, setSeatStudent] = useState(null);
  const [seatValue, setSeatValue] = useState('');

  async function load(q = search) {
    setLoading(true);
    try {
      const [mRes, pRes] = await Promise.all([
        apiFetch(`/members?search=${encodeURIComponent(q)}`),
        apiFetch('/plans/public'),
      ]);
      setMembers(mRes.members || []);
      setPlans(pRes.plans || []);
      if (pRes.plans?.length && !payPlanId) {
        setPayPlanId(String(pRes.plans[0].id));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.all([apiFetch('/members?search='), apiFetch('/plans/public')])
      .then(([mRes, pRes]) => {
        setMembers(mRes.members || []);
        setPlans(pRes.plans || []);
        if (pRes.plans?.length) setPayPlanId(String(pRes.plans[0].id));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleAddStudent(e) {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/members', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setAddOpen(false);
      setForm({ name: '', email: '', phone: '', password: '', seatNo: '' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleManualPay(e) {
    e.preventDefault();
    if (!payStudent) return;
    setError('');
    try {
      await apiFetch('/subscriptions/manual', {
        method: 'POST',
        body: JSON.stringify({
          userId: payStudent.id,
          planId: Number(payPlanId),
          paymentMode: payMode,
        }),
      });
      setPayStudent(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveSeat(e) {
    e.preventDefault();
    if (!seatStudent) return;
    try {
      await apiFetch(`/members/${seatStudent.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ seatNo: seatValue.trim() || null }),
      });
      setSeatStudent(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleActive(m) {
    await apiFetch(`/members/${m.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !m.isActive }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-950">Students &amp; Subscriptions</h1>
          <p className="text-sm text-slate-500">
            Manage study hall students, assign seats, and record counter renewals.
          </p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Add Student
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(search);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, member code, or seat..."
            className="w-full rounded-xl border border-indigo-950/10 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-600"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-brand-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-900"
        >
          Search
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-indigo-950/10 bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Loading students...</p>
        ) : members.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No students found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-indigo-950/10 bg-brand-50 text-xs font-semibold uppercase text-brand-950">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Seat</th>
                  <th className="px-4 py-3">Active Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => {
                  const sub = m.latestSubscription;
                  const phone = (m.phone || '').replace(/\D/g, '');
                  const waText = encodeURIComponent(
                    `Hi ${m.name}, your library study pass (${sub?.planName || 'membership'}) needs renewal. Please renew to keep your seat active.`
                  );
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-brand-950">{m.name}</p>
                        <p className="text-xs text-slate-500">
                          {m.memberCode} · {m.email}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => {
                            setSeatStudent(m);
                            setSeatValue(m.seatNo || '');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-brand-50"
                        >
                          <Armchair className="h-3.5 w-3.5 text-brand-600" />
                          {m.seatNo || 'Assign'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {sub ? (
                          <div>
                            <p className="font-semibold text-slate-800">{sub.planName}</p>
                            <p className="text-slate-500">
                              Ends {new Date(sub.endsAt).toLocaleDateString('en-IN')}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-400">No plan</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            STATUS_BADGES[m.subscriptionStatus] || STATUS_BADGES.none
                          }`}
                        >
                          {m.subscriptionStatus === 'none' ? 'No Plan' : m.subscriptionStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setPayStudent(m)}
                            className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                          >
                            <IndianRupee className="h-3 w-3" />
                            Renew / Pay
                          </button>
                          {phone && (
                            <a
                              href={`https://wa.me/${phone.length === 10 ? `91${phone}` : phone}?text=${waText}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <MessageCircle className="h-3 w-3" />
                            </a>
                          )}
                          <button
                            onClick={() => handleToggleActive(m)}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                              m.isActive
                                ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {m.isActive ? 'Suspend' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Student Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-brand-950">Add Student</h2>
              <button onClick={() => setAddOpen(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="mt-4 space-y-3">
              <input
                required
                placeholder="Full Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Email Address *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Phone / WhatsApp"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Seat No (e.g. A-12)"
                  value={form.seatNo}
                  onChange={(e) => setForm({ ...form, seatNo: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <input
                type="password"
                placeholder="Password (optional — defaults to Member Code)"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Save Student
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Counter Cash/UPI Renewal Modal */}
      {payStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-brand-950">
                Activate / Renew — {payStudent.name}
              </h2>
              <button onClick={() => setPayStudent(null)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleManualPay} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Select Plan</label>
                <select
                  value={payPlanId}
                  onChange={(e) => setPayPlanId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — ₹{p.priceInr} ({p.durationDays} days)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Payment Mode
                </label>
                <select
                  value={payMode}
                  onChange={(e) => setPayMode(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="cash">Cash at Counter</option>
                  <option value="upi">Direct UPI</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Confirm &amp; Activate Pass
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Assign Seat Modal */}
      {seatStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-base font-bold text-brand-950">
              Assign Seat — {seatStudent.name}
            </h2>
            <form onSubmit={handleSaveSeat} className="mt-3 space-y-3">
              <input
                placeholder="e.g. A-12"
                value={seatValue}
                onChange={(e) => setSeatValue(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatStudent(null)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Seat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
