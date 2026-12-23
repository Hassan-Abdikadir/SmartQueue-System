import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  Plus,
  Shield,
  Star,
  Ticket,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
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
import { DashboardShell, type NavItem } from '../../components/layout/DashboardShell';
import { EmberButton, GlassCard, StatBento, StatusPill } from '../../components/ui';
import { DEMO_SERVICES, type DemoService } from '../../data/demoData';

const DEFAULT_ANALYTICS = {
  kpis: {
    totalTickets: 342,
    completedTickets: 318,
    cancelledTickets: 14,
    waitingTickets: 10,
    avgWaitMinutes: 9.2,
    avgServiceMinutes: 8.5,
    avgRating: 4.86,
    feedbackCount: 124,
  },
  peakHours: [
    { hour: '08:00', tickets: 22 },
    { hour: '09:00', tickets: 48 },
    { hour: '10:00', tickets: 64 },
    { hour: '11:00', tickets: 58 },
    { hour: '12:00', tickets: 35 },
    { hour: '13:00', tickets: 29 },
    { hour: '14:00', tickets: 44 },
    { hour: '15:00', tickets: 31 },
    { hour: '16:00', tickets: 11 },
  ],
  departmentPerformance: [
    { department: 'Outpatient Clinic', total: 168, completed: 159 },
    { department: 'Diagnostics', total: 94, completed: 86 },
    { department: 'Pharmacy', total: 80, completed: 73 },
  ],
  staffPerformance: [
    { staffName: 'Dr. Mohamed Farah', servedCount: 84 },
    { staffName: 'Dr. Halima Yusuf', servedCount: 76 },
    { staffName: 'Nurse Sacdiya Ali', servedCount: 68 },
    { staffName: 'Pharm. Liban Omar', servedCount: 62 },
  ],
};

const INITIAL_BRANCHES = [
  {
    id: 'demo-branch-hq',
    name: 'Main Hospital Branch (KM4)',
    code: 'BSH-HQ',
    address: 'KM4 Junction, Mogadishu',
    openTime: '08:00',
    closeTime: '18:00',
    isActive: true,
    countersCount: 3,
  },
  {
    id: 'demo-branch-hodan',
    name: 'Hodan Outpatient Center',
    code: 'BSH-HDN',
    address: 'Taleex, Hodan District',
    openTime: '08:00',
    closeTime: '17:00',
    isActive: true,
    countersCount: 2,
  },
];

const INITIAL_STAFF = [
  {
    id: 'emp-1',
    fullName: 'Dr. Mohamed Farah',
    email: 'staff@banadirhospital.so',
    role: 'STAFF',
    branchName: 'Main Hospital Branch (KM4)',
    departmentName: 'Outpatient Clinic',
    status: 'ONLINE',
  },
  {
    id: 'emp-2',
    fullName: 'Fartun Ali',
    email: 'reception@banadirhospital.so',
    role: 'RECEPTIONIST',
    branchName: 'Main Hospital Branch (KM4)',
    departmentName: 'Front Desk',
    status: 'ONLINE',
  },
  {
    id: 'emp-3',
    fullName: 'Dr. Halima Yusuf',
    email: 'halima@banadirhospital.so',
    role: 'STAFF',
    branchName: 'Hodan Outpatient Center',
    departmentName: 'Diagnostics',
    status: 'PAUSED',
  },
];

const INITIAL_REVIEWS = [
  {
    id: 'rev-1',
    ticketNumber: 'A-024',
    serviceName: 'General Consultation',
    customerName: 'Halima Omar',
    rating: 5,
    comment: 'No waiting chaos anymore. Called right on time!',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'rev-2',
    ticketNumber: 'C-019',
    serviceName: 'Pharmacy Pickup',
    customerName: 'Abdirahman Nur',
    rating: 5,
    comment: 'Super clean digital ticket tracking on my phone.',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  },
];

const INITIAL_LOGS = [
  {
    id: 'log-1',
    action: 'TICKET_CALLED',
    entityType: 'QueueTicket',
    user: 'Dr. Mohamed Farah',
    details: 'A-025 → Counter 03',
    createdAt: new Date(Date.now() - 600000).toISOString(),
  },
  {
    id: 'log-2',
    action: 'TICKET_ISSUED',
    entityType: 'QueueTicket',
    user: 'Fartun Ali',
    details: 'Walk-in ticket A-028',
    createdAt: new Date(Date.now() - 1500000).toISOString(),
  },
  {
    id: 'log-3',
    action: 'BRANCH_UPDATED',
    entityType: 'Branch',
    user: 'Dr. Amina Warsame',
    details: 'Main Hospital Branch (KM4)',
    createdAt: new Date(Date.now() - 4200000).toISOString(),
  },
];

export default function OrgAdminDashboard() {
  const { user } = useAuth();
  const location = useLocation();

  const [analytics, setAnalytics] = useState(DEFAULT_ANALYTICS);
  const [branches, setBranches] = useState(INITIAL_BRANCHES);
  const [services, setServices] = useState<DemoService[]>(
    DEMO_SERVICES.filter((s) => s.organizationId === 'demo-org-hospital')
  );
  const [staff, setStaff] = useState(INITIAL_STAFF);
  const [reviews] = useState(INITIAL_REVIEWS);
  const [logs] = useState(INITIAL_LOGS);

  // Forms state
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchAddress, setBranchAddress] = useState('');

  const [srvName, setSrvName] = useState('');
  const [srvPrefix, setSrvPrefix] = useState('D');
  const [srvMinutes, setSrvMinutes] = useState(10);

  const [empName, setEmpName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empRole, setEmpRole] = useState<'STAFF' | 'RECEPTIONIST'>('STAFF');

  useEffect(() => {
    api
      .get('/analytics/overview')
      .then((res) => {
        if (res.data?.data?.kpis?.totalTickets > 0) {
          setAnalytics(res.data.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/analytics/export', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'smartqueue-org-report.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV report downloaded');
    } catch {
      const csv =
        'Department,TotalTickets,Completed\n' +
        analytics.departmentPerformance
          .map((d) => `"${d.department}",${d.total},${d.completed}`)
          .join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'smartqueue-org-report.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV report exported');
    }
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim() || !branchCode.trim()) return;
    try {
      const res = await api.post('/branches', {
        name: branchName.trim(),
        code: branchCode.trim().toUpperCase(),
        address: branchAddress.trim() || undefined,
      });
      setBranches((prev) => [...prev, { ...res.data.data, countersCount: 0 }]);
    } catch {
      setBranches((prev) => [
        ...prev,
        {
          id: `br-${Date.now()}`,
          name: branchName.trim(),
          code: branchCode.trim().toUpperCase(),
          address: branchAddress.trim() || 'Mogadishu',
          openTime: '08:00',
          closeTime: '17:00',
          isActive: true,
          countersCount: 0,
        },
      ]);
    }
    toast.success(`Branch "${branchName}" created!`);
    setBranchName('');
    setBranchCode('');
    setBranchAddress('');
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!srvName.trim()) return;
    const newSrv: DemoService = {
      id: `srv-${Date.now()}`,
      departmentId: 'dept-outpatient',
      departmentName: 'Outpatient Clinic',
      branchId: branches[0]?.id ?? 'demo-branch-hq',
      branchName: branches[0]?.name ?? 'Main Branch',
      organizationId: user?.organizationId ?? 'demo-org-hospital',
      organizationName: user?.organization?.name ?? 'Banadir Specialist Hospital',
      name: srvName.trim(),
      description: 'Configured organization service',
      prefix: srvPrefix.toUpperCase(),
      avgServiceMinutes: srvMinutes,
      waitingCount: 0,
      activeCounters: 1,
    };
    setServices((prev) => [...prev, newSrv]);
    toast.success(`Service "${srvName}" (${srvPrefix.toUpperCase()}) created!`);
    setSrvName('');
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim() || !empEmail.trim()) return;
    try {
      await api.post('/staff', {
        fullName: empName.trim(),
        email: empEmail.trim(),
        password: 'Password123!',
        role: empRole,
        branchId: branches[0]?.id,
      });
    } catch {
      // Demo mode
    }
    setStaff((prev) => [
      {
        id: `emp-${Date.now()}`,
        fullName: empName.trim(),
        email: empEmail.trim(),
        role: empRole,
        branchName: branches[0]?.name ?? 'Main Branch',
        departmentName: 'Outpatient Clinic',
        status: 'ONLINE',
      },
      ...prev,
    ]);
    toast.success(`Added ${empName} (${empRole})`);
    setEmpName('');
    setEmpEmail('');
  };

  const navItems: NavItem[] = [
    { label: 'Executive Analytics', to: '/admin', icon: <BarChart3 className="h-4 w-4" /> },
    {
      label: 'Branches & Counters',
      to: '/admin/branches',
      icon: <Building2 className="h-4 w-4" />,
      badge: branches.length,
    },
    {
      label: 'Services Studio',
      to: '/admin/services',
      icon: <Layers className="h-4 w-4" />,
      badge: services.length,
    },
    {
      label: 'Staff Directory',
      to: '/admin/staff',
      icon: <Users className="h-4 w-4" />,
      badge: staff.length,
    },
    { label: 'Feedback & Audit', to: '/admin/audit', icon: <Shield className="h-4 w-4" /> },
  ];

  const pageMeta: Record<string, { title: string; subtitle: string }> = {
    '/admin': {
      title: 'Executive Overview & Analytics',
      subtitle: user?.organization?.name || 'Banadir Specialist Hospital',
    },
    '/admin/branches': {
      title: 'Branches & Counters',
      subtitle: 'Manage physical locations, schedules, and service windows',
    },
    '/admin/services': {
      title: 'Departments & Services Studio',
      subtitle: 'Configure ticket prefixes, service times, and queue rules',
    },
    '/admin/staff': {
      title: 'Staff & Roles Directory',
      subtitle: 'Onboard agents and receptionists across branches',
    },
    '/admin/audit': {
      title: 'Feedback & Audit Logs',
      subtitle: 'Customer satisfaction reviews and organization security trail',
    },
  };

  const currentMeta = pageMeta[location.pathname] ?? pageMeta['/admin'];

  return (
    <DashboardShell
      title={currentMeta.title}
      subtitle={currentMeta.subtitle}
      roleLabel="Organization Admin"
      navItems={navItems}
      headerActions={
        <EmberButton size="sm" variant="glass" onClick={handleExportCsv}>
          <Download className="h-4 w-4 text-[#FFB000]" />
          Export CSV
        </EmberButton>
      }
    >
      <Routes>
        {/* 1. EXECUTIVE OVERVIEW & ANALYTICS */}
        <Route
          index
          element={
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatBento
                  label="Total Tickets"
                  value={analytics.kpis.totalTickets}
                  subtext={`${analytics.kpis.completedTickets} completed (${Math.round(
                    (analytics.kpis.completedTickets / Math.max(analytics.kpis.totalTickets, 1)) *
                      100
                  )}%)`}
                  icon={<Ticket className="h-5 w-5" />}
                  accent="purple"
                />
                <StatBento
                  label="Avg Wait Time"
                  value={`${analytics.kpis.avgWaitMinutes} min`}
                  subtext="Down 24% this month"
                  icon={<Clock className="h-5 w-5" />}
                  accent="orange"
                />
                <StatBento
                  label="Avg Service Time"
                  value={`${analytics.kpis.avgServiceMinutes} min`}
                  subtext={`${analytics.kpis.waitingTickets} currently waiting`}
                  icon={<CheckCircle2 className="h-5 w-5" />}
                  accent="violet"
                />
                <StatBento
                  label="Satisfaction Score"
                  value={`${analytics.kpis.avgRating} ★`}
                  subtext={`From ${analytics.kpis.feedbackCount} ratings`}
                  icon={<Star className="h-5 w-5" />}
                  accent="amber"
                />
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <GlassCard ember className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#FFB000]">
                        Traffic Telemetry
                      </p>
                      <h3 className="font-display text-lg font-bold text-white">
                        Peak Hours Ticket Volume
                      </h3>
                    </div>
                  </div>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics.peakHours}>
                        <defs>
                          <linearGradient id="peakAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#FF6500" stopOpacity={0.6} />
                            <stop offset="55%" stopColor="#9200F5" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="#5900E8" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="hour" stroke="#94a3b8" fontSize={12} />
                        <YAxis stroke="#94a3b8" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0E0A21',
                            border: '1px solid rgba(255,101,0,0.4)',
                            borderRadius: '12px',
                            color: '#fff',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="tickets"
                          stroke="#FF6500"
                          strokeWidth={3}
                          fill="url(#peakAreaGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>

                <GlassCard className="lg:col-span-5 space-y-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#C89BFF]">
                      Throughput
                    </p>
                    <h3 className="font-display text-lg font-bold text-white">
                      Department Performance
                    </h3>
                  </div>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.departmentPerformance}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="department" stroke="#94a3b8" fontSize={11} />
                        <YAxis stroke="#94a3b8" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0E0A21',
                            border: '1px solid rgba(146,0,245,0.4)',
                            borderRadius: '12px',
                            color: '#fff',
                          }}
                        />
                        <Bar dataKey="total" fill="#5900E8" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="completed" fill="#FFB000" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </GlassCard>
              </div>

              {/* Staff Performance Leaderboard */}
              <GlassCard className="space-y-4">
                <h3 className="font-display text-lg font-bold text-white">
                  Top Performing Staff Agents
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {analytics.staffPerformance.map((s, idx) => (
                    <div
                      key={s.staffName}
                      className="rounded-xl bg-white/[0.04] border border-white/10 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-[#FFB000]">
                          #{idx + 1}
                        </span>
                        <span className="font-mono text-sm font-extrabold text-white">
                          {s.servedCount} served
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-white">{s.staffName}</p>
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full ember-gradient rounded-full"
                          style={{ width: `${Math.min(100, (s.servedCount / 90) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>
          }
        />

        {/* 2. BRANCHES & COUNTERS */}
        <Route
          path="branches"
          element={
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                {branches.map((b) => (
                  <GlassCard key={b.id} className="flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#FFB000]">{b.code}</span>
                        <StatusPill status={b.isActive ? 'ONLINE' : 'OFFLINE'} />
                      </div>
                      <h4 className="mt-1 font-display text-lg font-bold text-white">{b.name}</h4>
                      <p className="text-xs text-slate-400">
                        {b.address} · Hours: {b.openTime} – {b.closeTime}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-xl font-bold text-white">{b.countersCount}</p>
                      <p className="text-[11px] text-slate-400">Counters</p>
                    </div>
                  </GlassCard>
                ))}
              </div>

              <div className="lg:col-span-5">
                <GlassCard ember>
                  <h3 className="font-display text-lg font-bold text-white mb-4">
                    Add New Branch
                  </h3>
                  <form onSubmit={handleAddBranch} className="space-y-3.5">
                    <input
                      type="text"
                      value={branchName}
                      onChange={(e) => setBranchName(e.target.value)}
                      placeholder="Branch Name (e.g., Waberi Clinic)"
                      className="v30-input"
                    />
                    <input
                      type="text"
                      value={branchCode}
                      onChange={(e) => setBranchCode(e.target.value)}
                      placeholder="Branch Code (e.g., BSH-WBR)"
                      className="v30-input"
                    />
                    <input
                      type="text"
                      value={branchAddress}
                      onChange={(e) => setBranchAddress(e.target.value)}
                      placeholder="Address"
                      className="v30-input"
                    />
                    <EmberButton type="submit" className="w-full">
                      <Plus className="h-4 w-4" />
                      Create Branch
                    </EmberButton>
                  </form>
                </GlassCard>
              </div>
            </div>
          }
        />

        {/* 3. SERVICES STUDIO */}
        <Route
          path="services"
          element={
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {services.map((s) => (
                  <GlassCard key={s.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#5900E8]/25 border border-[#9200F5]/40 font-mono text-sm font-bold text-[#D9B8FF]">
                        {s.prefix}
                      </span>
                      <span className="text-xs font-semibold text-[#FFB000]">
                        ~{s.avgServiceMinutes} min
                      </span>
                    </div>
                    <h4 className="font-display text-base font-bold text-white">{s.name}</h4>
                    <p className="text-xs text-slate-400">{s.departmentName}</p>
                  </GlassCard>
                ))}
              </div>

              <div className="lg:col-span-5">
                <GlassCard ember>
                  <h3 className="font-display text-lg font-bold text-white mb-4">
                    Create Queue Service
                  </h3>
                  <form onSubmit={handleAddService} className="space-y-3.5">
                    <input
                      type="text"
                      value={srvName}
                      onChange={(e) => setSrvName(e.target.value)}
                      placeholder="Service Name (e.g., Dental Care)"
                      className="v30-input"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        maxLength={2}
                        value={srvPrefix}
                        onChange={(e) => setSrvPrefix(e.target.value)}
                        placeholder="Prefix (D)"
                        className="v30-input font-mono uppercase"
                      />
                      <input
                        type="number"
                        min={1}
                        value={srvMinutes}
                        onChange={(e) => setSrvMinutes(Number(e.target.value))}
                        placeholder="Avg Min"
                        className="v30-input"
                      />
                    </div>
                    <EmberButton type="submit" className="w-full">
                      <Plus className="h-4 w-4" />
                      Add Service
                    </EmberButton>
                  </form>
                </GlassCard>
              </div>
            </div>
          }
        />

        {/* 4. STAFF DIRECTORY */}
        <Route
          path="staff"
          element={
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8">
                <GlassCard className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                        <th className="py-3 px-3">Employee</th>
                        <th className="py-3 px-3">Role</th>
                        <th className="py-3 px-3">Branch</th>
                        <th className="py-3 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {staff.map((emp) => (
                        <tr key={emp.id} className="hover:bg-white/[0.03]">
                          <td className="py-3.5 px-3">
                            <p className="font-semibold text-white">{emp.fullName}</p>
                            <p className="text-xs text-slate-400">{emp.email}</p>
                          </td>
                          <td className="py-3.5 px-3 text-xs font-semibold text-[#C89BFF]">
                            {emp.role}
                          </td>
                          <td className="py-3.5 px-3 text-xs text-slate-300">{emp.branchName}</td>
                          <td className="py-3.5 px-3">
                            <StatusPill status={emp.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </GlassCard>
              </div>

              <div className="lg:col-span-4">
                <GlassCard ember>
                  <h3 className="font-display text-lg font-bold text-white mb-4">
                    Add Staff Member
                  </h3>
                  <form onSubmit={handleAddStaff} className="space-y-3.5">
                    <input
                      type="text"
                      value={empName}
                      onChange={(e) => setEmpName(e.target.value)}
                      placeholder="Full Name"
                      className="v30-input"
                    />
                    <input
                      type="email"
                      value={empEmail}
                      onChange={(e) => setEmpEmail(e.target.value)}
                      placeholder="Work Email"
                      className="v30-input"
                    />
                    <select
                      value={empRole}
                      onChange={(e) => setEmpRole(e.target.value as 'STAFF' | 'RECEPTIONIST')}
                      className="v30-input"
                    >
                      <option value="STAFF" className="bg-[#0E0A21]">
                        Staff Agent
                      </option>
                      <option value="RECEPTIONIST" className="bg-[#0E0A21]">
                        Receptionist
                      </option>
                    </select>
                    <EmberButton type="submit" className="w-full">
                      <UserPlus className="h-4 w-4" />
                      Create Account
                    </EmberButton>
                  </form>
                </GlassCard>
              </div>
            </div>
          }
        />

        {/* 5. FEEDBACK & AUDIT LOGS */}
        <Route
          path="audit"
          element={
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <GlassCard className="space-y-4">
                <h3 className="font-display text-lg font-bold text-white">
                  Recent Customer Feedback
                </h3>
                <div className="space-y-3">
                  {reviews.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl bg-white/[0.04] border border-white/10 p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-white">
                          {r.customerName}{' '}
                          <span className="font-mono text-xs text-[#FFB000]">
                            ({r.ticketNumber})
                          </span>
                        </span>
                        <span className="text-xs font-bold text-[#FFB000]">{r.rating} ★</span>
                      </div>
                      <p className="text-xs text-slate-300">&ldquo;{r.comment}&rdquo;</p>
                    </div>
                  ))}
                </div>
              </GlassCard>

              <GlassCard className="space-y-4">
                <h3 className="font-display text-lg font-bold text-white">
                  Security &amp; Activity Audit Trail
                </h3>
                <div className="space-y-2.5">
                  {logs.map((l) => (
                    <div
                      key={l.id}
                      className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/[0.08] px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-mono font-bold text-[#C89BFF]">{l.action}</p>
                        <p className="text-slate-300 mt-0.5">
                          {l.user} · {l.details}
                        </p>
                      </div>
                      <span className="text-slate-500">
                        {new Date(l.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </div>
          }
        />

        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </DashboardShell>
  );
}
