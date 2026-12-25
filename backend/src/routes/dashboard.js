import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

// GET /api/dashboard — Admin overview metrics, 7-day revenue chart, expiring & recent
router.get('/', authenticate, authorize('admin'), async (_req, res) => {
  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 86400000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [library, totalStudents, activeSubs, expiringSoon, recentSubscriptions, paidThisMonth] =
    await Promise.all([
      prisma.library.findFirst({ orderBy: { id: 'asc' } }),
      prisma.user.count({ where: { role: 'student' } }),
      prisma.studentSubscription.findMany({
        where: { status: 'active', endsAt: { gte: now } },
        select: { userId: true },
      }),
      prisma.studentSubscription.findMany({
        where: { status: 'active', endsAt: { gte: now, lte: in7Days } },
        orderBy: { endsAt: 'asc' },
        take: 10,
        include: {
          user: { select: { id: true, name: true, phone: true, email: true, memberCode: true, seatNo: true } },
        },
      }),
      prisma.studentSubscription.findMany({
        where: { status: { not: 'pending' } },
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: {
          user: { select: { id: true, name: true, memberCode: true, seatNo: true } },
        },
      }),
      prisma.studentSubscription.findMany({
        where: { status: { not: 'pending' }, createdAt: { gte: monthStart } },
        select: { amount: true, createdAt: true },
      }),
    ]);

  const activeMemberIds = new Set(activeSubs.map((s) => s.userId));
  const monthlyRevenue = paidThisMonth.reduce((sum, s) => sum + s.amount, 0);

  // Build 7-day collection trend
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
    days.push({ key, label, amount: 0 });
  }
  const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  const weekSubs = await prisma.studentSubscription.findMany({
    where: { status: { not: 'pending' }, createdAt: { gte: sevenDaysAgo } },
    select: { amount: true, createdAt: true },
  });
  for (const s of weekSubs) {
    const k = new Date(s.createdAt).toISOString().slice(0, 10);
    const bucket = days.find((d) => d.key === k);
    if (bucket) bucket.amount += s.amount;
  }

  res.json({
    library,
    kpis: {
      totalStudents,
      activeMembers: activeMemberIds.size,
      expiringSoonCount: expiringSoon.length,
      monthlyRevenue,
      totalSeats: library?.totalSeats || 100,
    },
    revenueChart: days,
    expiringSoon,
    recentSubscriptions,
  });
});

// PATCH /api/dashboard/library — Admin updates library profile (name, timings, address, phone, totalSeats)
router.patch('/library', authenticate, authorize('admin'), async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).optional(),
    tagline: z.string().trim().nullable().optional(),
    city: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    address: z.string().trim().optional(),
    timings: z.string().trim().optional(),
    logoUrl: z.string().trim().nullable().optional(),
    heroImageUrl: z.string().trim().nullable().optional(),
    totalSeats: z.coerce.number().int().min(1).max(5000).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid library details' });
  }

  const lib = await prisma.library.findFirst({ orderBy: { id: 'asc' } });
  if (!lib) return res.status(404).json({ error: 'Library not found' });

  const updated = await prisma.library.update({
    where: { id: lib.id },
    data: parsed.data,
  });

  res.json({ library: updated });
});

router.get('/payment-settings', authenticate, authorize('admin'), async (_req, res) => {
  const lib = await prisma.library.findFirst({ orderBy: { id: 'asc' } });
  res.json({
    paymentGateway: lib?.paymentGateway || 'razorpay',
    razorpayKeyId: lib?.razorpayKeyId || '',
    hasRazorpaySecret: Boolean(lib?.razorpayKeySecret),
    cashfreeAppId: lib?.cashfreeAppId || '',
    hasCashfreeSecret: Boolean(lib?.cashfreeSecretKey),
    cashfreeEnv: lib?.cashfreeEnv || 'sandbox',
  });
});

router.patch('/payment-settings', authenticate, authorize('admin'), async (req, res) => {
  const parsed = z
    .object({
      paymentGateway: z.enum(['razorpay', 'cashfree']),
      razorpayKeyId: z.string().trim().optional(),
      razorpayKeySecret: z.string().trim().optional(),
      cashfreeAppId: z.string().trim().optional(),
      cashfreeSecretKey: z.string().trim().optional(),
      cashfreeEnv: z.enum(['sandbox', 'production']).default('sandbox'),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payment settings' });

  const lib = await prisma.library.findFirst({ orderBy: { id: 'asc' } });
  if (!lib) return res.status(404).json({ error: 'Library not found' });

  const d = parsed.data;
  const updated = await prisma.library.update({
    where: { id: lib.id },
    data: {
      paymentGateway: d.paymentGateway,
      ...(d.razorpayKeyId !== undefined ? { razorpayKeyId: d.razorpayKeyId || null } : {}),
      ...(d.razorpayKeySecret ? { razorpayKeySecret: d.razorpayKeySecret } : {}),
      ...(d.cashfreeAppId !== undefined ? { cashfreeAppId: d.cashfreeAppId || null } : {}),
      ...(d.cashfreeSecretKey ? { cashfreeSecretKey: d.cashfreeSecretKey } : {}),
      cashfreeEnv: d.cashfreeEnv,
    },
  });

  res.json({
    paymentGateway: updated.paymentGateway,
    razorpayKeyId: updated.razorpayKeyId || '',
    hasRazorpaySecret: Boolean(updated.razorpayKeySecret),
    cashfreeAppId: updated.cashfreeAppId || '',
    hasCashfreeSecret: Boolean(updated.cashfreeSecretKey),
    cashfreeEnv: updated.cashfreeEnv,
  });
});

export default router;
