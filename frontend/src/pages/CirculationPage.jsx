import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, ArrowDownLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function CirculationPage() {
  const queryClient = useQueryClient();

  const [memberCode, setMemberCode] = useState('');
  const [issueBarcode, setIssueBarcode] = useState('');
  const [returnBarcode, setReturnBarcode] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  const { data, isLoading } = useQuery({
    queryKey: ['circulation', statusFilter],
    queryFn: () =>
      apiFetch(`/circulation${statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : ''}`),
  });

  const issueMutation = useMutation({
    mutationFn: (payload) =>
      apiFetch('/circulation/issue', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['circulation'] });
      queryClient.invalidateQueries({ queryKey: ['books'] });
      setFeedback({
        type: 'success',
        text: `Issued "${res.transaction.copy.book.title}" to ${res.transaction.borrower.name}.`,
      });
      setIssueBarcode('');
    },
    onError: (err) => setFeedback({ type: 'error', text: err.message }),
  });

  const returnMutation = useMutation({
    mutationFn: (payload) =>
      apiFetch('/circulation/return', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['circulation'] });
      queryClient.invalidateQueries({ queryKey: ['books'] });
      const fineNote =
        res.transaction.fineAmount > 0
          ? ` Late fine: ₹${res.transaction.fineAmount} (${res.daysLate} days late).`
          : ' No fine.';
      const holdNote = res.heldForReservation ? ' Held for next reservation!' : '';
      setFeedback({
        type: 'success',
        text: `Returned "${res.transaction.copy.book.title}".${fineNote}${holdNote}`,
      });
      setReturnBarcode('');
    },
    onError: (err) => setFeedback({ type: 'error', text: err.message }),
  });

  const payMutation = useMutation({
    mutationFn: ({ id, mode }) =>
      apiFetch(`/circulation/fines/${id}/pay`, {
        method: 'POST',
        body: JSON.stringify({ mode }),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['circulation'] });
      setFeedback({
        type: 'success',
        text: `Fine ₹${res.payment.amount} paid (${res.payment.mode}). Receipt: ${res.payment.receiptNo}`,
      });
    },
    onError: (err) => setFeedback({ type: 'error', text: err.message }),
  });

  const waiveMutation = useMutation({
    mutationFn: ({ id, reason }) =>
      apiFetch(`/circulation/fines/${id}/waive`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['circulation'] });
      setFeedback({ type: 'success', text: 'Fine waived and logged in audit trail.' });
    },
    onError: (err) => setFeedback({ type: 'error', text: err.message }),
  });

  function handleIssue(e) {
    e.preventDefault();
    setFeedback(null);
    issueMutation.mutate({ memberCode: memberCode.trim(), barcode: issueBarcode.trim() });
  }

  function handleReturn(e) {
    e.preventDefault();
    setFeedback(null);
    returnMutation.mutate({ barcode: returnBarcode.trim() });
  }

  function handleWaive(id) {
    const reason = window.prompt('Enter reason for waiving this fine:');
    if (!reason || !reason.trim()) return;
    waiveMutation.mutate({ id, reason: reason.trim() });
  }

  const transactions = data?.transactions || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Issue &amp; Return Counter</h1>
        <p className="text-sm text-slate-500">
          Scan or enter Member ID and Book Barcode for instant checkouts and returns.
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Counter Action Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Issue Card */}
        <form
          onSubmit={handleIssue}
          className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <ArrowUpRight className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Issue Book</h2>
              <p className="text-xs text-slate-500">Check out a copy to a member</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Member ID</label>
              <input
                type="text"
                required
                placeholder="e.g. STU-101"
                value={memberCode}
                onChange={(e) => setMemberCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Book Barcode</label>
              <input
                type="text"
                required
                placeholder="e.g. LIB-1001"
                value={issueBarcode}
                onChange={(e) => setIssueBarcode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={issueMutation.isPending}
            className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60 transition-colors"
          >
            {issueMutation.isPending ? 'Issuing...' : 'Issue Book'}
          </button>
        </form>

        {/* Return Card */}
        <form
          onSubmit={handleReturn}
          className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Return Book</h2>
              <p className="text-xs text-slate-500">Scan copy barcode to check in &amp; calculate fine</p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Book Barcode</label>
            <input
              type="text"
              required
              placeholder="e.g. LIB-1001"
              value={returnBarcode}
              onChange={(e) => setReturnBarcode(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={returnMutation.isPending}
            className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors"
          >
            {returnMutation.isPending ? 'Returning...' : 'Return Book'}
          </button>
        </form>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        {[
          { key: 'active', label: 'Active Loans' },
          { key: 'returned', label: 'Returned' },
          { key: '', label: 'All' },
        ].map((tab) => (
          <button
            key={tab.label}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              statusFilter === tab.key
                ? 'bg-brand-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Transactions List */}
      {isLoading ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-8 text-center text-sm text-slate-500">
          Loading transactions...
        </div>
      ) : transactions.length === 0 ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-8 text-center text-sm text-slate-500">
          No transactions in this view.
        </div>
      ) : (
        <>
          {/* Laptop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-emerald-950/10 bg-brand-50 text-xs font-semibold uppercase tracking-wide text-brand-950">
                <tr>
                  <th className="px-5 py-3.5">Book &amp; Barcode</th>
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-5 py-3.5">Due Date</th>
                  <th className="px-5 py-3.5">Status / Fine</th>
                  <th className="px-5 py-3.5 text-right">Fine Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{t.copy.book.title}</p>
                      <p className="text-xs font-mono text-slate-500">{t.copy.accessionNo}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{t.borrower.name}</p>
                      <p className="text-xs font-mono text-slate-500">{t.borrower.memberCode}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                      {new Date(t.dueDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                        {t.status}
                      </span>
                      {t.fineAmount > 0 && (
                        <span className="ml-2 text-xs font-semibold text-amber-700 tabular-nums">
                          ₹{t.fineAmount} ({t.fineStatus})
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {t.fineStatus === 'pending' && (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => payMutation.mutate({ id: t.id, mode: 'cash' })}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Cash
                          </button>
                          <button
                            type="button"
                            onClick={() => payMutation.mutate({ id: t.id, mode: 'upi_online' })}
                            className="rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-700"
                          >
                            UPI
                          </button>
                          <button
                            type="button"
                            onClick={() => handleWaive(t.id)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                          >
                            Waive
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {transactions.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{t.copy.book.title}</h3>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{t.copy.accessionNo}</span> · {t.borrower.name} (
                      {t.borrower.memberCode})
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                    {t.status}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <span className="text-slate-500 tabular-nums">
                    Due: {new Date(t.dueDate).toLocaleDateString('en-IN')}
                    {t.fineAmount > 0 ? ` · ₹${t.fineAmount} (${t.fineStatus})` : ''}
                  </span>
                  {t.fineStatus === 'pending' && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => payMutation.mutate({ id: t.id, mode: 'cash' })}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white"
                      >
                        Cash
                      </button>
                      <button
                        type="button"
                        onClick={() => payMutation.mutate({ id: t.id, mode: 'upi_online' })}
                        className="rounded-lg bg-brand-600 px-2.5 py-1 font-semibold text-white"
                      >
                        UPI
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}