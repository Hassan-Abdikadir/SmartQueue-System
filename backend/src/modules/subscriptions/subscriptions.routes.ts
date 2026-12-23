import { Router } from 'express';
import { z } from 'zod';
import { SubscriptionTier, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { asyncHandler } from '../../utils/errors';
import { authenticate, requireRoles } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';

const router = Router();

const upsertPlanSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    tier: z.nativeEnum(SubscriptionTier),
    monthlyPrice: z.number().min(0),
    yearlyPrice: z.number().min(0),
    maxBranches: z.number().int().min(1),
    maxStaff: z.number().int().min(1),
    maxServices: z.number().int().min(1),
    features: z.array(z.string()).default([]),
  }),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const plans = await prisma.subscription.findMany({
      orderBy: { monthlyPrice: 'asc' },
      include: { _count: { select: { organizations: true } } },
    });
    res.json({ success: true, data: plans });
  })
);

router.post(
  '/',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN),
  validate(upsertPlanSchema),
  asyncHandler(async (req, res) => {
    const data = req.body;
    const plan = await prisma.subscription.upsert({
      where: { tier: data.tier },
      update: data,
      create: data,
    });
    res.status(201).json({ success: true, data: plan });
  })
);

export default router;
