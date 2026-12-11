import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

const planSchema = z.object({
  code: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Code must be lowercase letters, numbers, or hyphens'),
  name: z.string().trim().min(2),
  priceInr: z.coerce.number().int().min(0),
  durationDays: z.coerce.number().int().min(1).max(3650).default(30),
  description: z.string().trim().optional(),
  features: z.array(z.string().trim().min(1)).default([]),
  isPopular: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

const updatePlanSchema = planSchema.omit({ code: true }).partial();

function formatPlan(p) {
  let features = [];
  try {
    features = JSON.parse(p.features || '[]');
  } catch {
    features = [];
  }
  return { ...p, features };
}

// GET /api/plans — Public active plans (for LandingPage & BillingPage)
router.get('/', async (_req, res) => {
  const plans = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { priceInr: 'asc' },
  });
  res.json({ plans: plans.map(formatPlan) });
});

// GET /api/plans/all — Super Admin sees all plans including hidden/inactive
router.get('/all', authenticate, authorize('super_admin'), async (_req, res) => {
  const plans = await prisma.plan.findMany({
    orderBy: { priceInr: 'asc' },
  });
  res.json({ plans: plans.map(formatPlan) });
});

// POST /api/plans — Super Admin proposes a new SaaS plan
router.post('/', authenticate, authorize('super_admin'), async (req, res) => {
  const parsed = planSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid plan input', details: parsed.error.issues });
  }

  const { features, ...rest } = parsed.data;

  try {
    const plan = await prisma.plan.create({
      data: { ...rest, features: JSON.stringify(features) },
    });
    res.status(201).json({ plan: formatPlan(plan) });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'A plan with this code already exists' });
    }
    res.status(500).json({ error: 'Failed to create plan' });
  }
});

// PATCH /api/plans/:id — Super Admin updates price, duration, features, or active status
router.patch('/:id', authenticate, authorize('super_admin'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid plan ID' });

  const parsed = updatePlanSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid plan input', details: parsed.error.issues });
  }

  const { features, ...rest } = parsed.data;
  const plan = await prisma.plan.update({
    where: { id },
    data: {
      ...rest,
      ...(features !== undefined ? { features: JSON.stringify(features) } : {}),
    },
  });

  res.json({ plan: formatPlan(plan) });
});

export default router;
