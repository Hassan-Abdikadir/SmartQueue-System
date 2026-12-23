import { Router } from 'express';
import { z } from 'zod';
import { NotificationChannel, TicketPriority, TicketStatus, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError, asyncHandler } from '../../utils/errors';
import {
  authenticate,
  optionalAuthenticate,
  requireRoles,
} from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import {
  calculateEstimatedWaitMinutes,
  formatTicketNumber,
  getTodayUtcDate,
  PRIORITY_WEIGHTS,
} from '../../utils/ticket';
import { broadcastBranchQueue } from '../queues/queues.service';
import {
  emitTicketCalled,
  emitTicketRecalled,
  emitTicketStatusChanged,
  emitUserNotification,
} from '../../sockets/socket';
import { recordAuditLog } from '../../utils/audit';

const router = Router();

const issueTicketSchema = z.object({
  body: z.object({
    branchId: z.string().uuid(),
    serviceId: z.string().uuid(),
    customerName: z.string().min(2).max(120).optional(),
    customerPhone: z.string().max(30).optional(),
    priority: z.nativeEnum(TicketPriority).default(TicketPriority.NORMAL),
    notes: z.string().max(300).optional(),
  }),
});

const callNextSchema = z.object({
  body: z.object({
    branchId: z.string().uuid(),
    counterId: z.string().uuid(),
    serviceId: z.string().uuid().optional(),
  }),
});

const transferTicketSchema = z.object({
  body: z.object({
    targetServiceId: z.string().uuid(),
    notes: z.string().max(300).optional(),
  }),
});

/**
 * POST /api/v1/tickets — Issue a digital or walk-in queue ticket (Atomic Transaction)
 */
router.post(
  '/',
  optionalAuthenticate,
  validate(issueTicketSchema),
  asyncHandler(async (req, res) => {
    const { branchId, serviceId, customerName, customerPhone, priority, notes } = req.body;
    const today = getTodayUtcDate();

    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      include: { department: { include: { branch: true } } },
    });

    if (!service || !service.isActive || service.department.branchId !== branchId) {
      throw new AppError('Service not available at this branch', 404, 'SERVICE_NOT_FOUND');
    }

    // Resolve customer record if logged in or walk-in
    let customerId: string | null = null;
    let resolvedName = customerName ?? 'Walk-in Guest';
    let resolvedPhone = customerPhone ?? null;
    let notifyUserId: string | null = null;

    if (req.user?.role === UserRole.CUSTOMER) {
      const customer = await prisma.customer.findUnique({
        where: { userId: req.user.userId },
      });
      if (customer) {
        customerId = customer.id;
        resolvedName = customerName || customer.fullName;
        resolvedPhone = customerPhone || customer.phone;
        notifyUserId = req.user.userId;
      }
    }

    // Atomic sequence increment + ticket creation inside a DB transaction
    const ticket = await prisma.$transaction(async (tx) => {
      const session = await tx.queueSession.upsert({
        where: {
          branchId_serviceId_sessionDate: {
            branchId,
            serviceId,
            sessionDate: today,
          },
        },
        update: {
          lastTicketSeq: { increment: 1 },
        },
        create: {
          branchId,
          serviceId,
          sessionDate: today,
          lastTicketSeq: 1,
          isOpen: true,
        },
      });

      if (session.lastTicketSeq > service.maxDailyTickets) {
        throw new AppError('Daily ticket limit reached for this service', 400, 'LIMIT_REACHED');
      }

      const ticketNumber = formatTicketNumber(service.prefix, session.lastTicketSeq);

      return tx.queueTicket.create({
        data: {
          queueSessionId: session.id,
          serviceId,
          customerId,
          ticketNumber,
          sequenceNum: session.lastTicketSeq,
          customerName: resolvedName,
          customerPhone: resolvedPhone,
          status: TicketStatus.WAITING,
          priority: priority as TicketPriority,
          priorityWeight: PRIORITY_WEIGHTS[priority as TicketPriority] ?? 0,
          notes,
        },
        include: {
          service: { select: { id: true, name: true, prefix: true, avgServiceMinutes: true } },
        },
      });
    });

    const snapshot = await broadcastBranchQueue(branchId);
    const position =
      snapshot.waitingTickets.findIndex((t) => t.id === ticket.id) + 1 || 1;
    const peopleAhead = Math.max(position - 1, 0);
    const estimatedWaitMinutes = calculateEstimatedWaitMinutes(
      peopleAhead,
      snapshot.summary.activeCounters,
      service.avgServiceMinutes
    );

    if (notifyUserId) {
      const notif = await prisma.notification.create({
        data: {
          userId: notifyUserId,
          title: `Ticket ${ticket.ticketNumber} Issued`,
          message: `You are #${position} in queue for ${service.name}. Estimated wait: ~${estimatedWaitMinutes} min.`,
          channel: NotificationChannel.IN_APP,
          metadata: { ticketId: ticket.id, ticketNumber: ticket.ticketNumber },
        },
      });
      emitUserNotification(notifyUserId, notif);
    }

    await recordAuditLog({
      organizationId: service.department.branch.organizationId,
      userId: req.user?.userId,
      action: 'TICKET_ISSUED',
      entityType: 'QueueTicket',
      entityId: ticket.id,
      details: { ticketNumber: ticket.ticketNumber, service: service.name, priority },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      data: {
        ...ticket,
        position,
        peopleAhead,
        estimatedWaitMinutes,
      },
    });
  })
);

/**
 * GET /api/v1/tickets/my — Customer's active & past tickets
 */
router.get(
  '/my',
  authenticate,
  asyncHandler(async (req, res) => {
    const customer = await prisma.customer.findUnique({
      where: { userId: req.user!.userId },
    });

    if (!customer) {
      res.json({ success: true, data: [] });
      return;
    }

    const tickets = await prisma.queueTicket.findMany({
      where: { customerId: customer.id },
      include: {
        service: {
          include: {
            department: {
              include: {
                branch: {
                  include: { organization: { select: { id: true, name: true } } },
                },
              },
            },
          },
        },
        counter: { select: { id: true, name: true, number: true } },
        feedback: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    res.json({ success: true, data: tickets });
  })
);

/**
 * POST /api/v1/tickets/call-next — Staff calls next ticket (Priority + FIFO)
 */
router.post(
  '/call-next',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.STAFF),
  validate(callNextSchema),
  asyncHandler(async (req, res) => {
    const { branchId, counterId, serviceId } = req.body;
    const today = getTodayUtcDate();

    const [counter, employee] = await Promise.all([
      prisma.queueCounter.findUnique({ where: { id: counterId }, include: { branch: true } }),
      prisma.employee.findUnique({ where: { userId: req.user!.userId } }),
    ]);

    if (!counter || counter.branchId !== branchId) {
      throw new AppError('Counter not found in this branch', 404, 'COUNTER_NOT_FOUND');
    }

    const calledTicket = await prisma.$transaction(async (tx) => {
      const nextTicket = await tx.queueTicket.findFirst({
        where: {
          status: TicketStatus.WAITING,
          queueSession: {
            branchId,
            sessionDate: today,
            ...(serviceId ? { serviceId } : {}),
          },
        },
        orderBy: [{ priorityWeight: 'desc' }, { createdAt: 'asc' }],
      });

      if (!nextTicket) {
        throw new AppError('No waiting customers in the queue', 404, 'QUEUE_EMPTY');
      }

      return tx.queueTicket.update({
        where: { id: nextTicket.id },
        data: {
          status: TicketStatus.CALLED,
          counterId: counter.id,
          servedById: employee?.id ?? null,
          calledAt: new Date(),
        },
        include: {
          service: { select: { id: true, name: true, prefix: true } },
          counter: { select: { id: true, name: true, number: true } },
          customer: { select: { id: true, userId: true, fullName: true } },
        },
      });
    });

    const audioText = `Ticket ${calledTicket.ticketNumber}, please proceed to ${counter.name}`;

    emitTicketCalled(branchId, calledTicket.id, {
      ticketId: calledTicket.id,
      ticketNumber: calledTicket.ticketNumber,
      counterName: counter.name,
      serviceName: calledTicket.service.name,
      customerName: calledTicket.customerName,
      audioText,
    });

    if (calledTicket.customer?.userId) {
      const notif = await prisma.notification.create({
        data: {
          userId: calledTicket.customer.userId,
          title: `It's your turn! (${calledTicket.ticketNumber})`,
          message: `Please proceed to ${counter.name} for ${calledTicket.service.name}.`,
          channel: NotificationChannel.IN_APP,
          metadata: { ticketId: calledTicket.id, counterName: counter.name },
        },
      });
      emitUserNotification(calledTicket.customer.userId, notif);
    }

    await broadcastBranchQueue(branchId);

    await recordAuditLog({
      organizationId: counter.branch.organizationId,
      userId: req.user!.userId,
      action: 'TICKET_CALLED',
      entityType: 'QueueTicket',
      entityId: calledTicket.id,
      details: { ticketNumber: calledTicket.ticketNumber, counter: counter.name },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: calledTicket });
  })
);

/**
 * POST /api/v1/tickets/:id/serve — Transition CALLED -> SERVING
 */
router.post(
  '/:id/serve',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.STAFF),
  asyncHandler(async (req, res) => {
    const existing = await prisma.queueTicket.findUnique({
      where: { id: req.params.id },
      include: { queueSession: true },
    });
    if (!existing) throw new AppError('Ticket not found', 404, 'NOT_FOUND');

    const updated = await prisma.queueTicket.update({
      where: { id: existing.id },
      data: {
        status: TicketStatus.SERVING,
        servingStartedAt: new Date(),
      },
      include: { service: true, counter: true },
    });

    emitTicketStatusChanged(updated.id, {
      ticketId: updated.id,
      ticketNumber: updated.ticketNumber,
      status: updated.status,
    });
    await broadcastBranchQueue(existing.queueSession.branchId);

    res.json({ success: true, data: updated });
  })
);

/**
 * POST /api/v1/tickets/:id/recall — Re-announce ticket on Display Screen
 */
router.post(
  '/:id/recall',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.STAFF),
  asyncHandler(async (req, res) => {
    const ticket = await prisma.queueTicket.findUnique({
      where: { id: req.params.id },
      include: {
        queueSession: true,
        service: true,
        counter: true,
      },
    });
    if (!ticket) throw new AppError('Ticket not found', 404, 'NOT_FOUND');

    const updated = await prisma.queueTicket.update({
      where: { id: ticket.id },
      data: {
        status: TicketStatus.CALLED,
        calledAt: new Date(),
      },
      include: { service: true, counter: true },
    });

    const counterName = updated.counter?.name ?? 'Service Counter';
    emitTicketRecalled(ticket.queueSession.branchId, ticket.id, {
      ticketId: ticket.id,
      ticketNumber: ticket.ticketNumber,
      counterName,
      serviceName: ticket.service.name,
      audioText: `Recall: Ticket ${ticket.ticketNumber}, please proceed to ${counterName}`,
    });

    await broadcastBranchQueue(ticket.queueSession.branchId);
    res.json({ success: true, data: updated });
  })
);

/**
 * POST /api/v1/tickets/:id/skip — Mark ticket SKIPPED
 */
router.post(
  '/:id/skip',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.STAFF),
  asyncHandler(async (req, res) => {
    const existing = await prisma.queueTicket.findUnique({
      where: { id: req.params.id },
      include: { queueSession: true },
    });
    if (!existing) throw new AppError('Ticket not found', 404, 'NOT_FOUND');

    const updated = await prisma.queueTicket.update({
      where: { id: existing.id },
      data: { status: TicketStatus.SKIPPED },
    });

    emitTicketStatusChanged(updated.id, {
      ticketId: updated.id,
      ticketNumber: updated.ticketNumber,
      status: updated.status,
    });
    await broadcastBranchQueue(existing.queueSession.branchId);

    res.json({ success: true, data: updated });
  })
);

/**
 * POST /api/v1/tickets/:id/transfer — Transfer ticket to another service in the same branch
 */
router.post(
  '/:id/transfer',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.STAFF),
  validate(transferTicketSchema),
  asyncHandler(async (req, res) => {
    const { targetServiceId, notes } = req.body;
    const today = getTodayUtcDate();

    const existing = await prisma.queueTicket.findUnique({
      where: { id: req.params.id },
      include: { queueSession: true },
    });
    if (!existing) throw new AppError('Ticket not found', 404, 'NOT_FOUND');

    const targetService = await prisma.service.findUnique({
      where: { id: targetServiceId },
      include: { department: true },
    });
    if (!targetService) throw new AppError('Target service not found', 404, 'NOT_FOUND');

    const branchId = targetService.department.branchId;

    const newTicket = await prisma.$transaction(async (tx) => {
      await tx.queueTicket.update({
        where: { id: existing.id },
        data: { status: TicketStatus.TRANSFERRED, completedAt: new Date() },
      });

      const session = await tx.queueSession.upsert({
        where: {
          branchId_serviceId_sessionDate: {
            branchId,
            serviceId: targetServiceId,
            sessionDate: today,
          },
        },
        update: { lastTicketSeq: { increment: 1 } },
        create: {
          branchId,
          serviceId: targetServiceId,
          sessionDate: today,
          lastTicketSeq: 1,
          isOpen: true,
        },
      });

      return tx.queueTicket.create({
        data: {
          queueSessionId: session.id,
          serviceId: targetServiceId,
          customerId: existing.customerId,
          ticketNumber: formatTicketNumber(targetService.prefix, session.lastTicketSeq),
          sequenceNum: session.lastTicketSeq,
          customerName: existing.customerName,
          customerPhone: existing.customerPhone,
          status: TicketStatus.WAITING,
          priority: existing.priority,
          priorityWeight: Math.max(existing.priorityWeight, 25),
          notes: notes ?? `Transferred from ${existing.ticketNumber}`,
        },
        include: { service: true },
      });
    });

    await broadcastBranchQueue(existing.queueSession.branchId);
    if (branchId !== existing.queueSession.branchId) {
      await broadcastBranchQueue(branchId);
    }

    res.json({ success: true, data: newTicket });
  })
);

/**
 * POST /api/v1/tickets/:id/complete — Complete service
 */
router.post(
  '/:id/complete',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.STAFF),
  asyncHandler(async (req, res) => {
    const existing = await prisma.queueTicket.findUnique({
      where: { id: req.params.id },
      include: { queueSession: true, customer: true },
    });
    if (!existing) throw new AppError('Ticket not found', 404, 'NOT_FOUND');

    const updated = await prisma.queueTicket.update({
      where: { id: existing.id },
      data: {
        status: TicketStatus.COMPLETED,
        servingStartedAt: existing.servingStartedAt ?? new Date(),
        completedAt: new Date(),
      },
    });

    if (existing.appointmentId) {
      await prisma.appointment.update({
        where: { id: existing.appointmentId },
        data: { status: 'COMPLETED' },
      });
    }

    emitTicketStatusChanged(updated.id, {
      ticketId: updated.id,
      ticketNumber: updated.ticketNumber,
      status: updated.status,
    });
    await broadcastBranchQueue(existing.queueSession.branchId);

    res.json({ success: true, data: updated });
  })
);

/**
 * POST /api/v1/tickets/:id/cancel — Cancel a waiting ticket
 */
router.post(
  '/:id/cancel',
  authenticate,
  asyncHandler(async (req, res) => {
    const existing = await prisma.queueTicket.findUnique({
      where: { id: req.params.id },
      include: { queueSession: true },
    });
    if (!existing) throw new AppError('Ticket not found', 404, 'NOT_FOUND');

    const updated = await prisma.queueTicket.update({
      where: { id: existing.id },
      data: { status: TicketStatus.CANCELLED },
    });

    emitTicketStatusChanged(updated.id, {
      ticketId: updated.id,
      ticketNumber: updated.ticketNumber,
      status: updated.status,
    });
    await broadcastBranchQueue(existing.queueSession.branchId);

    res.json({ success: true, data: updated });
  })
);

export default router;
