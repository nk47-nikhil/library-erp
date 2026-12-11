import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, AlertTriangle, Printer, Search, ShieldCheck, MessageCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';

function buildWhatsAppUrl(defaulter) {
  const digits = (defaulter.borrower.phone || '').replace(/\D/g, '');
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const due = new Date(defaulter.dueDate).toLocaleDateString('en-IN');
  const text = `Hi ${defaulter.borrower.name}, your library book "${defaulter.copy.book.title}" (${defaulter.copy.accessionNo}) was due on ${due}. Please return it soon to avoid additional late fines.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export default function ReportsPage() {
  const [memberCode, setMemberCode] = useState('');
  const [noDues, setNoDues] = useState(null);
  const [noDuesError, setNoDuesError] = useState('');
  const [checking, setChecking] = useState(false);
  const [auditInput, setAuditInput] = useState('');
  const [auditResult, setAuditResult] = useState(null);
  const [showMissing, setShowMissing] = useState(false);
  const [auditing, setAuditing] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['reports-summary'],
    queryFn: () => apiFetch('/reports/summary'),
  });

  async function handleStockAudit(e) {
    e.preventDefault();
    const barcodes = auditInput
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    setAuditing(true);
    try {
      const res = await apiFetch('/reports/stock-audit', {
        method: 'POST',
        body: JSON.stringify({ barcodes }),
      });
      setAuditResult(res);
    } finally {
      setAuditing(false);
    }
  }

  async function handleNoDuesCheck(e) {
    e.preventDefault();
    if (!memberCode.trim()) return;
    setNoDuesError('');
    setNoDues(null);
    setChecking(true);
    try {
      const res = await apiFetch(`/reports/no-dues/${encodeURIComponent(memberCode.trim())}`);
      setNoDues(res);
    } catch (err) {
      setNoDuesError(err.message);
    } finally {
      setChecking(false);
    }
  }

  const naac = data?.naac || {};
  const fines = data?.fines || {};
  const defaulters = data?.defaulters || [];
  const auditLogs = data?.auditLogs || [];

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Reports &amp; No-Dues</h1>
        <p className="text-sm text-slate-500">
          NAAC collection counts, fine reconciliation, defaulters, and No-Dues clearance.
        </p>
      </div>

      {/* No-Dues Clearance Checker */}
      <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-5 sm:p-6">
        <div className="print:hidden">
          <h2 className="text-base font-semibold text-slate-900">One-Click No-Dues Certificate</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Verify 0 active books and ₹0 pending fines before issuing clearance.
          </p>

          <form onSubmit={handleNoDuesCheck} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                placeholder="Enter Member ID / Roll No (e.g. STU-101)"
                value={memberCode}
                onChange={(e) => setMemberCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={checking}
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {checking ? 'Checking...' : 'Check Clearance'}
            </button>
          </form>

          {noDuesError && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {noDuesError}
            </div>
          )}
        </div>

        {noDues && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-5">
            {noDues.eligible ? (
              <div className="space-y-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2.5 text-emerald-700">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="font-semibold">No-Dues Cleared</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="print:hidden inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print Certificate</span>
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                    {noDues.member.library?.name || 'Central Library'} — No-Dues Certificate
                  </p>
                  <p className="text-slate-700">
                    This is to certify that <strong>{noDues.member.name}</strong> (Member ID:{' '}
                    <span className="font-mono">{noDues.member.memberCode}</span>
                    {noDues.member.department ? `, Dept: ${noDues.member.department}` : ''}) has
                    <strong> no pending library books</strong> and <strong>₹0 unpaid fines</strong>.
                  </p>
                  <p className="text-xs text-slate-400">
                    Verified on {new Date(noDues.checkedAt).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 text-amber-800">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div className="text-sm">
                  <p className="font-semibold">Clearance Blocked for {noDues.member.name}</p>
                  <p className="mt-1 text-xs">
                    Active unreturned books: <strong>{noDues.activeBooks}</strong> · Pending fines:{' '}
                    <strong>₹{noDues.pendingFines}</strong>
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* NAAC & Fine Stats */}
      <div className="print:hidden grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Titles (NAAC)', value: naac.totalTitles ?? 0 },
          { label: 'Total Copies (Volumes)', value: naac.totalCopies ?? 0 },
          { label: 'Cash Fines', value: `₹${fines.cash ?? 0}` },
          { label: 'UPI Fines', value: `₹${fines.upi ?? 0}` },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-4 sm:p-5">
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
              {isLoading ? '...' : item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Defaulters & Audit Logs */}
      <div className="print:hidden grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">Overdue Defaulters</h2>
          {defaulters.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">No overdue books right now.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {defaulters.map((d) => (
                <div key={d.id} className="py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900">{d.borrower.name}</span>
                    <span className="text-xs font-mono text-amber-700">
                      Due {new Date(d.dueDate).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-slate-500">
                      {d.borrower.memberCode} · {d.copy.book.title} ({d.copy.accessionNo})
                    </p>
                    {d.borrower.phone && (
                      <a
                        href={buildWhatsAppUrl(d)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Remind</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-600" />
            <h2 className="text-base font-semibold text-slate-900">Staff Audit Log</h2>
          </div>
          {auditLogs.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">No audit events recorded yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <div key={log.id} className="py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-brand-700">
                      {log.action}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(log.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    By {log.actor.name} · {log.reason || '-'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Barcode Check & Stock Verification */}
      <div className="print:hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">Barcode Check &amp; Stock Verification</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Enter one or more barcodes to verify their book &amp; shelf status.
        </p>

        <form onSubmit={handleStockAudit} className="mt-4 space-y-3">
          <textarea
            rows={2}
            placeholder="Scan or enter barcodes (e.g. LIB-1001)..."
            value={auditInput}
            onChange={(e) => setAuditInput(e.target.value)}
            className="w-full rounded-xl border border-slate-300 p-3 text-sm font-mono focus:border-brand-600 focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={showMissing}
                onChange={(e) => setShowMissing(e.target.checked)}
                className="rounded border-slate-300 text-brand-600"
              />
              <span>Also list unscanned books across whole library (Yearly Audit)</span>
            </label>
            <button
              type="submit"
              disabled={auditing}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {auditing ? 'Checking...' : 'Check Barcodes'}
            </button>
          </div>
        </form>

        {auditResult && (
          <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="divide-y divide-slate-200">
              {(auditResult.scannedDetails || []).map((item) => (
                <div key={item.barcode} className="flex items-center justify-between gap-2 py-2 text-xs">
                  {item.found ? (
                    <>
                      <span>
                        <strong className="font-mono text-slate-900">{item.accessionNo}</strong> ·{' '}
                        {item.title} {item.rackLocation ? `(${item.rackLocation})` : ''}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold capitalize text-emerald-700">
                        {item.status}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-mono text-red-700">{item.barcode}</span>
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 font-semibold text-red-700">
                        Not Found
                      </span>
                    </>
                  )}
                </div>
              ))}
            </div>

            {showMissing && (
              <div className="border-t border-slate-200 pt-3">
                <p className="mb-2 text-xs font-semibold text-red-700">
                  Unscanned / Missing across library ({auditResult.missingCopies.length} of{' '}
                  {auditResult.totalInDb}):
                </p>
                <div className="max-h-40 overflow-y-auto divide-y divide-slate-200">
                  {auditResult.missingCopies.map((m) => (
                    <div key={m.id} className="py-1.5 text-xs">
                      <span className="font-mono font-semibold text-slate-900">{m.accessionNo}</span> ·{' '}
                      {m.title} {m.rackLocation ? `(${m.rackLocation})` : ''}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
