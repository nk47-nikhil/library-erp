import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, X, Clock, ArrowUpCircle, Mail, Calendar } from 'lucide-react';
import { apiFetch } from '../lib/api';

const emptyForm = {
  name: '',
  code: '',
  city: '',
  phone: '',
  plan: 'trial',
  trialDays: 14,
  adminName: '',
  adminEmail: '',
  adminPassword: '',
};

function getTrialBadge(lib) {
  if (lib.plan !== 'trial') {
    return { label: 'Paid Account', cls: 'bg-emerald-50 text-emerald-700' };
  }
  if (!lib.trialEndsAt) {
    return { label: 'Trial', cls: 'bg-amber-50 text-amber-700' };
  }
  const daysLeft = Math.ceil((new Date(lib.trialEndsAt).getTime() - Date.now()) / 86400000);
  if (daysLeft <= 0) {
    return { label: 'Trial Expired', cls: 'bg-red-50 text-red-700' };
  }
  return { label: `${daysLeft}d trial left`, cls: 'bg-amber-50 text-amber-700' };
}

export default function LibrariesPage() {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [selectedLib, setSelectedLib] = useState(null);
  const [remindStatus, setRemindStatus] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['libraries'],
    queryFn: () => apiFetch('/libraries'),
  });

  const createMutation = useMutation({
    mutationFn: (payload) =>
      apiFetch('/libraries', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['libraries'] });
      setShowAdd(false);
      setForm(emptyForm);
      setFormError('');
    },
    onError: (err) => setFormError(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      apiFetch(`/libraries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['libraries'] });
      if (selectedLib && res?.library?.id === selectedLib.id) {
        setSelectedLib(res.library);
      }
    },
  });

  const remindMutation = useMutation({
    mutationFn: (id) => apiFetch(`/libraries/${id}/remind`, { method: 'POST' }),
    onSuccess: (res) => setRemindStatus(`Reminder email sent to ${res.sentTo}`),
    onError: (err) => setRemindStatus(`Error: ${err.message}`),
  });

  function handleSetTrialDays(lib) {
    const input = window.prompt(
      `Set trial days from today for "${lib.name}" (enter 0 to expire immediately):`,
      '14'
    );
    if (input === null) return;
    const days = Number(input);
    if (!Number.isInteger(days) || days < 0 || days > 365) {
      window.alert('Please enter a valid number of days (0 - 365).');
      return;
    }
    updateMutation.mutate({ id: lib.id, payload: { trialDays: days } });
  }

  function handleExtendSubscription(lib, defaultDays = 30) {
    const input = window.prompt(
      `Extend subscription for "${lib.name}" by how many days?`,
      String(defaultDays)
    );
    if (input === null) return;
    const days = Number(input);
    if (!Number.isInteger(days) || days < 1 || days > 730) {
      window.alert('Please enter a valid number of days (1 - 730).');
      return;
    }
    updateMutation.mutate({ id: lib.id, payload: { extendDays: days } });
  }

  function handleConvertPaid(lib, plan) {
    if (!window.confirm(`Convert "${lib.name}" to a paid ${plan.toUpperCase()} account?`)) return;
    updateMutation.mutate({ id: lib.id, payload: { plan } });
  }

  function openDetails(lib) {
    setRemindStatus('');
    setSelectedLib(lib);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    createMutation.mutate(form);
  }

  const libraries = data?.libraries || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Libraries (Tenants)</h1>
          <p className="text-sm text-slate-500">
            Click any library row to view onboarding date, next payment date, and send reminders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-brand-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Onboard Library</span>
        </button>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-10 text-center text-sm text-slate-500">
          Loading libraries...
        </div>
      ) : (
        <>
          {/* Laptop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-emerald-950/10 bg-brand-50 text-xs font-semibold uppercase tracking-wide text-brand-950">
                <tr>
                  <th className="px-5 py-3.5">Library</th>
                  <th className="px-5 py-3.5">Plan / Trial</th>
                  <th className="px-5 py-3.5">Usage</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {libraries.map((lib) => {
                  const trialBadge = getTrialBadge(lib);
                  const isExpired =
                    lib.plan === 'trial' &&
                    lib.trialEndsAt &&
                    new Date(lib.trialEndsAt) < new Date();

                  return (
                    <tr
                      key={lib.id}
                      onClick={() => openDetails(lib)}
                      className="cursor-pointer hover:bg-brand-50/40 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{lib.name}</p>
                        <p className="text-xs text-slate-500">
                          Code: <span className="font-mono">{lib.code}</span>
                          {lib.city ? ` · ${lib.city}` : ''}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-brand-700">
                            {lib.plan}
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${trialBadge.cls}`}>
                            {trialBadge.label}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                        {lib._count?.books || 0} books · {lib._count?.users || 0} users
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            lib.isActive && !isExpired
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {!lib.isActive ? 'Suspended' : isExpired ? 'Blocked (Expired)' : 'Active'}
                        </span>
                      </td>
                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {lib.plan === 'trial' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleSetTrialDays(lib)}
                                className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                              >
                                <Clock className="h-3.5 w-3.5" />
                                <span>Set Days</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleConvertPaid(lib, 'pro')}
                                className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                              >
                                <ArrowUpCircle className="h-3.5 w-3.5" />
                                <span>Convert Paid</span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              updateMutation.mutate({
                                id: lib.id,
                                payload: { isActive: !lib.isActive },
                              })
                            }
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                              lib.isActive
                                ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {lib.isActive ? 'Suspend' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {libraries.map((lib) => {
              const trialBadge = getTrialBadge(lib);
              return (
                <div
                  key={lib.id}
                  onClick={() => openDetails(lib)}
                  className="cursor-pointer rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">{lib.name}</h3>
                        <p className="text-xs font-mono text-slate-500">{lib.code}</p>
                      </div>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${trialBadge.cls}`}>
                      {trialBadge.label}
                    </span>
                  </div>

                  <div
                    className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-slate-500 tabular-nums">
                      {lib._count?.books || 0} books · {lib._count?.users || 0} users
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {lib.plan === 'trial' && (
                        <button
                          type="button"
                          onClick={() => handleConvertPaid(lib, 'pro')}
                          className="rounded-lg bg-brand-600 px-2.5 py-1.5 font-semibold text-white"
                        >
                          Convert Paid
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          updateMutation.mutate({
                            id: lib.id,
                            payload: { isActive: !lib.isActive },
                          })
                        }
                        className={`rounded-lg border px-3 py-1.5 font-semibold transition-colors ${
                          lib.isActive
                            ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {lib.isActive ? 'Suspend' : 'Activate'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Library Subscription Details Modal */}
      {selectedLib && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{selectedLib.name}</h2>
                <p className="text-xs font-mono text-slate-500">
                  {selectedLib.code} · {selectedLib.city || 'India'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLib(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-950/10 bg-[#f4f7f4] p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Onboarded Date</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Calendar className="h-4 w-4 text-brand-600" />
                  <span>
                    {new Date(selectedLib.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </p>
              </div>

              <div className="rounded-xl border border-emerald-950/10 bg-[#f4f7f4] p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  {selectedLib.plan === 'trial' ? 'Trial Ends On' : 'Next Payment Date'}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Clock className="h-4 w-4 text-brand-600" />
                  <span>
                    {(selectedLib.plan === 'trial'
                      ? selectedLib.trialEndsAt
                      : selectedLib.nextBillingAt)
                      ? new Date(
                          selectedLib.plan === 'trial'
                            ? selectedLib.trialEndsAt
                            : selectedLib.nextBillingAt
                        ).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'Not set'}
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <p className="font-semibold text-slate-700">Owner Contact</p>
              <p className="mt-1 text-slate-600">
                {selectedLib.owner?.name || 'Admin'} ·{' '}
                <span className="font-mono">{selectedLib.owner?.email || 'No email'}</span>
              </p>
            </div>

            {remindStatus && (
              <div
                className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
                  remindStatus.startsWith('Error')
                    ? 'border border-red-200 bg-red-50 text-red-700'
                    : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                }`}
              >
                {remindStatus}
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={remindMutation.isPending}
                onClick={() => remindMutation.mutate(selectedLib.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>{remindMutation.isPending ? 'Sending...' : 'Send Reminder Mail'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleExtendSubscription(selectedLib, 30)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Extend Subscription</span>
              </button>

              {selectedLib.plan === 'trial' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleConvertPaid(selectedLib, 'basic')}
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    Convert Basic
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConvertPaid(selectedLib, 'pro')}
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    Convert Pro
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Onboard Library Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">Onboard New Library</h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Library Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. St. Xavier College"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Library Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. xavier-mumbai"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Plan</label>
                  <select
                    value={form.plan}
                    onChange={(e) => setForm({ ...form, plan: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  >
                    <option value="trial">Trial</option>
                    <option value="basic">Basic</option>
                    <option value="pro">Pro</option>
                  </select>
                </div>
                {form.plan === 'trial' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Trial Days</label>
                    <input
                      type="number"
                      min="1"
                      max="365"
                      value={form.trialDays}
                      onChange={(e) => setForm({ ...form, trialDays: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Owner Admin Account (Member ID: ADMIN001)
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="Owner Name *"
                    value={form.adminName}
                    onChange={(e) => setForm({ ...form, adminName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Owner Email *"
                    value={form.adminEmail}
                    onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Initial Password (min 6 chars) *"
                  value={form.adminPassword}
                  onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                  className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {createMutation.isPending ? 'Creating...' : 'Create Library'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
