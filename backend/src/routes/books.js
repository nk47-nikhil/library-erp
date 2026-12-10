import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

const createBookSchema = z.object({
  isbn: z.string().trim().optional(),
  title: z.string().trim().min(1, 'Title is required'),
  author: z.string().trim().min(1, 'Author is required'),
  publisher: z.string().trim().optional(),
  category: z.string().trim().optional(),
  rackLocation: z.string().trim().optional(),
  coverR2Key: z.string().trim().optional(),
  copiesCount: z.coerce.number().int().min(1).max(100).default(1),
});

async function generateAccessionRange(tx, count) {
  const lastCopy = await tx.bookCopy.findFirst({
    orderBy: { id: 'desc' },
    select: { id: true },
  });
  const startNum = 1001 + (lastCopy?.id || 0);
  return Array.from({ length: count }, (_, i) => {
    const code = `LIB-${startNum + i}`;
    return { accessionNo: code, barcode: code };
  });
}

// GET /api/books/isbn/:isbn — Auto-fill metadata from OpenLibrary / Google Books
router.get('/isbn/:isbn', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  const isbn = req.params.isbn.replace(/[^0-9Xx]/g, '');
  if (!isbn) {
    return res.status(400).json({ error: 'Valid ISBN is required' });
  }

  try {
    // 1. Try OpenLibrary
    const olRes = await fetch(
      `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`
    );
    if (olRes.ok) {
      const olData = await olRes.json();
      const entry = olData[`ISBN:${isbn}`];
      if (entry) {
        return res.json({
          isbn,
          title: entry.title || '',
          author: (entry.authors || []).map((a) => a.name).join(', ') || '',
          publisher: (entry.publishers || []).map((p) => p.name).join(', ') || '',
          coverUrl: entry.cover?.medium || entry.cover?.large || null,
        });
      }
    }

    // 2. Fallback to Google Books (better coverage for Indian textbooks)
    const gbRes = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`);
    if (gbRes.ok) {
      const gbData = await gbRes.json();
      const info = gbData.items?.[0]?.volumeInfo;
      if (info) {
        return res.json({
          isbn,
          title: info.title || '',
          author: (info.authors || []).join(', ') || '',
          publisher: info.publisher || '',
          coverUrl: info.imageLinks?.thumbnail || null,
        });
      }
    }

    return res.status(404).json({ error: 'No book found for this ISBN' });
  } catch {
    return res.status(502).json({ error: 'Failed to reach ISBN lookup service' });
  }
});

// GET /api/books — Search & list books with live availability counts
router.get('/', authenticate, async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

  const where = {
    ...(category ? { category } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q } },
            { author: { contains: q } },
            { isbn: { contains: q } },
            { category: { contains: q } },
          ],
        }
      : {}),
  };

  const books = await prisma.book.findMany({
    where,
    orderBy: { id: 'desc' },
    include: {
      copies: {
        select: { id: true, accessionNo: true, barcode: true, status: true },
      },
    },
  });

  const formatted = books.map((b) => ({
    ...b,
    totalCopies: b.copies.length,
    availableCopies: b.copies.filter((c) => c.status === 'available').length,
  }));

  res.json({ books: formatted });
});

// GET /api/books/:id — Single book + all copies
router.get('/:id', authenticate, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid book ID' });

  const book = await prisma.book.findUnique({
    where: { id },
    include: { copies: { orderBy: { id: 'asc' } } },
  });

  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json({ book });
});

// POST /api/books — Create book + physical copies
router.post('/', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  const parsed = createBookSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  }

  const { copiesCount, ...bookData } = parsed.data;

  const book = await prisma.$transaction(async (tx) => {
    const created = await tx.book.create({ data: bookData });
    const copies = await generateAccessionRange(tx, copiesCount);

    await tx.bookCopy.createMany({
      data: copies.map((c) => ({ ...c, bookId: created.id })),
    });

    return tx.book.findUnique({
      where: { id: created.id },
      include: { copies: true },
    });
  });

  res.status(201).json({ book });
});

// POST /api/books/:id/copies — Add more physical copies to an existing book
router.post('/:id/copies', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  const bookId = Number(req.params.id);
  const count = Number(req.body?.count || 1);
  if (!Number.isInteger(bookId) || !Number.isInteger(count) || count < 1 || count > 50) {
    return res.status(400).json({ error: 'Valid bookId and count (1-50) required' });
  }

  const existing = await prisma.book.findUnique({ where: { id: bookId } });
  if (!existing) return res.status(404).json({ error: 'Book not found' });

  const createdCopies = await prisma.$transaction(async (tx) => {
    const copies = await generateAccessionRange(tx, count);
    await tx.bookCopy.createMany({
      data: copies.map((c) => ({ ...c, bookId })),
    });
    return tx.bookCopy.findMany({
      where: { bookId },
      orderBy: { id: 'asc' },
    });
  });

  res.status(201).json({ copies: createdCopies });
});

// DELETE /api/books/:id — Delete book (only if no copy is currently issued)
router.delete('/:id', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid book ID' });

  const issuedCount = await prisma.bookCopy.count({
    where: { bookId: id, status: 'issued' },
  });

  if (issuedCount > 0) {
    return res.status(409).json({ error: 'Cannot delete a book with currently issued copies' });
  }

  await prisma.book.delete({ where: { id } });
  res.json({ ok: true });
});

export default router;
