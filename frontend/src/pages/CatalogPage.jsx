import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, BookOpen, Trash2, Sparkles, X, Layers, Pencil } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  isbn: '',
  title: '',
  author: '',
  publisher: '',
  category: '',
  rackLocation: '',
  copiesCount: 1,
};

export default function CatalogPage() {
  const { user } = useAuth();
  const isStaff = user?.role === 'admin' || user?.role === 'librarian';
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [isbnLoading, setIsbnLoading] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['books', search],
    queryFn: () => apiFetch(`/books?q=${encodeURIComponent(search)}`),
  });

  const createMutation = useMutation({
    mutationFn: (payload) =>
      apiFetch('/books', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] });
      setShowAdd(false);
      setForm(emptyForm);
      setFormError('');
    },
    onError: (err) => setFormError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiFetch(`/books/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['books'] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      apiFetch(`/books/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['books'] });
      setEditingBook(null);
      setForm(emptyForm);
      setFormError('');
    },
    onError: (err) => setFormError(err.message),
  });

  function openEditModal(book) {
    setFormError('');
    setEditingBook(book);
    setForm({
      isbn: book.isbn || '',
      title: book.title || '',
      author: book.author || '',
      publisher: book.publisher || '',
      category: book.category || '',
      rackLocation: book.rackLocation || '',
      copiesCount: book.totalCopies || 1,
    });
    setShowAdd(true);
  }

  async function handleIsbnLookup() {
    if (!form.isbn.trim()) return;
    setFormError('');
    setIsbnLoading(true);
    try {
      const info = await apiFetch(`/books/isbn/${encodeURIComponent(form.isbn.trim())}`);
      setForm((prev) => ({
        ...prev,
        isbn: info.isbn || prev.isbn,
        title: info.title || prev.title,
        author: info.author || prev.author,
        publisher: info.publisher || prev.publisher,
      }));
    } catch (err) {
      setFormError(err.message);
    } finally {
      setIsbnLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (editingBook) {
      updateMutation.mutate({
        id: editingBook.id,
        payload: {
          isbn: form.isbn,
          title: form.title,
          author: form.author,
          publisher: form.publisher,
          category: form.category,
          rackLocation: form.rackLocation,
        },
      });
      return;
    }
    createMutation.mutate({
      ...form,
      copiesCount: Number(form.copiesCount) || 1,
    });
  }

  const books = data?.books || [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Book Catalog</h1>
          <p className="text-sm text-slate-500">
            Search library books and check live shelf availability.
          </p>
        </div>

        {isStaff && (
          <button
            type="button"
            onClick={() => {
              setEditingBook(null);
              setForm(emptyForm);
              setFormError('');
              setShowAdd(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-brand-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Book</span>
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title, author, ISBN, or category..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
        />
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-10 text-center text-sm text-slate-500">
          Loading catalog...
        </div>
      ) : books.length === 0 ? (
        <div className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-700">No books found</p>
          <p className="mt-1 text-xs text-slate-400">
            {search ? 'Try a different search keyword.' : 'Click "Add Book" to catalog your first book.'}
          </p>
        </div>
      ) : (
        <>
          {/* Laptop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-emerald-950/10 bg-brand-50 text-xs font-semibold uppercase tracking-wide text-brand-950">
                <tr>
                  <th className="px-5 py-3.5">Book</th>
                  <th className="px-5 py-3.5">Category / Rack</th>
                  <th className="px-5 py-3.5">Availability</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {books.map((book) => (
                  <tr key={book.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{book.title}</p>
                      <p className="text-xs text-slate-500">
                        {book.author} {book.isbn ? `· ISBN ${book.isbn}` : ''}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      <span>{book.category || 'General'}</span>
                      {book.rackLocation && (
                        <span className="ml-2 rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                          {book.rackLocation}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          book.availableCopies > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {book.availableCopies} / {book.totalCopies} available
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedBook(book)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Copies
                        </button>
                        {isStaff && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(book)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600"
                              aria-label="Edit book"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMutation.mutate(book.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              aria-label="Delete book"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {books.map((book) => (
              <div
                key={book.id}
                className="rounded-2xl border border-emerald-950/10 bg-white shadow-sm shadow-brand-950/5 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">{book.title}</h3>
                    <p className="text-xs text-slate-500">{book.author}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                      book.availableCopies > 0
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {book.availableCopies}/{book.totalCopies}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>
                    {book.category || 'General'}
                    {book.rackLocation ? ` · ${book.rackLocation}` : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBook(book)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700"
                    >
                      Copies
                    </button>
                    {isStaff && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(book)}
                          className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50"
                          aria-label="Edit book"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(book.id)}
                          className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                          aria-label="Delete book"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add Book Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingBook ? 'Edit Book' : 'Add New Book'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowAdd(false);
                  setEditingBook(null);
                }}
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

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">ISBN (Optional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. 9780140328721"
                    value={form.isbn}
                    onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleIsbnLookup}
                    disabled={isbnLoading}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{isbnLoading ? 'Fetching...' : 'Auto-Fill'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Book Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Author *</label>
                  <input
                    type="text"
                    required
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Publisher</label>
                  <input
                    type="text"
                    value={form.publisher}
                    onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
                  <input
                    type="text"
                    placeholder="e.g. CS"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Rack Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Rack A-2"
                    value={form.rackLocation}
                    onChange={(e) => setForm({ ...form, rackLocation: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Copies *</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    disabled={Boolean(editingBook)}
                    value={form.copiesCount}
                    onChange={(e) => setForm({ ...form, copiesCount: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdd(false);
                    setEditingBook(null);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? 'Saving...'
                    : editingBook
                    ? 'Update Book'
                    : 'Save Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Copies Modal */}
      {selectedBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-brand-600" />
                <h2 className="text-base font-semibold text-slate-900">{selectedBook.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBook(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              {selectedBook.copies.map((copy) => (
                <div
                  key={copy.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm"
                >
                  <span className="font-mono font-medium text-slate-900">{copy.accessionNo}</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700 ring-1 ring-slate-200">
                    {copy.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}