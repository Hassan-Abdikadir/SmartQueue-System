import { Router } from 'express';
import { z } from 'zod';
import { CounterStatus, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError, asyncHandler } from '../../utils/errors';
import {
  assertOrganizationAccess,
  authenticate,
  requireRoles,
} from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { broadcastBranchQueue, getBranchLiveSnapshot } from './queues.service';

const router = Router();

const createCounterSchema = z.object({
  body: z.object({
    branchId: z.string().uuid(),
    name: z.string().min(2).max(60),
    number: z.number().int().min(1),
  }),
});

const updateCounterSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(60).optional(),
    status: z.nativeEnum(CounterStatus).optional(),
    currentEmployeeId: z.string().uuid().nullable().optional(),
  }),
});

router.get(
  '/live/:branchId',
  asyncHandler(async (req, res) => {
    const snapshot = await getBranchLiveSnapshot(req.params.branchId);
    if (!snapshot.branch) {
      throw new AppError('Branch not found', 404, 'NOT_FOUND');
    }
    res.json({ success: true, data: snapshot });
  })
);

router.get(
  '/counters',
  asyncHandler(async (req, res) => {
    const branchId = req.query.branchId as string | undefined;
    const counters = await prisma.queueCounter.findMany({
      where: branchId ? { branchId } : undefined,
      include: {
        branch: { select: { id: true, name: true } },
        currentEmployee: {
          include: { user: { select: { id: true, fullName: true } } },
        },
      },
      orderBy: { number: 'asc' },
    });
    res.json({ success: true, data: counters });
  })
);

router.post(
  '/counters',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate(createCounterSchema),
  asyncHandler(async (req, res) => {
    const branch = await prisma.branch.findUnique({ where: { id: req.body.branchId } });
    if (!branch) throw new AppError('Branch not found', 404, 'NOT_FOUND');

    assertOrganizationAccess(req.user, branch.organizationId);

    const counter = await prisma.queueCounter.create({
      data: {
        branchId: req.body.branchId,
        name: req.body.name,
        number: req.body.number,
        status: CounterStatus.OFFLINE,
      },
    });

    await broadcastBranchQueue(branch.id);
    res.status(201).json({ success: true, data: counter });
  })
);

router.patch(
  '/counters/:id',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.STAFF),
  validate(updateCounterSchema),
  asyncHandler(async (req, res) => {
    const counter = await prisma.queueCounter.findUnique({
      where: { id: req.params.id },
      include: { branch: true },
    });
    if (!counter) throw new AppError('Counter not found', 404, 'NOT_FOUND');

    assertOrganizationAccess(req.user, counter.branch.organizationId);

    const updated = await prisma.queueCounter.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.name !== undefined ? { name: req.body.name } : {}),
        ...(req.body.status !== undefined ? { status: req.body.status } : {}),
        ...(req.body.currentEmployeeId !== undefined
          ? { currentEmployeeId: req.body.currentEmployeeId }
          : {}),
      },
      include: {
        currentEmployee: {
          include: { user: { select: { id: true, fullName: true } } },
        },
      },
    });

    await broadcastBranchQueue(counter.branchId);
    res.json({ success: true, data: updated });
  })
);

export default router;
