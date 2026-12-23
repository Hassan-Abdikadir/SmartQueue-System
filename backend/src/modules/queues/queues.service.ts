import { CounterStatus, TicketStatus } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { calculateEstimatedWaitMinutes, getTodayUtcDate } from '../../utils/ticket';
import { emitBranchQueueUpdate } from '../../sockets/socket';

export async function getBranchLiveSnapshot(branchId: string) {
  const today = getTodayUtcDate();

  const [branch, counters, tickets] = await Promise.all([
    prisma.branch.findUnique({
      where: { id: branchId },
      include: {
        organization: {
          select: { id: true, name: true, slug: true, industry: true, primaryColor: true },
        },
        departments: {
          where: { isActive: true },
          include: { services: { where: { isActive: true } } },
        },
      },
    }),
    prisma.queueCounter.findMany({
      where: { branchId },
      include: {
        currentEmployee: {
          include: { user: { select: { id: true, fullName: true } } },
        },
      },
      orderBy: { number: 'asc' },
    }),
    prisma.queueTicket.findMany({
      where: {
        queueSession: {
          branchId,
          sessionDate: today,
        },
      },
      include: {
        service: { select: { id: true, name: true, prefix: true, avgServiceMinutes: true } },
        counter: { select: { id: true, name: true, number: true } },
        customer: { select: { id: true, fullName: true, phone: true } },
        servedBy: { include: { user: { select: { id: true, fullName: true } } } },
      },
      orderBy: [{ priorityWeight: 'desc' }, { createdAt: 'asc' }],
    }),
  ]);

  const activeCounters = counters.filter((c) => c.status === CounterStatus.ONLINE);
  const waitingTickets = tickets.filter((t) => t.status === TicketStatus.WAITING);
  const servingTickets = tickets.filter(
    (t) => t.status === TicketStatus.CALLED || t.status === TicketStatus.SERVING
  );
  const completedToday = tickets.filter((t) => t.status === TicketStatus.COMPLETED).length;
  const skippedTickets = tickets.filter((t) => t.status === TicketStatus.SKIPPED);

  const avgServiceMinutes =
    waitingTickets.length > 0
      ? Math.round(
          waitingTickets.reduce((acc, t) => acc + t.service.avgServiceMinutes, 0) /
            waitingTickets.length
        )
      : 10;

  const estimatedWaitMinutes = calculateEstimatedWaitMinutes(
    waitingTickets.length,
    activeCounters.length,
    avgServiceMinutes
  );

  return {
    branch,
    summary: {
      currentTicket: servingTickets[0]?.ticketNumber ?? null,
      peopleWaiting: waitingTickets.length,
      activeCounters: activeCounters.length,
      totalCounters: counters.length,
      estimatedWaitMinutes,
      completedToday,
      totalToday: tickets.length,
    },
    counters,
    servingTickets,
    waitingTickets,
    skippedTickets,
    updatedAt: new Date().toISOString(),
  };
}

export async function broadcastBranchQueue(branchId: string) {
  const snapshot = await getBranchLiveSnapshot(branchId);
  emitBranchQueueUpdate(branchId, snapshot);
  return snapshot;
}
