import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { asyncHandler } from '../../utils/errors';
import { authenticate, requireRoles } from '../../middleware/auth.middleware';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  asyncHandler(async (req, res) => {
    const orgId =
      req.user!.role === UserRole.SUPER_ADMIN
        ? (req.query.organizationId as string | undefined)
        : req.user!.organizationId ?? undefined;

    const logs = await prisma.auditLog.findMany({
      where: orgId ? { organizationId: orgId } : undefined,
      include: {
        user: { select: { id: true, fullName: true, email: true, role: true } },
        organization: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    res.json({ success: true, data: logs });
  })
);

export default router;
