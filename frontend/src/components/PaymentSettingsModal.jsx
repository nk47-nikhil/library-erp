import { useEffect, useState } from 'react';
import { CreditCard, X } from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function PaymentSettingsModal({ open, onClose, onSaved }) {
  const [form, setForm] = useState({
    paymentGateway: 'razorpay',
    razorpayKeyId: '',
    razorpayKeySecret: '',
    cashfreeAppId: '',
    cashfreeSecretKey: '',
    cashfreeEnv: 'sandbox',
  });
  const [hasRzpSecret, setHasRzpSecret] = useState(false);
  const [hasCfSecret, setHasCfSecret] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    apiFetch('/dashboard/payment-settings')
      .then((d) => {
        setForm({
          paymentGateway: d.paymentGateway || 'razorpay',
          razorpayKeyId: d.razorpayKeyId || '',
          razorpayKeySecret: '',
          cashfreeAppId: d.cashfreeAppId || '',
          cashfreeSecretKey: '',
          cashfreeEnv: d.cashfreeEnv || 'sandbox',
        });
        setHasRzpSecret(Boolean(d.hasRazorpaySecret));
        setHasCfSecret(Boolean(d.hasCashfreeSecret));
      })
      .catch((e) => setError(e.message));
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiFetch('/dashboard/payment-settings', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      onSaved?.('Payment gateway settings saved');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-indigo-950/10 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-bold text-brand-950">Payment Gateway Settings</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 text-xs text-slate-500">
          Enter your Razorpay or Cashfree credentials. Saved keys override environment variables.
        </p>

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#f4f5fc] p-1 text-xs font-semibold">
            {['razorpay', 'cashfree'].map((gw) => (
              <button
                key={gw}
                type="button"
                onClick={() => setForm({ ...form, paymentGateway: gw })}
                className={`rounded-lg py-2 capitalize ${
                  form.paymentGateway === gw ? 'bg-brand-600 text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                {gw}
              </button>
            ))}
          </div>

          {form.paymentGateway === 'razorpay' ? (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Razorpay Key ID</label>
                <input
                  value={form.razorpayKeyId}
                  onChange={(e) => setForm({ ...form, razorpayKeyId: e.target.value })}
                  placeholder="rzp_test_... or rzp_live_..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Razorpay Key Secret {hasRzpSecret && <span className="text-emerald-600">(Saved)</span>}
                </label>
                <input
                  type="password"
                  value={form.razorpayKeySecret}
                  onChange={(e) => setForm({ ...form, razorpayKeySecret: e.target.value })}
                  placeholder={hasRzpSecret ? 'Leave blank to keep existing secret' : 'Enter Razorpay Key Secret'}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Cashfree App ID</label>
                <input
                  value={form.cashfreeAppId}
                  onChange={(e) => setForm({ ...form, cashfreeAppId: e.target.value })}
                  placeholder="Enter Cashfree App ID"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Cashfree Secret Key {hasCfSecret && <span className="text-emerald-600">(Saved)</span>}
                </label>
                <input
                  type="password"
                  value={form.cashfreeSecretKey}
                  onChange={(e) => setForm({ ...form, cashfreeSecretKey: e.target.value })}
                  placeholder={hasCfSecret ? 'Leave blank to keep existing secret' : 'Enter Cashfree Secret Key'}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Environment</label>
                <select
                  value={form.cashfreeEnv}
                  onChange={(e) => setForm({ ...form, cashfreeEnv: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="sandbox">Sandbox (Test)</option>
                  <option value="production">Production (Live)</option>
                </select>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border px-4 py-2 text-xs font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
            >
              {saving ? 'Saving...' : 'Save Payment Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
