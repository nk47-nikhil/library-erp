import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { env } from '../config/env.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { sendOtpEmail } from '../services/mailer.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1),
});

const registerSchema = z.object({
  memberCode: z.string().trim().min(2),
  name: z.string().trim().min(2),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().min(10).optional(),
  password: z.string().min(6),
  role: z.enum(['admin', 'librarian', 'faculty', 'student']),
  department: z.string().trim().optional(),
});

const sendOtpSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  libraryName: z.string().trim().optional(),
  libraryCode: z.string().trim().toLowerCase().optional(),
});

const signupLibrarySchema = z.object({
  libraryName: z.string().trim().min(2),
  libraryCode: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Code must use lowercase letters, numbers, or hyphens'),
  city: z.string().trim().optional(),
  adminName: z.string().trim().min(2),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6),
  otp: z.string().trim().length(6, '6-digit OTP is required'),
  selectedPlan: z.string().trim().toLowerCase().default('trial'),
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Valid email and password are required' });
  }

  const email = parsed.data.email.toLowerCase();
  const { password } = parsed.data;

  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      library: {
        select: { id: true, name: true, code: true, plan: true, trialEndsAt: true, isActive: true },
      },
    },
  });

  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  if (user.library && !user.library.isActive) {
    return res.status(403).json({ error: 'This library account is suspended. Contact platform support.' });
  }

  if (
    user.library &&
    user.library.plan === 'trial' &&
    user.library.trialEndsAt &&
    new Date(user.library.trialEndsAt) < new Date()
  ) {
    return res.status(403).json({
      error: 'Your free trial has expired. Contact platform support to upgrade to a paid plan.',
    });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { id: user.id, libraryId: user.libraryId, memberCode: user.memberCode, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  res.json({
    token,
    user: {
      id: user.id,
      libraryId: user.libraryId,
      memberCode: user.memberCode,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      library: user.library,
    },
  });
});

// POST /api/auth/register (Admin & Librarian only, scoped to their library)
router.post('/register', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!req.user.libraryId) {
    return res.status(403).json({ error: 'Library context required' });
  }

  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  }

  const data = parsed.data;
  const passwordHash = await bcrypt.hash(data.password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        libraryId: req.user.libraryId,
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
        libraryId: true,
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
      libraryId: true,
      memberCode: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      department: true,
      photoR2Key: true,
      library: {
        select: { id: true, name: true, code: true, plan: true },
      },
    },
  });

  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

// POST /api/auth/send-otp — Send 6-digit verification code to email
router.post('/send-otp', async (req, res) => {
  const parsed = sendOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Valid email is required' });
  }

  const email = parsed.data.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  if (parsed.data.libraryCode) {
    const existingLib = await prisma.library.findUnique({
      where: { code: parsed.data.libraryCode },
    });
    if (existingLib) {
      return res.status(409).json({ error: 'This library code is already taken' });
    }
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.emailOtp.deleteMany({ where: { email } });
  await prisma.emailOtp.create({ data: { email, otpHash, expiresAt } });

  try {
    await sendOtpEmail({ to: email, otp, libraryName: parsed.data.libraryName });
    res.json({ ok: true, message: 'Verification code sent to your email' });
  } catch (err) {
    console.error('SMTP error:', err);
    res.status(502).json({ error: 'Failed to send verification email. Check SMTP settings.' });
  }
});

// POST /api/auth/signup-library — Verify OTP & create SaaS trial library
router.post('/signup-library', async (req, res) => {
  const parsed = signupLibrarySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  }

  const data = parsed.data;
  const email = data.email.toLowerCase();

  const otpRecord = await prisma.emailOtp.findFirst({
    where: { email },
    orderBy: { id: 'desc' },
  });

  if (!otpRecord || otpRecord.expiresAt < new Date()) {
    return res.status(400).json({ error: 'Verification code expired. Please request a new one.' });
  }

  const otpValid = await bcrypt.compare(data.otp, otpRecord.otpHash);
  if (!otpValid) {
    return res.status(400).json({ error: 'Invalid verification code' });
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  const isPaidPlan = data.selectedPlan && data.selectedPlan !== 'trial';

  try {
    const { library, user } = await prisma.$transaction(async (tx) => {
      await tx.emailOtp.deleteMany({ where: { email } });
      const lib = await tx.library.create({
        data: {
          name: data.libraryName,
          code: data.libraryCode,
          city: data.city || null,
          plan: isPaidPlan ? 'pending_payment' : 'trial',
          trialEndsAt: isPaidPlan ? null : new Date(Date.now() + 14 * 86400000),
          isActive: !isPaidPlan,
        },
        select: { id: true, name: true, code: true, plan: true, trialEndsAt: true },
      });

      await tx.circulationRule.createMany({
        data: [
          { libraryId: lib.id, role: 'student', maxBooks: 3, loanDays: 14, finePerDay: 5 },
          { libraryId: lib.id, role: 'faculty', maxBooks: 10, loanDays: 60, finePerDay: 0 },
          { libraryId: lib.id, role: 'librarian', maxBooks: 10, loanDays: 30, finePerDay: 0 },
          { libraryId: lib.id, role: 'admin', maxBooks: 10, loanDays: 30, finePerDay: 0 },
        ],
      });

      const createdUser = await tx.user.create({
        data: {
          libraryId: lib.id,
          memberCode: 'ADMIN001',
          name: data.adminName,
          email,
          passwordHash,
          role: 'admin',
          department: 'Administration',
        },
        select: {
          id: true,
          libraryId: true,
          memberCode: true,
          name: true,
          email: true,
          role: true,
          department: true,
        },
      });

      return { library: lib, user: createdUser };
    });

    const token = jwt.sign(
      { id: user.id, libraryId: user.libraryId, memberCode: user.memberCode, role: user.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    res.status(201).json({
      token,
      user: { ...user, library },
      requiresPayment: isPaidPlan,
      selectedPlan: data.selectedPlan,
    });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Library code or email already exists' });
    }
    res.status(500).json({ error: 'Failed to register library' });
  }
});

export default router;
