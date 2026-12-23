import React from 'react';
import {
  Bell,
  CalendarPlus,
  History,
  Radio,
  Ticket,
} from 'lucide-react';
import { DashboardShell, type NavItem } from '../../components/layout/DashboardShell';

export function CustomerPortalLayout({
  title,
  subtitle,
  unreadCount = 0,
  activeTicketNumber,
  children,
}: {
  title: string;
  subtitle?: string;
  unreadCount?: number;
  activeTicketNumber?: string | null;
  children: React.ReactNode;
}) {
  const navItems: NavItem[] = [
    {
      label: 'Get Digital Ticket',
      to: '/portal',
      icon: <Ticket className="h-4 w-4" />,
    },
    {
      label: 'Live Queue Pass',
      to: '/portal/ticket',
      icon: <Radio className="h-4 w-4" />,
      badge: activeTicketNumber ?? undefined,
    },
    {
      label: 'Book Appointment',
      to: '/portal/appointments',
      icon: <CalendarPlus className="h-4 w-4" />,
    },
    {
      label: 'History & Feedback',
      to: '/portal/history',
      icon: <History className="h-4 w-4" />,
    },
    {
      label: 'Notifications',
      to: '/portal/notifications',
      icon: <Bell className="h-4 w-4" />,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  return (
    <DashboardShell
      title={title}
      subtitle={subtitle}
      roleLabel="Customer Portal"
      navItems={navItems}
    >
      {children}
    </DashboardShell>
  );
}
