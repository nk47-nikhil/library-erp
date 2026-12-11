import { Router } from 'express';
import { prisma } from '../db/database.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// GET /api/dashboard
router.get('/', authenticate, async (req, res) => {
  const { role, libraryId } = req.user;

  if (role === 'super_admin' || !libraryId) {
    const [totalLibraries, totalUsers, totalBooks, activeCheckouts] = await Promise.all([
      prisma.library.count(),
      prisma.user.count({ where: { role: { not: 'super_admin' } } }),
      prisma.book.count(),
      prisma.transaction.count({ where: { status: { in: ['active', 'overdue'] } } }),
    ]);

    return res.json({
      mode: 'super_admin',
      stats: { totalLibraries, totalUsers, totalBooks, activeCheckouts },
      recentTransactions: [],
    });
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [totalBooks, activeCheckouts, overdueBooks, monthlyPayments, recentTransactions] =
    await Promise.all([
      prisma.book.count({ where: { libraryId } }),
      prisma.transaction.count({
        where: { libraryId, status: { in: ['active', 'overdue'] } },
      }),
      prisma.transaction.count({
        where: {
          libraryId,
          OR: [{ status: 'overdue' }, { status: 'active', dueDate: { lt: now } }],
        },
      }),
      prisma.payment.aggregate({
        where: { libraryId, createdAt: { gte: monthStart } },
        _sum: { amount: true },
      }),
      prisma.transaction.findMany({
        where: { libraryId },
        orderBy: { id: 'desc' },
        take: 5,
        include: {
          borrower: { select: { name: true, memberCode: true } },
          copy: { select: { accessionNo: true, book: { select: { title: true } } } },
        },
      }),
    ]);

  res.json({
    mode: 'library',
    stats: {
      totalBooks,
      activeCheckouts,
      overdueBooks,
      finesCollected: monthlyPayments._sum.amount || 0,
    },
    recentTransactions,
  });
});

export default router;