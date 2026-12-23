import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Eye,
  EyeOff,
  Headphones,
  Lock,
  Mail,
  Monitor,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import {
  DEMO_ACCOUNTS,
  getDefaultRouteForRole,
  useAuth,
} from '../../context/AuthContext';
import { BrandLogo, EmberButton, GlassCard } from '../../components/ui';
import type { UserRole } from '../../types';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

const ROLE_BUTTONS: Array<{
  role: UserRole;
  label: string;
  hint: string;
  icon: React.ReactNode;
}> = [
  { role: 'SUPER_ADMIN', label: 'Super Admin', hint: 'SaaS Global', icon: <ShieldCheck className="h-4 w-4 text-[#FFB000]" /> },
  { role: 'ORG_ADMIN', label: 'Org Admin', hint: 'Hospital HQ', icon: <Building2 className="h-4 w-4 text-[#C89BFF]" /> },
  { role: 'STAFF', label: 'Staff Agent', hint: 'Counter 03', icon: <Headphones className="h-4 w-4 text-[#FF6500]" /> },
  { role: 'RECEPTIONIST', label: 'Receptionist', hint: 'Front Desk', icon: <CalendarClock className="h-4 w-4 text-[#9200F5]" /> },
  { role: 'CUSTOMER', label: 'Customer', hint: 'Portal', icon: <Ticket className="h-4 w-4 text-emerald-400" /> },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, loginDemoRole } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<UserRole | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginForm) => {
    setSubmitting(true);
    try {
      const user = await login(values.email, values.password);
      toast.success(`Welcome back, ${user.fullName}!`);
      navigate(getDefaultRouteForRole(user.role));
    } catch (err: any) {
      toast.error(err.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (role: UserRole) => {
    setDemoLoading(role);
    try {
      const user = await loginDemoRole(role);
      toast.success(`Signed in as ${DEMO_ACCOUNTS[role].label} (${user.fullName})`);
      navigate(DEMO_ACCOUNTS[role].route);
    } catch {
      toast.error('Unable to open demo workspace');
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#070512] v30-grid-bg text-white flex flex-col lg:flex-row relative overflow-hidden">
      {/* Ambient Orbs */}
      <div className="pointer-events-none fixed -top-32 -left-32 h-[440px] w-[440px] rounded-full bg-[#5900E8]/25 blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-32 -right-32 h-[440px] w-[440px] rounded-full bg-[#FF6500]/20 blur-[130px]" />

      {/* Left V30 + Ember Showcase Panel */}
      <div className="hidden lg:flex lg:w-[48%] xl:w-[50%] flex-col justify-between p-10 xl:p-14 border-r border-white/[0.07] bg-gradient-to-br from-[#0E0922]/90 via-[#080515]/95 to-[#1A0C12]/80 relative">
        <div>
          <Link to="/">
            <BrandLogo size="md" />
          </Link>
        </div>

        <div className="space-y-8 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FF6500]/35 bg-[#FF6500]/10 px-3.5 py-1.5 text-xs font-semibold text-[#FFB000]">
            <Sparkles className="h-3.5 w-3.5" />
            Smart Appointment & Queue Management
          </div>

          <h1 className="font-display text-4xl xl:text-5xl font-bold leading-tight">
            Command Every Queue in{' '}
            <span className="ember-text">Real Time.</span>
          </h1>

          <p className="text-slate-300 leading-relaxed">
            One unified operating system connecting your customers, front-desk receptionists,
            service counters, waiting-room TV screens, and executive analytics.
          </p>

          {/* Mini V30+Ember Ticket Preview */}
          <GlassCard ember className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFB000]">
                  Live Sync Active
                </p>
                <p className="mt-1 font-mono text-3xl font-extrabold text-white tabular-nums">
                  A-025
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  General Consultation · Counter 03
                </p>
              </div>
              <div className="text-right">
                <span className="inline-block rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  99.98% Uptime
                </span>
                <p className="mt-2 text-xs text-slate-400">Socket.IO &lt; 50ms</p>
              </div>
            </div>
          </GlassCard>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Queue Smarter. Save Time.</span>
          <Link
            to="/display"
            className="inline-flex items-center gap-1.5 text-[#FFB000] hover:text-[#FF6500] font-medium"
          >
            <Monitor className="h-3.5 w-3.5" />
            Open Public TV Display
          </Link>
        </div>
      </div>

      {/* Right Glass Auth Form */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex justify-center">
            <Link to="/">
              <BrandLogo size="md" />
            </Link>
          </div>

          <GlassCard className="p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-white">Welcome back</h2>
              <p className="mt-1 text-sm text-slate-400">
                Sign in to access your SmartQueue workspace
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    placeholder="you@organization.com"
                    className="v30-input pl-10"
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-400">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    className="v30-input pl-10 pr-10"
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-rose-400">{errors.password.message}</p>
                )}
              </div>

              <EmberButton type="submit" loading={submitting} className="w-full mt-2" size="lg">
                Sign In to Workspace
                <ArrowRight className="h-4 w-4" />
              </EmberButton>
            </form>

            {/* Instant 1-Click Demo Role Access */}
            <div className="mt-7 pt-6 border-t border-white/[0.08]">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FFB000] mb-3">
                1-Click Instant Demo Access
              </p>
              <div className="grid grid-cols-2 gap-2">
                {ROLE_BUTTONS.map((btn) => (
                  <button
                    key={btn.role}
                    type="button"
                    disabled={demoLoading !== null}
                    onClick={() => handleDemoLogin(btn.role)}
                    className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left hover:border-[#9200F5]/50 hover:bg-[#5900E8]/15 transition-all disabled:opacity-50"
                  >
                    {btn.icon}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {demoLoading === btn.role ? 'Opening...' : btn.label}
                      </p>
                      <p className="truncate text-[10px] text-slate-400">{btn.hint}</p>
                    </div>
                  </button>
                ))}
                <Link
                  to="/display"
                  className="flex items-center gap-2.5 rounded-xl border border-[#FF6500]/25 bg-[#FF6500]/10 px-3 py-2.5 text-left hover:border-[#FFB000]/60 transition-all"
                >
                  <Monitor className="h-4 w-4 text-[#FFB000]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">TV Display</p>
                    <p className="truncate text-[10px] text-[#FFB000]">Live Signage</p>
                  </div>
                </Link>
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-slate-400">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-semibold text-[#FFB000] hover:text-[#FF6500]">
                Create Customer Account
              </Link>
            </p>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
