import { Router } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError, asyncHandler } from '../../utils/errors';
import {
  assertOrganizationAccess,
  authenticate,
  optionalAuthenticate,
  requireRoles,
} from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { recordAuditLog } from '../../utils/audit';

const router = Router();

const createBranchSchema = z.object({
  body: z.object({
    organizationId: z.string().uuid().optional(),
    name: z.string().min(2).max(120),
    code: z.string().min(2).max(20),
    address: z.string().max(200).optional(),
    phone: z.string().max(30).optional(),
    openTime: z.string().default('08:00'),
    closeTime: z.string().default('17:00'),
  }),
});

router.get(
  '/',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const organizationId =
      (req.query.organizationId as string) ||
      (req.user?.role !== UserRole.SUPER_ADMIN ? req.user?.organizationId ?? undefined : undefined);

    const branches = await prisma.branch.findMany({
      where: {
        ...(organizationId ? { organizationId } : {}),
        ...(req.user?.role === UserRole.SUPER_ADMIN || req.user?.role === UserRole.ORG_ADMIN
          ? {}
          : { isActive: true }),
      },
      include: {
        organization: { select: { id: true, name: true, slug: true } },
        _count: { select: { departments: true, counters: true, employees: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    res.json({ success: true, data: branches });
  })
);

router.post(
  '/',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate(createBranchSchema),
  asyncHandler(async (req, res) => {
    const orgId =
      req.user!.role === UserRole.SUPER_ADMIN
        ? req.body.organizationId
        : req.user!.organizationId;

    if (!orgId) {
      throw new AppError('Organization ID is required', 400, 'MISSING_ORGANIZATION');
    }

    assertOrganizationAccess(req.user, orgId);

    const branch = await prisma.branch.create({
      data: {
        organizationId: orgId,
        name: req.body.name,
        code: req.body.code.toUpperCase(),
        address: req.body.address,
        phone: req.body.phone,
        openTime: req.body.openTime,
        closeTime: req.body.closeTime,
      },
    });

    await recordAuditLog({
      organizationId: orgId,
      userId: req.user!.userId,
      action: 'BRANCH_CREATED',
      entityType: 'Branch',
      entityId: branch.id,
      details: { name: branch.name, code: branch.code },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: branch });
  })
);

router.patch(
  '/:id',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  asyncHandler(async (req, res) => {
    const existing = await prisma.branch.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new AppError('Branch not found', 404, 'NOT_FOUND');

    assertOrganizationAccess(req.user, existing.organizationId);

    const updated = await prisma.branch.update({
      where: { id: req.params.id },
      data: {
        name: req.body.name,
        address: req.body.address,
        phone: req.body.phone,
        openTime: req.body.openTime,
        closeTime: req.body.closeTime,
        isActive: req.body.isActive,
      },
    });

    res.json({ success: true, data: updated });
  })
);

export default router;
