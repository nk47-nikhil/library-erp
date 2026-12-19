import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { sendCustomEmail } from '../services/mailer.js';

const router = Router();

const createStudentSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: z.string().trim().optional(),
  password: z.string().min(6).optional(),
  seatNo: z.string().trim().optional(),
  shift: z.string().trim().optional(),
});

const updateStudentSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().optional(),
  seatNo: z.string().trim().nullable().optional(),
  shift: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional(),
});

// GET /api/members — Admin views all students + their latest subscription
router.get('/', authenticate, authorize('admin'), async (req, res) => {
  const search = (req.query.search || '').toString().trim().toLowerCase();
  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 86400000);

  const students = await prisma.user.findMany({
    where: { role: 'student' },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      memberCode: true,
      name: true,
      email: true,
      phone: true,
      seatNo: true,
      shift: true,
      isActive: true,
      createdAt: true,
      subscriptions: {
        where: { status: { not: 'pending' } },
        orderBy: { endsAt: 'desc' },
        take: 1,
      },
    },
  });

  const enriched = students.map((s) => {
    const latest = s.subscriptions[0] || null;
    let subscriptionStatus = 'none';
    if (latest) {
      const end = new Date(latest.endsAt);
      if (latest.status === 'active' && end >= now) {
        subscriptionStatus = end <= in7Days ? 'expiring' : 'active';
      } else {
        subscriptionStatus = 'expired';
      }
    }
    return {
      ...s,
      latestSubscription: latest,
      subscriptionStatus,
    };
  });

  const filtered = search
    ? enriched.filter(
        (m) =>
          m.name.toLowerCase().includes(search) ||
          (m.email && m.email.toLowerCase().includes(search)) ||
          m.memberCode.toLowerCase().includes(search) ||
          (m.seatNo && m.seatNo.toLowerCase().includes(search))
      )
    : enriched;

  res.json({ members: filtered });
});

// POST /api/members — Admin manually registers a student
router.post('/', authenticate, authorize('admin'), async (req, res) => {
  const parsed = createStudentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid student input', details: parsed.error.issues });
  }

  const data = parsed.data;
  const email = data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'A student with this email already exists' });
  }

  const library = await prisma.library.findFirst({ orderBy: { id: 'asc' } });
  const count = await prisma.user.count({ where: { role: 'student' } });
  const memberCode = `STU-${String(count + 101).padStart(3, '0')}`;
  const passwordHash = await bcrypt.hash(data.password || memberCode, 10);

  const member = await prisma.user.create({
    data: {
      libraryId: library?.id || null,
      memberCode,
      name: data.name,
      email,
      phone: data.phone || null,
      passwordHash,
      role: 'student',
      seatNo: data.seatNo || null,
      shift: data.shift || null,
    },
    select: {
      id: true,
      memberCode: true,
      name: true,
      email: true,
      phone: true,
      seatNo: true,
      shift: true,
      isActive: true,
      createdAt: true,
    },
  });

  res.status(201).json({ member });
});

// PATCH /api/members/:id — Admin updates seat, shift, phone, or active status
router.patch('/:id', authenticate, authorize('admin'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid student ID' });

  const parsed = updateStudentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid update input' });
  }

  const member = await prisma.user.update({
    where: { id },
    data: parsed.data,
    select: {
      id: true,
      memberCode: true,
      name: true,
      email: true,
      phone: true,
      seatNo: true,
      shift: true,
      isActive: true,
    },
  });

  res.json({ member });
});

// POST /api/members/:id/send-email — Admin sends reminder or custom email to a student
router.post('/:id/send-email', authenticate, authorize('admin'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid student ID' });

  const schema = z.object({
    subject: z.string().trim().min(2, 'Subject is required'),
    message: z.string().trim().min(3, 'Message is required'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email input' });
  }

  const [student, library] = await Promise.all([
    prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true } }),
    prisma.library.findFirst({ orderBy: { id: 'asc' }, select: { name: true } }),
  ]);

  if (!student || !student.email) {
    return res.status(404).json({ error: 'Student email not found' });
  }

  try {
    await sendCustomEmail({
      to: student.email,
      studentName: student.name,
      libraryName: library?.name || 'LibraFlow Reading Room',
      subject: parsed.data.subject,
      message: parsed.data.message,
    });
    res.json({ message: `Email sent to ${student.email}` });
  } catch (err) {
    console.error('Send custom email error:', err.message);
    res.status(500).json({ error: 'Failed to send email. Please check Brevo settings.' });
  }
});

export default router;
