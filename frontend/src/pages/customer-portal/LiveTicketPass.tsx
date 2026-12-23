import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  BellRing,
  Building2,
  Clock,
  MapPin,
  Ticket,
  Users,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { api } from '../../api/client';
import { useSocket } from '../../context/SocketContext';
import { EmberButton, GlassCard, StatusPill } from '../../components/ui';
import type { DemoTicket } from '../../data/demoData';

interface LiveTicketPassProps {
  ticket: DemoTicket | null;
  onUpdateTicket: (updated: DemoTicket) => void;
  onCancelTicket: (ticketId: string) => void;
}

export function LiveTicketPass({
  ticket,
  onUpdateTicket,
  onCancelTicket,
}: LiveTicketPassProps) {
  const navigate = useNavigate();
  const { socket } = useSocket();
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const announce = (text: string) => {
    if (!audioEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.96;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore browser speech blocks
    }
  };

  useEffect(() => {
    if (!ticket) return;
    socket.emit('join:ticket', { ticketId: ticket.id });
    socket.emit('join:branch', { branchId: ticket.branchId });

    const onCalled = (payload: {
      ticketId: string;
      counterName: string;
      audioText: string;
    }) => {
      if (payload.ticketId === ticket.id) {
        onUpdateTicket({
          ...ticket,
          status: 'CALLED',
          counterName: payload.counterName,
          peopleAhead: 0,
          position: 1,
          estimatedWaitMinutes: 0,
        });
        toast.success(`It's your turn! Proceed to ${payload.counterName}`);
        announce(payload.audioText);
      }
    };

    const onStatusChanged = (payload: { ticketId: string; status: DemoTicket['status'] }) => {
      if (payload.ticketId === ticket.id) {
        onUpdateTicket({ ...ticket, status: payload.status });
      }
    };

    socket.on('ticket:called', onCalled);
    socket.on('ticket:status_changed', onStatusChanged);

    return () => {
      socket.off('ticket:called', onCalled);
      socket.off('ticket:status_changed', onStatusChanged);
    };
  }, [socket, ticket, audioEnabled]);

  if (!ticket) {
    return (
      <GlassCard className="p-10 text-center max-w-xl mx-auto space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#5900E8]/20 border border-[#9200F5]/35">
          <Ticket className="h-8 w-8 text-[#C89BFF]" />
        </div>
        <h2 className="font-display text-2xl font-bold text-white">No Active Ticket Yet</h2>
        <p className="text-sm text-slate-400">
          Pick an organization and service to get an instant digital ticket and track your turn
          live from anywhere.
        </p>
        <EmberButton onClick={() => navigate('/portal')}>Get Digital Ticket</EmberButton>
      </GlassCard>
    );
  }

  const isCalledOrServing = ticket.status === 'CALLED' || ticket.status === 'SERVING';
  const peopleAhead = isCalledOrServing ? 0 : ticket.peopleAhead ?? 2;
  const progressPct = isCalledOrServing
    ? 100
    : Math.max(15, Math.min(92, Math.round(100 - peopleAhead * 18)));
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await api.post(`/tickets/${ticket.id}/cancel`);
    } catch {
      // Allow demo cancel
    } finally {
      onCancelTicket(ticket.id);
      toast.info(`Ticket ${ticket.ticketNumber} cancelled`);
      setCancelling(false);
    }
  };

  const handleSimulateCall = () => {
    const updated: DemoTicket = {
      ...ticket,
      status: 'CALLED',
      counterName: 'Counter 03',
      peopleAhead: 0,
      position: 1,
      estimatedWaitMinutes: 0,
    };
    onUpdateTicket(updated);
    toast.success(`Ticket ${ticket.ticketNumber} called to Counter 03!`);
    announce(`Ticket ${ticket.ticketNumber}, please proceed to Counter 3`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Urgent Full-Width Call Banner */}
      {isCalledOrServing && (
        <div className="rounded-2xl ember-gradient p-[1px] shadow-ember animate-pulse">
          <div className="rounded-2xl bg-[#120826]/90 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF6500]/25 border border-[#FFB000]/50">
                <BellRing className="h-6 w-6 text-[#FFB000]" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFB000]">
                  It&apos;s Your Turn!
                </p>
                <p className="text-base font-bold text-white">
                  Please proceed immediately to{' '}
                  <span className="text-[#FFB000]">{ticket.counterName || 'Counter 03'}</span>
                </p>
              </div>
            </div>
            <StatusPill status={ticket.status} />
          </div>
        </div>
      )}

      {/* Holographic V30 + Ember Digital Ticket Card */}
      <GlassCard ember className="p-6 sm:p-8 relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#FF6500]/20 blur-[90px]" />
        <div className="pointer-events-none absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-[#5900E8]/25 blur-[90px]" />

        <div className="relative grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left Ticket Info */}
          <div className="md:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusPill status={ticket.status} />
              <StatusPill status={ticket.priority} />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-400">
                Your Digital Ticket Number
              </p>
              <p className="mt-1 font-mono text-6xl sm:text-7xl font-extrabold tracking-tight ember-text tabular-nums">
                {ticket.ticketNumber}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
                <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-[#9200F5]" /> Organization
                </p>
                <p className="mt-1 text-sm font-semibold text-white">{ticket.organizationName}</p>
              </div>
              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
                <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#FF6500]" /> Branch & Service
                </p>
                <p className="mt-1 text-sm font-semibold text-white">{ticket.serviceName}</p>
                <p className="text-[11px] text-slate-400">{ticket.branchName}</p>
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <EmberButton
                variant="glass"
                size="sm"
                onClick={() => setAudioEnabled((v) => !v)}
              >
                {audioEnabled ? (
                  <>
                    <Volume2 className="h-4 w-4 text-[#FFB000]" /> Voice Alert On
                  </>
                ) : (
                  <>
                    <VolumeX className="h-4 w-4 text-slate-400" /> Voice Alert Muted
                  </>
                )}
              </EmberButton>

              {!isCalledOrServing && (
                <EmberButton variant="royal" size="sm" onClick={handleSimulateCall}>
                  <Zap className="h-4 w-4" />
                  Simulate Counter Call
                </EmberButton>
              )}

              {ticket.status === 'WAITING' && (
                <EmberButton
                  variant="danger"
                  size="sm"
                  loading={cancelling}
                  onClick={handleCancel}
                >
                  <XCircle className="h-4 w-4" />
                  Leave Queue
                </EmberButton>
              )}
            </div>
          </div>

          {/* Right Circular Progress Telemetry Ring */}
          <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl bg-black/30 border border-white/10 p-6">
            <div className="relative h-36 w-36 flex items-center justify-center">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 140 140">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="10"
                  fill="none"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  stroke="url(#emberRingGrad)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700"
                />
                <defs>
                  <linearGradient id="emberRingGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#5900E8" />
                    <stop offset="50%" stopColor="#FF6500" />
                    <stop offset="100%" stopColor="#FFB000" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-3xl font-extrabold text-white tabular-nums">
                  {isCalledOrServing ? 'NOW' : `#${ticket.position ?? peopleAhead + 1}`}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FFB000]">
                  {isCalledOrServing ? ticket.counterName || 'Counter 03' : 'In Queue'}
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 w-full">
              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 text-center">
                <Users className="h-4 w-4 text-[#C89BFF] mx-auto" />
                <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                  {peopleAhead}
                </p>
                <p className="text-[10px] text-slate-400">People Ahead</p>
              </div>
              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 text-center">
                <Clock className="h-4 w-4 text-[#FFB000] mx-auto" />
                <p className="mt-1 font-mono text-lg font-bold text-white tabular-nums">
                  {isCalledOrServing ? '0m' : `${ticket.estimatedWaitMinutes ?? 12}m`}
                </p>
                <p className="text-[10px] text-slate-400">Est. Wait</p>
              </div>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
