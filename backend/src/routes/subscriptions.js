import { Router } from 'express';
import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { env } from '../config/env.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

function getRazorpayClient() {
  if (!env.razorpay.keyId || !env.razorpay.keySecret) return null;
  return new Razorpay({
    key_id: env.razorpay.keyId,
    key_secret: env.razorpay.keySecret,
  });
}

async function getMainLibraryId(userLibraryId) {
  if (userLibraryId) return userLibraryId;
  const lib = await prisma.library.findFirst({ orderBy: { id: 'asc' } });
  return lib?.id;
}

async function computePeriod(userId, durationDays) {
  const now = new Date();
  const current = await prisma.studentSubscription.findFirst({
    where: { userId, status: 'active', endsAt: { gt: now } },
    orderBy: { endsAt: 'desc' },
  });
  const startsAt = current ? new Date(current.endsAt) : now;
  const endsAt = new Date(startsAt.getTime() + durationDays * 86400000);
  return { startsAt, endsAt };
}

// POST /api/subscriptions/create-order — Student starts checkout for a plan
router.post('/create-order', authenticate, async (req, res) => {
  const parsed = z.object({ planId: z.coerce.number().int() }).safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Valid planId is required' });
  }

  const plan = await prisma.plan.findUnique({ where: { id: parsed.data.planId } });
  if (!plan || !plan.isActive) {
    return res.status(404).json({ error: 'Selected plan is not available' });
  }

  const libraryId = await getMainLibraryId(req.user.libraryId);
  if (!libraryId) {
    return res.status(500).json({ error: 'Library configuration missing' });
  }

  const receiptNo = `RCPT-${Date.now()}-${crypto.randomInt(100, 999)}`;
  const now = new Date();
  const rzp = getRazorpayClient();

  if (!rzp) {
    if (env.nodeEnv === 'production') {
      return res.status(503).json({ error: 'Payment gateway not configured' });
    }
    const orderId = `order_dev_${crypto.randomBytes(6).toString('hex')}`;
    await prisma.studentSubscription.create({
      data: {
        libraryId,
        userId: req.user.id,
        planId: plan.id,
        planName: plan.name,
        amount: plan.priceInr,
        startsAt: now,
        endsAt: now,
        status: 'pending',
        paymentMode: 'sandbox',
        razorpayOrderId: orderId,
        receiptNo,
      },
    });
    return res.json({
      mode: 'sandbox',
      orderId,
      amount: plan.priceInr * 100,
      currency: 'INR',
      plan: { id: plan.id, name: plan.name, durationDays: plan.durationDays, priceInr: plan.priceInr },
    });
  }

  const order = await rzp.orders.create({
    amount: plan.priceInr * 100,
    currency: 'INR',
    receipt: receiptNo,
    notes: { userId: String(req.user.id), planId: String(plan.id), planName: plan.name },
  });

  await prisma.studentSubscription.create({
    data: {
      libraryId,
      userId: req.user.id,
      planId: plan.id,
      planName: plan.name,
      amount: plan.priceInr,
      startsAt: now,
      endsAt: now,
      status: 'pending',
      paymentMode: 'razorpay',
      razorpayOrderId: order.id,
      receiptNo,
    },
  });

  res.json({
    mode: 'razorpay',
    keyId: env.razorpay.keyId,
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    plan: { id: plan.id, name: plan.name, durationDays: plan.durationDays, priceInr: plan.priceInr },
  });
});

// POST /api/subscriptions/verify — Verify Razorpay or Sandbox payment & activate pass
router.post('/verify', authenticate, async (req, res) => {
  const schema = z.object({
    razorpayOrderId: z.string().min(1),
    razorpayPaymentId: z.string().optional(),
    razorpaySignature: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid payment verification payload' });
  }

  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;
  const sub = await prisma.studentSubscription.findUnique({
    where: { razorpayOrderId },
    include: { plan: true },
  });

  if (!sub || sub.userId !== req.user.id) {
    return res.status(404).json({ error: 'Subscription order not found' });
  }
  if (sub.status === 'active') {
    return res.json({ subscription: sub });
  }

  if (sub.paymentMode === 'razorpay') {
    if (!razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ error: 'Missing Razorpay signature' });
    }
    const expected = crypto
      .createHmac('sha256', env.razorpay.keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expected !== razorpaySignature) {
      return res.status(400).json({ error: 'Invalid payment signature' });
    }
  }

  const durationDays = sub.plan?.durationDays || 30;
  const { startsAt, endsAt } = await computePeriod(req.user.id, durationDays);

  const updated = await prisma.studentSubscription.update({
    where: { id: sub.id },
    data: {
      status: 'active',
      startsAt,
      endsAt,
      razorpayPaymentId: razorpayPaymentId || `pay_dev_${crypto.randomBytes(5).toString('hex')}`,
    },
  });

  if (sub.plan?.shiftLabel) {
    await prisma.user.update({
      where: { id: req.user.id },
      data: { shift: sub.plan.shiftLabel },
    });
  }

  res.json({ subscription: updated });
});

// GET /api/subscriptions/my — Student views their active pass & payment history
router.get('/my', authenticate, async (req, res) => {
  const now = new Date();
  const subscriptions = await prisma.studentSubscription.findMany({
    where: { userId: req.user.id, status: { not: 'pending' } },
    orderBy: { createdAt: 'desc' },
    include: { plan: true },
  });

  const activeSubscription =
    subscriptions.find((s) => s.status === 'active' && new Date(s.endsAt) >= now) || null;

  res.json({ activeSubscription, history: subscriptions });
});

// GET /api/subscriptions — Admin views all student subscriptions & payments
router.get('/', authenticate, authorize('admin'), async (req, res) => {
  const search = (req.query.search || '').toString().trim().toLowerCase();
  const subscriptions = await prisma.studentSubscription.findMany({
    where: { status: { not: 'pending' } },
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, memberCode: true, seatNo: true } },
    },
  });

  const filtered = search
    ? subscriptions.filter(
        (s) =>
          s.user?.name?.toLowerCase().includes(search) ||
          s.user?.email?.toLowerCase().includes(search) ||
          s.user?.memberCode?.toLowerCase().includes(search) ||
          s.receiptNo?.toLowerCase().includes(search)
      )
    : subscriptions;

  res.json({ subscriptions: filtered });
});

// POST /api/subscriptions/manual — Admin records cash/UPI counter payment for a student
router.post('/manual', authenticate, authorize('admin'), async (req, res) => {
  const schema = z.object({
    userId: z.coerce.number().int(),
    planId: z.coerce.number().int(),
    paymentMode: z.enum(['cash', 'upi']).default('cash'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  }

  const [student, plan] = await Promise.all([
    prisma.user.findUnique({ where: { id: parsed.data.userId } }),
    prisma.plan.findUnique({ where: { id: parsed.data.planId } }),
  ]);

  if (!student || student.role !== 'student') {
    return res.status(404).json({ error: 'Student not found' });
  }
  if (!plan) {
    return res.status(404).json({ error: 'Plan not found' });
  }

  const libraryId = await getMainLibraryId(student.libraryId);
  const { startsAt, endsAt } = await computePeriod(student.id, plan.durationDays);
  const receiptNo = `RCPT-${Date.now()}-${crypto.randomInt(100, 999)}`;

  const subscription = await prisma.studentSubscription.create({
    data: {
      libraryId,
      userId: student.id,
      planId: plan.id,
      planName: plan.name,
      amount: plan.priceInr,
      startsAt,
      endsAt,
      status: 'active',
      paymentMode: parsed.data.paymentMode,
      receiptNo,
    },
  });

  if (plan.shiftLabel && !student.shift) {
    await prisma.user.update({
      where: { id: student.id },
      data: { shift: plan.shiftLabel },
    });
  }

  res.status(201).json({ subscription });
});

export default router;
