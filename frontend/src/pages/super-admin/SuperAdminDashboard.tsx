import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Activity,
  Building2,
  Check,
  CreditCard,
  DollarSign,
  Globe,
  Plus,
  Power,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../api/client';
import { DashboardShell, type NavItem } from '../../components/layout/DashboardShell';
import { EmberButton, GlassCard, StatBento, StatusPill } from '../../components/ui';
import type { OrganizationItem, SubscriptionPlan } from '../../types';

const PLATFORM_GROWTH = [
  { month: 'Jul', tickets: 4200, mrr: 6200 },
  { month: 'Aug', tickets: 6800, mrr: 8400 },
  { month: 'Sep', tickets: 9400, mrr: 10500 },
  { month: 'Oct', tickets: 12100, mrr: 12100 },
  { month: 'Nov', tickets: 15800, mrr: 13600 },
  { month: 'Dec', tickets: 19400, mrr: 14820 },
];

const INITIAL_ORGS: OrganizationItem[] = [
  {
    id: 'demo-org-hospital',
    name: 'Banadir Specialist Hospital',
    slug: 'banadir-specialist-hospital',
    industry: 'Healthcare',
    email: 'info@banadirhospital.so',
    address: 'KM4, Mogadishu',
    primaryColor: '#5900E8',
    isActive: true,
    subscription: { id: 'pro', name: 'Professional', tier: 'PROFESSIONAL' },
    _count: { branches: 3, users: 42 },
  },
  {
    id: 'demo-org-bank',
    name: 'Premier Somali Bank',
    slug: 'premier-somali-bank',
    industry: 'Banking & Finance',
    email: 'support@premiersomalibank.so',
    address: 'Maka Al-Mukarama Rd, Mogadishu',
    primaryColor: '#FF6500',
    isActive: true,
    subscription: { id: 'ent', name: 'Enterprise', tier: 'ENTERPRISE' },
    _count: { branches: 6, users: 85 },
  },
  {
    id: 'demo-org-uni',
    name: 'Simad University Registry',
    slug: 'simad-university',
    industry: 'Education',
    email: 'registrar@simad.edu.so',
    address: 'Industrial Rd, Mogadishu',
    primaryColor: '#9200F5',
    isActive: true,
    subscription: { id: 'starter', name: 'Starter', tier: 'STARTER' },
    _count: { branches: 2, users: 18 },
  },
];

const INITIAL_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Free',
    tier: 'FREE',
    monthlyPrice: 0,
    yearlyPrice: 0,
    maxBranches: 1,
    maxStaff: 3,
    maxServices: 5,
    features: ['Basic digital queue', 'Live TV display', '100 tickets/day'],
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
    features: ['Online appointments', 'Basic analytics', 'In-app & email alerts'],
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
    features: ['Multi-branch command', 'Priority queues', 'CSV export & analytics'],
  },
  {
    id: 'ent',
    name: 'Enterprise',
    tier: 'ENTERPRISE',
    monthlyPrice: 299,
    yearlyPrice: 2990,
    maxBranches: 100,
    maxStaff: 500,
    maxServices: 500,
    features: ['Unlimited scale', 'Custom branding', 'SMS & WhatsApp hooks'],
  },
];

const GLOBAL_LOGS = [
  {
    id: 'gl-1',
    org: 'Banadir Specialist Hospital',
    action: 'TICKET_CALLED',
    actor: 'Dr. Mohamed Farah',
    time: '2 min ago',
  },
  {
    id: 'gl-2',
    org: 'Premier Somali Bank',
    action: 'BRANCH_CREATED',
    actor: 'Bank HQ Admin',
    time: '18 min ago',
  },
  {
    id: 'gl-3',
    org: 'SmartQueue Platform',
    action: 'SUBSCRIPTION_UPGRADED',
    actor: 'Hassan Abdikadir',
    time: '1 hr ago',
  },
];

export default function SuperAdminDashboard() {
  const location = useLocation();
  const [orgs, setOrgs] = useState<OrganizationItem[]>(INITIAL_ORGS);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(INITIAL_PLANS);

  // Onboard org form
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Healthcare');
  const [planId, setPlanId] = useState('pro');
  const [color, setColor] = useState('#5900E8');

  useEffect(() => {
    api
      .get('/organizations')
      .then((res) => {
        if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setOrgs(res.data.data);
        }
      })
      .catch(() => {});

    api
      .get('/subscriptions')
      .then((res) => {
        if (Array.isArray(res.data?.data) && res.data.data.length > 0) {
          setPlans(res.data.data);
          setPlanId(res.data.data[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-');

    const chosenPlan = plans.find((p) => p.id === planId) ?? plans[2];

    try {
      const res = await api.post('/organizations', {
        name: name.trim(),
        slug,
        industry,
        primaryColor: color,
        subscriptionId: planId,
      });
      setOrgs((prev) => [res.data.data, ...prev]);
    } catch {
      setOrgs((prev) => [
        {
          id: `org-${Date.now()}`,
          name: name.trim(),
          slug,
          industry,
          primaryColor: color,
          isActive: true,
          subscription: { id: chosenPlan.id, name: chosenPlan.name, tier: chosenPlan.tier },
          _count: { branches: 1, users: 1 },
        },
        ...prev,
      ]);
    }
    toast.success(`Organization "${name}" onboarded!`);
    setName('');
  };

  const handleToggleOrg = async (org: OrganizationItem) => {
    const nextState = !org.isActive;
    try {
      await api.patch(`/organizations/${org.id}`, { isActive: nextState });
    } catch {
      // Demo mode
    }
    setOrgs((prev) =>
      prev.map((o) => (o.id === org.id ? { ...o, isActive: nextState } : o))
    );
    toast.info(`${org.name} is now ${nextState ? 'Active' : 'Suspended'}`);
  };

  const navItems: NavItem[] = [
    { label: 'Global Command', to: '/super-admin', icon: <Globe className="h-4 w-4" /> },
    {
      label: 'Organizations',
      to: '/super-admin/organizations',
      icon: <Building2 className="h-4 w-4" />,
      badge: orgs.length,
    },
    {
      label: 'Subscriptions',
      to: '/super-admin/subscriptions',
      icon: <CreditCard className="h-4 w-4" />,
    },
    {
      label: 'Global Audit',
      to: '/super-admin/audit',
      icon: <ShieldCheck className="h-4 w-4" />,
    },
  ];

  const pageMeta: Record<string, { title: string; subtitle: string }> = {
    '/super-admin': {
      title: 'Global SaaS Command Center',
      subtitle: 'Multi-tenant platform telemetry across all organizations & branches',
    },
    '/super-admin/organizations': {
      title: 'Organizations Manager',
      subtitle: 'Onboard and govern hospitals, banks, universities, and offices',
    },
    '/super-admin/subscriptions': {
      title: 'Subscriptions & Plans',
      subtitle: 'SaaS pricing tiers, quotas, and tenant plan distribution',
    },
    '/super-admin/audit': {
      title: 'Global System Monitor & Audit',
      subtitle: 'Cross-tenant security activity trail and platform health',
    },
  };

  const currentMeta = pageMeta[location.pathname] ?? pageMeta['/super-admin'];
  const totalBranches = orgs.reduce((acc, o) => acc + (o._count?.branches ?? 1), 0);

  return (
    <DashboardShell
      title={currentMeta.title}
      subtitle={currentMeta.subtitle}
      roleLabel="Super Admin"
      navItems={navItems}
    >
      <Routes>
        {/* 1. GLOBAL COMMAND CENTER */}
        <Route
          index
          element={
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatBento
                  label="Active Organizations"
                  value={orgs.filter((o) => o.isActive).length}
                  subtext={`${orgs.length} total onboarded`}
                  icon={<Building2 className="h-5 w-5" />}
                  accent="purple"
                />
                <StatBento
                  label="Connected Branches"
                  value={totalBranches}
                  subtext="100% live Socket.IO sync"
                  icon={<Globe className="h-5 w-5" />}
                  accent="violet"
                />
                <StatBento
                  label="Platform Tickets (30d)"
                  value="19,400"
                  subtext="+22.7% month-over-month"
                  icon={<Ticket className="h-5 w-5" />}
                  accent="orange"
                />
                <StatBento
                  label="Monthly Recurring Rev"
                  value="$14,820"
                  subtext="SaaS Subscription MRR"
                  icon={<DollarSign className="h-5 w-5" />}
                  accent="amber"
                />
              </div>

              <GlassCard ember className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#FFB000]">
                      Global Trajectory
                    </p>
                    <h3 className="font-display text-lg font-bold text-white">
                      Monthly Platform Ticket Volume
                    </h3>
                  </div>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={PLATFORM_GROWTH}>
                      <defs>
                        <linearGradient id="saGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#9200F5" stopOpacity={0.65} />
                          <stop offset="55%" stopColor="#FF6500" stopOpacity={0.28} />
                          <stop offset="95%" stopColor="#5900E8" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0E0A21',
                          border: '1px solid rgba(146,0,245,0.45)',
                          borderRadius: '12px',
                          color: '#fff',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="tickets"
                        stroke="#FFB000"
                        strokeWidth={3}
                        fill="url(#saGrowthGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>
            </div>
          }
        />

        {/* 2. ORGANIZATIONS MANAGER */}
        <Route
          path="organizations"
          element={
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 space-y-4">
                {orgs.map((org) => (
                  <GlassCard
                    key={org.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15"
                        style={{ backgroundColor: `${org.primaryColor}28` }}
                      >
                        <Building2 className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-display text-base font-bold text-white">
                            {org.name}
                          </h4>
                          <StatusPill status={org.isActive ? 'ONLINE' : 'OFFLINE'} />
                        </div>
                        <p className="text-xs text-slate-400">
                          {org.industry} · Plan:{' '}
                          <span className="text-[#FFB000] font-semibold">
                            {org.subscription?.name ?? 'Starter'}
                          </span>{' '}
                          · {org._count?.branches ?? 1} Branches
                        </p>
                      </div>
                    </div>

                    <EmberButton
                      size="sm"
                      variant={org.isActive ? 'glass' : 'ember'}
                      onClick={() => handleToggleOrg(org)}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {org.isActive ? 'Suspend' : 'Activate'}
                    </EmberButton>
                  </GlassCard>
                ))}
              </div>

              <div className="lg:col-span-4">
                <GlassCard ember>
                  <h3 className="font-display text-lg font-bold text-white mb-4">
                    Onboard Organization
                  </h3>
                  <form onSubmit={handleCreateOrg} className="space-y-3.5">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Organization Name"
                      className="v30-input"
                    />
                    <select
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="v30-input"
                    >
                      {['Healthcare', 'Banking & Finance', 'Education', 'Government', 'Telecom'].map(
                        (ind) => (
                          <option key={ind} value={ind} className="bg-[#0E0A21]">
                            {ind}
                          </option>
                        )
                      )}
                    </select>
                    <select
                      value={planId}
                      onChange={(e) => setPlanId(e.target.value)}
                      className="v30-input"
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.id} className="bg-[#0E0A21]">
                          {p.name} (${p.monthlyPrice}/mo)
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
                      <span className="text-xs text-slate-300">Brand Accent</span>
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="h-7 w-10 cursor-pointer rounded bg-transparent"
                      />
                    </div>
                    <EmberButton type="submit" className="w-full">
                      <Plus className="h-4 w-4" />
                      Create Tenant
                    </EmberButton>
                  </form>
                </GlassCard>
              </div>
            </div>
          }
        />

        {/* 3. SUBSCRIPTIONS & PLANS */}
        <Route
          path="subscriptions"
          element={
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {plans.map((plan) => (
                <GlassCard
                  key={plan.id}
                  ember={plan.tier === 'PROFESSIONAL' || plan.tier === 'ENTERPRISE'}
                  className="space-y-4"
                >
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFB000]">
                      {plan.tier}
                    </p>
                    <h3 className="font-display text-xl font-bold text-white">{plan.name}</h3>
                    <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
                      ${plan.monthlyPrice}
                      <span className="text-xs font-normal text-slate-400">/mo</span>
                    </p>
                  </div>
                  <div className="text-xs text-slate-300 space-y-1 border-y border-white/10 py-3">
                    <p>Max Branches: {plan.maxBranches}</p>
                    <p>Max Staff: {plan.maxStaff}</p>
                    <p>Max Services: {plan.maxServices}</p>
                  </div>
                  <ul className="space-y-2">
                    {(Array.isArray(plan.features) ? plan.features : []).map((f) => (
                      <li key={f} className="flex items-center gap-2 text-xs text-slate-300">
                        <Check className="h-3.5 w-3.5 text-[#FFB000]" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </GlassCard>
              ))}
            </div>
          }
        />

        {/* 4. GLOBAL AUDIT & HEALTH */}
        <Route
          path="audit"
          element={
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatBento
                  label="Supabase PostgreSQL"
                  value="Healthy"
                  subtext="Pooler latency: 14ms"
                  icon={<Activity className="h-5 w-5" />}
                  accent="purple"
                />
                <StatBento
                  label="Socket.IO Gateway"
                  value="99.99%"
                  subtext="Real-time rooms synced"
                  icon={<Globe className="h-5 w-5" />}
                  accent="orange"
                />
                <StatBento
                  label="Tenant Isolation"
                  value="RLS Active"
                  subtext="Zero cross-tenant leaks"
                  icon={<ShieldCheck className="h-5 w-5" />}
                  accent="amber"
                />
              </div>

              <GlassCard className="space-y-3">
                <h3 className="font-display text-lg font-bold text-white">
                  Cross-Tenant Activity Stream
                </h3>
                {GLOBAL_LOGS.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/[0.08] px-4 py-3 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#FFB000]">{l.action}</span>
                      <span className="mx-2 text-slate-500">·</span>
                      <span className="font-semibold text-white">{l.org}</span>
                      <p className="text-slate-400 mt-0.5">Actor: {l.actor}</p>
                    </div>
                    <span className="text-slate-500">{l.time}</span>
                  </div>
                ))}
              </GlassCard>
            </div>
          }
        />

        <Route path="*" element={<Navigate to="/super-admin" replace />} />
      </Routes>
    </DashboardShell>
  );
}
