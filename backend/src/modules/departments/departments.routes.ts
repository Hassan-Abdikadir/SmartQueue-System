import { Router } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError, asyncHandler } from '../../utils/errors';
import {
  assertOrganizationAccess,
  authenticate,
  requireRoles,
} from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';

const router = Router();

const createDeptSchema = z.object({
  body: z.object({
    branchId: z.string().uuid(),
    name: z.string().min(2).max(120),
    description: z.string().max(300).optional(),
  }),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const branchId = req.query.branchId as string | undefined;
    const departments = await prisma.department.findMany({
      where: branchId ? { branchId } : undefined,
      include: {
        branch: { select: { id: true, name: true, organizationId: true } },
        services: { where: { isActive: true } },
        _count: { select: { services: true, employees: true } },
      },
      orderBy: { name: 'asc' },
    });
    res.json({ success: true, data: departments });
  })
);

router.post(
  '/',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate(createDeptSchema),
  asyncHandler(async (req, res) => {
    const branch = await prisma.branch.findUnique({ where: { id: req.body.branchId } });
    if (!branch) throw new AppError('Branch not found', 404, 'NOT_FOUND');

    assertOrganizationAccess(req.user, branch.organizationId);

    const department = await prisma.department.create({
      data: {
        branchId: req.body.branchId,
        name: req.body.name,
        description: req.body.description,
      },
    });

    res.status(201).json({ success: true, data: department });
  })
);

router.patch(
  '/:id',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  asyncHandler(async (req, res) => {
    const existing = await prisma.department.findUnique({
      where: { id: req.params.id },
      include: { branch: true },
    });
    if (!existing) throw new AppError('Department not found', 404, 'NOT_FOUND');

    assertOrganizationAccess(req.user, existing.branch.organizationId);

    const updated = await prisma.department.update({
      where: { id: req.params.id },
      data: {
        name: req.body.name,
        description: req.body.description,
        isActive: req.body.isActive,
      },
    });

    res.json({ success: true, data: updated });
  })
);

export default router;
