import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, CheckCircle2, X } from 'lucide-react';
import { apiFetch } from '../lib/api';

const emptyForm = {
  code: '',
  name: '',
  priceInr: '',
  durationDays: 30,
  description: '',
  featuresText: '',
  isPopular: false,
  isActive: true,
};

export default function PlansPage() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['super-plans'],
    queryFn: () => apiFetch('/plans/all'),
  });

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingPlan
        ? apiFetch(`/plans/${editingPlan.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        : apiFetch('/plans', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['super-plans'] });
      queryClient.invalidateQueries({ queryKey: ['public-plans'] });
      setShowModal(false);
      setEditingPlan(null);
      setForm(emptyForm);
      setFormError('');
    },
    onError: (err) => setFormError(err.message),
  });

  function openCreate() {
    setEditingPlan(null);
    setForm(emptyForm);
    setFormError('');
    setShowModal(true);
  }

  function openEdit(plan) {
    setEditingPlan(plan);
    setFormError('');
    setForm({
      code: plan.code,
      name: plan.name,
      priceInr: plan.priceInr,
      durationDays: plan.durationDays,
      description: plan.description || '',
      featuresText: (plan.features || []).join('\n'),
      isPopular: Boolean(plan.isPopular),
      isActive: Boolean(plan.isActive),
    });
    setShowModal(true);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const features = form.featuresText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: form.name,
      priceInr: Number(form.priceInr),
      durationDays: Number(form.durationDays),
      description: form.description,
      features,
      isPopular: form.isPopular,
      isActive: form.isActive,
      ...(editingPlan ? {} : { code: form.code }),
    };

    saveMutation.mutate(payload);
  }

  const plans = data?.plans || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Subscription Plans</h1>
          <p className="text-sm text-slate-500">
            Propose new plans or update pricing, duration, and features across the entire platform.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          <span>Propose New Plan</span>
        </button>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white p-10 text-center text-sm text-slate-500">
          Loading plans...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="flex flex-col justify-between rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm shadow-brand-950/5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">{plan.name}</h2>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                      {plan.code}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      plan.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {plan.isActive ? 'Active' : 'Hidden'}
                  </span>
                </div>

                <p className="mt-3 text-3xl font-bold text-brand-950 tabular-nums">
                  ₹{plan.priceInr}{' '}
                  <span className="text-xs font-medium text-slate-500">/ {plan.durationDays} days</span>
                </p>
                <p className="mt-1.5 text-xs text-slate-500">{plan.description || 'No description'}</p>

                <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-700">
                  {(plan.features || []).map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => openEdit(plan)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Plan</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingPlan ? `Edit Plan: ${editingPlan.name}` : 'Propose New Plan'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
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
                  <label className="mb-1 block text-xs font-medium text-slate-700">Plan Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Yearly Pro"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Plan Code *</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingPlan)}
                    placeholder="e.g. yearly-pro"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.priceInr}
                    onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Duration (Days) *</label>
                  <input
                    type="number"
                    min="1"
                    max="3650"
                    required
                    value={form.durationDays}
                    onChange={(e) => setForm({ ...form, durationDays: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Features (one per line)
                </label>
                <textarea
                  rows={4}
                  placeholder="Unlimited books & members&#10;Digital Library (R2 PDFs)"
                  value={form.featuresText}
                  onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-5 text-xs font-medium text-slate-700">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isPopular}
                    onChange={(e) => setForm({ ...form, isPopular: e.target.checked })}
                  />
                  <span>Highlight as Popular</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  <span>Active (Visible to Libraries)</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {saveMutation.isPending ? 'Saving...' : editingPlan ? 'Update Plan' : 'Create Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
