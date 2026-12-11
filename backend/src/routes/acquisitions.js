import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

const vendorSchema = z.object({
  name: z.string().trim().min(2),
  phone: z.string().trim().optional(),
  email: z.string().trim().email().optional().or(z.literal('')),
  gstin: z.string().trim().optional(),
  discountPct: z.coerce.number().int().min(0).max(90).default(0),
});

const orderSchema = z.object({
  vendorId: z.coerce.number().int().positive(),
  billNo: z.string().trim().optional(),
  department: z.string().trim().optional(),
  itemsCount: z.coerce.number().int().min(1).default(1),
  gstAmount: z.coerce.number().int().min(0).default(0),
  totalAmount: z.coerce.number().int().min(1),
});

const serialSchema = z.object({
  title: z.string().trim().min(2),
  frequency: z.enum(['daily', 'weekly', 'monthly']).default('monthly'),
  publisher: z.string().trim().optional(),
});

function requireLibrary(req, res) {
  if (!req.user.libraryId) {
    res.status(403).json({ error: 'Library context required' });
    return false;
  }
  return true;
}

// --- VENDORS ---
router.get('/vendors', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;
  const vendors = await prisma.vendor.findMany({
    where: { libraryId: req.user.libraryId },
    orderBy: { id: 'desc' },
    include: { _count: { select: { orders: true } } },
  });
  res.json({ vendors });
});

router.post('/vendors', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;
  const parsed = vendorSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid vendor details', details: parsed.error.issues });
  }

  const vendor = await prisma.vendor.create({
    data: {
      ...parsed.data,
      email: parsed.data.email || null,
      libraryId: req.user.libraryId,
    },
  });
  res.status(201).json({ vendor });
});

// --- PURCHASE ORDERS / BILLS ---
router.get('/orders', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;
  const orders = await prisma.purchaseOrder.findMany({
    where: { libraryId: req.user.libraryId },
    orderBy: { id: 'desc' },
    include: { vendor: { select: { name: true } } },
  });
  res.json({ orders });
});

router.post('/orders', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid purchase order', details: parsed.error.issues });
  }

  const vendor = await prisma.vendor.findFirst({
    where: { id: parsed.data.vendorId, libraryId: req.user.libraryId },
  });
  if (!vendor) return res.status(404).json({ error: 'Vendor not found' });

  const order = await prisma.purchaseOrder.create({
    data: { ...parsed.data, libraryId: req.user.libraryId },
    include: { vendor: { select: { name: true } } },
  });
  res.status(201).json({ order });
});

router.patch('/orders/:id/receive', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;
  const id = Number(req.params.id);
  const existing = await prisma.purchaseOrder.findFirst({
    where: { id, libraryId: req.user.libraryId },
  });
  if (!existing) return res.status(404).json({ error: 'Order not found' });

  const order = await prisma.purchaseOrder.update({
    where: { id },
    data: { status: 'received' },
  });
  res.json({ order });
});

// --- SERIALS / MAGAZINES & NEWSPAPERS ---
router.get('/serials', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;
  const serials = await prisma.serial.findMany({
    where: { libraryId: req.user.libraryId },
    orderBy: { id: 'desc' },
  });
  res.json({ serials });
});

router.post('/serials', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;
  const parsed = serialSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid serial details', details: parsed.error.issues });
  }

  const serial = await prisma.serial.create({
    data: { ...parsed.data, libraryId: req.user.libraryId },
  });
  res.status(201).json({ serial });
});

router.post('/serials/:id/checkin', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;
  const id = Number(req.params.id);
  const existing = await prisma.serial.findFirst({
    where: { id, libraryId: req.user.libraryId },
  });
  if (!existing) return res.status(404).json({ error: 'Serial not found' });

  const serial = await prisma.serial.update({
    where: { id },
    data: { lastReceivedAt: new Date() },
  });
  res.json({ serial });
});

export default router;
