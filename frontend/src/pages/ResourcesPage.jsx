import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, Search, ExternalLink, Trash2, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  title: '',
  type: 'question_paper',
  department: '',
  semester: '',
};

const typeLabels = {
  ebook: 'E-Book',
  question_paper: 'Question Paper',
  notes: 'Notes',
};

export default function ResourcesPage() {
  const { user } = useAuth();
  const canUpload = ['admin', 'librarian', 'faculty'].includes(user?.role);
  const canDelete = ['admin', 'librarian'].includes(user?.role);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['resources', search, typeFilter],
    queryFn: () =>
      apiFetch(`/resources?q=${encodeURIComponent(search)}&type=${encodeURIComponent(typeFilter)}`),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiFetch(`/resources/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['resources'] }),
  });

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) {
      setFormError('Please select a PDF file.');
      return;
    }

    setFormError('');
    setUploading(true);
    try {
      const { uploadUrl, key } = await apiFetch('/storage/upload-url', {
        method: 'POST',
        body: JSON.stringify({
          folder: 'resources',
          filename: file.name,
          contentType: file.type || 'application/pdf',
        }),
      });

      const r2Res = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type || 'application/pdf' },
        body: file,
      });

      if (!r2Res.ok) {
        throw new Error('R2 upload failed (check your R2 keys & bucket CORS)');
      }

      await apiFetch('/resources', {
        method: 'POST',
        body: JSON.stringify({ ...form, r2Key: key }),
      });

      queryClient.invalidateQueries({ queryKey: ['resources'] });
      setShowAdd(false);
      setForm(emptyForm);
      setFile(null);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleView(id) {
    try {
      const { downloadUrl } = await apiFetch(`/resources/${id}/view`);
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      window.alert(err.message);
    }
  }

  const resources = data?.resources || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Digital Library</h1>
          <p className="text-sm text-slate-500">
            Access question papers, lecture notes, and e-books stored on Cloudflare R2.
          </p>
        </div>

        {canUpload && (
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowAdd(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-brand-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Upload PDF</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, department, or semester..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:border-brand-600 focus:outline-none"
        >
          <option value="">All Types</option>
          <option value="question_paper">Question Papers</option>
          <option value="notes">Notes</option>
          <option value="ebook">E-Books</option>
        </select>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-10 text-center text-sm text-slate-500">
          Loading resources...
        </div>
      ) : resources.length === 0 ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-10 text-center">
          <FileText className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-700">No digital resources yet</p>
          <p className="mt-1 text-xs text-slate-400">
            Upload previous year question papers, notes, or e-books.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((res) => (
            <div
              key={res.id}
              className="flex flex-col justify-between rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-5 space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                    {typeLabels[res.type] || res.type}
                  </span>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(res.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      aria-label="Delete resource"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <h3 className="mt-3 font-semibold text-slate-900">{res.title}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  {res.department || 'All Departments'}
                  {res.semester ? ` · Sem ${res.semester}` : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleView(res.id)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open PDF</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">Upload Digital Resource</h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleUpload} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DBMS 2025 End-Sem Paper"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Type *</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                >
                  <option value="question_paper">Question Paper</option>
                  <option value="notes">Notes</option>
                  <option value="ebook">E-Book</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Department</label>
                  <input
                    type="text"
                    placeholder="e.g. CSE"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Semester</label>
                  <input
                    type="text"
                    placeholder="e.g. 5"
                    value={form.semester}
                    onChange={(e) => setForm({ ...form, semester: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">PDF File *</label>
                <input
                  type="file"
                  accept="application/pdf"
                  required
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
