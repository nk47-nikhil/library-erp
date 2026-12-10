import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { getPresignedUploadUrl, getPresignedDownloadUrl } from '../services/r2.js';

const router = Router();

const uploadSchema = z.object({
  folder: z.enum(['covers', 'photos', 'resources']),
  filename: z.string().min(1),
  contentType: z.string().min(1),
});

// POST /api/storage/upload-url
router.post('/upload-url', authenticate, authorize('admin', 'librarian', 'faculty'), async (req, res) => {
  const parsed = uploadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  }

  const { folder, filename, contentType } = parsed.data;
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = `${folder}/${Date.now()}-${safeName}`;

  const uploadUrl = await getPresignedUploadUrl({ key, contentType });
  res.json({ uploadUrl, key });
});

// GET /api/storage/download-url?key=...
router.get('/download-url', authenticate, async (req, res) => {
  const key = typeof req.query.key === 'string' ? req.query.key.trim() : '';
  if (!key) {
    return res.status(400).json({ error: 'key query parameter is required' });
  }

  const downloadUrl = await getPresignedDownloadUrl({ key });
  res.json({ downloadUrl });
});

export default router;