import { Router } from 'express';
import { z } from 'zod';
import {
  AppointmentStatus,
  NotificationChannel,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError, asyncHandler } from '../../utils/errors';
import { authenticate, requireRoles } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import {
  formatTicketNumber,
  generateBookingCode,
  getTodayUtcDate,
  PRIORITY_WEIGHTS,
} from '../../utils/ticket';
import { broadcastBranchQueue } from '../queues/queues.service';
import { emitUserNotification } from '../../sockets/socket';

const router = Router();

const createAppointmentSchema = z.object({
  body: z.object({
    branchId: z.string().uuid(),
    serviceId: z.string().uuid(),
    appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startTime: z.string().regex(/^\d{2}:\d{2}$/),
    endTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
    customerName: z.string().min(2).optional(),
    customerPhone: z.string().optional(),
    notes: z.string().max(300).optional(),
  }),
});

/**
 * GET /api/v1/appointments/slots — Generate available 30-min time slots for a branch/service/date
 */
router.get(
  '/slots',
  asyncHandler(async (req, res) => {
    const branchId = req.query.branchId as string;
    const serviceId = req.query.serviceId as string;
    const dateStr = req.query.date as string;

    if (!branchId || !serviceId || !dateStr) {
      throw new AppError('branchId, serviceId and date are required', 400, 'MISSING_PARAMS');
    }

    const branch = await prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch) throw new AppError('Branch not found', 404, 'NOT_FOUND');

    const dateObj = new Date(`${dateStr}T00:00:00.000Z`);
    const booked = await prisma.appointment.findMany({
      where: {
        branchId,
        serviceId,
        appointmentDate: dateObj,
        status: { notIn: [AppointmentStatus.CANCELLED] },
      },
      select: { startTime: true },
    });

    const bookedCountMap = new Map<string, number>();
    for (const b of booked) {
      bookedCountMap.set(b.startTime, (bookedCountMap.get(b.startTime) ?? 0) + 1);
    }

    const [openH] = branch.openTime.split(':').map(Number);
    const [closeH] = branch.closeTime.split(':').map(Number);
    const slots: Array<{ startTime: string; endTime: string; available: boolean }> = [];

    for (let h = openH; h < closeH; h++) {
      for (const m of [0, 30]) {
        const startTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        const endMinutes = h * 60 + m + 30;
        const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(
          endMinutes % 60
        ).padStart(2, '0')}`;
        const taken = bookedCountMap.get(startTime) ?? 0;
        slots.push({ startTime, endTime, available: taken < 3 });
      }
    }

    res.json({ success: true, data: slots });
  })
);

/**
 * GET /api/v1/appointments — Scoped list of appointments
 */
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const branchId = req.query.branchId as string | undefined;
    const dateStr = req.query.date as string | undefined;

    let customerId: string | undefined;
    if (req.user!.role === UserRole.CUSTOMER) {
      const c = await prisma.customer.findUnique({ where: { userId: req.user!.userId } });
      customerId = c?.id;
    }

    const appointments = await prisma.appointment.findMany({
      where: {
        ...(branchId ? { branchId } : {}),
        ...(customerId ? { customerId } : {}),
        ...(dateStr ? { appointmentDate: new Date(`${dateStr}T00:00:00.000Z`) } : {}),
      },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            organization: { select: { id: true, name: true } },
          },
        },
        service: { select: { id: true, name: true, prefix: true, avgServiceMinutes: true } },
        customer: { select: { id: true, fullName: true, phone: true, email: true } },
        ticket: { select: { id: true, ticketNumber: true, status: true } },
      },
      orderBy: [{ appointmentDate: 'desc' }, { startTime: 'asc' }],
      take: 100,
    });

    res.json({ success: true, data: appointments });
  })
);

/**
 * POST /api/v1/appointments — Book a new appointment
 */
router.post(
  '/',
  authenticate,
  validate(createAppointmentSchema),
  asyncHandler(async (req, res) => {
    const {
      branchId,
      serviceId,
      appointmentDate,
      startTime,
      endTime,
      customerName,
      customerPhone,
      notes,
    } = req.body;

    let customer = await prisma.customer.findUnique({
      where: { userId: req.user!.userId },
    });

    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          userId: req.user!.role === UserRole.CUSTOMER ? req.user!.userId : null,
          fullName: customerName || req.user!.email,
          phone: customerPhone,
          email: req.user!.role === UserRole.CUSTOMER ? req.user!.email : null,
        },
      });
    }

    const [h, m] = startTime.split(':').map(Number);
    const defaultEndMin = h * 60 + m + 30;
    const computedEndTime =
      endTime ||
      `${String(Math.floor(defaultEndMin / 60)).padStart(2, '0')}:${String(
        defaultEndMin % 60
      ).padStart(2, '0')}`;

    const appointment = await prisma.appointment.create({
      data: {
        branchId,
        serviceId,
        customerId: customer.id,
        bookingCode: generateBookingCode(),
        appointmentDate: new Date(`${appointmentDate}T00:00:00.000Z`),
        startTime,
        endTime: computedEndTime,
        status: AppointmentStatus.CONFIRMED,
        notes,
      },
      include: {
        branch: { select: { id: true, name: true } },
        service: { select: { id: true, name: true, prefix: true } },
        customer: { select: { id: true, fullName: true, phone: true } },
      },
    });

    if (req.user!.role === UserRole.CUSTOMER) {
      const notif = await prisma.notification.create({
        data: {
          userId: req.user!.userId,
          title: `Appointment Confirmed (${appointment.bookingCode})`,
          message: `${appointment.service.name} at ${appointment.branch.name} on ${appointmentDate} at ${startTime}.`,
          channel: NotificationChannel.IN_APP,
          metadata: { appointmentId: appointment.id, bookingCode: appointment.bookingCode },
        },
      });
      emitUserNotification(req.user!.userId, notif);
    }

    res.status(201).json({ success: true, data: appointment });
  })
);

/**
 * POST /api/v1/appointments/:id/check-in — Check in appointment & issue priority queue ticket
 */
router.post(
  '/:id/check-in',
  authenticate,
  requireRoles(
    UserRole.SUPER_ADMIN,
    UserRole.ORG_ADMIN,
    UserRole.RECEPTIONIST,
    UserRole.STAFF,
    UserRole.CUSTOMER
  ),
  asyncHandler(async (req, res) => {
    const appointment = await prisma.appointment.findUnique({
      where: { id: req.params.id },
      include: { service: true, customer: true, ticket: true },
    });

    if (!appointment) throw new AppError('Appointment not found', 404, 'NOT_FOUND');
    if (appointment.ticket) {
      res.json({ success: true, data: { appointment, ticket: appointment.ticket } });
      return;
    }

    const today = getTodayUtcDate();

    const result = await prisma.$transaction(async (tx) => {
      const session = await tx.queueSession.upsert({
        where: {
          branchId_serviceId_sessionDate: {
            branchId: appointment.branchId,
            serviceId: appointment.serviceId,
            sessionDate: today,
          },
        },
        update: { lastTicketSeq: { increment: 1 } },
        create: {
          branchId: appointment.branchId,
          serviceId: appointment.serviceId,
          sessionDate: today,
          lastTicketSeq: 1,
          isOpen: true,
        },
      });

      const ticket = await tx.queueTicket.create({
        data: {
          queueSessionId: session.id,
          serviceId: appointment.serviceId,
          customerId: appointment.customerId,
          appointmentId: appointment.id,
          ticketNumber: formatTicketNumber(appointment.service.prefix, session.lastTicketSeq),
          sequenceNum: session.lastTicketSeq,
          customerName: appointment.customer.fullName,
          customerPhone: appointment.customer.phone,
          status: TicketStatus.WAITING,
          priority: TicketPriority.APPOINTMENT,
          priorityWeight: PRIORITY_WEIGHTS.APPOINTMENT,
          notes: `Appointment Check-In (${appointment.bookingCode})`,
        },
        include: { service: true },
      });

      const updatedAppointment = await tx.appointment.update({
        where: { id: appointment.id },
        data: {
          status: AppointmentStatus.CHECKED_IN,
          checkedInAt: new Date(),
        },
      });

      return { appointment: updatedAppointment, ticket };
    });

    await broadcastBranchQueue(appointment.branchId);
    res.json({ success: true, data: result });
  })
);

/**
 * PATCH /api/v1/appointments/:id/cancel
 */
router.patch(
  '/:id/cancel',
  authenticate,
  asyncHandler(async (req, res) => {
    const updated = await prisma.appointment.update({
      where: { id: req.params.id },
      data: { status: AppointmentStatus.CANCELLED },
    });
    res.json({ success: true, data: updated });
  })
);

export default router;
