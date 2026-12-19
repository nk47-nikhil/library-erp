import { useEffect, useState } from 'react';
import { Layers, Plus, Pencil, CheckCircle2, X, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';

const EMPTY_FORM = {
  code: '',
  name: '',
  priceInr: '',
  durationDays: 30,
  shiftLabel: '',
  description: '',
  featuresText: '',
  isPopular: false,
  isActive: true,
};

export default function PlansPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadPlans() {
    setLoading(true);
    try {
      const data = await apiFetch('/plans/all');
      setPlans(data.plans || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    apiFetch('/plans/all')
      .then((data) => setPlans(data.plans || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  }

  function openEdit(p) {
    setEditingId(p.id);
    setForm({
      code: p.code,
      name: p.name,
      priceInr: p.priceInr,
      durationDays: p.durationDays,
      shiftLabel: p.shiftLabel || '',
      description: p.description || '',
      featuresText: (p.features || []).join('\n'),
      isPopular: p.isPopular,
      isActive: p.isActive,
    });
    setError('');
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');

    const payload = {
      name: form.name,
      priceInr: Number(form.priceInr),
      durationDays: Number(form.durationDays),
      shiftLabel: form.shiftLabel || undefined,
      description: form.description || undefined,
      features: form.featuresText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      isPopular: form.isPopular,
      isActive: form.isActive,
    };

    try {
      if (editingId) {
        await apiFetch(`/plans/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/plans', {
          method: 'POST',
          body: JSON.stringify({ ...payload, code: form.code }),
        });
      }
      setModalOpen(false);
      await loadPlans();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    await apiFetch(`/plans/${id}`, { method: 'DELETE' });
    await loadPlans();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-950">Student Membership Plans</h1>
          <p className="text-sm text-slate-500">
            Configure monthly, quarterly, and yearly study passes shown on your website.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          New Plan
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading plans...</p>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-indigo-950/10 bg-white p-6 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-brand-950">{p.name}</h3>
                    <p className="font-mono text-xs text-slate-400">{p.code}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {p.isActive ? 'Active' : 'Hidden'}
                  </span>
                </div>

                <p className="mt-3 text-3xl font-bold text-brand-700">
                  ₹{p.priceInr}{' '}
                  <span className="text-xs font-normal text-slate-500">/ {p.durationDays} days</span>
                </p>
                {p.shiftLabel && (
                  <p className="mt-1 text-xs font-semibold text-amber-700">{p.shiftLabel}</p>
                )}
                <p className="mt-2 text-xs text-slate-600">{p.description}</p>

                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  {(p.features || []).map((f) => (
                    <li key={f} className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                <button
                  onClick={() => openEdit(p)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-brand-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(p.id)}
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                  title="Delete plan"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-brand-600" />
                <h2 className="text-lg font-bold text-brand-950">
                  {editingId ? 'Edit Plan' : 'Create Membership Plan'}
                </h2>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {!editingId && (
                <input
                  required
                  placeholder="Code (e.g. half-yearly)"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              )}
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Plan Name *"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Shift (e.g. Full Day)"
                  value={form.shiftLabel}
                  onChange={(e) => setForm({ ...form, shiftLabel: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="number"
                  placeholder="Price in ₹ *"
                  value={form.priceInr}
                  onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="number"
                  placeholder="Duration (days) *"
                  value={form.durationDays}
                  onChange={(e) => setForm({ ...form, durationDays: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <input
                placeholder="Short description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={4}
                placeholder="Features (one per line)"
                value={form.featuresText}
                onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="flex gap-4 text-xs font-medium text-slate-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isPopular}
                    onChange={(e) => setForm({ ...form, isPopular: e.target.checked })}
                  />
                  Mark as Most Popular
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Visible on Website
                </label>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                {saving ? 'Saving...' : 'Save Plan'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
