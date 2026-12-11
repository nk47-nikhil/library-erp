import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShoppingBag, Plus, CheckCircle2, Newspaper, Store, X } from 'lucide-react';
import { apiFetch } from '../lib/api';

export default function AcquisitionsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('orders'); // 'orders' | 'vendors' | 'serials'
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');

  const [vendorForm, setVendorForm] = useState({ name: '', phone: '', gstin: '', discountPct: 10 });
  const [orderForm, setOrderForm] = useState({
    vendorId: '',
    billNo: '',
    department: '',
    itemsCount: 1,
    gstAmount: 0,
    totalAmount: '',
  });
  const [serialForm, setSerialForm] = useState({ title: '', frequency: 'monthly', publisher: '' });

  const { data: vendorsData } = useQuery({
    queryKey: ['vendors'],
    queryFn: () => apiFetch('/acquisitions/vendors'),
  });
  const { data: ordersData } = useQuery({
    queryKey: ['orders'],
    queryFn: () => apiFetch('/acquisitions/orders'),
  });
  const { data: serialsData } = useQuery({
    queryKey: ['serials'],
    queryFn: () => apiFetch('/acquisitions/serials'),
  });

  const createVendor = useMutation({
    mutationFn: (payload) =>
      apiFetch('/acquisitions/vendors', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      setShowModal(false);
      setVendorForm({ name: '', phone: '', gstin: '', discountPct: 10 });
    },
    onError: (e) => setError(e.message),
  });

  const createOrder = useMutation({
    mutationFn: (payload) =>
      apiFetch('/acquisitions/orders', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setShowModal(false);
      setOrderForm({ vendorId: '', billNo: '', department: '', itemsCount: 1, gstAmount: 0, totalAmount: '' });
    },
    onError: (e) => setError(e.message),
  });

  const receiveOrder = useMutation({
    mutationFn: (id) => apiFetch(`/acquisitions/orders/${id}/receive`, { method: 'PATCH' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  });

  const createSerial = useMutation({
    mutationFn: (payload) =>
      apiFetch('/acquisitions/serials', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['serials'] });
      setShowModal(false);
      setSerialForm({ title: '', frequency: 'monthly', publisher: '' });
    },
    onError: (e) => setError(e.message),
  });

  const checkinSerial = useMutation({
    mutationFn: (id) => apiFetch(`/acquisitions/serials/${id}/checkin`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['serials'] }),
  });

  const vendors = vendorsData?.vendors || [];
  const orders = ordersData?.orders || [];
  const serials = serialsData?.serials || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Acquisitions &amp; Serials
          </h1>
          <p className="text-sm text-slate-500">
            Manage bookshop vendors, purchase bills, GST, and magazine/newspaper arrivals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError('');
            setShowModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          <span>
            {tab === 'orders' ? 'Add Purchase Bill' : tab === 'vendors' ? 'Add Vendor' : 'Add Magazine'}
          </span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'orders', label: 'Purchase Bills', icon: ShoppingBag },
          { key: 'vendors', label: 'Vendors', icon: Store },
          { key: 'serials', label: 'Magazines & Newspapers', icon: Newspaper },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                tab === t.key
                  ? 'bg-brand-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Purchase Orders */}
      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-10 text-center text-sm text-slate-500">
              No purchase bills recorded yet.
            </div>
          ) : (
            orders.map((o) => (
              <div
                key={o.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {o.vendor?.name} {o.billNo ? `· Bill #${o.billNo}` : ''}
                  </p>
                  <p className="text-xs text-slate-500">
                    {o.department || 'General'} · {o.itemsCount} items · GST ₹{o.gstAmount}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="text-base font-bold text-slate-900 tabular-nums">
                    ₹{o.totalAmount}
                  </span>
                  {o.status === 'ordered' ? (
                    <button
                      type="button"
                      onClick={() => receiveOrder.mutate(o.id)}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Mark Received
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Received
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Vendors */}
      {tab === 'vendors' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vendors.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-10 text-center text-sm text-slate-500">
              No vendors added yet.
            </div>
          ) : (
            vendors.map((v) => (
              <div key={v.id} className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-5 space-y-2">
                <h3 className="font-semibold text-slate-900">{v.name}</h3>
                <p className="text-xs text-slate-500">
                  {v.phone || 'No phone'} {v.gstin ? `· GSTIN ${v.gstin}` : ''}
                </p>
                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="font-semibold text-brand-700">{v.discountPct}% discount</span>
                  <span className="text-slate-500">{v._count?.orders || 0} bills</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Serials */}
      {tab === 'serials' && (
        <div className="space-y-3">
          {serials.length === 0 ? (
            <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-10 text-center text-sm text-slate-500">
              No magazines or newspapers tracked yet.
            </div>
          ) : (
            serials.map((s) => {
              const receivedToday =
                s.lastReceivedAt &&
                new Date(s.lastReceivedAt).toDateString() === new Date().toDateString();

              return (
                <div
                  key={s.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{s.title}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      {s.frequency} {s.publisher ? `· ${s.publisher}` : ''} · Last received:{' '}
                      {s.lastReceivedAt
                        ? new Date(s.lastReceivedAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Never'}
                    </p>
                  </div>
                  {receivedToday ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Received Today</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={checkinSerial.isPending}
                      onClick={() => checkinSerial.mutate(s.id)}
                      className="rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                    >
                      Check-In Today&apos;s Issue
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {tab === 'orders'
                  ? 'Add Purchase Bill'
                  : tab === 'vendors'
                  ? 'Add Book Vendor'
                  : 'Add Magazine / Newspaper'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            {tab === 'vendors' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createVendor.mutate(vendorForm);
                }}
                className="mt-4 space-y-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Vendor / Bookshop Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. S. Chand Distributors"
                    value={vendorForm.name}
                    onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Phone Number</label>
                  <input
                    type="text"
                    placeholder="e.g. 9876543210"
                    value={vendorForm.phone}
                    onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">GSTIN (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. 07ABCDE1234F1Z5"
                      value={vendorForm.gstin}
                      onChange={(e) => setVendorForm({ ...vendorForm, gstin: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Discount %</label>
                    <input
                      type="number"
                      min="0"
                      max="90"
                      value={vendorForm.discountPct}
                      onChange={(e) => setVendorForm({ ...vendorForm, discountPct: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Save Vendor
                </button>
              </form>
            )}

            {tab === 'orders' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createOrder.mutate(orderForm);
                }}
                className="mt-4 space-y-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Vendor *</label>
                  <select
                    required
                    value={orderForm.vendorId}
                    onChange={(e) => setOrderForm({ ...orderForm, vendorId: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select Vendor *</option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Bill / Invoice No.</label>
                    <input
                      type="text"
                      placeholder="e.g. INV-101"
                      value={orderForm.billNo}
                      onChange={(e) => setOrderForm({ ...orderForm, billNo: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Department</label>
                    <input
                      type="text"
                      placeholder="e.g. CSE"
                      value={orderForm.department}
                      onChange={(e) => setOrderForm({ ...orderForm, department: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">No. of Books</label>
                    <input
                      type="number"
                      min="1"
                      value={orderForm.itemsCount}
                      onChange={(e) => setOrderForm({ ...orderForm, itemsCount: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">GST Amount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={orderForm.gstAmount}
                      onChange={(e) => setOrderForm({ ...orderForm, gstAmount: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Total Bill (₹) *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="e.g. 4500"
                      value={orderForm.totalAmount}
                      onChange={(e) => setOrderForm({ ...orderForm, totalAmount: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Save Purchase Bill
                </button>
              </form>
            )}

            {tab === 'serials' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createSerial.mutate(serialForm);
                }}
                className="mt-4 space-y-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Magazine / Newspaper Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. India Today / The Hindu"
                    value={serialForm.title}
                    onChange={(e) => setSerialForm({ ...serialForm, title: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Delivery Frequency</label>
                  <select
                    value={serialForm.frequency}
                    onChange={(e) => setSerialForm({ ...serialForm, frequency: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Publisher</label>
                  <input
                    type="text"
                    placeholder="e.g. Living Media"
                    value={serialForm.publisher}
                    onChange={(e) => setSerialForm({ ...serialForm, publisher: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Save Subscription
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
