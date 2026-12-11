import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

const issueSchema = z.object({
  memberCode: z.string().trim().min(1),
  barcode: z.string().trim().min(1),
});

const returnSchema = z.object({
  barcode: z.string().trim().min(1),
});

function requireLibrary(req, res) {
  if (!req.user.libraryId) {
    res.status(403).json({ error: 'Library context required' });
    return false;
  }
  return true;
}

// GET /api/circulation — List active/overdue/returned transactions
router.get('/', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const where = {
    libraryId: req.user.libraryId,
    ...(status ? { status } : {}),
  };

  const transactions = await prisma.transaction.findMany({
    where,
    orderBy: { id: 'desc' },
    take: 100,
    include: {
      borrower: { select: { id: true, memberCode: true, name: true, role: true } },
      copy: {
        select: {
          id: true,
          accessionNo: true,
          barcode: true,
          book: { select: { id: true, title: true, author: true } },
        },
      },
    },
  });

  res.json({ transactions });
});

// POST /api/circulation/issue — Issue a copy to a member
router.post('/issue', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const parsed = issueSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Member ID and Book Barcode are required' });
  }

  const libraryId = req.user.libraryId;
  const { memberCode, barcode } = parsed.data;

  const member = await prisma.user.findUnique({
    where: { libraryId_memberCode: { libraryId, memberCode } },
  });
  if (!member || !member.isActive) {
    return res.status(404).json({ error: 'Active member not found' });
  }

  const copy = await prisma.bookCopy.findUnique({
    where: { libraryId_barcode: { libraryId, barcode } },
    include: { book: true },
  });
  if (!copy) {
    return res.status(404).json({ error: 'Book copy barcode not found' });
  }

  let readyReservation = null;
  if (copy.status === 'reserved') {
    readyReservation = await prisma.reservation.findFirst({
      where: { libraryId, bookId: copy.bookId, userId: member.id, status: 'ready' },
    });
    if (!readyReservation) {
      return res.status(409).json({ error: 'This copy is reserved for another member' });
    }
  } else if (copy.status !== 'available') {
    return res.status(409).json({ error: `Book copy is currently ${copy.status}` });
  }

  const rule = await prisma.circulationRule.findUnique({
    where: { libraryId_role: { libraryId, role: member.role } },
  });
  const maxBooks = rule?.maxBooks ?? 3;
  const loanDays = rule?.loanDays ?? 14;

  const activeCount = await prisma.transaction.count({
    where: { libraryId, userId: member.id, status: { in: ['active', 'overdue'] } },
  });
  if (activeCount >= maxBooks) {
    return res.status(409).json({ error: `Borrowing limit reached (${maxBooks} books max)` });
  }

  const dueDate = new Date(Date.now() + loanDays * 86400000);

  const transaction = await prisma.$transaction(async (tx) => {
    const created = await tx.transaction.create({
      data: {
        libraryId,
        copyId: copy.id,
        userId: member.id,
        issuedBy: req.user.id,
        dueDate,
      },
      include: {
        borrower: { select: { memberCode: true, name: true } },
        copy: { include: { book: { select: { title: true } } } },
      },
    });

    await tx.bookCopy.update({
      where: { id: copy.id },
      data: { status: 'issued' },
    });

    if (readyReservation) {
      await tx.reservation.update({
        where: { id: readyReservation.id },
        data: { status: 'fulfilled' },
      });
    }

    return created;
  });

  res.status(201).json({ transaction });
});

// POST /api/circulation/return — Return a copy & calculate late fine
router.post('/return', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const parsed = returnSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Book Barcode is required' });
  }

  const libraryId = req.user.libraryId;
  const { barcode } = parsed.data;

  const copy = await prisma.bookCopy.findUnique({
    where: { libraryId_barcode: { libraryId, barcode } },
  });
  if (!copy) return res.status(404).json({ error: 'Book copy not found' });

  const activeTx = await prisma.transaction.findFirst({
    where: { libraryId, copyId: copy.id, status: { in: ['active', 'overdue'] } },
    include: { borrower: { select: { role: true, name: true, memberCode: true } } },
  });
  if (!activeTx) {
    return res.status(409).json({ error: 'This book copy is not currently issued' });
  }

  const rule = await prisma.circulationRule.findUnique({
    where: { libraryId_role: { libraryId, role: activeTx.borrower.role } },
  });
  const finePerDay = rule?.finePerDay ?? 5;

  const now = new Date();
  const daysLate = Math.max(0, Math.floor((now.getTime() - activeTx.dueDate.getTime()) / 86400000));
  const fineAmount = daysLate * finePerDay;

  const nextWaiting = await prisma.reservation.findFirst({
    where: { libraryId, bookId: copy.bookId, status: 'waiting' },
    orderBy: { id: 'asc' },
  });

  const updated = await prisma.$transaction(async (tx) => {
    const txRecord = await tx.transaction.update({
      where: { id: activeTx.id },
      data: {
        returnDate: now,
        status: 'returned',
        fineAmount,
        fineStatus: fineAmount > 0 ? 'pending' : 'none',
      },
      include: {
        borrower: { select: { memberCode: true, name: true } },
        copy: { include: { book: { select: { title: true } } } },
      },
    });

    await tx.bookCopy.update({
      where: { id: copy.id },
      data: { status: nextWaiting ? 'reserved' : 'available' },
    });

    if (nextWaiting) {
      await tx.reservation.update({
        where: { id: nextWaiting.id },
        data: { status: 'ready' },
      });
    }

    return txRecord;
  });

  res.json({
    transaction: updated,
    daysLate,
    heldForReservation: Boolean(nextWaiting),
  });
});

// POST /api/circulation/fines/:id/pay — Collect fine
router.post('/fines/:id/pay', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const id = Number(req.params.id);
  const mode = req.body?.mode === 'upi_online' ? 'upi_online' : 'cash';
  const libraryId = req.user.libraryId;

  const txRecord = await prisma.transaction.findFirst({
    where: { id, libraryId },
  });
  if (!txRecord || txRecord.fineStatus !== 'pending') {
    return res.status(404).json({ error: 'Pending fine not found' });
  }

  const receiptNo = `RCP-${libraryId}-${Date.now()}`;

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.transaction.update({
      where: { id },
      data: { fineStatus: 'paid' },
    });
    const payment = await tx.payment.create({
      data: {
        libraryId,
        transactionId: id,
        userId: txRecord.userId,
        amount: txRecord.fineAmount,
        mode,
        receiptNo,
      },
    });
    return { transaction: updated, payment };
  });

  res.json(result);
});

// POST /api/circulation/fines/:id/waive — Waive fine with mandatory reason
router.post('/fines/:id/waive', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const id = Number(req.params.id);
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (!reason) return res.status(400).json({ error: 'Waive reason is required' });

  const libraryId = req.user.libraryId;
  const txRecord = await prisma.transaction.findFirst({ where: { id, libraryId } });
  if (!txRecord || txRecord.fineStatus !== 'pending') {
    return res.status(404).json({ error: 'Pending fine not found' });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const rec = await tx.transaction.update({
      where: { id },
      data: { fineStatus: 'waived' },
    });
    await tx.auditLog.create({
      data: {
        libraryId,
        actorId: req.user.id,
        action: 'WAIVE_FINE',
        targetTable: 'transactions',
        targetId: id,
        reason,
      },
    });
    return rec;
  });

  res.json({ transaction: updated });
});

export default router;