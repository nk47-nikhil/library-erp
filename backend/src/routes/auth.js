import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { env } from '../config/env.js';
import { authenticate } from '../middleware/auth.js';
import { sendOtpEmail } from '../services/mailer.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const sendOtpSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(2).optional(),
});

const signupStudentSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: z.string().trim().min(8).optional(),
  password: z.string().min(6),
  otp: z.string().trim().length(6),
});

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      libraryId: user.libraryId,
      memberCode: user.memberCode,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function getMainLibrary() {
  let lib = await prisma.library.findUnique({ where: { code: 'main-library' } });
  if (!lib) {
    lib = await prisma.library.findFirst({ orderBy: { id: 'asc' } });
  }
  return lib;
}

function serializeUser(user, library, activeSubscription = null) {
  return {
    id: user.id,
    libraryId: user.libraryId,
    memberCode: user.memberCode,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    seatNo: user.seatNo,
    shift: user.shift,
    library: library
      ? {
          id: library.id,
          name: library.name,
          code: library.code,
          city: library.city,
          phone: library.phone,
          address: library.address,
          timings: library.timings,
          totalSeats: library.totalSeats,
        }
      : null,
    activeSubscription,
  };
}

// GET /api/auth/library-info — Public study library info for landing page
router.get('/library-info', async (_req, res) => {
  const lib = await getMainLibrary();
  const activeCount = await prisma.studentSubscription.count({
    where: { status: 'active', endsAt: { gte: new Date() } },
  });
  res.json({
    library: lib,
    activeMembers: activeCount,
  });
});

// POST /api/auth/login — Email + Password login (Admin or Student)
router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Valid email and password are required' });
  }

  const email = parsed.data.email.toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    include: { library: true },
  });

  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Invalid credentials or inactive account' });
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const activeSubscription = await prisma.studentSubscription.findFirst({
    where: { userId: user.id, status: 'active', endsAt: { gte: new Date() } },
    orderBy: { endsAt: 'desc' },
  });

  const token = signToken(user);
  res.json({
    token,
    user: serializeUser(user, user.library, activeSubscription),
  });
});

// POST /api/auth/send-otp — Send 6-digit OTP to student email
router.post('/send-otp', async (req, res) => {
  const parsed = sendOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
  }

  const otp = String(crypto.randomInt(100000, 999999));
  const otpHash = await bcrypt.hash(otp, 8);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.emailOtp.deleteMany({ where: { email } });
  await prisma.emailOtp.create({ data: { email, otpHash, expiresAt } });

  try {
    const lib = await getMainLibrary();
    await sendOtpEmail({
      to: email,
      otp,
      libraryName: lib?.name || 'LibraFlow Study Hall',
    });
    res.json({ message: 'Verification code sent to your email' });
  } catch (err) {
    console.error('OTP email error:', err.message);
    if (env.nodeEnv !== 'production') {
      return res.json({ message: 'Verification code generated (dev)', devOtp: otp });
    }
    res.status(500).json({ error: 'Could not send verification email. Please try again.' });
  }
});

// POST /api/auth/signup-student — Verify OTP & create student account
router.post('/signup-student', async (req, res) => {
  const parsed = signupStudentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid signup details', details: parsed.error.issues });
  }

  const data = parsed.data;
  const email = data.email.toLowerCase();

  const otpRecord = await prisma.emailOtp.findFirst({
    where: { email },
    orderBy: { createdAt: 'desc' },
  });

  if (!otpRecord || otpRecord.expiresAt < new Date()) {
    return res.status(400).json({ error: 'Verification code expired. Please request a new one.' });
  }

  const otpMatch = await bcrypt.compare(data.otp, otpRecord.otpHash);
  if (!otpMatch) {
    return res.status(400).json({ error: 'Invalid verification code' });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const library = await getMainLibrary();
  const count = await prisma.user.count({ where: { role: 'student' } });
  const memberCode = `STU-${String(count + 101).padStart(3, '0')}`;
  const passwordHash = await bcrypt.hash(data.password, 10);

  const user = await prisma.user.create({
    data: {
      libraryId: library?.id || null,
      memberCode,
      name: data.name,
      email,
      phone: data.phone || null,
      passwordHash,
      role: 'student',
    },
    include: { library: true },
  });

  await prisma.emailOtp.deleteMany({ where: { email } });

  const token = signToken(user);
  res.status(201).json({
    token,
    user: serializeUser(user, user.library, null),
  });
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { library: true },
  });

  if (!user) return res.status(404).json({ error: 'User not found' });

  const activeSubscription = await prisma.studentSubscription.findFirst({
    where: { userId: user.id, status: 'active', endsAt: { gte: new Date() } },
    orderBy: { endsAt: 'desc' },
  });

  res.json({
    user: serializeUser(user, user.library, activeSubscription),
  });
});

export default router;
