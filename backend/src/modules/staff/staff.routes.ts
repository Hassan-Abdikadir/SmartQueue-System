import { Router } from 'express';
import bcrypt from 'bcryptjs';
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
import { recordAuditLog } from '../../utils/audit';

const router = Router();

const createStaffSchema = z.object({
  body: z.object({
    fullName: z.string().min(2).max(120),
    email: z.string().email(),
    password: z.string().min(6).max(100),
    phone: z.string().max(30).optional(),
    role: z.enum([UserRole.STAFF, UserRole.RECEPTIONIST, UserRole.ORG_ADMIN]).default(UserRole.STAFF),
    branchId: z.string().uuid(),
    departmentId: z.string().uuid().optional(),
    jobTitle: z.string().max(100).optional(),
  }),
});

router.get(
  '/',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.RECEPTIONIST),
  asyncHandler(async (req, res) => {
    const branchId = req.query.branchId as string | undefined;
    const orgId =
      req.user!.role === UserRole.SUPER_ADMIN
        ? (req.query.organizationId as string | undefined)
        : req.user!.organizationId ?? undefined;

    const employees = await prisma.employee.findMany({
      where: {
        ...(branchId ? { branchId } : {}),
        ...(orgId ? { branch: { organizationId: orgId } } : {}),
      },
      include: {
        user: { select: { id: true, fullName: true, email: true, phone: true, role: true, isActive: true } },
        branch: { select: { id: true, name: true } },
        department: { select: { id: true, name: true } },
        counters: { select: { id: true, name: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: employees });
  })
);

router.post(
  '/',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate(createStaffSchema),
  asyncHandler(async (req, res) => {
    const { fullName, email, password, phone, role, branchId, departmentId, jobTitle } = req.body;

    const branch = await prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch) throw new AppError('Branch not found', 404, 'NOT_FOUND');

    assertOrganizationAccess(req.user, branch.organizationId);

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');

    const passwordHash = await bcrypt.hash(password, 10);

    const created = await prisma.user.create({
      data: {
        organizationId: branch.organizationId,
        fullName,
        email: normalizedEmail,
        passwordHash,
        phone,
        role,
        employee: {
          create: {
            branchId,
            departmentId: departmentId ?? null,
            jobTitle,
          },
        },
      },
      include: {
        employee: {
          include: {
            branch: { select: { id: true, name: true } },
            department: { select: { id: true, name: true } },
          },
        },
      },
    });

    await recordAuditLog({
      organizationId: branch.organizationId,
      userId: req.user!.userId,
      action: 'STAFF_CREATED',
      entityType: 'Employee',
      entityId: created.employee?.id,
      details: { email: created.email, role: created.role },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      data: {
        id: created.employee?.id,
        user: {
          id: created.id,
          fullName: created.fullName,
          email: created.email,
          role: created.role,
        },
        branch: created.employee?.branch,
        department: created.employee?.department,
      },
    });
  })
);

export default router;
