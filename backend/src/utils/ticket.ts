import { TicketPriority } from '@prisma/client';

export const PRIORITY_WEIGHTS: Record<TicketPriority, number> = {
  NORMAL: 0,
  APPOINTMENT: 20,
  ELDERLY: 30,
  VIP: 40,
  URGENT: 50,
};

export function formatTicketNumber(prefix: string, sequence: number): string {
  const cleanPrefix = prefix.trim().toUpperCase() || 'A';
  return `${cleanPrefix}-${String(sequence).padStart(3, '0')}`;
}

export function getTodayUtcDate(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function calculateEstimatedWaitMinutes(
  peopleAhead: number,
  activeCounters: number,
  avgServiceMinutes: number
): number {
  if (peopleAhead <= 0) return 0;
  const counters = Math.max(activeCounters, 1);
  return Math.ceil(peopleAhead / counters) * Math.max(avgServiceMinutes, 1);
}

export function generateBookingCode(): string {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `APT-${rand}`;
}
