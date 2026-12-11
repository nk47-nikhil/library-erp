import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db/database.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { getPresignedDownloadUrl } from '../services/r2.js';

const router = Router();

const resourceSchema = z.object({
  title: z.string().trim().min(2),
  type: z.enum(['ebook', 'question_paper', 'notes']),
  department: z.string().trim().optional(),
  semester: z.string().trim().optional(),
  r2Key: z.string().trim().min(1),
});

function requireLibrary(req, res) {
  if (!req.user.libraryId) {
    res.status(403).json({ error: 'Library context required' });
    return false;
  }
  return true;
}

// GET /api/resources — List & filter digital resources in this library
router.get('/', authenticate, async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';

  const resources = await prisma.digitalResource.findMany({
    where: {
      libraryId: req.user.libraryId,
      ...(type ? { type } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { department: { contains: q } },
              { semester: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { id: 'desc' },
    include: {
      uploader: { select: { name: true, role: true } },
    },
  });

  res.json({ resources });
});

// POST /api/resources — Save resource metadata after R2 upload
router.post(
  '/',
  authenticate,
  authorize('admin', 'librarian', 'faculty'),
  async (req, res) => {
    if (!requireLibrary(req, res)) return;

    const parsed = resourceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
    }

    const resource = await prisma.digitalResource.create({
      data: {
        ...parsed.data,
        libraryId: req.user.libraryId,
        uploadedBy: req.user.id,
      },
    });

    res.status(201).json({ resource });
  }
);

// GET /api/resources/:id/view — Get pre-signed R2 URL to view/download PDF
router.get('/:id/view', authenticate, async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid resource ID' });

  const resource = await prisma.digitalResource.findFirst({
    where: { id, libraryId: req.user.libraryId },
  });
  if (!resource) return res.status(404).json({ error: 'Resource not found' });

  const downloadUrl = await getPresignedDownloadUrl({ key: resource.r2Key });
  res.json({ downloadUrl });
});

// DELETE /api/resources/:id
router.delete('/:id', authenticate, authorize('admin', 'librarian'), async (req, res) => {
  if (!requireLibrary(req, res)) return;

  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid resource ID' });

  const existing = await prisma.digitalResource.findFirst({
    where: { id, libraryId: req.user.libraryId },
  });
  if (!existing) return res.status(404).json({ error: 'Resource not found' });

  await prisma.digitalResource.delete({ where: { id } });
  res.json({ ok: true });
});

export default router;
