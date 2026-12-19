import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, CreditCard, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';

const API_URL = import.meta.env.VITE_API_URL || '';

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

export default function JoinPage() {
  const [searchParams] = useSearchParams();
  const initialPlanCode = searchParams.get('plan') || 'quarterly';

  const { signupStudent, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [selectedPlanCode, setSelectedPlanCode] = useState(initialPlanCode);

  const [step, setStep] = useState(1); // 1: Details + Plan, 2: Email OTP, 3: Sandbox Checkout
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');

  const [sandboxOrder, setSandboxOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!API_URL) return;
    fetch(`${API_URL}/plans/public`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.plans?.length) {
          setPlans(d.plans);
          if (!d.plans.some((p) => p.code === initialPlanCode)) {
            setSelectedPlanCode(d.plans[0].code);
          }
        }
      })
      .catch(() => {});
  }, [initialPlanCode]);

  const selectedPlan = plans.find((p) => p.code === selectedPlanCode) || plans[0];

  async function handleSendOtp(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), name: name.trim() }),
      });
      if (data.devOtp) setDevOtpHint(data.devOtp);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyAndCheckout(e) {
    e.preventDefault();
    setError('');
    if (!selectedPlan) {
      setError('Please select a membership plan');
      return;
    }
    setLoading(true);
    try {
      await signupStudent({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
        otp: otp.trim(),
      });

      const order = await apiFetch('/subscriptions/create-order', {
        method: 'POST',
        body: JSON.stringify({ planId: selectedPlan.id }),
      });

      if (order.mode === 'sandbox') {
        setSandboxOrder(order);
        setStep(3);
        setLoading(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError('Could not load Razorpay checkout. Please try again.');
        setLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'LibraFlow Reading Room',
        description: `${order.plan.name} (${order.plan.durationDays} days)`,
        order_id: order.orderId,
        prefill: { name, email, contact: phone },
        theme: { color: '#4f46e5' },
        handler: async (response) => {
          try {
            await apiFetch('/subscriptions/verify', {
              method: 'POST',
              body: JSON.stringify({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            await refreshUser();
            navigate('/my-pass');
          } catch (err) {
            setError(err.message);
          }
        },
      });
      rzp.open();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSandboxPay() {
    if (!sandboxOrder) return;
    setLoading(true);
    setError('');
    try {
      await apiFetch('/subscriptions/verify', {
        method: 'POST',
        body: JSON.stringify({ razorpayOrderId: sandboxOrder.orderId }),
      });
      await refreshUser();
      navigate('/my-pass');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f1f3fa]">
      <header className="border-b border-indigo-950/10 bg-white/90 px-4 py-3.5 backdrop-blur-md sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link to="/login" className="text-sm font-semibold text-brand-700 hover:underline">
            Already a member? Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-12">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Plan Summary Sidebar */}
          <div className="space-y-4 lg:col-span-5">
            <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 text-white shadow-xl">
              <div className="relative h-32 w-full overflow-hidden">
                <img
                  src="/hero-library.jpg"
                  alt="Study Hall"
                  className="h-full w-full object-cover opacity-65"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/30 to-transparent" />
                <p className="absolute bottom-3 left-6 text-xs font-bold uppercase tracking-wider text-amber-300">
                  Select Study Pass
                </p>
              </div>
              <div className="p-6 pt-3">
              <div className="space-y-2.5">
                {plans.map((p) => {
                  const active = p.code === selectedPlanCode;
                  return (
                    <button
                      key={p.code}
                      type="button"
                      onClick={() => setSelectedPlanCode(p.code)}
                      className={`w-full rounded-2xl border p-4 text-left transition-all ${
                        active
                          ? 'border-amber-400 bg-white text-slate-900 shadow-lg'
                          : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{p.name}</span>
                        <span className="text-lg font-bold">₹{p.priceInr}</span>
                      </div>
                      <p
                        className={`mt-1 text-xs ${
                          active ? 'text-slate-600' : 'text-indigo-200'
                        }`}
                      >
                        {p.durationDays} days · {p.shiftLabel || 'Full Day Access'}
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedPlan && (
                <ul className="mt-5 space-y-2 border-t border-white/15 pt-4 text-xs text-indigo-100">
                  {(selectedPlan.features || []).map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              )}
              </div>
            </div>
          </div>

          {/* Registration Form */}
          <div className="rounded-3xl border border-indigo-950/10 bg-white p-6 shadow-xl shadow-brand-950/5 sm:p-8 lg:col-span-7">
            <h1 className="text-2xl font-bold text-brand-950">
              {step === 1
                ? 'Create your student account'
                : step === 2
                  ? 'Verify your email'
                  : 'Complete subscription payment'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {step === 1
                ? 'Enter your details and pick a plan to start studying today.'
                : step === 2
                  ? `We sent a 6-digit code to ${email}. Also check your spam folder.`
                  : 'Confirm your payment in Dev Sandbox to activate your pass.'}
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            {step === 1 && (
              <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-slate-200 bg-[#f4f5fc] px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:bg-white"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-slate-200 bg-[#f4f5fc] px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      WhatsApp / Phone *
                    </label>
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-slate-200 bg-[#f4f5fc] px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Password * (min 6 characters)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a password"
                      className="w-full rounded-xl border border-slate-200 bg-[#f4f5fc] px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-brand-600 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-2.5 text-slate-400"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-md hover:bg-brand-700 disabled:opacity-60"
                >
                  {loading ? 'Sending code...' : 'Continue to Email Verification'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleVerifyAndCheckout} className="mt-6 space-y-4">
                {devOtpHint && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                    Dev Mode OTP: <strong>{devOtpHint}</strong>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    6-Digit Verification Code *
                  </label>
                  <input
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="123456"
                    className="w-full rounded-xl border border-slate-200 bg-[#f4f5fc] px-4 py-3 text-center text-lg font-bold tracking-[0.4em] outline-none focus:border-brand-600 focus:bg-white"
                  />
                </div>

                {selectedPlan && (
                  <div className="flex items-center justify-between rounded-xl border border-indigo-950/10 bg-[#f4f5fc] px-4 py-3 text-sm">
                    <span className="font-medium text-slate-700">
                      {selectedPlan.name} ({selectedPlan.durationDays} days)
                    </span>
                    <span className="font-bold text-brand-700">₹{selectedPlan.priceInr}</span>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                  >
                    <CreditCard className="h-4 w-4" />
                    {loading
                      ? 'Preparing checkout...'
                      : `Verify & Pay ₹${selectedPlan?.priceInr || ''}`}
                  </button>
                </div>
              </form>
            )}

            {step === 3 && sandboxOrder && (
              <div className="mt-6 space-y-4">
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  <div className="flex items-center gap-2 font-bold">
                    <ShieldCheck className="h-4 w-4 text-amber-600" />
                    Dev Payment Sandbox
                  </div>
                  <p className="mt-1 text-xs">
                    Razorpay keys are not configured in this environment. Click below to simulate a
                    successful payment for <strong>{sandboxOrder.plan.name}</strong> (₹
                    {sandboxOrder.plan.priceInr}).
                  </p>
                </div>
                <button
                  onClick={handleSandboxPay}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  {loading
                    ? 'Activating Pass...'
                    : `Simulate Pay ₹${sandboxOrder.plan.priceInr} & Activate Pass`}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
