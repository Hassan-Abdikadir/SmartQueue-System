import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Activity,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Copy,
  Printer,
  Search,
  Sparkles,
  Ticket,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { DashboardShell, type NavItem } from '../../components/layout/DashboardShell';
import { EmberButton, GlassCard, StatBento, StatusPill } from '../../components/ui';
import {
  DEMO_SERVICES,
  INITIAL_APPOINTMENTS,
  type DemoAppointment,
  type DemoTicket,
} from '../../data/demoData';
import type { TicketPriority } from '../../types';

const INITIAL_FLOOR_TICKETS: DemoTicket[] = [
  {
    id: 'flr-1',
    ticketNumber: 'A-025',
    serviceId: 'srv-gen-consult',
    serviceName: 'General Consultation',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationName: 'Banadir Specialist Hospital',
    customerName: 'Abdirahman Nur',
    customerPhone: '+252 61 555 8899',
    status: 'SERVING',
    priority: 'NORMAL',
    counterName: 'Counter 03',
    createdAt: new Date(Date.now() - 12 * 60000).toISOString(),
  },
  {
    id: 'flr-2',
    ticketNumber: 'A-026',
    serviceId: 'srv-gen-consult',
    serviceName: 'General Consultation',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationName: 'Banadir Specialist Hospital',
    customerName: 'Khadija Hassan',
    customerPhone: '+252 61 544 9900',
    status: 'WAITING',
    priority: 'APPOINTMENT',
    createdAt: new Date(Date.now() - 9 * 60000).toISOString(),
  },
  {
    id: 'flr-3',
    ticketNumber: 'A-027',
    serviceId: 'srv-gen-consult',
    serviceName: 'General Consultation',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationName: 'Banadir Specialist Hospital',
    customerName: 'Yusuf Ibrahim',
    customerPhone: '+252 61 512 3344',
    status: 'WAITING',
    priority: 'ELDERLY',
    createdAt: new Date(Date.now() - 6 * 60000).toISOString(),
  },
];

const EXTRA_APPOINTMENTS: DemoAppointment[] = [
  ...INITIAL_APPOINTMENTS,
  {
    id: 'apt-202602',
    bookingCode: 'APT-202602',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationName: 'Banadir Specialist Hospital',
    serviceId: 'srv-lab-diag',
    serviceName: 'Lab & Diagnostics',
    customerName: 'Maryan Warsame',
    customerPhone: '+252 61 588 4411',
    appointmentDate: new Date().toISOString().slice(0, 10),
    startTime: '14:30',
    endTime: '15:00',
    status: 'CONFIRMED',
    notes: 'Blood panel test',
  },
];

export default function ReceptionistDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const location = useLocation();
  const branchId = user?.employee?.branchId || 'demo-branch-hq';

  // Walk-in form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [serviceId, setServiceId] = useState(DEMO_SERVICES[0].id);
  const [priority, setPriority] = useState<TicketPriority>('NORMAL');
  const [notes, setNotes] = useState('');
  const [issuing, setIssuing] = useState(false);

  const [lastSlip, setLastSlip] = useState<DemoTicket | null>(INITIAL_FLOOR_TICKETS[1]);
  const [floorTickets, setFloorTickets] = useState<DemoTicket[]>(INITIAL_FLOOR_TICKETS);
  const [appointments, setAppointments] = useState<DemoAppointment[]>(EXTRA_APPOINTMENTS);
  const [aptSearch, setAptSearch] = useState('');

  useEffect(() => {
    socket.emit('join:branch', { branchId });

    api
      .get('/appointments', { params: { branchId } })
      .then((res) => {
        if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setAppointments(
            res.data.data.map((a: any) => ({
              id: a.id,
              bookingCode: a.bookingCode,
              branchId: a.branchId,
              branchName: a.branch?.name ?? 'Main Branch',
              organizationName: a.branch?.organization?.name ?? 'SmartQueue',
              serviceId: a.serviceId,
              serviceName: a.service?.name ?? 'Service',
              customerName: a.customer?.fullName ?? 'Guest',
              customerPhone: a.customer?.phone,
              appointmentDate: String(a.appointmentDate).slice(0, 10),
              startTime: a.startTime,
              endTime: a.endTime,
              status: a.status,
              notes: a.notes,
              ticketNumber: a.ticket?.ticketNumber ?? null,
            }))
          );
        }
      })
      .catch(() => {});
  }, [branchId, socket]);

  const handleIssueWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      toast.error('Enter customer full name');
      return;
    }

    const srv = DEMO_SERVICES.find((s) => s.id === serviceId) ?? DEMO_SERVICES[0];
    setIssuing(true);
    try {
      const res = await api.post('/tickets', {
        branchId,
        serviceId: srv.id,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || undefined,
        priority,
        notes: notes.trim() || undefined,
      });
      const created = res.data.data;
      const newTicket: DemoTicket = {
        id: created.id,
        ticketNumber: created.ticketNumber,
        serviceId: srv.id,
        serviceName: srv.name,
        branchId,
        branchName: srv.branchName,
        organizationName: srv.organizationName,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || undefined,
        status: 'WAITING',
        priority,
        estimatedWaitMinutes: created.estimatedWaitMinutes ?? srv.avgServiceMinutes,
        createdAt: created.createdAt || new Date().toISOString(),
      };
      setLastSlip(newTicket);
      setFloorTickets((prev) => [newTicket, ...prev]);
      toast.success(`Walk-in Ticket ${newTicket.ticketNumber} issued!`);
    } catch {
      const seq = 28 + floorTickets.length;
      const demoTicket: DemoTicket = {
        id: `flr-${Date.now()}`,
        ticketNumber: `${srv.prefix}-${String(seq).padStart(3, '0')}`,
        serviceId: srv.id,
        serviceName: srv.name,
        branchId,
        branchName: srv.branchName,
        organizationName: srv.organizationName,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || undefined,
        status: 'WAITING',
        priority,
        estimatedWaitMinutes: srv.avgServiceMinutes,
        createdAt: new Date().toISOString(),
      };
      setLastSlip(demoTicket);
      setFloorTickets((prev) => [demoTicket, ...prev]);
      toast.success(`Walk-in Ticket ${demoTicket.ticketNumber} issued!`);
    } finally {
      setCustomerName('');
      setCustomerPhone('');
      setNotes('');
      setPriority('NORMAL');
      setIssuing(false);
    }
  };

  const handleCheckIn = async (apt: DemoAppointment) => {
    try {
      const res = await api.post(`/appointments/${apt.id}/check-in`);
      const t = res.data.data.ticket;
      setAppointments((prev) =>
        prev.map((a) =>
          a.id === apt.id ? { ...a, status: 'CHECKED_IN', ticketNumber: t.ticketNumber } : a
        )
      );
      toast.success(`Checked in ${apt.customerName} → Ticket ${t.ticketNumber}`);
    } catch {
      const tNum = `A-${String(31 + floorTickets.length).padStart(3, '0')}`;
      setAppointments((prev) =>
        prev.map((a) =>
          a.id === apt.id ? { ...a, status: 'CHECKED_IN', ticketNumber: tNum } : a
        )
      );
      const checkedTicket: DemoTicket = {
        id: `flr-apt-${Date.now()}`,
        ticketNumber: tNum,
        serviceId: apt.serviceId,
        serviceName: apt.serviceName,
        branchId: apt.branchId,
        branchName: apt.branchName,
        organizationName: apt.organizationName,
        customerName: apt.customerName,
        customerPhone: apt.customerPhone,
        status: 'WAITING',
        priority: 'APPOINTMENT',
        createdAt: new Date().toISOString(),
      };
      setFloorTickets((prev) => [checkedTicket, ...prev]);
      setLastSlip(checkedTicket);
      toast.success(`Checked in ${apt.customerName} → Priority Ticket ${tNum}`);
    }
  };

  const handleCancelFloorTicket = async (ticketId: string) => {
    try {
      await api.post(`/tickets/${ticketId}/cancel`);
    } catch {
      // Demo mode
    }
    setFloorTickets((prev) =>
      prev.map((t) => (t.id === ticketId ? { ...t, status: 'CANCELLED' } : t))
    );
    toast.info('Ticket cancelled');
  };

  const waitingCount = floorTickets.filter((t) => t.status === 'WAITING').length;
  const pendingApts = appointments.filter((a) => a.status === 'CONFIRMED').length;

  const navItems: NavItem[] = [
    { label: 'Walk-In Ticket Desk', to: '/reception', icon: <UserPlus className="h-4 w-4" /> },
    {
      label: 'Appointment Check-In',
      to: '/reception/check-in',
      icon: <CalendarCheck className="h-4 w-4" />,
      badge: pendingApts > 0 ? pendingApts : undefined,
    },
    {
      label: 'Branch Floor Monitor',
      to: '/reception/monitor',
      icon: <Activity className="h-4 w-4" />,
      badge: waitingCount,
    },
  ];

  const pageMeta: Record<string, { title: string; subtitle: string }> = {
    '/reception': {
      title: 'Walk-In Fast-Issue Desk',
      subtitle: 'Register walk-in guests and print digital queue slips in seconds',
    },
    '/reception/check-in': {
      title: 'Appointment Check-In Desk',
      subtitle: 'Verify booking codes and convert appointments into priority tickets',
    },
    '/reception/monitor': {
      title: 'Branch Floor Monitor',
      subtitle: 'Live view of all active tickets and front-desk queue controls',
    },
  };

  const currentMeta = pageMeta[location.pathname] ?? pageMeta['/reception'];

  const filteredAppointments = appointments.filter(
    (a) =>
      a.bookingCode.toLowerCase().includes(aptSearch.toLowerCase()) ||
      a.customerName.toLowerCase().includes(aptSearch.toLowerCase()) ||
      (a.customerPhone ?? '').includes(aptSearch)
  );

  return (
    <DashboardShell
      title={currentMeta.title}
      subtitle={currentMeta.subtitle}
      roleLabel="Receptionist"
      navItems={navItems}
    >
      <Routes>
        {/* 1. WALK-IN FAST-ISSUE DESK */}
        <Route
          index
          element={
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatBento
                  label="Waiting on Floor"
                  value={waitingCount}
                  subtext="Across all branch services"
                  icon={<Users className="h-5 w-5" />}
                  accent="orange"
                />
                <StatBento
                  label="Appointments Due"
                  value={pendingApts}
                  subtext="Ready for check-in"
                  icon={<CalendarCheck className="h-5 w-5" />}
                  accent="purple"
                />
                <StatBento
                  label="Avg Issue Speed"
                  value="3.2 sec"
                  subtext="Instant Ticket Slip Printer"
                  icon={<Clock className="h-5 w-5" />}
                  accent="amber"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Walk-in Form */}
                <div className="lg:col-span-7">
                  <GlassCard className="p-6">
                    <div className="mb-5">
                      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FFB000]">
                        Front Desk Registration
                      </p>
                      <h2 className="mt-1 font-display text-xl font-bold text-white">
                        Issue Walk-In Queue Ticket
                      </h2>
                    </div>

                    <form onSubmit={handleIssueWalkIn} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                            Customer Full Name *
                          </label>
                          <input
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="e.g., Halima Omar"
                            className="v30-input"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                            Phone Number
                          </label>
                          <input
                            type="tel"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            placeholder="+252 61 500 0000"
                            className="v30-input"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                          Select Service
                        </label>
                        <select
                          value={serviceId}
                          onChange={(e) => setServiceId(e.target.value)}
                          className="v30-input"
                        >
                          {DEMO_SERVICES.map((s) => (
                            <option key={s.id} value={s.id} className="bg-[#0E0A21]">
                              [{s.prefix}] {s.name} — {s.departmentName} (~{s.avgServiceMinutes}m)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                          Priority Lane
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {(['NORMAL', 'ELDERLY', 'VIP', 'URGENT'] as TicketPriority[]).map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setPriority(p)}
                              className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                                priority === p
                                  ? 'ember-gradient text-white border-white/25 shadow-ember'
                                  : 'bg-white/[0.04] text-slate-300 border-white/10 hover:border-[#9200F5]/40'
                              }`}
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                          Desk Notes (Optional)
                        </label>
                        <input
                          type="text"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Optional remarks for staff agent..."
                          className="v30-input"
                        />
                      </div>

                      <EmberButton type="submit" size="lg" loading={issuing} className="w-full">
                        <Ticket className="h-5 w-5" />
                        Issue Walk-In Ticket
                      </EmberButton>
                    </form>
                  </GlassCard>
                </div>

                {/* Right: Printable V30 + Ember Ticket Slip */}
                <div className="lg:col-span-5">
                  <GlassCard ember className="p-6 space-y-5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#FFB000]">
                        <Sparkles className="h-4 w-4" />
                        Latest Ticket Slip
                      </span>
                      {lastSlip && <StatusPill status={lastSlip.priority} />}
                    </div>

                    {lastSlip ? (
                      <div className="rounded-2xl bg-[#090617]/90 border border-dashed border-[#9200F5]/45 p-6 text-center space-y-3">
                        <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                          {lastSlip.organizationName}
                        </p>
                        <p className="font-mono text-6xl font-extrabold ember-text tabular-nums">
                          {lastSlip.ticketNumber}
                        </p>
                        <p className="text-base font-bold text-white">{lastSlip.customerName}</p>
                        <p className="text-xs text-slate-300">{lastSlip.serviceName}</p>

                        <div className="pt-3 border-t border-dashed border-white/15 flex items-center justify-between text-[11px] text-slate-400">
                          <span>Est. Wait: ~{lastSlip.estimatedWaitMinutes ?? 10} min</span>
                          <span>
                            {new Date(lastSlip.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    ) : null}

                    <div className="grid grid-cols-2 gap-3">
                      <EmberButton
                        variant="glass"
                        size="sm"
                        onClick={() => {
                          if (!lastSlip) return;
                          navigator.clipboard?.writeText(
                            `${lastSlip.ticketNumber} — ${lastSlip.customerName} (${lastSlip.serviceName})`
                          );
                          toast.success('Ticket details copied');
                        }}
                      >
                        <Copy className="h-4 w-4" />
                        Copy Slip
                      </EmberButton>
                      <EmberButton size="sm" onClick={() => window.print()}>
                        <Printer className="h-4 w-4" />
                        Print Ticket
                      </EmberButton>
                    </div>
                  </GlassCard>
                </div>
              </div>
            </div>
          }
        />

        {/* 2. APPOINTMENT CHECK-IN DESK */}
        <Route
          path="check-in"
          element={
            <GlassCard className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={aptSearch}
                    onChange={(e) => setAptSearch(e.target.value)}
                    placeholder="Search booking code (APT-...), name, or phone..."
                    className="v30-input pl-10"
                  />
                </div>
                <span className="text-xs text-slate-400">
                  {filteredAppointments.length} appointment(s) found
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-mono text-xs font-bold text-[#FFB000]">
                          {apt.bookingCode}
                        </p>
                        <h4 className="font-display text-base font-bold text-white">
                          {apt.customerName}
                        </h4>
                        <p className="text-xs text-slate-400">
                          {apt.serviceName} · {apt.startTime}–{apt.endTime}
                        </p>
                      </div>
                      <StatusPill status={apt.status} />
                    </div>

                    {apt.status === 'CONFIRMED' ? (
                      <EmberButton
                        size="sm"
                        className="w-full"
                        onClick={() => handleCheckIn(apt)}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Check In &amp; Issue Priority Ticket
                      </EmberButton>
                    ) : apt.ticketNumber ? (
                      <p className="text-xs text-emerald-300 font-semibold">
                        Checked in as Ticket <span className="font-mono">{apt.ticketNumber}</span>
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </GlassCard>
          }
        />

        {/* 3. BRANCH FLOOR MONITOR */}
        <Route
          path="monitor"
          element={
            <GlassCard className="space-y-4">
              <h3 className="font-display text-lg font-bold text-white">
                Today&apos;s Live Branch Floor Queue
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-3">Ticket</th>
                      <th className="py-3 px-3">Customer</th>
                      <th className="py-3 px-3">Service</th>
                      <th className="py-3 px-3">Priority</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {floorTickets.map((t) => (
                      <tr key={t.id} className="hover:bg-white/[0.03]">
                        <td className="py-3.5 px-3 font-mono font-bold text-[#FFB000]">
                          {t.ticketNumber}
                        </td>
                        <td className="py-3.5 px-3 font-medium text-white">{t.customerName}</td>
                        <td className="py-3.5 px-3 text-slate-300">{t.serviceName}</td>
                        <td className="py-3.5 px-3">
                          <StatusPill status={t.priority} />
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusPill status={t.status} />
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          {t.status === 'WAITING' && (
                            <button
                              onClick={() => handleCancelFloorTicket(t.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 border border-rose-500/30 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          }
        />

        <Route path="*" element={<Navigate to="/reception" replace />} />
      </Routes>
    </DashboardShell>
  );
}
