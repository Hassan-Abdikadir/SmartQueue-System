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

const createServiceSchema = z.object({
  body: z.object({
    departmentId: z.string().uuid(),
    name: z.string().min(2).max(120),
    description: z.string().max(300).optional(),
    prefix: z.string().min(1).max(3).default('A'),
    avgServiceMinutes: z.number().int().min(1).max(180).default(10),
    maxDailyTickets: z.number().int().min(1).max(5000).default(500),
    allowAppointments: z.boolean().default(true),
    allowWalkIns: z.boolean().default(true),
  }),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const branchId = req.query.branchId as string | undefined;
    const departmentId = req.query.departmentId as string | undefined;

    const services = await prisma.service.findMany({
      where: {
        isActive: true,
        ...(departmentId ? { departmentId } : {}),
        ...(branchId ? { department: { branchId } } : {}),
      },
      include: {
        department: {
          select: {
            id: true,
            name: true,
            branchId: true,
            branch: { select: { id: true, name: true, organizationId: true } },
          },
        },
      },
      orderBy: { prefix: 'asc' },
    });

    res.json({ success: true, data: services });
  })
);

router.post(
  '/',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate(createServiceSchema),
  asyncHandler(async (req, res) => {
    const department = await prisma.department.findUnique({
      where: { id: req.body.departmentId },
      include: { branch: true },
    });
    if (!department) throw new AppError('Department not found', 404, 'NOT_FOUND');

    assertOrganizationAccess(req.user, department.branch.organizationId);

    const service = await prisma.service.create({
      data: {
        ...req.body,
        prefix: req.body.prefix.toUpperCase(),
      },
    });

    res.status(201).json({ success: true, data: service });
  })
);

router.patch(
  '/:id',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  asyncHandler(async (req, res) => {
    const existing = await prisma.service.findUnique({
      where: { id: req.params.id },
      include: { department: { include: { branch: true } } },
    });
    if (!existing) throw new AppError('Service not found', 404, 'NOT_FOUND');

    assertOrganizationAccess(req.user, existing.department.branch.organizationId);

    const updated = await prisma.service.update({
      where: { id: req.params.id },
      data: {
        name: req.body.name,
        description: req.body.description,
        avgServiceMinutes: req.body.avgServiceMinutes,
        maxDailyTickets: req.body.maxDailyTickets,
        allowAppointments: req.body.allowAppointments,
        allowWalkIns: req.body.allowWalkIns,
        isActive: req.body.isActive,
      },
    });

    res.json({ success: true, data: updated });
  })
);

export default router;
