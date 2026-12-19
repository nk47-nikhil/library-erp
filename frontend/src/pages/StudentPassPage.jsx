import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { openPrintableInvoice } from '../lib/invoice';
import { openPrintableIdCard } from '../lib/idCard';
import { useAuth } from '../context/AuthContext';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function StudentPassPage() {
  const { user, refreshUser } = useAuth();
  const [activeSub, setActiveSub] = useState(null);
  const [history, setHistory] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingPlanId, setPayingPlanId] = useState(null);
  const [sandboxOrder, setSandboxOrder] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function loadData() {
    try {
      const [myData, planData] = await Promise.all([
        apiFetch('/subscriptions/my'),
        apiFetch('/plans/public'),
      ]);
      setActiveSub(myData.activeSubscription);
      setHistory(myData.history || []);
      setPlans(planData.plans || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    Promise.all([apiFetch('/subscriptions/my'), apiFetch('/plans/public')])
      .then(([myData, planData]) => {
        setActiveSub(myData.activeSubscription);
        setHistory(myData.history || []);
        setPlans(planData.plans || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleBuyPlan(plan) {
    setError('');
    setMsg('');
    setPayingPlanId(plan.id);
    try {
      const order = await apiFetch('/subscriptions/create-order', {
        method: 'POST',
        body: JSON.stringify({ planId: plan.id }),
      });

      if (order.mode === 'sandbox') {
        setSandboxOrder(order);
        setPayingPlanId(null);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError('Could not load Razorpay checkout.');
        setPayingPlanId(null);
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: user?.library?.name || 'LibraFlow Reading Room',
        description: `${plan.name} (${plan.durationDays} days)`,
        order_id: order.orderId,
        prefill: { name: user?.name, email: user?.email, contact: user?.phone },
        theme: { color: '#4f46e5' },
        handler: async (res) => {
          await apiFetch('/subscriptions/verify', {
            method: 'POST',
            body: JSON.stringify({
              razorpayOrderId: res.razorpay_order_id,
              razorpayPaymentId: res.razorpay_payment_id,
              razorpaySignature: res.razorpay_signature,
            }),
          });
          setMsg(`${plan.name} activated!`);
          await refreshUser();
          await loadData();
        },
      });
      rzp.open();
    } catch (err) {
      setError(err.message);
    } finally {
      setPayingPlanId(null);
    }
  }

  async function handleSandboxConfirm() {
    if (!sandboxOrder) return;
    setError('');
    try {
      await apiFetch('/subscriptions/verify', {
        method: 'POST',
        body: JSON.stringify({ razorpayOrderId: sandboxOrder.orderId }),
      });
      setSandboxOrder(null);
      setMsg(`${sandboxOrder.plan.name} activated!`);
      await refreshUser();
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  const daysLeft = activeSub
    ? Math.max(0, Math.ceil((new Date(activeSub.endsAt) - new Date()) / 86400000))
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-950">My Study Pass</h1>
        <p className="text-sm text-slate-500">
          Show this digital pass at the library desk and renew anytime.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {msg}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Digital Study ID Card */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 p-6 text-white shadow-2xl lg:col-span-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-indigo-400/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-10 left-10 h-32 w-32 rounded-full bg-amber-400/15 blur-2xl" />

          {/* ID Card Header */}
          <div className="relative flex items-center justify-between border-b border-white/15 pb-4">
            <div className="flex items-center gap-3">
              <img
                src="/logo.jpg"
                alt="LibraFlow"
                className="h-10 w-10 rounded-xl border border-white/25 object-cover shadow-xs"
              />
              <div>
                <p className="text-sm font-bold tracking-tight">
                  {user?.library?.name || 'LibraFlow Reading Room'}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-indigo-200">
                  Official Study ID Card
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold ${
                activeSub
                  ? 'border-emerald-400/40 bg-emerald-400/20 text-emerald-200'
                  : 'border-amber-400/40 bg-amber-400/20 text-amber-200'
              }`}
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              {activeSub ? 'ACTIVE PASS' : 'NO ACTIVE PASS'}
            </span>
          </div>

          {/* Student Profile Row */}
          <div className="relative mt-5 flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-white/30 bg-gradient-to-br from-indigo-500 to-amber-500 text-xl font-extrabold text-white shadow-md">
              {user?.name?.slice(0, 2).toUpperCase() || 'ST'}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold">{user?.name}</h2>
              <p className="text-xs font-bold tracking-wider text-amber-300">
                {user?.memberCode}
              </p>
              <p className="truncate text-xs text-indigo-200">
                {user?.email}
                {user?.phone ? ` · ${user.phone}` : ''}
              </p>
            </div>
          </div>

          {/* Plan Details */}
          <div className="relative mt-5 grid grid-cols-2 gap-3.5 rounded-2xl border border-white/15 bg-white/10 p-4 text-sm backdrop-blur-xs">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">
                Current Plan
              </p>
              <p className="mt-0.5 font-bold">{activeSub?.planName || 'None'}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">
                Days Remaining
              </p>
              <p className="mt-0.5 font-bold">{activeSub ? `${daysLeft} days` : '0 days'}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">
                Study Access
              </p>
              <p className="mt-0.5 font-bold">{user?.shift || 'Full Day Access'}</p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">
                Valid Until
              </p>
              <p className="mt-0.5 font-bold">
                {activeSub
                  ? new Date(activeSub.endsAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })
                  : '—'}
              </p>
            </div>
          </div>

          {/* Barcode Strip + Download ID Card */}
          <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2.5 text-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-6 items-center gap-[2px]">
                {[3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 2, 4, 1, 2].map((w, idx) => (
                  <span
                    key={idx}
                    style={{ width: `${w}px` }}
                    className="h-full rounded-[1px] bg-brand-950"
                  />
                ))}
              </div>
              <span className="font-mono text-xs font-bold text-brand-950">
                {user?.memberCode}
              </span>
            </div>

            <button
              onClick={() =>
                openPrintableIdCard({
                  library: user?.library,
                  student: user,
                  subscription: activeSub,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-brand-700"
            >
              <Download className="h-3.5 w-3.5" />
              Download ID Card
            </button>
          </div>
        </div>

        {/* Library Photo & Timings Card */}
        <div className="overflow-hidden rounded-3xl border border-indigo-950/10 bg-white shadow-sm lg:col-span-6">
          <div className="relative h-36 w-full overflow-hidden">
            <img
              src="/hero-library.jpg"
              alt="LibraFlow Reading Room"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-950/80 via-brand-950/25 to-transparent" />
            <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between text-white">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Calendar className="h-3.5 w-3.5 text-amber-300" />
                <span>Open All 7 Days</span>
              </div>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
                AC + High-Speed WiFi
              </span>
            </div>
          </div>

          <div className="p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-700">
              Library Timings &amp; Location
            </p>
            <p className="mt-1 text-base font-bold text-brand-950">
              {user?.library?.timings || '6:00 AM – 11:00 PM (Open All 7 Days)'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {user?.library?.address || 'Show your Member Code at the front desk for entry.'}
            </p>

            {sandboxOrder && (
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <ShieldCheck className="h-4 w-4 text-amber-600" />
                  Dev Sandbox Checkout
                </div>
                <p className="mt-1 text-xs text-amber-800">
                  Confirm simulated payment of ₹{sandboxOrder.plan.priceInr} for{' '}
                  {sandboxOrder.plan.name}.
                </p>
                <button
                  onClick={handleSandboxConfirm}
                  className="mt-3 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  Confirm &amp; Activate
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Renew / Choose a Plan */}
      <div>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-brand-950">
          <RefreshCw className="h-4 w-4 text-brand-600" />
          {activeSub ? 'Renew or Extend Subscription' : 'Buy a Study Membership Plan'}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-indigo-950/10 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-brand-950">{p.name}</h3>
                  {p.isPopular && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                      Popular
                    </span>
                  )}
                </div>
                <p className="mt-2 text-2xl font-bold text-brand-700">
                  ₹{p.priceInr}{' '}
                  <span className="text-xs font-normal text-slate-500">/ {p.durationDays} days</span>
                </p>
                {p.shiftLabel && (
                  <p className="mt-1 text-xs font-medium text-slate-500">{p.shiftLabel}</p>
                )}
                <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                  {(p.features || []).slice(0, 3).map((f) => (
                    <li key={f} className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => handleBuyPlan(p)}
                disabled={payingPlanId === p.id}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                <CreditCard className="h-3.5 w-3.5" />
                {payingPlanId === p.id ? 'Opening Checkout...' : `Pay ₹${p.priceInr}`}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Payment History */}
      <div className="rounded-2xl border border-indigo-950/10 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-bold text-brand-950">Payment &amp; Pass History</h2>
        {loading ? (
          <p className="text-sm text-slate-500">Loading history...</p>
        ) : history.length === 0 ? (
          <p className="text-sm text-slate-500">No subscription payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-4">Receipt</th>
                    <th className="py-2.5 pr-4">Plan</th>
                    <th className="py-2.5 pr-4">Amount</th>
                    <th className="py-2.5 pr-4">Valid Period</th>
                    <th className="py-2.5 pr-4">Mode</th>
                    <th className="py-2.5 text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-600">{h.receiptNo}</td>
                      <td className="py-3 pr-4 font-semibold text-brand-950">{h.planName}</td>
                      <td className="py-3 pr-4 font-semibold">₹{h.amount}</td>
                      <td className="py-3 pr-4 text-xs text-slate-600">
                        {new Date(h.startsAt).toLocaleDateString('en-IN')} →{' '}
                        {new Date(h.endsAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-brand-700">
                          {h.paymentMode}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() =>
                            openPrintableInvoice({
                              library: user?.library,
                              student: user,
                              subscription: h,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-950/15 bg-[#f4f5fc] px-2.5 py-1 text-xs font-semibold text-brand-950 hover:bg-brand-600 hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Invoice
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
