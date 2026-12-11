import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { sendBillingReminderEmail } from '../services/mailer.js';

const router = Router();

const createLibrarySchema = z.object({
  name: z.string().trim().min(2),
  code: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Code must be lowercase letters, numbers, or hyphens'),
  city: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  plan: z.string().trim().toLowerCase().min(2).default('trial'),
  trialDays: z.coerce.number().int().min(0).max(365).default(14),
  adminName: z.string().trim().min(2),
  adminEmail: z.string().trim().email(),
  adminPassword: z.string().min(6),
});

const updateLibrarySchema = z.object({
  plan: z.string().trim().toLowerCase().min(2).optional(),
  trialDays: z.coerce.number().int().min(0).max(365).optional(),
  extendDays: z.coerce.number().int().min(1).max(730).optional(),
  isActive: z.boolean().optional(),
});

// GET /api/libraries — Super Admin lists all onboarded libraries + owner info
router.get('/', authenticate, authorize('super_admin'), async (_req, res) => {
  const libraries = await prisma.library.findMany({
    orderBy: { id: 'desc' },
    include: {
      _count: { select: { users: true, books: true } },
      users: {
        where: { role: 'admin' },
        take: 1,
        select: { name: true, email: true, phone: true },
      },
    },
  });

  const formatted = libraries.map(({ users, ...lib }) => ({
    ...lib,
    owner: users[0] || null,
  }));

  res.json({ libraries: formatted });
});

// POST /api/libraries — Super Admin onboards a new Library + Owner Admin + Rules
router.post('/', authenticate, authorize('super_admin'), async (req, res) => {
  const parsed = createLibrarySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  }

  const data = parsed.data;
  const passwordHash = await bcrypt.hash(data.adminPassword, 10);
  const trialEndsAt =
    data.plan === 'trial' ? new Date(Date.now() + data.trialDays * 86400000) : null;
  const nextBillingAt =
    data.plan !== 'trial' ? new Date(Date.now() + 30 * 86400000) : null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const library = await tx.library.create({
        data: {
          name: data.name,
          code: data.code,
          city: data.city || null,
          phone: data.phone || null,
          plan: data.plan,
          trialEndsAt,
          nextBillingAt,
        },
      });

      await tx.circulationRule.createMany({
        data: [
          { libraryId: library.id, role: 'student', maxBooks: 3, loanDays: 14, finePerDay: 5 },
          { libraryId: library.id, role: 'faculty', maxBooks: 10, loanDays: 60, finePerDay: 0 },
          { libraryId: library.id, role: 'librarian', maxBooks: 10, loanDays: 30, finePerDay: 0 },
          { libraryId: library.id, role: 'admin', maxBooks: 10, loanDays: 30, finePerDay: 0 },
        ],
      });

      const adminUser = await tx.user.create({
        data: {
          libraryId: library.id,
          memberCode: 'ADMIN001',
          name: data.adminName,
          email: data.adminEmail.toLowerCase(),
          passwordHash,
          role: 'admin',
          department: 'Administration',
        },
        select: { id: true, memberCode: true, name: true, email: true, role: true },
      });

      return { library, adminUser };
    });

    res.status(201).json(result);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Library code or admin email already exists' });
    }
    res.status(500).json({ error: 'Failed to create library' });
  }
});

// PATCH /api/libraries/:id — Update trial days, convert to paid, extend subscription, or suspend
router.patch('/:id', authenticate, authorize('super_admin'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid library ID' });

  const parsed = updateLibrarySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  }

  const existing = await prisma.library.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'Library not found' });

  const { plan, trialDays, extendDays, isActive } = parsed.data;
  const updateData = {};

  if (typeof isActive === 'boolean') {
    updateData.isActive = isActive;
  }

  if (typeof trialDays === 'number') {
    updateData.plan = 'trial';
    updateData.trialEndsAt = new Date(Date.now() + trialDays * 86400000);
    updateData.nextBillingAt = null;
    updateData.isActive = true;
  } else if (typeof extendDays === 'number') {
    const baseTime =
      existing.nextBillingAt && new Date(existing.nextBillingAt) > new Date()
        ? new Date(existing.nextBillingAt).getTime()
        : Date.now();
    updateData.nextBillingAt = new Date(baseTime + extendDays * 86400000);
    if (existing.plan === 'trial') {
      updateData.plan = plan || 'pro';
      updateData.trialEndsAt = null;
    }
    updateData.isActive = true;
  } else if (plan && plan !== 'trial') {
    updateData.plan = plan;
    updateData.trialEndsAt = null;
    updateData.nextBillingAt = existing.nextBillingAt || new Date(Date.now() + 30 * 86400000);
    updateData.isActive = true;
  } else if (plan === 'trial') {
    updateData.plan = 'trial';
  }

  const library = await prisma.library.update({
    where: { id },
    data: updateData,
    include: {
      _count: { select: { users: true, books: true } },
      users: {
        where: { role: 'admin' },
        take: 1,
        select: { name: true, email: true, phone: true },
      },
    },
  });

  const { users, ...rest } = library;
  res.json({ library: { ...rest, owner: users[0] || null } });
});

// POST /api/libraries/:id/remind — Send payment/renewal reminder email to library owner
router.post('/:id/remind', authenticate, authorize('super_admin'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid library ID' });

  const lib = await prisma.library.findUnique({
    where: { id },
    include: {
      users: {
        where: { role: 'admin' },
        take: 1,
        select: { name: true, email: true },
      },
    },
  });

  if (!lib) return res.status(404).json({ error: 'Library not found' });
  const owner = lib.users[0];
  if (!owner?.email) {
    return res.status(400).json({ error: 'No owner email found for this library' });
  }

  const dueDate = lib.plan === 'trial' ? lib.trialEndsAt : lib.nextBillingAt;

  try {
    await sendBillingReminderEmail({
      to: owner.email,
      ownerName: owner.name,
      libraryName: lib.name,
      plan: lib.plan,
      dueDate,
    });
    res.json({ ok: true, sentTo: owner.email });
  } catch (err) {
    console.error('Reminder email error:', err);
    res.status(502).json({ error: 'Failed to send reminder email' });
  }
});

export default router;
