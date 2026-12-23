import { useEffect, useMemo, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowRightLeft,
  BarChart3,
  CheckCircle2,
  Clock,
  Headphones,
  ListOrdered,
  Play,
  RotateCcw,
  Search,
  SkipForward,
  Sparkles,
  Users,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { DashboardShell, type NavItem } from '../../components/layout/DashboardShell';
import { EmberButton, GlassCard, StatBento, StatusPill } from '../../components/ui';
import { DEMO_SERVICES, type DemoTicket } from '../../data/demoData';
import type { CounterStatus } from '../../types';

interface CounterItem {
  id: string;
  name: string;
  number: number;
  status: CounterStatus;
}

const INITIAL_COUNTERS: CounterItem[] = [
  { id: 'cnt-1', name: 'Counter 01', number: 1, status: 'ONLINE' },
  { id: 'cnt-2', name: 'Counter 02', number: 2, status: 'ONLINE' },
  { id: 'cnt-3', name: 'Counter 03', number: 3, status: 'ONLINE' },
];

const INITIAL_STAFF_QUEUE: DemoTicket[] = [
  {
    id: 'tkt-staff-025',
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
    createdAt: new Date(Date.now() - 14 * 60000).toISOString(),
  },
  {
    id: 'tkt-staff-027',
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
    createdAt: new Date(Date.now() - 10 * 60000).toISOString(),
  },
  {
    id: 'tkt-staff-026',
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
    createdAt: new Date(Date.now() - 11 * 60000).toISOString(),
  },
  {
    id: 'tkt-staff-028',
    ticketNumber: 'A-028',
    serviceId: 'srv-gen-consult',
    serviceName: 'General Consultation',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationName: 'Banadir Specialist Hospital',
    customerName: 'Sahra Mohamud',
    customerPhone: '+252 61 577 1122',
    status: 'WAITING',
    priority: 'NORMAL',
    createdAt: new Date(Date.now() - 6 * 60000).toISOString(),
  },
  {
    id: 'tkt-staff-029',
    ticketNumber: 'B-014',
    serviceId: 'srv-lab-diag',
    serviceName: 'Lab & Diagnostics',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationName: 'Banadir Specialist Hospital',
    customerName: 'Omar Abdullahi',
    customerPhone: '+252 61 599 6677',
    status: 'WAITING',
    priority: 'VIP',
    createdAt: new Date(Date.now() - 4 * 60000).toISOString(),
  },
  {
    id: 'tkt-staff-022',
    ticketNumber: 'A-022',
    serviceId: 'srv-gen-consult',
    serviceName: 'General Consultation',
    branchId: 'demo-branch-hq',
    branchName: 'Main Hospital Branch (KM4)',
    organizationName: 'Banadir Specialist Hospital',
    customerName: 'Fadumo Ali',
    status: 'SKIPPED',
    priority: 'NORMAL',
    counterName: 'Counter 03',
    createdAt: new Date(Date.now() - 32 * 60000).toISOString(),
  },
];

const SHIFT_HOURLY_DATA = [
  { hour: '08:00', served: 4 },
  { hour: '09:00', served: 7 },
  { hour: '10:00', served: 9 },
  { hour: '11:00', served: 8 },
  { hour: '12:00', served: 5 },
  { hour: '13:00', served: 6 },
  { hour: '14:00', served: 7 },
];

const PRIORITY_ORDER: Record<string, number> = {
  URGENT: 50,
  VIP: 40,
  ELDERLY: 30,
  APPOINTMENT: 20,
  NORMAL: 0,
};

export default function StaffDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const location = useLocation();

  const branchId = user?.employee?.branchId || 'demo-branch-hq';
  const [counters, setCounters] = useState<CounterItem[]>(INITIAL_COUNTERS);
  const [selectedCounterId, setSelectedCounterId] = useState<string>('cnt-3');
  const [tickets, setTickets] = useState<DemoTicket[]>(INITIAL_STAFF_QUEUE);
  const [completedToday, setCompletedToday] = useState(19);
  const [elapsedSec, setElapsedSec] = useState(252); // 04:12 live timer
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferServiceId, setTransferServiceId] = useState(DEMO_SERVICES[1].id);

  const activeCounter = counters.find((c) => c.id === selectedCounterId) ?? counters[0];

  const activeTicket = useMemo(
    () =>
      tickets.find(
        (t) =>
          (t.status === 'CALLED' || t.status === 'SERVING') &&
          (!t.counterName || t.counterName === activeCounter.name)
      ) ?? null,
    [tickets, activeCounter]
  );

  const waitingTickets = useMemo(
    () =>
      tickets
        .filter((t) => t.status === 'WAITING')
        .sort(
          (a, b) =>
            (PRIORITY_ORDER[b.priority] ?? 0) - (PRIORITY_ORDER[a.priority] ?? 0) ||
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        ),
    [tickets]
  );

  const skippedTickets = useMemo(
    () => tickets.filter((t) => t.status === 'SKIPPED'),
    [tickets]
  );

  // Live service duration timer
  useEffect(() => {
    if (!activeTicket) {
      setElapsedSec(0);
      return;
    }
    const timer = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [activeTicket?.id]);

  // Hydrate live branch snapshot & join Socket.IO room
  useEffect(() => {
    socket.emit('join:branch', { branchId });

    api
      .get(`/queues/live/${branchId}`)
      .then((res) => {
        const snap = res.data?.data;
        if (!snap) return;
        if (snap.counters?.length) {
          setCounters(snap.counters);
          setSelectedCounterId(snap.counters[0].id);
        }
        const merged = [
          ...(snap.servingTickets || []),
          ...(snap.waitingTickets || []),
          ...(snap.skippedTickets || []),
        ];
        if (merged.length > 0) {
          setTickets(
            merged.map((t: any) => ({
              id: t.id,
              ticketNumber: t.ticketNumber,
              serviceId: t.serviceId,
              serviceName: t.service?.name ?? 'Service',
              branchId,
              branchName: snap.branch?.name ?? 'Main Branch',
              organizationName: snap.branch?.organization?.name ?? 'SmartQueue',
              customerName: t.customerName || t.customer?.fullName || 'Guest',
              customerPhone: t.customerPhone || t.customer?.phone,
              status: t.status,
              priority: t.priority,
              counterName: t.counter?.name ?? null,
              createdAt: t.createdAt,
            }))
          );
          setCompletedToday(snap.summary?.completedToday ?? 0);
        }
      })
      .catch(() => {});

    const onQueueUpdated = (snap: any) => {
      if (!snap) return;
      const merged = [
        ...(snap.servingTickets || []),
        ...(snap.waitingTickets || []),
        ...(snap.skippedTickets || []),
      ];
      if (merged.length > 0) {
        setTickets(
          merged.map((t: any) => ({
            id: t.id,
            ticketNumber: t.ticketNumber,
            serviceId: t.serviceId,
            serviceName: t.service?.name ?? 'Service',
            branchId,
            branchName: snap.branch?.name ?? 'Main Branch',
            organizationName: snap.branch?.organization?.name ?? 'SmartQueue',
            customerName: t.customerName || t.customer?.fullName || 'Guest',
            customerPhone: t.customerPhone || t.customer?.phone,
            status: t.status,
            priority: t.priority,
            counterName: t.counter?.name ?? null,
            createdAt: t.createdAt,
          }))
        );
      }
    };

    socket.on('queue:updated', onQueueUpdated);
    return () => {
      socket.off('queue:updated', onQueueUpdated);
    };
  }, [branchId, socket]);

  const speakAnnouncement = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
      } catch {
        // Ignore
      }
    }
  };

  const handleCounterStatus = async (status: CounterStatus) => {
    setCounters((prev) =>
      prev.map((c) => (c.id === activeCounter.id ? { ...c, status } : c))
    );
    try {
      await api.patch(`/queues/counters/${activeCounter.id}`, { status });
    } catch {
      // Demo mode
    }
    toast.info(`${activeCounter.name} is now ${status}`);
  };

  const handleCallNext = async () => {
    if (activeTicket) {
      toast.warning(`Finish or skip ${activeTicket.ticketNumber} before calling next`);
      return;
    }
    setBusy(true);
    try {
      const res = await api.post('/tickets/call-next', {
        branchId,
        counterId: activeCounter.id,
      });
      const called = res.data.data;
      setTickets((prev) =>
        prev.map((t) =>
          t.id === called.id
            ? { ...t, status: 'CALLED', counterName: activeCounter.name }
            : t
        )
      );
      setElapsedSec(0);
      toast.success(`Called ${called.ticketNumber} to ${activeCounter.name}`);
      speakAnnouncement(`Ticket ${called.ticketNumber}, please proceed to ${activeCounter.name}`);
    } catch {
      const next = waitingTickets[0];
      if (!next) {
        toast.info('No waiting customers in the queue');
        setBusy(false);
        return;
      }
      setTickets((prev) =>
        prev.map((t) =>
          t.id === next.id
            ? { ...t, status: 'CALLED', counterName: activeCounter.name }
            : t
        )
      );
      setElapsedSec(0);
      toast.success(`Called ${next.ticketNumber} (${next.customerName}) to ${activeCounter.name}`);
      speakAnnouncement(`Ticket ${next.ticketNumber}, please proceed to ${activeCounter.name}`);
    } finally {
      setBusy(false);
    }
  };

  const handleStartServing = async () => {
    if (!activeTicket) return;
    try {
      await api.post(`/tickets/${activeTicket.id}/serve`);
    } catch {
      // Demo mode
    }
    setTickets((prev) =>
      prev.map((t) => (t.id === activeTicket.id ? { ...t, status: 'SERVING' } : t))
    );
    toast.success(`Now serving ${activeTicket.ticketNumber}`);
  };

  const handleRecall = async (ticket: DemoTicket) => {
    try {
      await api.post(`/tickets/${ticket.id}/recall`);
    } catch {
      // Demo mode
    }
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticket.id
          ? { ...t, status: 'CALLED', counterName: activeCounter.name }
          : t
      )
    );
    toast.info(`Recalled ${ticket.ticketNumber} to ${activeCounter.name}`);
    speakAnnouncement(
      `Recall: Ticket ${ticket.ticketNumber}, please proceed to ${activeCounter.name}`
    );
  };

  const handleSkip = async () => {
    if (!activeTicket) return;
    try {
      await api.post(`/tickets/${activeTicket.id}/skip`);
    } catch {
      // Demo mode
    }
    setTickets((prev) =>
      prev.map((t) => (t.id === activeTicket.id ? { ...t, status: 'SKIPPED' } : t))
    );
    toast.warning(`Skipped ${activeTicket.ticketNumber}`);
  };

  const handleComplete = async () => {
    if (!activeTicket) return;
    try {
      await api.post(`/tickets/${activeTicket.id}/complete`);
    } catch {
      // Demo mode
    }
    setTickets((prev) =>
      prev.map((t) => (t.id === activeTicket.id ? { ...t, status: 'COMPLETED' } : t))
    );
    setCompletedToday((c) => c + 1);
    toast.success(`Completed service for ${activeTicket.ticketNumber}!`);
  };

  const handleTransfer = async () => {
    if (!activeTicket) return;
    const target = DEMO_SERVICES.find((s) => s.id === transferServiceId);
    try {
      await api.post(`/tickets/${activeTicket.id}/transfer`, {
        targetServiceId: transferServiceId,
      });
    } catch {
      // Demo mode
    }
    setTickets((prev) =>
      prev.map((t) => (t.id === activeTicket.id ? { ...t, status: 'TRANSFERRED' } : t))
    );
    setTransferModalOpen(false);
    toast.success(`Transferred ${activeTicket.ticketNumber} to ${target?.name ?? 'target service'}`);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const navItems: NavItem[] = [
    { label: 'Counter Console', to: '/staff', icon: <Headphones className="h-4 w-4" /> },
    {
      label: 'Waiting Queue',
      to: '/staff/queue',
      icon: <ListOrdered className="h-4 w-4" />,
      badge: waitingTickets.length,
    },
    {
      label: 'Skipped Tickets',
      to: '/staff/skipped',
      icon: <SkipForward className="h-4 w-4" />,
      badge: skippedTickets.length > 0 ? skippedTickets.length : undefined,
    },
    {
      label: 'Shift Performance',
      to: '/staff/performance',
      icon: <BarChart3 className="h-4 w-4" />,
    },
  ];

  const pageMeta: Record<string, { title: string; subtitle: string }> = {
    '/staff': {
      title: 'Counter Command Console',
      subtitle: `${activeCounter.name} · Real-time ticket calling & service controls`,
    },
    '/staff/queue': {
      title: 'Live Waiting Queue',
      subtitle: 'Priority-sorted queue synced via Socket.IO',
    },
    '/staff/skipped': {
      title: 'Skipped Tickets',
      subtitle: 'Recall customers who missed their initial announcement',
    },
    '/staff/performance': {
      title: 'My Shift Performance',
      subtitle: 'Personal throughput and service speed telemetry',
    },
  };

  const currentMeta = pageMeta[location.pathname] ?? pageMeta['/staff'];

  const filteredWaiting = waitingTickets.filter(
    (t) =>
      t.ticketNumber.toLowerCase().includes(search.toLowerCase()) ||
      t.customerName.toLowerCase().includes(search.toLowerCase()) ||
      t.serviceName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardShell
      title={currentMeta.title}
      subtitle={currentMeta.subtitle}
      roleLabel="Staff / Agent"
      navItems={navItems}
      headerActions={
        <div className="hidden md:flex items-center gap-2">
          <select
            value={selectedCounterId}
            onChange={(e) => setSelectedCounterId(e.target.value)}
            className="rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-[#9200F5]"
          >
            {counters.map((c) => (
              <option key={c.id} value={c.id} className="bg-[#0E0A21]">
                {c.name}
              </option>
            ))}
          </select>
          <StatusPill status={activeCounter.status} />
        </div>
      }
    >
      <Routes>
        {/* 1. COUNTER COMMAND CONSOLE */}
        <Route
          index
          element={
            <div className="space-y-6">
              {/* Top KPI Telemetry */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatBento
                  label="Active Counter"
                  value={activeCounter.name}
                  subtext={`Status: ${activeCounter.status}`}
                  icon={<Headphones className="h-5 w-5" />}
                  accent="purple"
                />
                <StatBento
                  label="Waiting in Queue"
                  value={waitingTickets.length}
                  subtext="Priority + FIFO sorted"
                  icon={<Users className="h-5 w-5" />}
                  accent="orange"
                />
                <StatBento
                  label="Served Today"
                  value={completedToday}
                  subtext="Avg 8.4 min / guest"
                  icon={<CheckCircle2 className="h-5 w-5" />}
                  accent="amber"
                />
                <StatBento
                  label="Skipped Pool"
                  value={skippedTickets.length}
                  subtext="Ready for instant recall"
                  icon={<SkipForward className="h-5 w-5" />}
                  accent="violet"
                />
              </div>

              {/* Counter Status Controls */}
              <GlassCard className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Sparkles className="h-4 w-4 text-[#FFB000]" />
                  <span>Counter Availability:</span>
                </div>
                <div className="flex items-center gap-2">
                  {(['ONLINE', 'PAUSED', 'OFFLINE'] as CounterStatus[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => handleCounterStatus(st)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition-all ${
                        activeCounter.status === st
                          ? 'ember-gradient text-white border-white/25'
                          : 'bg-white/[0.04] text-slate-400 border-white/10 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </GlassCard>

              {/* Main 2-Column Command Stage */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Giant Active Ticket Stage + 6 Action Buttons */}
                <div className="lg:col-span-7 space-y-5">
                  <GlassCard ember className="p-6 sm:p-8 relative overflow-hidden">
                    <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[#FF6500]/20 blur-[80px]" />

                    {activeTicket ? (
                      <div className="relative space-y-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <StatusPill status={activeTicket.status} />
                            <StatusPill status={activeTicket.priority} />
                          </div>
                          <div className="inline-flex items-center gap-1.5 rounded-xl bg-black/40 border border-white/10 px-3 py-1.5 font-mono text-sm font-bold text-[#FFB000] tabular-nums">
                            <Clock className="h-4 w-4 text-[#FF6500]" />
                            {formatTimer(elapsedSec)}
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
                            Currently At {activeCounter.name}
                          </p>
                          <p className="mt-1 font-mono text-6xl sm:text-7xl font-extrabold tracking-tight ember-text tabular-nums">
                            {activeTicket.ticketNumber}
                          </p>
                          <p className="mt-2 text-lg font-bold text-white">
                            {activeTicket.customerName}
                          </p>
                          <p className="text-xs text-slate-300">
                            {activeTicket.serviceName}
                            {activeTicket.customerPhone ? ` · ${activeTicket.customerPhone}` : ''}
                          </p>
                        </div>

                        {/* 5 Active Ticket Controls */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                          {activeTicket.status === 'CALLED' && (
                            <EmberButton variant="royal" onClick={handleStartServing}>
                              <Play className="h-4 w-4" />
                              Start Serving
                            </EmberButton>
                          )}
                          <EmberButton
                            variant="ember"
                            className={activeTicket.status === 'SERVING' ? 'col-span-2 sm:col-span-1' : ''}
                            onClick={handleComplete}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Complete
                          </EmberButton>
                          <EmberButton
                            variant="glass"
                            onClick={() => handleRecall(activeTicket)}
                          >
                            <Volume2 className="h-4 w-4 text-[#FFB000]" />
                            Recall
                          </EmberButton>
                          <EmberButton
                            variant="glass"
                            onClick={() => setTransferModalOpen(true)}
                          >
                            <ArrowRightLeft className="h-4 w-4 text-[#C89BFF]" />
                            Transfer
                          </EmberButton>
                          <EmberButton variant="danger" onClick={handleSkip}>
                            <SkipForward className="h-4 w-4" />
                            Skip
                          </EmberButton>
                        </div>
                      </div>
                    ) : (
                      <div className="py-10 text-center space-y-5">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ember-gradient shadow-ember">
                          <Zap className="h-8 w-8 text-white" />
                        </div>
                        <div>
                          <h2 className="font-display text-2xl font-bold text-white">
                            {activeCounter.name} Ready
                          </h2>
                          <p className="mt-1 text-sm text-slate-400">
                            {waitingTickets.length} customer(s) waiting in priority queue
                          </p>
                        </div>
                        <EmberButton size="lg" loading={busy} onClick={handleCallNext}>
                          <Zap className="h-5 w-5" />
                          Call Next Customer
                        </EmberButton>
                      </div>
                    )}
                  </GlassCard>

                  {activeTicket && (
                    <EmberButton
                      size="lg"
                      variant="glass"
                      className="w-full"
                      onClick={() => {
                        handleComplete();
                      }}
                    >
                      Finish {activeTicket.ticketNumber} &amp; Prepare Next
                    </EmberButton>
                  )}
                </div>

                {/* Right: Next Up Priority Queue */}
                <div className="lg:col-span-5">
                  <GlassCard className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-white">
                        Up Next (Priority + FIFO)
                      </h3>
                      <span className="text-xs font-semibold text-[#FFB000]">
                        {waitingTickets.length} waiting
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {waitingTickets.length === 0 ? (
                        <p className="py-8 text-center text-xs text-slate-400">
                          Queue is completely clear!
                        </p>
                      ) : (
                        waitingTickets.slice(0, 6).map((t, idx) => (
                          <div
                            key={t.id}
                            className={`flex items-center justify-between rounded-xl border p-3.5 transition-all ${
                              idx === 0
                                ? 'border-[#FF6500]/45 bg-[#FF6500]/10'
                                : 'border-white/10 bg-white/[0.03]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-base font-extrabold text-white tabular-nums">
                                {t.ticketNumber}
                              </span>
                              <div>
                                <p className="text-sm font-semibold text-white">
                                  {t.customerName}
                                </p>
                                <p className="text-[11px] text-slate-400">{t.serviceName}</p>
                              </div>
                            </div>
                            <StatusPill status={t.priority} />
                          </div>
                        ))
                      )}
                    </div>
                  </GlassCard>
                </div>
              </div>
            </div>
          }
        />

        {/* 2. FULL WAITING QUEUE */}
        <Route
          path="queue"
          element={
            <GlassCard className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search ticket number, customer, or service..."
                    className="v30-input pl-10"
                  />
                </div>
                <EmberButton size="sm" loading={busy} onClick={handleCallNext}>
                  <Zap className="h-4 w-4" />
                  Call Next
                </EmberButton>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-3">Ticket</th>
                      <th className="py-3 px-3">Customer</th>
                      <th className="py-3 px-3">Service</th>
                      <th className="py-3 px-3">Priority</th>
                      <th className="py-3 px-3">Waiting Since</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredWaiting.map((t) => (
                      <tr key={t.id} className="hover:bg-white/[0.03]">
                        <td className="py-3.5 px-3 font-mono font-bold text-[#FFB000]">
                          {t.ticketNumber}
                        </td>
                        <td className="py-3.5 px-3 font-medium text-white">{t.customerName}</td>
                        <td className="py-3.5 px-3 text-slate-300">{t.serviceName}</td>
                        <td className="py-3.5 px-3">
                          <StatusPill status={t.priority} />
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-400">
                          {new Date(t.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          }
        />

        {/* 3. SKIPPED TICKETS */}
        <Route
          path="skipped"
          element={
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {skippedTickets.length === 0 ? (
                <GlassCard className="md:col-span-2 lg:col-span-3 p-10 text-center text-slate-400">
                  No skipped tickets right now.
                </GlassCard>
              ) : (
                skippedTickets.map((t) => (
                  <GlassCard key={t.id} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-2xl font-extrabold text-white">
                        {t.ticketNumber}
                      </span>
                      <StatusPill status="SKIPPED" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{t.customerName}</p>
                      <p className="text-xs text-slate-400">{t.serviceName}</p>
                    </div>
                    <EmberButton
                      size="sm"
                      className="w-full"
                      onClick={() => handleRecall(t)}
                    >
                      <RotateCcw className="h-4 w-4" />
                      Recall to {activeCounter.name}
                    </EmberButton>
                  </GlassCard>
                ))
              )}
            </div>
          }
        />

        {/* 4. SHIFT PERFORMANCE */}
        <Route
          path="performance"
          element={
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatBento
                  label="Tickets Served Today"
                  value={completedToday}
                  subtext="+14% vs yesterday"
                  icon={<CheckCircle2 className="h-5 w-5" />}
                  accent="amber"
                />
                <StatBento
                  label="Avg Service Time"
                  value="8.4 min"
                  subtext="Target: < 10 min"
                  icon={<Clock className="h-5 w-5" />}
                  accent="purple"
                />
                <StatBento
                  label="Customer Rating"
                  value="4.92 ★"
                  subtext="Based on 14 reviews"
                  icon={<Sparkles className="h-5 w-5" />}
                  accent="orange"
                />
              </div>

              <GlassCard className="space-y-4">
                <h3 className="font-display text-lg font-bold text-white">
                  Hourly Customers Served (Today)
                </h3>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={SHIFT_HOURLY_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                      <XAxis dataKey="hour" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0E0A21',
                          border: '1px solid rgba(146,0,245,0.35)',
                          borderRadius: '12px',
                          color: '#fff',
                        }}
                      />
                      <defs>
                        <linearGradient id="staffBarGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#FF6500" />
                          <stop offset="100%" stopColor="#5900E8" />
                        </linearGradient>
                      </defs>
                      <Bar dataKey="served" fill="url(#staffBarGrad)" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>
            </div>
          }
        />

        <Route path="*" element={<Navigate to="/staff" replace />} />
      </Routes>

      {/* Transfer Ticket Modal */}
      {transferModalOpen && activeTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <GlassCard ember className="w-full max-w-md space-y-5 relative">
            <button
              onClick={() => setTransferModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#FFB000]">
                Transfer Customer
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-white">
                Transfer {activeTicket.ticketNumber} ({activeTicket.customerName})
              </h3>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                Select Target Service
              </label>
              <select
                value={transferServiceId}
                onChange={(e) => setTransferServiceId(e.target.value)}
                className="v30-input"
              >
                {DEMO_SERVICES.map((s) => (
                  <option key={s.id} value={s.id} className="bg-[#0E0A21]">
                    {s.name} ({s.departmentName})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-3">
              <EmberButton
                variant="glass"
                className="flex-1"
                onClick={() => setTransferModalOpen(false)}
              >
                Cancel
              </EmberButton>
              <EmberButton className="flex-1" onClick={handleTransfer}>
                <ArrowRightLeft className="h-4 w-4" />
                Confirm Transfer
              </EmberButton>
            </div>
          </GlassCard>
        </div>
      )}
    </DashboardShell>
  );
}
