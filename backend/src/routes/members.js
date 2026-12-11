import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

const memberSchema = z.object({
  memberCode: z.string().trim().min(2),
  name: z.string().trim().min(2),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().min(10).optional().or(z.literal('')),
  password: z.string().min(6).optional(),
  role: z.enum(['admin', 'librarian', 'faculty', 'student']).default('student'),
  department: z.string().trim().optional(),
});

const bulkSchema = z.object({
  members: z.array(memberSchema).min(1).max(500),
});

function requireLibrary(req, res) {
  if (!req.user.libraryId) {
    res.status(403).json({ error: 'Library context required' });
    return false;
  }
  return true;
}

// GET /api/members — Search & list members in this library
router.get('/', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const role = typeof req.query.role === 'string' ? req.query.role.trim() : '';

  const where = {
    libraryId: req.user.libraryId,
    ...(role ? { role } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q } },
            { memberCode: { contains: q } },
            { email: { contains: q } },
            { department: { contains: q } },
          ],
        }
      : {}),
  };

  const members = await prisma.user.findMany({
    where,
    orderBy: { id: 'desc' },
    select: {
      id: true,
      memberCode: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      department: true,
      isActive: true,
      createdAt: true,
      _count: {
        select: {
          borrowedTransactions: {
            where: { status: { in: ['active', 'overdue'] } },
          },
        },
      },
    },
  });

  const formatted = members.map(({ _count, ...m }) => ({
    ...m,
    activeLoans: _count.borrowedTransactions,
  }));

  res.json({ members: formatted });
});

// POST /api/members — Add 1 member
router.post('/', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const parsed = memberSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  }

  const data = parsed.data;
  const passwordHash = await bcrypt.hash(data.password || data.memberCode, 10);

  try {
    const member = await prisma.user.create({
      data: {
        libraryId: req.user.libraryId,
        memberCode: data.memberCode,
        name: data.name,
        email: data.email.toLowerCase(),
        phone: data.phone || null,
        passwordHash,
        role: data.role,
        department: data.department || null,
      },
      select: {
        id: true,
        memberCode: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        department: true,
        isActive: true,
      },
    });
    res.status(201).json({ member });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Member ID or email already exists' });
    }
    res.status(500).json({ error: 'Failed to create member' });
  }
});

// POST /api/members/bulk — Bulk import members (skips duplicates)
router.post('/bulk', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const parsed = bulkSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid bulk payload', details: parsed.error.issues });
  }

  let createdCount = 0;
  let skippedCount = 0;
  const errors = [];

  for (const item of parsed.data.members) {
    try {
      const passwordHash = await bcrypt.hash(item.password || item.memberCode, 10);
      await prisma.user.create({
        data: {
          libraryId: req.user.libraryId,
          memberCode: item.memberCode,
          name: item.name,
          email: item.email.toLowerCase(),
          phone: item.phone || null,
          passwordHash,
          role: item.role,
          department: item.department || null,
        },
      });
      createdCount += 1;
    } catch (err) {
      skippedCount += 1;
      errors.push({
        memberCode: item.memberCode,
        reason: err.code === 'P2002' ? 'Duplicate' : 'Failed',
      });
    }
  }

  res.status(201).json({ createdCount, skippedCount, errors });
});

// PATCH /api/members/:id/status — Activate or suspend a member
router.patch('/:id/status', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const id = Number(req.params.id);
  const isActive = Boolean(req.body?.isActive);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid member ID' });

  const existing = await prisma.user.findFirst({
    where: { id, libraryId: req.user.libraryId },
  });
  if (!existing) return res.status(404).json({ error: 'Member not found' });

  const member = await prisma.user.update({
    where: { id },
    data: { isActive },
    select: { id: true, memberCode: true, name: true, isActive: true },
  });

  res.json({ member });
});

export default router;