import { Router } from 'express';
import { prisma } from '../db/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

function requireLibrary(req, res) {
  if (!req.user.libraryId) {
    res.status(403).json({ error: 'Library context required' });
    return false;
  }
  return true;
}

// GET /api/reports/summary — NAAC counts, fine totals, defaulters & audit logs
router.get('/summary', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;
  const libraryId = req.user.libraryId;
  const now = new Date();

  const [
    totalTitles,
    totalCopies,
    availableCopies,
    issuedCopies,
    cashSum,
    upiSum,
    defaulters,
    auditLogs,
  ] = await Promise.all([
    prisma.book.count({ where: { libraryId } }),
    prisma.bookCopy.count({ where: { libraryId } }),
    prisma.bookCopy.count({ where: { libraryId, status: 'available' } }),
    prisma.bookCopy.count({ where: { libraryId, status: 'issued' } }),
    prisma.payment.aggregate({
      where: { libraryId, mode: 'cash' },
      _sum: { amount: true },
    }),
    prisma.payment.aggregate({
      where: { libraryId, mode: 'upi_online' },
      _sum: { amount: true },
    }),
    prisma.transaction.findMany({
      where: {
        libraryId,
        status: { in: ['active', 'overdue'] },
        dueDate: { lt: now },
      },
      orderBy: { dueDate: 'asc' },
      take: 50,
      include: {
        borrower: { select: { memberCode: true, name: true, phone: true, department: true } },
        copy: { select: { accessionNo: true, book: { select: { title: true } } } },
      },
    }),
    prisma.auditLog.findMany({
      where: { libraryId },
      orderBy: { id: 'desc' },
      take: 30,
      include: { actor: { select: { name: true, memberCode: true } } },
    }),
  ]);

  res.json({
    naac: { totalTitles, totalCopies, availableCopies, issuedCopies },
    fines: {
      cash: cashSum._sum.amount || 0,
      upi: upiSum._sum.amount || 0,
    },
    defaulters,
    auditLogs,
  });
});

// GET /api/reports/no-dues/:memberCode — Check No-Dues clearance
router.get('/no-dues/:memberCode', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;
  const libraryId = req.user.libraryId;
  const memberCode = req.params.memberCode.trim();

  const member = await prisma.user.findUnique({
    where: { libraryId_memberCode: { libraryId, memberCode } },
    select: {
      id: true,
      memberCode: true,
      name: true,
      email: true,
      role: true,
      department: true,
      library: { select: { name: true, city: true } },
    },
  });

  if (!member) {
    return res.status(404).json({ error: 'Member not found in this library' });
  }

  const [activeBooks, pendingFineAgg] = await Promise.all([
    prisma.transaction.count({
      where: { libraryId, userId: member.id, status: { in: ['active', 'overdue'] } },
    }),
    prisma.transaction.aggregate({
      where: { libraryId, userId: member.id, fineStatus: 'pending' },
      _sum: { fineAmount: true },
    }),
  ]);

  const pendingFines = pendingFineAgg._sum.fineAmount || 0;
  const eligible = activeBooks === 0 && pendingFines === 0;

  if (eligible) {
    await prisma.auditLog.create({
      data: {
        libraryId,
        actorId: req.user.id,
        action: 'ISSUE_NO_DUES',
        targetTable: 'users',
        targetId: member.id,
        reason: `No-Dues checked for ${member.memberCode}`,
      },
    });
  }

  res.json({
    eligible,
    activeBooks,
    pendingFines,
    member,
    checkedAt: new Date().toISOString(),
  });
});

// POST /api/reports/stock-audit — Compare scanned barcodes vs database copies
router.post('/stock-audit', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;
  const libraryId = req.user.libraryId;

  const rawList = Array.isArray(req.body?.barcodes) ? req.body.barcodes : [];
  const scannedSet = new Set(rawList.map((b) => String(b).trim()).filter(Boolean));

  const allCopies = await prisma.bookCopy.findMany({
    where: { libraryId },
    include: { book: { select: { title: true, rackLocation: true } } },
  });

  const dbMap = new Map(allCopies.map((c) => [c.barcode, c]));
  const issuedCount = allCopies.filter((c) => c.status === 'issued').length;

  const scannedDetails = [...scannedSet].map((barcode) => {
    const copy = dbMap.get(barcode);
    if (!copy) {
      return { barcode, found: false };
    }
    return {
      barcode,
      found: true,
      accessionNo: copy.accessionNo,
      status: copy.status,
      title: copy.book.title,
      rackLocation: copy.book.rackLocation,
    };
  });

  const missingCopies = allCopies
    .filter((c) => c.status !== 'issued' && !scannedSet.has(c.barcode))
    .map((c) => ({
      id: c.id,
      accessionNo: c.accessionNo,
      barcode: c.barcode,
      status: c.status,
      title: c.book.title,
      rackLocation: c.book.rackLocation,
    }));

  const unknownBarcodes = [...scannedSet].filter((b) => !dbMap.has(b));

  res.json({
    totalInDb: allCopies.length,
    scannedCount: scannedSet.size,
    foundCount: scannedDetails.filter((d) => d.found).length,
    issuedCount,
    scannedDetails,
    missingCopies,
    unknownBarcodes,
  });
});

export default router;
