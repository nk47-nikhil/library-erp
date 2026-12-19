import { useEffect, useState } from 'react';
import { CreditCard, Download, Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { openPrintableInvoice } from '../lib/invoice';
import { useAuth } from '../context/AuthContext';

export default function PaymentsPage() {
  const { user } = useAuth();
  const [subs, setSubs] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  async function load(q = search) {
    setLoading(true);
    try {
      const data = await apiFetch(`/subscriptions?search=${encodeURIComponent(q)}`);
      setSubs(data.subscriptions || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    apiFetch('/subscriptions?search=')
      .then((data) => setSubs(data.subscriptions || []))
      .finally(() => setLoading(false));
  }, []);

  const totalCollected = subs.reduce((sum, s) => sum + (s.amount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-950">Subscription Payments</h1>
          <p className="text-sm text-slate-500">
            All online Razorpay &amp; counter Cash/UPI membership collections.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-indigo-950/10 bg-white px-4 py-2.5 shadow-xs">
          <CreditCard className="h-4 w-4 text-brand-600" />
          <span className="text-xs text-slate-500">Total Shown:</span>
          <span className="text-sm font-bold text-brand-950">
            ₹{totalCollected.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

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
            placeholder="Search by student name, email, member code, or receipt no..."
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
          <p className="p-8 text-center text-sm text-slate-500">Loading payments...</p>
        ) : subs.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-indigo-950/10 bg-brand-50 text-xs font-semibold uppercase text-brand-950">
                <tr>
                  <th className="px-4 py-3">Receipt</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Validity</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3 text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subs.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{s.receiptNo}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-brand-950">{s.user?.name}</p>
                      <p className="text-xs text-slate-500">
                        {s.user?.memberCode} · {s.user?.email}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-medium">{s.planName}</td>
                    <td className="px-4 py-3 font-bold text-brand-950">₹{s.amount}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {new Date(s.startsAt).toLocaleDateString('en-IN')} →{' '}
                      {new Date(s.endsAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-brand-700">
                        {s.paymentMode}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() =>
                          openPrintableInvoice({
                            library: user?.library,
                            student: s.user,
                            subscription: s,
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
