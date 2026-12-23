import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Maximize2,
  Minimize2,
  Radio,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { api } from '../../api/client';
import { useSocket } from '../../context/SocketContext';
import { BrandLogo, EmberButton, GlassCard, StatusPill } from '../../components/ui';

interface DisplayTicket {
  id: string;
  ticketNumber: string;
  counterName: string;
  serviceName: string;
  priority: string;
  status: string;
}

const INITIAL_SERVING: DisplayTicket[] = [
  {
    id: 'ds-1',
    ticketNumber: 'A-025',
    counterName: 'Counter 03',
    serviceName: 'General Consultation',
    priority: 'NORMAL',
    status: 'CALLED',
  },
  {
    id: 'ds-2',
    ticketNumber: 'B-011',
    counterName: 'Counter 01',
    serviceName: 'Lab & Diagnostics',
    priority: 'APPOINTMENT',
    status: 'SERVING',
  },
  {
    id: 'ds-3',
    ticketNumber: 'C-018',
    counterName: 'Counter 02',
    serviceName: 'Pharmacy Pickup',
    priority: 'NORMAL',
    status: 'SERVING',
  },
];

const INITIAL_UP_NEXT: DisplayTicket[] = [
  {
    id: 'up-1',
    ticketNumber: 'A-026',
    counterName: '',
    serviceName: 'General Consultation',
    priority: 'APPOINTMENT',
    status: 'WAITING',
  },
  {
    id: 'up-2',
    ticketNumber: 'A-027',
    counterName: '',
    serviceName: 'General Consultation',
    priority: 'ELDERLY',
    status: 'WAITING',
  },
  {
    id: 'up-3',
    ticketNumber: 'B-012',
    counterName: '',
    serviceName: 'Lab & Diagnostics',
    priority: 'VIP',
    status: 'WAITING',
  },
  {
    id: 'up-4',
    ticketNumber: 'A-028',
    counterName: '',
    serviceName: 'General Consultation',
    priority: 'NORMAL',
    status: 'WAITING',
  },
  {
    id: 'up-5',
    ticketNumber: 'C-019',
    counterName: '',
    serviceName: 'Pharmacy Pickup',
    priority: 'NORMAL',
    status: 'WAITING',
  },
];

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880]; // D5 -> A5 crisp chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.16);
      gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.48);
    });
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

export default function DisplayScreen() {
  const { branchId = 'demo-branch-hq' } = useParams();
  const { socket, connected } = useSocket();

  const [orgName, setOrgName] = useState('Banadir Specialist Hospital');
  const [branchName, setBranchName] = useState('Main Hospital Branch (KM4)');
  const [nowServing, setNowServing] = useState<DisplayTicket[]>(INITIAL_SERVING);
  const [upNext, setUpNext] = useState<DisplayTicket[]>(INITIAL_UP_NEXT);
  const [waitingTotal, setWaitingTotal] = useState(8);
  const [estWait, setEstWait] = useState(12);
  const [audioOn, setAudioOn] = useState(true);
  const [flashCall, setFlashCall] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clock, setClock] = useState(() => new Date());

  // Live digital clock
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const announceTicket = (text: string) => {
    setFlashCall(true);
    setTimeout(() => setFlashCall(false), 1800);
    if (!audioOn) return;
    playChime();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 0.92;
        window.speechSynthesis.speak(u);
      } catch {
        // Ignore
      }
    }
  };

  // Fetch initial display feed & subscribe to Socket.IO branch room
  useEffect(() => {
    socket.emit('join:branch', { branchId });

    api
      .get(`/display/${branchId}`)
      .then((res) => {
        const d = res.data?.data;
        if (!d) return;
        if (d.organization?.name) setOrgName(d.organization.name);
        if (d.branch?.name) setBranchName(d.branch.name);
        if (d.summary) {
          setWaitingTotal(d.summary.peopleWaiting ?? 0);
          setEstWait(d.summary.estimatedWaitMinutes ?? 0);
        }
        if (Array.isArray(d.nowServing) && d.nowServing.length > 0) {
          setNowServing(
            d.nowServing.map((t: any) => ({
              id: t.id,
              ticketNumber: t.ticketNumber,
              counterName: t.counter?.name ?? 'Counter',
              serviceName: t.service?.name ?? 'Service',
              priority: t.priority,
              status: t.status,
            }))
          );
        }
        if (Array.isArray(d.upNext) && d.upNext.length > 0) {
          setUpNext(
            d.upNext.map((t: any) => ({
              id: t.id,
              ticketNumber: t.ticketNumber,
              counterName: '',
              serviceName: t.service?.name ?? 'Service',
              priority: t.priority,
              status: t.status,
            }))
          );
        }
      })
      .catch(() => {});

    const onCalled = (payload: {
      ticketId: string;
      ticketNumber: string;
      counterName: string;
      serviceName: string;
      audioText: string;
    }) => {
      const calledItem: DisplayTicket = {
        id: payload.ticketId,
        ticketNumber: payload.ticketNumber,
        counterName: payload.counterName,
        serviceName: payload.serviceName,
        priority: 'NORMAL',
        status: 'CALLED',
      };
      setNowServing((prev) => [
        calledItem,
        ...prev.filter((t) => t.id !== payload.ticketId && t.counterName !== payload.counterName),
      ]);
      setUpNext((prev) => prev.filter((t) => t.id !== payload.ticketId));
      announceTicket(payload.audioText);
    };

    const onQueueUpdated = (snap: any) => {
      if (snap?.summary) {
        setWaitingTotal(snap.summary.peopleWaiting ?? 0);
        setEstWait(snap.summary.estimatedWaitMinutes ?? 0);
      }
      if (Array.isArray(snap?.waitingTickets)) {
        setUpNext(
          snap.waitingTickets.slice(0, 6).map((t: any) => ({
            id: t.id,
            ticketNumber: t.ticketNumber,
            counterName: '',
            serviceName: t.service?.name ?? 'Service',
            priority: t.priority,
            status: t.status,
          }))
        );
      }
    };

    socket.on('ticket:called', onCalled);
    socket.on('ticket:recalled', onCalled);
    socket.on('queue:updated', onQueueUpdated);

    return () => {
      socket.off('ticket:called', onCalled);
      socket.off('ticket:recalled', onCalled);
      socket.off('queue:updated', onQueueUpdated);
    };
  }, [branchId, socket, audioOn]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleDemoCall = () => {
    const next = upNext[0];
    if (!next) return;
    const promoted: DisplayTicket = {
      ...next,
      counterName: 'Counter 03',
      status: 'CALLED',
    };
    setNowServing((prev) => [promoted, ...prev.slice(0, 2)]);
    setUpNext((prev) => [
      ...prev.slice(1),
      {
        id: `up-${Date.now()}`,
        ticketNumber: `A-0${Math.floor(29 + Math.random() * 50)}`,
        counterName: '',
        serviceName: 'General Consultation',
        priority: 'NORMAL',
        status: 'WAITING',
      },
    ]);
    announceTicket(`Ticket ${promoted.ticketNumber}, please proceed to ${promoted.counterName}`);
  };

  const heroTicket = nowServing[0];

  return (
    <div className="min-h-screen bg-[#05030E] v30-grid-bg text-white flex flex-col justify-between relative overflow-hidden">
      {/* Ambient TV Glow Orbs */}
      <div className="pointer-events-none fixed -top-36 -left-36 h-[560px] w-[560px] rounded-full bg-[#5900E8]/25 blur-[160px]" />
      <div className="pointer-events-none fixed -bottom-36 -right-36 h-[560px] w-[560px] rounded-full bg-[#FF6500]/20 blur-[160px]" />

      {/* TOP BRANDED TV HEADER */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#080518]/85 px-6 py-4 backdrop-blur-2xl">
        <div className="flex items-center gap-4">
          <BrandLogo size="sm" />
          <div className="border-l border-white/15 pl-4">
            <h1 className="font-display text-lg sm:text-xl font-bold text-white">{orgName}</h1>
            <p className="text-xs text-[#FFB000] font-medium">{branchName}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Live Clock */}
          <div className="hidden sm:flex items-center gap-2.5 rounded-xl bg-white/[0.05] border border-white/10 px-4 py-2">
            <Clock className="h-4 w-4 text-[#FF6500]" />
            <div className="text-right">
              <p className="font-mono text-base font-extrabold text-white tabular-nums leading-none">
                {clock.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {clock.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>

          <span
            className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              connected
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-[#FFB000]/35 bg-[#FFB000]/10 text-[#FFB000]'
            }`}
          >
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            {connected ? 'Live Feed' : 'Demo Signage'}
          </span>

          <EmberButton size="sm" variant="ember" onClick={handleDemoCall}>
            <Zap className="h-3.5 w-3.5" />
            Test Call
          </EmberButton>

          <button
            onClick={() => setAudioOn((v) => !v)}
            className="rounded-xl border border-white/15 bg-white/[0.05] p-2.5 text-slate-200 hover:border-[#FFB000]/50 hover:text-[#FFB000]"
            title="Toggle Audio Announcements"
          >
            {audioOn ? <Volume2 className="h-4 w-4 text-[#FFB000]" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="rounded-xl border border-white/15 bg-white/[0.05] p-2.5 text-slate-200 hover:border-[#9200F5]/50 hover:text-white"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          <Link
            to="/"
            className="rounded-xl border border-white/15 bg-white/[0.05] p-2.5 text-slate-300 hover:text-white"
            title="Back to Home"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* MAIN TV STAGE */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 max-w-[1800px] w-full mx-auto items-stretch">
        {/* LEFT 7 COLS — GIANT NOW SERVING HERO */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div
            className={`flex-1 rounded-3xl p-8 sm:p-10 flex flex-col justify-between transition-all duration-500 ${
              flashCall
                ? 'v30-ember-card ring-4 ring-[#FFB000]/80 scale-[1.01]'
                : 'v30-ember-card'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2.5 rounded-full ember-gradient px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.22em] text-white shadow-ember">
                <Sparkles className="h-4 w-4" />
                Now Serving
              </div>
              <StatusPill status={heroTicket?.status ?? 'CALLED'} />
            </div>

            {heroTicket ? (
              <div className="my-8 text-center">
                <p className="font-mono text-7xl sm:text-8xl xl:text-[9.5rem] font-extrabold leading-none tracking-tight ember-text tabular-nums drop-shadow-[0_10px_40px_rgba(255,101,0,0.35)]">
                  {heroTicket.ticketNumber}
                </p>
                <div className="mt-6 inline-flex items-center gap-3 rounded-2xl bg-white/[0.08] border border-[#FFB000]/40 px-7 py-3.5">
                  <span className="text-sm uppercase tracking-[0.2em] text-slate-300">
                    Proceed To
                  </span>
                  <span className="font-display text-2xl sm:text-4xl font-extrabold text-[#FFB000]">
                    {heroTicket.counterName}
                  </span>
                </div>
                <p className="mt-4 text-lg font-medium text-slate-300">{heroTicket.serviceName}</p>
              </div>
            ) : (
              <div className="my-12 text-center text-slate-400 text-xl">
                Waiting for next counter call...
              </div>
            )}

            {/* Other Active Counters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5 border-t border-white/10">
              {nowServing.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-black/40 border border-white/10 px-4 py-3 flex items-center justify-between"
                >
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      {item.counterName}
                    </p>
                    <p className="font-mono text-2xl font-extrabold text-white tabular-nums">
                      {item.ticketNumber}
                    </p>
                  </div>
                  <span className="text-[11px] text-[#FFB000] font-semibold text-right max-w-[100px] truncate">
                    {item.serviceName}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT 5 COLS — UP NEXT WAITING QUEUE */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <GlassCard className="flex-1 flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C89BFF]">
                    Queue Board
                  </p>
                  <h2 className="font-display text-2xl font-bold text-white">Up Next</h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#5900E8]/20 border border-[#9200F5]/40 px-3 py-1.5 text-xs font-bold text-[#D9B8FF] tabular-nums">
                  <Users className="h-4 w-4" />
                  {waitingTotal} Waiting
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {upNext.slice(0, 5).map((item, idx) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between rounded-2xl border px-5 py-4 transition-all ${
                      idx === 0
                        ? 'border-[#FF6500]/50 bg-gradient-to-r from-[#5900E8]/25 to-[#FF6500]/15'
                        : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-3xl font-extrabold text-white tabular-nums">
                        {item.ticketNumber}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-white">{item.serviceName}</p>
                        <p className="text-xs text-slate-400">
                          {idx === 0 ? 'Next to be called' : `Position #${idx + 1}`}
                        </p>
                      </div>
                    </div>
                    <StatusPill status={item.priority} />
                  </div>
                ))}
              </div>
            </div>

            {/* Wait Time Footer */}
            <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-sm">
              <span className="text-slate-400">Estimated Waiting Time</span>
              <span className="font-mono text-xl font-extrabold text-[#FFB000] tabular-nums">
                ~{estWait} min
              </span>
            </div>
          </GlassCard>
        </div>
      </main>

      {/* BOTTOM ANNOUNCEMENT TICKER */}
      <footer className="relative z-10 border-t border-white/10 bg-[#080518]/90 px-6 py-3 flex items-center justify-between text-xs text-slate-300">
        <div className="flex items-center gap-3">
          <span className="rounded-md ember-gradient px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
            SmartQueue Live
          </span>
          <span>
            Please keep your digital ticket ready and proceed promptly when your ticket number is
            announced.
          </span>
        </div>
        <span className="hidden sm:inline font-semibold text-[#FFB000]">
          Queue Smarter. Save Time.
        </span>
      </footer>
    </div>
  );
}
