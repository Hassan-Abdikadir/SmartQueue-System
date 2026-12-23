import { Router } from 'express';
import { TicketStatus, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { asyncHandler } from '../../utils/errors';
import { authenticate, requireRoles } from '../../middleware/auth.middleware';

const router = Router();

/**
 * GET /api/v1/analytics/overview — Operational & SaaS KPI analytics
 */
router.get(
  '/overview',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  asyncHandler(async (req, res) => {
    const isSuperAdmin = req.user!.role === UserRole.SUPER_ADMIN;
    const orgId = isSuperAdmin
      ? (req.query.organizationId as string | undefined)
      : req.user!.organizationId ?? undefined;

    const ticketWhere = orgId
      ? { queueSession: { branch: { organizationId: orgId } } }
      : undefined;

    const [tickets, totalCustomers, totalOrganizations, totalBranches, feedbacks] =
      await Promise.all([
        prisma.queueTicket.findMany({
          where: ticketWhere,
          include: {
            service: { include: { department: { select: { name: true } } } },
            servedBy: { include: { user: { select: { fullName: true } } } },
          },
          orderBy: { createdAt: 'desc' },
          take: 1000,
        }),
        prisma.customer.count(),
        isSuperAdmin ? prisma.organization.count() : Promise.resolve(1),
        prisma.branch.count({ where: orgId ? { organizationId: orgId } : undefined }),
        prisma.feedback.findMany({
          where: orgId
            ? { ticket: { queueSession: { branch: { organizationId: orgId } } } }
            : undefined,
          select: { rating: true },
        }),
      ]);

    const totalTickets = tickets.length;
    const completedTickets = tickets.filter((t) => t.status === TicketStatus.COMPLETED);
    const cancelledTickets = tickets.filter(
      (t) => t.status === TicketStatus.CANCELLED || t.status === TicketStatus.NO_SHOW
    );
    const waitingTickets = tickets.filter((t) => t.status === TicketStatus.WAITING);

    // Average wait time (createdAt -> calledAt) in minutes
    const waitDurations = tickets
      .filter((t) => t.calledAt)
      .map((t) => (t.calledAt!.getTime() - t.createdAt.getTime()) / 60000)
      .filter((m) => m >= 0);

    const avgWaitMinutes =
      waitDurations.length > 0
        ? Number((waitDurations.reduce((a, b) => a + b, 0) / waitDurations.length).toFixed(1))
        : 0;

    // Average service time (servingStartedAt -> completedAt) in minutes
    const serviceDurations = completedTickets
      .filter((t) => t.servingStartedAt && t.completedAt)
      .map((t) => (t.completedAt!.getTime() - t.servingStartedAt!.getTime()) / 60000)
      .filter((m) => m >= 0);

    const avgServiceMinutes =
      serviceDurations.length > 0
        ? Number(
            (serviceDurations.reduce((a, b) => a + b, 0) / serviceDurations.length).toFixed(1)
          )
        : 0;

    // Peak hours breakdown (08:00 - 17:00)
    const hourlyMap = new Map<string, number>();
    for (let h = 8; h <= 17; h++) {
      hourlyMap.set(`${String(h).padStart(2, '0')}:00`, 0);
    }
    for (const t of tickets) {
      const hourKey = `${String(t.createdAt.getUTCHours()).padStart(2, '0')}:00`;
      hourlyMap.set(hourKey, (hourlyMap.get(hourKey) ?? 0) + 1);
    }
    const peakHours = Array.from(hourlyMap.entries()).map(([hour, count]) => ({
      hour,
      tickets: count,
    }));

    // Department performance
    const deptMap = new Map<string, { total: number; completed: number }>();
    for (const t of tickets) {
      const dept = t.service.department.name;
      const entry = deptMap.get(dept) ?? { total: 0, completed: 0 };
      entry.total += 1;
      if (t.status === TicketStatus.COMPLETED) entry.completed += 1;
      deptMap.set(dept, entry);
    }
    const departmentPerformance = Array.from(deptMap.entries()).map(([department, stats]) => ({
      department,
      ...stats,
    }));

    // Staff performance
    const staffMap = new Map<string, number>();
    for (const t of completedTickets) {
      if (t.servedBy?.user?.fullName) {
        const name = t.servedBy.user.fullName;
        staffMap.set(name, (staffMap.get(name) ?? 0) + 1);
      }
    }
    const staffPerformance = Array.from(staffMap.entries())
      .map(([staffName, servedCount]) => ({ staffName, servedCount }))
      .sort((a, b) => b.servedCount - a.servedCount);

    const avgRating =
      feedbacks.length > 0
        ? Number((feedbacks.reduce((a, f) => a + f.rating, 0) / feedbacks.length).toFixed(2))
        : 0;

    res.json({
      success: true,
      data: {
        kpis: {
          totalOrganizations,
          totalBranches,
          totalCustomers,
          totalTickets,
          completedTickets: completedTickets.length,
          cancelledTickets: cancelledTickets.length,
          waitingTickets: waitingTickets.length,
          avgWaitMinutes,
          avgServiceMinutes,
          avgRating,
          feedbackCount: feedbacks.length,
        },
        peakHours,
        departmentPerformance,
        staffPerformance,
      },
    });
  })
);

/**
 * GET /api/v1/analytics/export?format=csv — Export tickets report as CSV
 */
router.get(
  '/export',
  authenticate,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  asyncHandler(async (req, res) => {
    const orgId =
      req.user!.role === UserRole.SUPER_ADMIN
        ? (req.query.organizationId as string | undefined)
        : req.user!.organizationId ?? undefined;

    const tickets = await prisma.queueTicket.findMany({
      where: orgId ? { queueSession: { branch: { organizationId: orgId } } } : undefined,
      include: {
        service: { select: { name: true } },
        counter: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 1000,
    });

    const header = 'TicketNumber,Service,Customer,Status,Priority,Counter,CreatedAt,CompletedAt';
    const rows = tickets.map((t) =>
      [
        t.ticketNumber,
        `"${t.service.name}"`,
        `"${t.customerName ?? 'Guest'}"`,
        t.status,
        t.priority,
        `"${t.counter?.name ?? ''}"`,
        t.createdAt.toISOString(),
        t.completedAt?.toISOString() ?? '',
      ].join(',')
    );

    const csv = [header, ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="smartqueue-report.csv"');
    res.send(csv);
  })
);

export default router;
