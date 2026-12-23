import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import {
  DEMO_SERVICES,
  INITIAL_APPOINTMENTS,
  INITIAL_CUSTOMER_TICKETS,
  INITIAL_NOTIFICATIONS,
  type DemoAppointment,
  type DemoNotification,
  type DemoService,
  type DemoTicket,
} from '../../data/demoData';
import { CustomerPortalLayout } from './CustomerPortalLayout';
import { ServiceTicketHub } from './ServiceTicketHub';
import { LiveTicketPass } from './LiveTicketPass';
import { AppointmentBooking } from './AppointmentBooking';
import { HistoryAndFeedback } from './HistoryAndFeedback';
import { NotificationsView } from './NotificationsView';

export default function CustomerPortal() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const location = useLocation();

  const [services, setServices] = useState<DemoService[]>(DEMO_SERVICES);
  const [tickets, setTickets] = useState<DemoTicket[]>(INITIAL_CUSTOMER_TICKETS);
  const [appointments, setAppointments] = useState<DemoAppointment[]>(INITIAL_APPOINTMENTS);
  const [notifications, setNotifications] = useState<DemoNotification[]>(INITIAL_NOTIFICATIONS);

  // Hydrate from real backend when available
  useEffect(() => {
    api
      .get('/services')
      .then((res) => {
        const list = res.data?.data;
        if (Array.isArray(list) && list.length > 0) {
          setServices(
            list.map((s: any) => ({
              id: s.id,
              departmentId: s.departmentId,
              departmentName: s.department?.name ?? 'Department',
              branchId: s.department?.branchId ?? '',
              branchName: s.department?.branch?.name ?? 'Main Branch',
              organizationId: s.department?.branch?.organizationId ?? '',
              organizationName: 'SmartQueue Organization',
              name: s.name,
              description: s.description || 'Fast digital queue service',
              prefix: s.prefix,
              avgServiceMinutes: s.avgServiceMinutes,
              waitingCount: 3,
              activeCounters: 2,
            }))
          );
        }
      })
      .catch(() => {});

    api
      .get('/notifications')
      .then((res) => {
        if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setNotifications(res.data.data);
        }
      })
      .catch(() => {});
  }, []);

  // Real-time personal notifications
  useEffect(() => {
    if (!user) return;
    socket.emit('join:user', { userId: user.id });

    const onNotif = (notif: DemoNotification) => {
      setNotifications((prev) => [notif, ...prev]);
    };
    socket.on('notification:new', onNotif);
    return () => {
      socket.off('notification:new', onNotif);
    };
  }, [socket, user]);

  const activeTicket =
    tickets.find((t) => t.status === 'WAITING' || t.status === 'CALLED' || t.status === 'SERVING') ??
    null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const pageMeta: Record<string, { title: string; subtitle: string }> = {
    '/portal': {
      title: 'Get Digital Ticket',
      subtitle: 'Pick an organization and service to join the live queue',
    },
    '/portal/ticket': {
      title: 'Live Queue Pass',
      subtitle: 'Real-time position tracking & instant counter call alerts',
    },
    '/portal/appointments': {
      title: 'Book Appointment',
      subtitle: 'Reserve a 30-minute time slot with priority check-in',
    },
    '/portal/history': {
      title: 'History & Feedback',
      subtitle: 'Past visits, tickets, and 5-star service reviews',
    },
    '/portal/notifications': {
      title: 'Notifications',
      subtitle: 'Live alerts from your active queues and appointments',
    },
  };

  const currentMeta = pageMeta[location.pathname] ?? pageMeta['/portal'];

  return (
    <CustomerPortalLayout
      title={currentMeta.title}
      subtitle={currentMeta.subtitle}
      unreadCount={unreadCount}
      activeTicketNumber={activeTicket?.ticketNumber ?? null}
    >
      <Routes>
        <Route
          index
          element={
            <ServiceTicketHub
              services={services}
              activeTicket={activeTicket}
              onTicketIssued={(newTicket) => {
                setTickets((prev) => [newTicket, ...prev]);
                setNotifications((prev) => [
                  {
                    id: `notif-${Date.now()}`,
                    title: `Ticket ${newTicket.ticketNumber} Issued`,
                    message: `Joined ${newTicket.serviceName} at ${newTicket.organizationName}.`,
                    isRead: false,
                    createdAt: new Date().toISOString(),
                  },
                  ...prev,
                ]);
              }}
            />
          }
        />
        <Route
          path="ticket"
          element={
            <LiveTicketPass
              ticket={activeTicket}
              onUpdateTicket={(updated) =>
                setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
              }
              onCancelTicket={(ticketId) =>
                setTickets((prev) =>
                  prev.map((t) => (t.id === ticketId ? { ...t, status: 'CANCELLED' } : t))
                )
              }
            />
          }
        />
        <Route
          path="appointments"
          element={
            <AppointmentBooking
              services={services}
              appointments={appointments}
              onAppointmentCreated={(apt) => setAppointments((prev) => [apt, ...prev])}
              onAppointmentUpdated={(apt) =>
                setAppointments((prev) => prev.map((a) => (a.id === apt.id ? apt : a)))
              }
              onCheckedInTicket={(t) => setTickets((prev) => [t, ...prev])}
            />
          }
        />
        <Route
          path="history"
          element={
            <HistoryAndFeedback
              tickets={tickets}
              onFeedbackSaved={(ticketId, rating, comment) =>
                setTickets((prev) =>
                  prev.map((t) =>
                    t.id === ticketId ? { ...t, feedback: { rating, comment } } : t
                  )
                )
              }
            />
          }
        />
        <Route
          path="notifications"
          element={
            <NotificationsView
              notifications={notifications}
              onMarkAllRead={() =>
                setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
              }
              onMarkOneRead={(id) =>
                setNotifications((prev) =>
                  prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
                )
              }
            />
          }
        />
        <Route path="*" element={<Navigate to="/portal" replace />} />
      </Routes>
    </CustomerPortalLayout>
  );
}
