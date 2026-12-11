import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../db/database.js';

export async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication token required' });
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, env.jwtSecret);

    if (payload.libraryId) {
      const lib = await prisma.library.findUnique({
        where: { id: payload.libraryId },
        select: { isActive: true, plan: true, trialEndsAt: true },
      });

      const isBillingRoute = req.originalUrl.startsWith('/api/billing');
      if (lib && lib.plan === 'pending_payment' && isBillingRoute) {
        req.user = payload;
        return next();
      }

      if (!lib || !lib.isActive) {
        return res.status(403).json({ error: 'Library account is suspended or pending payment.' });
      }

      if (lib.plan === 'trial' && lib.trialEndsAt && new Date(lib.trialEndsAt) < new Date()) {
        return res.status(403).json({ error: 'Free trial expired. Please upgrade to a paid plan.' });
      }
    }

    req.user = payload; // { id, libraryId, memberCode, role }
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission for this action' });
    }
    next();
  };
}
