import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowRight,
  Building2,
  Clock,
  Layers,
  ShieldAlert,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { EmberButton, GlassCard, StatBento, StatusPill } from '../../components/ui';
import type { DemoService, DemoTicket } from '../../data/demoData';
import type { TicketPriority } from '../../types';

interface ServiceTicketHubProps {
  services: DemoService[];
  activeTicket: DemoTicket | null;
  onTicketIssued: (ticket: DemoTicket) => void;
}

const PRIORITIES: Array<{ value: TicketPriority; label: string; desc: string }> = [
  { value: 'NORMAL', label: 'Standard', desc: 'Regular FIFO queue' },
  { value: 'ELDERLY', label: 'Elderly / Accessibility', desc: 'Priority assistance' },
  { value: 'VIP', label: 'VIP Priority', desc: 'Fast-track lane' },
];

export function ServiceTicketHub({
  services,
  activeTicket,
  onTicketIssued,
}: ServiceTicketHubProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const organizations = useMemo(() => {
    const map = new Map<string, string>();
    services.forEach((s) => map.set(s.organizationId, s.organizationName));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [services]);

  const [selectedOrgId, setSelectedOrgId] = useState<string>(organizations[0]?.id ?? '');
  const [selectedServiceId, setSelectedServiceId] = useState<string>(services[0]?.id ?? '');
  const [priority, setPriority] = useState<TicketPriority>('NORMAL');
  const [notes, setNotes] = useState('');
  const [issuing, setIssuing] = useState(false);

  const filteredServices = useMemo(
    () =>
      selectedOrgId
        ? services.filter((s) => s.organizationId === selectedOrgId)
        : services,
    [services, selectedOrgId]
  );

  const selectedService =
    filteredServices.find((s) => s.id === selectedServiceId) ?? filteredServices[0];

  const handleIssueTicket = async () => {
    if (!selectedService) return;
    setIssuing(true);
    try {
      const res = await api.post('/tickets', {
        branchId: selectedService.branchId,
        serviceId: selectedService.id,
        customerName: user?.fullName,
        customerPhone: user?.phone ?? undefined,
        priority,
        notes: notes.trim() || undefined,
      });

      const created = res.data.data;
      const newTicket: DemoTicket = {
        id: created.id,
        ticketNumber: created.ticketNumber,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        branchId: selectedService.branchId,
        branchName: selectedService.branchName,
        organizationName: selectedService.organizationName,
        customerName: created.customerName || user?.fullName || 'Guest',
        status: created.status,
        priority: created.priority,
        position: created.position ?? 1,
        peopleAhead: created.peopleAhead ?? 0,
        estimatedWaitMinutes: created.estimatedWaitMinutes ?? selectedService.avgServiceMinutes,
        createdAt: created.createdAt || new Date().toISOString(),
      };

      onTicketIssued(newTicket);
      toast.success(`Digital Ticket ${newTicket.ticketNumber} issued!`);
      navigate('/portal/ticket');
    } catch {
      // Seamless interactive demo fallback when backend/Supabase is not yet connected
      const seq = Math.floor(29 + Math.random() * 40);
      const demoTicket: DemoTicket = {
        id: `tkt-demo-${Date.now()}`,
        ticketNumber: `${selectedService.prefix}-${String(seq).padStart(3, '0')}`,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        branchId: selectedService.branchId,
        branchName: selectedService.branchName,
        organizationName: selectedService.organizationName,
        customerName: user?.fullName || 'Customer',
        customerPhone: user?.phone ?? undefined,
        status: 'WAITING',
        priority,
        position: selectedService.waitingCount + 1,
        peopleAhead: selectedService.waitingCount,
        estimatedWaitMinutes: Math.max(
          Math.ceil(selectedService.waitingCount / Math.max(selectedService.activeCounters, 1)) *
            selectedService.avgServiceMinutes,
          5
        ),
        createdAt: new Date().toISOString(),
      };
      onTicketIssued(demoTicket);
      toast.success(`Digital Ticket ${demoTicket.ticketNumber} issued!`);
      navigate('/portal/ticket');
    } finally {
      setIssuing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Active Ticket Banner if customer already has one */}
      {activeTicket && (
        <GlassCard ember className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl ember-gradient font-mono text-lg font-extrabold text-white shadow-ember">
              {activeTicket.ticketNumber}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#FFB000]">
                  Active Queue Pass
                </p>
                <StatusPill status={activeTicket.status} />
              </div>
              <p className="mt-0.5 text-sm font-semibold text-white">
                {activeTicket.serviceName} · {activeTicket.organizationName}
              </p>
              <p className="text-xs text-slate-300">
                {activeTicket.peopleAhead ?? 0} people ahead · Est. wait ~
                {activeTicket.estimatedWaitMinutes ?? 10} min
              </p>
            </div>
          </div>
          <EmberButton size="sm" onClick={() => navigate('/portal/ticket')}>
            Track Live Pass
            <ArrowRight className="h-4 w-4" />
          </EmberButton>
        </GlassCard>
      )}

      {/* Quick Telemetry Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatBento
          label="Selected Organization"
          value={selectedService?.organizationName.split(' ')[0] ?? 'SmartQueue'}
          subtext={selectedService?.branchName}
          icon={<Building2 className="h-5 w-5" />}
          accent="purple"
        />
        <StatBento
          label="Live Waiting Queue"
          value={`${selectedService?.waitingCount ?? 0} Guests`}
          subtext={`${selectedService?.activeCounters ?? 1} Active Counters Online`}
          icon={<Users className="h-5 w-5" />}
          accent="orange"
        />
        <StatBento
          label="Estimated Wait"
          value={`~${
            selectedService
              ? Math.max(
                  Math.ceil(
                    selectedService.waitingCount / Math.max(selectedService.activeCounters, 1)
                  ) * selectedService.avgServiceMinutes,
                  4
                )
              : 10
          } min`}
          subtext={`Avg ${selectedService?.avgServiceMinutes ?? 10} min per customer`}
          icon={<Clock className="h-5 w-5" />}
          accent="amber"
        />
      </div>

      {/* Main 2-Column Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Organization & Service Selection */}
        <div className="lg:col-span-8 space-y-5">
          {/* Organization Pills */}
          <GlassCard>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FFB000] mb-3">
              Step 1 · Select Organization
            </p>
            <div className="flex flex-wrap gap-2.5">
              {organizations.map((org) => {
                const active = org.id === selectedOrgId;
                return (
                  <button
                    key={org.id}
                    onClick={() => {
                      setSelectedOrgId(org.id);
                      const first = services.find((s) => s.organizationId === org.id);
                      if (first) setSelectedServiceId(first.id);
                    }}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold border transition-all ${
                      active
                        ? 'ember-gradient text-white border-white/20 shadow-ember'
                        : 'bg-white/[0.04] text-slate-300 border-white/10 hover:border-[#9200F5]/40 hover:text-white'
                    }`}
                  >
                    <Building2 className="h-4 w-4" />
                    {org.name}
                  </button>
                );
              })}
            </div>
          </GlassCard>

          {/* Service Cards */}
          <GlassCard>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#C89BFF] mb-4">
              Step 2 · Choose Service
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredServices.map((srv) => {
                const isSelected = selectedService?.id === srv.id;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => setSelectedServiceId(srv.id)}
                    className={`text-left rounded-2xl p-4 border transition-all duration-200 ${
                      isSelected
                        ? 'v30-ember-card border-[#FF6500]/60'
                        : 'bg-white/[0.03] border-white/10 hover:border-[#9200F5]/40 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#5900E8]/25 border border-[#9200F5]/40 font-mono text-sm font-bold text-[#D9B8FF]">
                        {srv.prefix}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-[#FFB000] tabular-nums">
                        <Users className="h-3 w-3" />
                        {srv.waitingCount} waiting
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-white">
                      {srv.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-400 line-clamp-2">{srv.description}</p>
                    <div className="mt-3 pt-2.5 border-t border-white/[0.07] flex items-center justify-between text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3 w-3 text-[#9200F5]" />
                        {srv.departmentName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <Clock className="h-3 w-3 text-[#FF6500]" />
                        ~{srv.avgServiceMinutes}m/visit
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </GlassCard>
        </div>

        {/* Right: Priority & Instant Ticket Issue Panel */}
        <div className="lg:col-span-4">
          <GlassCard ember className="sticky top-24 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFB000]">
                  Step 3 · Confirm Pass
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  Digital Queue Ticket
                </h3>
              </div>
              <Sparkles className="h-5 w-5 text-[#FF6500]" />
            </div>

            {selectedService && (
              <div className="rounded-xl bg-black/30 border border-white/10 p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Organization</span>
                  <span className="font-semibold text-white">
                    {selectedService.organizationName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Branch</span>
                  <span className="text-slate-200">{selectedService.branchName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Service</span>
                  <span className="font-semibold text-[#FFB000]">{selectedService.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Ticket Prefix</span>
                  <span className="font-mono font-bold text-[#C89BFF]">
                    {selectedService.prefix}-XXX
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                Queue Priority
              </label>
              <div className="space-y-2">
                {PRIORITIES.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setPriority(p.value)}
                    className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                      priority === p.value
                        ? 'border-[#FFB000]/60 bg-[#FF6500]/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold">{p.label}</p>
                      <p className="text-[11px] text-slate-400">{p.desc}</p>
                    </div>
                    {priority === p.value && (
                      <ShieldAlert className="h-4 w-4 text-[#FFB000]" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Optional Note
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Follow-up visit, wheelchair needed..."
                className="v30-input text-xs"
              />
            </div>

            <EmberButton
              size="lg"
              className="w-full"
              loading={issuing}
              onClick={handleIssueTicket}
            >
              <Ticket className="h-5 w-5" />
              Get Digital Ticket Now
            </EmberButton>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
