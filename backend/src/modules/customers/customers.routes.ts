import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { asyncHandler } from '../../utils/errors';
import { authenticate, requireRoles } from '../../middleware/auth.middleware';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.RECEPTIONIST, UserRole.STAFF),
  asyncHandler(async (req, res) => {
    const q = (req.query.q as string | undefined)?.trim();

    const customers = await prisma.customer.findMany({
      where: q
        ? {
            OR: [
              { fullName: { contains: q, mode: 'insensitive' } },
              { phone: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
            ],
          }
        : undefined,
      include: {
        _count: { select: { tickets: true, appointments: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({ success: true, data: customers });
  })
);

export default router;
