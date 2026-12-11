import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, CheckCircle2, Sparkles, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function BillingPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState(null);
  const [sandboxOrder, setSandboxOrder] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['billing-status'],
    queryFn: () => apiFetch('/billing/status'),
  });

  const verifyMutation = useMutation({
    mutationFn: (payload) =>
      apiFetch('/billing/verify', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['billing-status'] });
      setSandboxOrder(null);
      setFeedback({
        type: 'success',
        text: `Payment verified! Your library is now on the ${res.library.plan.toUpperCase()} plan.`,
      });
    },
    onError: (err) => setFeedback({ type: 'error', text: err.message }),
  });

  async function handlePay(plan) {
    setFeedback(null);
    try {
      const order = await apiFetch('/billing/create-order', {
        method: 'POST',
        body: JSON.stringify({ plan }),
      });

      if (order.isTestSandbox) {
        setSandboxOrder({ ...order, plan });
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'LibraFlow',
        description: `${plan.toUpperCase()} Monthly Subscription`,
        order_id: order.orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
        },
        handler: (response) => {
          verifyMutation.mutate({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
        },
      });
      rzp.open();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  const lib = data?.library;
  const payments = data?.payments || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Billing &amp; Plan</h1>
        <p className="text-sm text-slate-500">
          Manage your LibraFlow subscription and pay online via Razorpay (UPI / Cards / NetBanking).
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Current Plan Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-brand-950 via-brand-900 to-brand-700 p-6 text-white shadow-lg shadow-brand-950/15">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase text-emerald-200">
              Current Plan: {lib?.plan || '...'}
            </span>
            <h2 className="mt-2 text-lg font-bold">{lib?.name || 'Your Library'}</h2>
            <p className="text-xs text-emerald-200">
              {lib?.plan === 'trial' && lib?.trialEndsAt
                ? `Trial ends on ${new Date(lib.trialEndsAt).toLocaleDateString('en-IN')}`
                : lib?.nextBillingAt
                ? `Next renewal date: ${new Date(lib.nextBillingAt).toLocaleDateString('en-IN')}`
                : 'Active subscription'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-emerald-100">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Secured by Razorpay</span>
          </div>
        </div>
      </div>

      {/* Upgrade Plans (Dynamic from DB) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {(data?.plans || []).map((p) => (
          <div
            key={p.code}
            className="flex flex-col justify-between rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm shadow-brand-950/5"
          >
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">{p.name}</h3>
                {p.isPopular && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                    <Sparkles className="h-3 w-3" /> Recommended
                  </span>
                )}
              </div>
              <p className="mt-2 text-3xl font-bold text-brand-950 tabular-nums">
                ₹{p.priceInr}{' '}
                <span className="text-xs font-medium text-slate-500">/ {p.durationDays} days</span>
              </p>
              <p className="mt-2 text-xs text-slate-500">{p.description}</p>
            </div>

            <button
              type="button"
              onClick={() => handlePay(p.code)}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <CreditCard className="h-4 w-4" />
              <span>Pay ₹{p.priceInr} with Razorpay</span>
            </button>
          </div>
        ))}
      </div>

      {/* Payment History */}
      <div className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5">
        <div className="border-b border-emerald-950/10 bg-brand-50/70 px-5 py-4">
          <h2 className="text-base font-semibold text-brand-950">Payment History</h2>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading...</div>
        ) : payments.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">No subscription payments yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {payments.map((pay) => (
              <div
                key={pay.id}
                className="flex flex-col justify-between gap-2 px-5 py-3.5 text-sm sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-semibold text-slate-900 uppercase">
                    {pay.plan} Plan · ₹{pay.amount}
                  </p>
                  <p className="text-xs font-mono text-slate-500">
                    Order: {pay.razorpayOrderId}
                    {pay.razorpayPaymentId ? ` · Pay: ${pay.razorpayPaymentId}` : ''}
                  </p>
                </div>
                <span
                  className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    pay.status === 'paid'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {pay.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dev Sandbox Modal (only shown when rzp_test_ keys aren't set yet) */}
      {sandboxOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Razorpay Dev Sandbox</h3>
            <p className="text-xs text-slate-500">
              No <code className="rounded bg-slate-100 px-1">rzp_test_...</code> key is set in{' '}
              <code className="rounded bg-slate-100 px-1">backend/.env</code> yet. Simulate a
              successful ₹{sandboxOrder.amountInr} payment for{' '}
              <strong className="uppercase">{sandboxOrder.plan}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSandboxOrder(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={verifyMutation.isPending}
                onClick={() =>
                  verifyMutation.mutate({
                    razorpay_order_id: sandboxOrder.orderId,
                    razorpay_payment_id: `dev_pay_${Date.now()}`,
                    razorpay_signature: 'dev_sandbox_sig',
                  })
                }
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                {verifyMutation.isPending ? 'Verifying...' : 'Simulate Success'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
