import { Router } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError, asyncHandler } from '../../utils/errors';
import { authenticate, requireRoles } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';

const router = Router();

const createFeedbackSchema = z.object({
  body: z.object({
    ticketId: z.string().uuid(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().max(500).optional(),
  }),
});

router.post(
  '/',
  authenticate,
  validate(createFeedbackSchema),
  asyncHandler(async (req, res) => {
    const { ticketId, rating, comment } = req.body;

    const ticket = await prisma.queueTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new AppError('Ticket not found', 404, 'NOT_FOUND');

    const feedback = await prisma.feedback.upsert({
      where: { ticketId },
      update: { rating, comment },
      create: {
        ticketId,
        customerId: ticket.customerId,
        rating,
        comment,
      },
    });

    res.status(201).json({ success: true, data: feedback });
  })
);

router.get(
  '/',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  asyncHandler(async (req, res) => {
    const orgId =
      req.user!.role === UserRole.SUPER_ADMIN
        ? (req.query.organizationId as string | undefined)
        : req.user!.organizationId ?? undefined;

    const feedbacks = await prisma.feedback.findMany({
      where: orgId
        ? { ticket: { queueSession: { branch: { organizationId: orgId } } } }
        : undefined,
      include: {
        ticket: { select: { ticketNumber: true, service: { select: { name: true } } } },
        customer: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    res.json({ success: true, data: feedbacks });
  })
);

export default router;
