import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, MailCheck, ArrowLeft, CreditCard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import BrandLogo from '../components/BrandLogo';

export default function SignupPage() {
  const { signupLibrary, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedPlan = (searchParams.get('plan') || 'trial').toLowerCase();
  const isPaidPlan = selectedPlan !== 'trial';

  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [libraryName, setLibraryName] = useState('');
  const [libraryCode, setLibraryCode] = useState('');
  const [city, setCity] = useState('');
  const [adminName, setAdminName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sandboxOrder, setSandboxOrder] = useState(null);

  function handleNameChange(val) {
    setLibraryName(val);
    const slug = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    setLibraryCode(slug);
  }

  async function handleSendOtp(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      await apiFetch('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), libraryName, libraryCode }),
      });
      setStep('otp');
      setInfo(`We sent a 6-digit verification code to ${email.trim()}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function startPaidCheckout(planCode) {
    const order = await apiFetch('/billing/create-order', {
      method: 'POST',
      body: JSON.stringify({ plan: planCode }),
    });

    if (order.isTestSandbox) {
      setSandboxOrder({ ...order, plan: planCode });
      return;
    }

    const rzp = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'LibraFlow',
      description: `${planCode.toUpperCase()} Subscription`,
      order_id: order.orderId,
      prefill: { name: adminName, email: email.trim() },
      handler: async (response) => {
        await apiFetch('/billing/verify', {
          method: 'POST',
          body: JSON.stringify({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          }),
        });
        await refreshUser();
        navigate('/dashboard', { replace: true });
      },
    });
    rzp.open();
  }

  async function handleVerifyAndCreate(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await signupLibrary({
        libraryName,
        libraryCode,
        city,
        adminName,
        email: email.trim(),
        password,
        otp: otp.trim(),
        selectedPlan,
      });

      if (res.requiresPayment) {
        await startPaidCheckout(res.selectedPlan);
        return;
      }

      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSandboxConfirm() {
    if (!sandboxOrder) return;
    setSubmitting(true);
    setError('');
    try {
      await apiFetch('/billing/verify', {
        method: 'POST',
        body: JSON.stringify({
          razorpay_order_id: sandboxOrder.orderId,
          razorpay_payment_id: `dev_pay_${Date.now()}`,
          razorpay_signature: 'dev_sandbox_sig',
        }),
      });
      await refreshUser();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#eef2ee]">
      <header className="border-b border-emerald-950/10 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandLogo darkText />
          </Link>
          <Link
            to="/login"
            className="rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100 transition-colors"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-emerald-950/10 bg-white shadow-xl shadow-brand-950/10 lg:grid-cols-12">
          {/* Left Real Photo Panel */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-brand-950 p-6 text-white sm:p-8 lg:col-span-5">
            <img
              src="/counter-library.jpg"
              alt="Librarian at modern library desk"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div className="relative z-10">
              <span className="inline-block rounded-full bg-amber-400/20 px-3 py-1 text-xs font-semibold uppercase text-amber-300 ring-1 ring-amber-400/30">
                {isPaidPlan ? `${selectedPlan} Plan Selected` : '14-Day Free Trial'}
              </span>
              <h2 className="mt-4 text-2xl font-bold tracking-tight">
                {isPaidPlan
                  ? `Activate your ${selectedPlan.toUpperCase()} workspace.`
                  : 'Launch your library in 30 seconds.'}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-emerald-100/85">
                {isPaidPlan
                  ? 'Verify your email and complete payment via Razorpay to activate your full paid library immediately.'
                  : 'Get your own isolated catalog, barcode circulation, student CSV import, and one-click No-Dues certificates.'}
              </p>
            </div>
            <p className="relative z-10 mt-6 border-t border-white/15 pt-4 text-xs text-emerald-100/80">
              {isPaidPlan ? 'Instant activation after Razorpay checkout' : 'No credit card required · Cancel anytime'}
            </p>
          </div>

          <div className="p-6 sm:p-8 lg:col-span-7">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {step === 'details' ? 'Create your Library Account' : 'Verify your email'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {step === 'details'
                ? isPaidPlan
                  ? `Step 1 of 2: Enter details before ${selectedPlan.toUpperCase()} payment.`
                  : 'Start your 14-day free trial in under 30 seconds.'
                : 'Enter the 6-digit OTP sent to your inbox.'}
            </p>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            {info && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs font-medium text-brand-700">
                <MailCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{info}. Also check your Spam/Junk folder if you don&apos;t see it.</span>
              </div>
            )}

            {step === 'details' ? (
              <form onSubmit={handleSendOtp} className="mt-5 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Library / College Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. National Public Library"
                    value={libraryName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Library Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={libraryCode}
                      onChange={(e) => setLibraryCode(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
                    <input
                      type="text"
                      placeholder="e.g. Jaipur"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Password *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder="Minimum 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-brand-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-brand-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {submitting ? 'Sending OTP...' : 'Send Verification Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyAndCreate} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    6-Digit Verification Code *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    autoFocus
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-xl font-bold tracking-[0.4em] text-brand-950 focus:border-brand-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || otp.length !== 6}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {isPaidPlan && <CreditCard className="h-4 w-4" />}
                  <span>
                    {submitting
                      ? 'Processing...'
                      : isPaidPlan
                      ? `Verify & Pay for ${selectedPlan.toUpperCase()}`
                      : 'Verify & Create Library'}
                  </span>
                </button>

                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setStep('details')}
                    className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-800"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Edit details</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={submitting}
                    className="font-semibold text-brand-600 hover:underline"
                  >
                    Resend OTP
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* Dev Sandbox Modal for Paid Signup */}
      {sandboxOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Complete Paid Plan Setup</h3>
            <p className="text-xs text-slate-600">
              Razorpay Dev Sandbox: Simulate ₹{sandboxOrder.amountInr} payment for{' '}
              <strong className="uppercase">{sandboxOrder.plan}</strong> to activate your library.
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
                disabled={submitting}
                onClick={handleSandboxConfirm}
                className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                {submitting ? 'Activating...' : `Pay ₹${sandboxOrder.amountInr} & Activate`}
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-white/10 bg-brand-950 py-4 text-emerald-100/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 text-xs sm:px-6">
          <span>&copy; {new Date().getFullYear()} LibraFlow</span>
          <span>Multi-Tenant Library SaaS</span>
        </div>
      </footer>
    </div>
  );
}
