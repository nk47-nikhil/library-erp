import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { env } from '../config/env.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  identifier: z.string().min(1), // memberCode (ADMIN001) or email
  password: z.string().min(1),
});

const registerSchema = z.object({
  memberCode: z.string().min(2),
  name: z.string().min(2),
  email: z.string().email().optional(),
  phone: z.string().min(10).optional(),
  password: z.string().min(6),
  role: z.enum(['admin', 'librarian', 'faculty', 'student']),
  department: z.string().optional(),
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  }

  const { identifier, password } = parsed.data;
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ memberCode: identifier }, { email: identifier }],
    },
  });

  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { id: user.id, memberCode: user.memberCode, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  res.json({
    token,
    user: {
      id: user.id,
      memberCode: user.memberCode,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
    },
  });
});

// POST /api/auth/register (Admin & Librarian only)
router.post('/register', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  }

  const data = parsed.data;
  const passwordHash = await bcrypt.hash(data.password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        memberCode: data.memberCode,
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash,
        role: data.role,
        department: data.department,
      },
      select: {
        id: true,
        memberCode: true,
        name: true,
        email: true,
        role: true,
        department: true,
      },
    });
    res.status(201).json({ user });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Member code or email already exists' });
    }
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      memberCode: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      department: true,
      photoR2Key: true,
    },
  });

  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

export default router;