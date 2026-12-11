import crypto from 'node:crypto';
import { Router } from 'express';
import Razorpay from 'razorpay';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma } from '../db/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

const isRealRazorpay = env.razorpay.keyId.startsWith('rzp_');

const razorpayClient = isRealRazorpay
  ? new Razorpay({ key_id: env.razorpay.keyId, key_secret: env.razorpay.keySecret })
  : null;

const createOrderSchema = z.object({
  plan: z.string().trim().toLowerCase().min(1),
});

const verifySchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

// GET /api/billing/status — Library admin checks current plan, available paid plans & payment history
router.get('/status', authenticate, authorize('admin'), async (req, res) => {
  if (!req.user.libraryId) {
    return res.status(403).json({ error: 'Library context required' });
  }

  const [library, payments, dbPlans] = await Promise.all([
    prisma.library.findUnique({
      where: { id: req.user.libraryId },
      select: { id: true, name: true, code: true, plan: true, trialEndsAt: true, nextBillingAt: true },
    }),
    prisma.subscriptionPayment.findMany({
      where: { libraryId: req.user.libraryId },
      orderBy: { id: 'desc' },
      take: 20,
    }),
    prisma.plan.findMany({
      where: { isActive: true, priceInr: { gt: 0 } },
      orderBy: { priceInr: 'asc' },
    }),
  ]);

  const plans = dbPlans.map((p) => ({
    ...p,
    features: JSON.parse(p.features || '[]'),
  }));

  res.json({ library, payments, plans });
});

// POST /api/billing/create-order — Create Razorpay order (or dev sandbox order) from live Plan price
router.post('/create-order', authenticate, authorize('admin'), async (req, res) => {
  if (!req.user.libraryId) {
    return res.status(403).json({ error: 'Library context required' });
  }

  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Valid plan code is required' });
  }

  const planRecord = await prisma.plan.findUnique({
    where: { code: parsed.data.plan },
  });

  if (!planRecord || !planRecord.isActive || planRecord.priceInr <= 0) {
    return res.status(404).json({ error: 'Paid plan not found or inactive' });
  }

  const amountInr = planRecord.priceInr;
  let orderId;

  if (razorpayClient) {
    const rzpOrder = await razorpayClient.orders.create({
      amount: amountInr * 100, // paise
      currency: 'INR',
      receipt: `lib_${req.user.libraryId}_${Date.now()}`,
      notes: { libraryId: String(req.user.libraryId), plan: planRecord.code },
    });
    orderId = rzpOrder.id;
  } else {
    if (env.isProd) {
      return res.status(500).json({ error: 'Razorpay keys are not configured for production' });
    }
    orderId = `dev_order_${req.user.libraryId}_${Date.now()}`;
  }

  await prisma.subscriptionPayment.create({
    data: {
      libraryId: req.user.libraryId,
      plan: planRecord.code,
      amount: amountInr,
      razorpayOrderId: orderId,
      status: 'created',
    },
  });

  res.json({
    orderId,
    amount: amountInr * 100,
    amountInr,
    currency: 'INR',
    keyId: env.razorpay.keyId,
    isTestSandbox: !isRealRazorpay,
  });
});

// POST /api/billing/verify — Verify Razorpay signature & activate/extend plan using plan.durationDays
router.post('/verify', authenticate, authorize('admin'), async (req, res) => {
  if (!req.user.libraryId) {
    return res.status(403).json({ error: 'Library context required' });
  }

  const parsed = verifySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Missing payment verification fields' });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  const record = await prisma.subscriptionPayment.findUnique({
    where: { razorpayOrderId: razorpay_order_id },
  });
  if (!record || record.libraryId !== req.user.libraryId) {
    return res.status(404).json({ error: 'Payment order not found' });
  }

  if (isRealRazorpay) {
    const expectedSig = crypto
      .createHmac('sha256', env.razorpay.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSig !== razorpay_signature) {
      return res.status(400).json({ error: 'Invalid payment signature' });
    }
  } else if (env.isProd || razorpay_signature !== 'dev_sandbox_sig') {
    return res.status(400).json({ error: 'Invalid sandbox signature' });
  }

  const [existingLib, planRecord] = await Promise.all([
    prisma.library.findUnique({
      where: { id: req.user.libraryId },
      select: { nextBillingAt: true },
    }),
    prisma.plan.findUnique({ where: { code: record.plan } }),
  ]);

  const durationDays = planRecord?.durationDays || 30;
  const baseTime =
    existingLib?.nextBillingAt && new Date(existingLib.nextBillingAt) > new Date()
      ? new Date(existingLib.nextBillingAt).getTime()
      : Date.now();

  const nextBillingAt = new Date(baseTime + durationDays * 86400000);

  const [payment, library] = await prisma.$transaction([
    prisma.subscriptionPayment.update({
      where: { id: record.id },
      data: { razorpayPaymentId: razorpay_payment_id, status: 'paid' },
    }),
    prisma.library.update({
      where: { id: req.user.libraryId },
      data: {
        plan: record.plan,
        trialEndsAt: null,
        nextBillingAt,
        isActive: true,
      },
      select: { id: true, name: true, code: true, plan: true, trialEndsAt: true, nextBillingAt: true },
    }),
  ]);

  res.json({ ok: true, payment, library });
});

export default router;
