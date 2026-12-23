import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarClock,
  Check,
  Clock,
  Headphones,
  Layers,
  Monitor,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  Volume2,
  Zap,
} from 'lucide-react';
import { api } from '../../api/client';
import { DEMO_ACCOUNTS, useAuth } from '../../context/AuthContext';
import { BrandLogo, EmberButton, GlassCard, StatusPill } from '../../components/ui';
import type { OrganizationItem, SubscriptionPlan, UserRole } from '../../types';

const FALLBACK_ORGS: OrganizationItem[] = [
  {
    id: 'demo-org-hospital',
    name: 'Banadir Specialist Hospital',
    slug: 'banadir-specialist-hospital',
    industry: 'Healthcare',
    address: 'KM4, Mogadishu, Somalia',
    primaryColor: '#5900E8',
    isActive: true,
    branches: [{ id: 'demo-branch-hq', name: 'Main Hospital Branch (KM4)', code: 'BSH-HQ' }],
    _count: { branches: 3, users: 42 },
  },
  {
    id: 'demo-org-bank',
    name: 'Premier Somali Bank',
    slug: 'premier-somali-bank',
    industry: 'Banking & Finance',
    address: 'Maka Al-Mukarama Rd, Mogadishu',
    primaryColor: '#FF6500',
    isActive: true,
    branches: [{ id: 'demo-branch-bank', name: 'Headquarters Branch', code: 'PSB-HQ' }],
    _count: { branches: 6, users: 85 },
  },
];

const FALLBACK_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Free',
    tier: 'FREE',
    monthlyPrice: 0,
    yearlyPrice: 0,
    maxBranches: 1,
    maxStaff: 3,
    maxServices: 5,
    features: ['Basic digital queue', 'Live display screen', 'Up to 100 tickets/day'],
  },
  {
    id: 'starter',
    name: 'Starter',
    tier: 'STARTER',
    monthlyPrice: 49,
    yearlyPrice: 490,
    maxBranches: 2,
    maxStaff: 15,
    maxServices: 15,
    features: ['Online appointments', 'Basic analytics reports', 'In-app & email alerts'],
  },
  {
    id: 'pro',
    name: 'Professional',
    tier: 'PROFESSIONAL',
    monthlyPrice: 129,
    yearlyPrice: 1290,
    maxBranches: 10,
    maxStaff: 60,
    maxServices: 50,
    features: [
      'Multi-branch command',
      'Priority & VIP queues',
      'Advanced analytics & CSV export',
      'Real-time Socket.IO signage',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tier: 'ENTERPRISE',
    monthlyPrice: 299,
    yearlyPrice: 2990,
    maxBranches: 100,
    maxStaff: 500,
    maxServices: 500,
    features: ['Unlimited scale', 'Custom branding', 'SMS & WhatsApp hooks', 'Dedicated SLA'],
  },
];

const DASHBOARD_CARDS: Array<{
  title: string;
  role: UserRole | 'DISPLAY';
  route: string;
  desc: string;
  icon: React.ReactNode;
  accent: string;
}> = [
  {
    title: 'Customer Portal',
    role: 'CUSTOMER',
    route: '/portal',
    desc: 'Instant digital tickets, live position tracker, online appointment booking & feedback.',
    icon: <Ticket className="h-5 w-5" />,
    accent: 'from-[#5900E8]/30 to-[#9200F5]/10 text-[#C8A6FF]',
  },
  {
    title: 'Staff / Agent Console',
    role: 'STAFF',
    route: '/staff',
    desc: 'Call Next, Start Serving, Recall, Skip, Transfer & Complete with 1-click counter controls.',
    icon: <Headphones className="h-5 w-5" />,
    accent: 'from-[#FF6500]/30 to-[#FFB000]/10 text-[#FFB000]',
  },
  {
    title: 'Receptionist Desk',
    role: 'RECEPTIONIST',
    route: '/reception',
    desc: 'Fast 3-second walk-in ticket issuing, appointment check-ins & floor queue monitoring.',
    icon: <CalendarClock className="h-5 w-5" />,
    accent: 'from-[#9200F5]/30 to-[#FF6500]/10 text-[#E0A8FF]',
  },
  {
    title: 'Organization Admin',
    role: 'ORG_ADMIN',
    route: '/admin',
    desc: 'Branches, departments, services, staff performance, peak-hour analytics & CSV export.',
    icon: <Building2 className="h-5 w-5" />,
    accent: 'from-[#5900E8]/30 to-[#FF6500]/15 text-[#B894FF]',
  },
  {
    title: 'Super Admin Command',
    role: 'SUPER_ADMIN',
    route: '/super-admin',
    desc: 'Multi-tenant SaaS management, subscription plans, global metrics & security audit logs.',
    icon: <ShieldCheck className="h-5 w-5" />,
    accent: 'from-[#FFB000]/25 to-[#FF6500]/15 text-[#FFD166]',
  },
  {
    title: 'Live TV Display Screen',
    role: 'DISPLAY',
    route: '/display',
    desc: 'Fullscreen high-contrast waiting room signage with animated calls & audio announcements.',
    icon: <Monitor className="h-5 w-5" />,
    accent: 'from-[#FF6500]/35 to-[#9200F5]/20 text-[#FF9B5C]',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { loginDemoRole } = useAuth();
  const [yearly, setYearly] = useState(false);

  // Interactive Hero Live Queue Simulation
  const [simSeq, setSimSeq] = useState(25);
  const [simFlash, setSimFlash] = useState(false);

  const { data: orgs } = useQuery<OrganizationItem[]>({
    queryKey: ['public-organizations'],
    queryFn: async () => {
      try {
        const res = await api.get('/organizations');
        return res.data?.data?.length ? res.data.data : FALLBACK_ORGS;
      } catch {
        return FALLBACK_ORGS;
      }
    },
    initialData: FALLBACK_ORGS,
  });

  const { data: plans } = useQuery<SubscriptionPlan[]>({
    queryKey: ['public-plans'],
    queryFn: async () => {
      try {
        const res = await api.get('/subscriptions');
        return res.data?.data?.length ? res.data.data : FALLBACK_PLANS;
      } catch {
        return FALLBACK_PLANS;
      }
    },
    initialData: FALLBACK_PLANS,
  });

  const handleSimulateNext = () => {
    setSimSeq((prev) => (prev >= 32 ? 25 : prev + 1));
    setSimFlash(true);
    setTimeout(() => setSimFlash(false), 600);
  };

  const handleLaunchDashboard = async (role: UserRole | 'DISPLAY', route: string) => {
    if (role === 'DISPLAY') {
      navigate('/display');
      return;
    }
    await loginDemoRole(role);
    navigate(route);
  };

  return (
    <div className="min-h-screen bg-[#070512] v30-grid-bg text-white relative overflow-hidden">
      {/* Ambient Ember & Royal Purple Background Orbs */}
      <div className="pointer-events-none fixed -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-[#5900E8]/20 blur-[140px]" />
      <div className="pointer-events-none fixed top-20 -right-40 h-[480px] w-[480px] rounded-full bg-[#FF6500]/15 blur-[140px]" />

      {/* Sticky V30 Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#070512]/75 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <BrandLogo size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#dashboards" className="hover:text-white transition-colors">
              6 Dashboards
            </a>
            <a href="#organizations" className="hover:text-white transition-colors">
              Organizations
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
            <Link
              to="/display"
              className="inline-flex items-center gap-1.5 text-[#FFB000] hover:text-[#FF6500] transition-colors"
            >
              <Monitor className="h-4 w-4" />
              TV Display
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login">
              <EmberButton variant="glass" size="sm">
                Sign In
              </EmberButton>
            </Link>
            <Link to="/register">
              <EmberButton variant="ember" size="sm">
                Get Started
                <ArrowRight className="h-3.5 w-3.5" />
              </EmberButton>
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative mx-auto max-w-7xl px-4 pt-14 pb-20 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#9200F5]/35 bg-[#5900E8]/15 px-3.5 py-1.5 text-xs font-semibold text-[#D9B8FF]">
              <Sparkles className="h-3.5 w-3.5 text-[#FFB000]" />
              V30 + Ember Real-Time Queue Operating System
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.06] tracking-tight">
              Queue Smarter.{' '}
              <span className="ember-text">Save Time.</span>
            </h1>

            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-slate-300">
              Eliminate long waiting lines across Hospitals, Banks, Universities, and Government
              offices. Issue digital tickets, book appointments, call customers in real time, and
              command live analytics from one unified platform.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <EmberButton
                size="lg"
                onClick={() => handleLaunchDashboard('CUSTOMER', '/portal')}
              >
                <Ticket className="h-5 w-5" />
                Get Digital Ticket
              </EmberButton>
              <Link to="/login">
                <EmberButton variant="glass" size="lg">
                  Explore All 6 Dashboards
                  <ArrowRight className="h-4 w-4" />
                </EmberButton>
              </Link>
            </div>

            {/* Telemetry Strip */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/[0.08]">
              <div>
                <p className="font-display text-2xl font-bold text-white tabular-nums">68%</p>
                <p className="text-xs text-slate-400">Shorter Wait Times</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#FFB000] tabular-nums">
                  &lt; 50ms
                </p>
                <p className="text-xs text-slate-400">Socket.IO Live Sync</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#C89BFF] tabular-nums">6</p>
                <p className="text-xs text-slate-400">Dedicated Role Portals</p>
              </div>
            </div>
          </div>

          {/* Right Interactive V30 + Ember Live Queue Telemetry Stage */}
          <div className="lg:col-span-6">
            <GlassCard ember className="p-6 sm:p-7 overflow-hidden">
              {/* Top Bar */}
              <div className="flex items-center justify-between gap-3 pb-5 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl ember-gradient shadow-ember">
                    <Activity className="h-5 w-5 text-white" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">SmartQueue Live Telemetry</p>
                    <p className="text-xs text-slate-400">Banadir Specialist Hospital · KM4</p>
                  </div>
                </div>
                <StatusPill status="CALLED" />
              </div>

              {/* 4 Mini KPI Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-5">
                <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">Current</p>
                  <p className="mt-1 font-mono text-xl font-bold text-[#FFB000] tabular-nums">
                    A-0{simSeq}
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">Waiting</p>
                  <p className="mt-1 font-mono text-xl font-bold text-white tabular-nums">08</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">Est. Wait</p>
                  <p className="mt-1 font-mono text-xl font-bold text-[#C8A6FF] tabular-nums">
                    12m
                  </p>
                </div>
                <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">Counters</p>
                  <p className="mt-1 font-mono text-xl font-bold text-emerald-300 tabular-nums">
                    03
                  </p>
                </div>
              </div>

              {/* Now Serving Stage */}
              <div
                className={`rounded-2xl border p-5 transition-all duration-300 ${
                  simFlash
                    ? 'border-[#FFB000] bg-gradient-to-r from-[#5900E8]/40 via-[#FF6500]/30 to-[#FFB000]/20 scale-[1.01]'
                    : 'border-[#9200F5]/30 bg-gradient-to-r from-[#5900E8]/25 via-[#130C2A]/90 to-[#FF6500]/15'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FFB000]">
                      Now Serving
                    </p>
                    <p className="mt-1 font-mono text-4xl sm:text-5xl font-extrabold tracking-tight text-white tabular-nums">
                      A-0{simSeq}
                    </p>
                    <p className="mt-1 text-sm text-slate-300">
                      General Consultation · <span className="text-white font-semibold">Counter 03</span>
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF6500]/20 border border-[#FF6500]/40 px-3 py-1 text-xs font-semibold text-[#FFB000]">
                      <Volume2 className="h-3.5 w-3.5" />
                      Audio On
                    </span>
                    <EmberButton size="sm" onClick={handleSimulateNext}>
                      <Zap className="h-3.5 w-3.5" />
                      Simulate Call Next
                    </EmberButton>
                  </div>
                </div>
              </div>

              {/* Next Tickets Queue */}
              <div className="mt-4 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Up Next in Queue
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {[simSeq + 1, simSeq + 2, simSeq + 3].map((num, idx) => (
                    <div
                      key={num}
                      className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/[0.08] px-3 py-2.5"
                    >
                      <span className="font-mono text-sm font-bold text-white tabular-nums">
                        A-0{num}
                      </span>
                      <span className="text-[10px] font-semibold text-[#FFB000]">
                        {idx === 1 ? 'ELDERLY' : 'WAITING'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* 6 DASHBOARDS BENTO SHOWCASE */}
      <section id="dashboards" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF6500]">
              Unified Multi-Role Architecture
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
              6 Purpose-Built Dashboards
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-400">
            Click any workspace below to instantly preview it with one-click demo access.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {DASHBOARD_CARDS.map((card) => (
            <GlassCard
              key={card.title}
              className="group flex flex-col justify-between hover:border-[#FF6500]/45 hover:-translate-y-1 cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br border border-white/10 ${card.accent}`}
                  >
                    {card.icon}
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">{card.route}</span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-white group-hover:text-[#FFB000] transition-colors">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{card.desc}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">
                  {card.role === 'DISPLAY' ? 'Public Signage' : DEMO_ACCOUNTS[card.role].label}
                </span>
                <button
                  onClick={() => handleLaunchDashboard(card.role, card.route)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFB000] hover:text-[#FF6500] transition-colors"
                >
                  Open Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* ACTIVE ORGANIZATIONS */}
      <section id="organizations" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9200F5]">
            Live Directory
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-white">
            Featured Organizations on SmartQueue
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {orgs.map((org) => (
            <GlassCard key={org.id} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border border-white/15 p-3"
                  style={{ backgroundColor: `${org.primaryColor}25` }}
                >
                  <Building2 className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB000]">
                    {org.industry}
                  </p>
                  <h3 className="font-display text-lg font-bold text-white">{org.name}</h3>
                  <p className="text-xs text-slate-400">
                    {org.address || 'Mogadishu'} · {org._count?.branches ?? org.branches?.length ?? 1} Branches
                  </p>
                </div>
              </div>
              <EmberButton
                variant="glass"
                size="sm"
                onClick={() => handleLaunchDashboard('CUSTOMER', '/portal')}
              >
                Join Queue
              </EmberButton>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* SAAS PRICING */}
      <section id="pricing" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FFB000]">
              SaaS Subscription Plans
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
              Built to Scale Every Organization
            </h2>
          </div>

          <div className="inline-flex items-center rounded-xl border border-white/10 bg-white/[0.04] p-1">
            <button
              onClick={() => setYearly(false)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
                !yearly ? 'ember-gradient text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setYearly(true)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
                yearly ? 'ember-gradient text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Yearly (Save 17%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {plans.map((plan) => {
            const isPopular = plan.tier === 'PROFESSIONAL';
            const price = yearly ? Number(plan.yearlyPrice) : Number(plan.monthlyPrice);
            return (
              <GlassCard
                key={plan.id}
                ember={isPopular}
                className="flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-white">{plan.name}</h3>
                    {isPopular && (
                      <span className="rounded-full ember-gradient px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        Popular
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="font-display text-4xl font-bold text-white tabular-nums">
                      ${price}
                    </span>
                    <span className="text-xs text-slate-400">/{yearly ? 'yr' : 'mo'}</span>
                  </div>
                  <div className="mt-4 flex items-center gap-3 text-xs text-slate-300 border-y border-white/10 py-2.5">
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-[#9200F5]" />
                      {plan.maxBranches} Branches
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#FF6500]" />
                      {plan.maxStaff} Staff
                    </span>
                  </div>
                  <ul className="mt-4 space-y-2.5">
                    {(Array.isArray(plan.features) ? plan.features : []).map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs text-slate-300">
                        <Check className="h-4 w-4 shrink-0 text-[#FFB000]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link to="/register" className="mt-6 block">
                  <EmberButton
                    variant={isPopular ? 'ember' : 'glass'}
                    className="w-full"
                    size="sm"
                  >
                    Start with {plan.name}
                  </EmberButton>
                </Link>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/[0.07] bg-[#060410]/90">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="text-xs text-slate-400">
              Smart Appointment & Queue Management
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-[#FFB000]" />
              Queue Smarter. Save Time.
            </span>
            <span>© {new Date().getFullYear()} SmartQueue · Hassan-Abdikadir</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
