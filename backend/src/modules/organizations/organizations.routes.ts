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

const createOrgSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(120),
    slug: z
      .string()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9-]+$/),
    industry: z.string().min(2).max(80),
    email: z.string().email().optional(),
    phone: z.string().max(30).optional(),
    address: z.string().max(200).optional(),
    primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    subscriptionId: z.string().uuid(),
  }),
});

const updateOrgSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(120).optional(),
    industry: z.string().min(2).max(80).optional(),
    email: z.string().email().optional(),
    phone: z.string().max(30).optional(),
    address: z.string().max(200).optional(),
    primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    isActive: z.boolean().optional(),
    subscriptionId: z.string().uuid().optional(),
  }),
});

router.get(
  '/',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const isSuperAdmin = req.user?.role === UserRole.SUPER_ADMIN;
    const organizations = await prisma.organization.findMany({
      where: isSuperAdmin ? undefined : { isActive: true },
      include: {
        subscription: { select: { id: true, name: true, tier: true } },
        branches: {
          where: { isActive: true },
          select: { id: true, name: true, code: true, address: true },
        },
        _count: { select: { branches: true, users: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: organizations });
  })
);

router.get(
  '/:id',
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const org = await prisma.organization.findUnique({
      where: { id: req.params.id },
      include: {
        subscription: true,
        branches: {
          include: {
            departments: { include: { services: true } },
            counters: true,
          },
        },
      },
    });
    if (!org) throw new AppError('Organization not found', 404, 'NOT_FOUND');
    res.json({ success: true, data: org });
  })
);

router.post(
  '/',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN),
  validate(createOrgSchema),
  asyncHandler(async (req, res) => {
    const org = await prisma.organization.create({
      data: req.body,
      include: { subscription: true },
    });

    await recordAuditLog({
      organizationId: org.id,
      userId: req.user!.userId,
      action: 'ORGANIZATION_CREATED',
      entityType: 'Organization',
      entityId: org.id,
      details: { name: org.name, industry: org.industry },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: org });
  })
);

router.patch(
  '/:id',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate(updateOrgSchema),
  asyncHandler(async (req, res) => {
    assertOrganizationAccess(req.user, req.params.id);

    const updateData = { ...req.body };
    if (req.user!.role !== UserRole.SUPER_ADMIN) {
      delete updateData.subscriptionId;
      delete updateData.isActive;
    }

    const org = await prisma.organization.update({
      where: { id: req.params.id },
      data: updateData,
      include: { subscription: true },
    });

    await recordAuditLog({
      organizationId: org.id,
      userId: req.user!.userId,
      action: 'ORGANIZATION_UPDATED',
      entityType: 'Organization',
      entityId: org.id,
      ipAddress: req.ip,
    });

    res.json({ success: true, data: org });
  })
);

export default router;
