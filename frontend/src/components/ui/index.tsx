import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

/**
 * Official SmartQueue Brand Logo wrapped cleanly for dark V30 + Ember surfaces
 */
export function BrandLogo({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const heightMap = {
    sm: 'h-9',
    md: 'h-11',
    lg: 'h-14',
  };

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-xl bg-white/95 px-2.5 py-1 shadow-[0_6px_24px_-6px_rgba(89,0,232,0.45)] ring-1 ring-white/40',
        className
      )}
    >
      <img
        src="/assets/smartqueue-logo.png"
        alt="SmartQueue — Queue Smarter. Save Time."
        className={cn(heightMap[size], 'w-auto object-contain')}
      />
    </div>
  );
}

/**
 * V30 + Ember Tactile Button
 */
interface EmberButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'ember' | 'royal' | 'glass' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function EmberButton({
  variant = 'ember',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: EmberButtonProps) {
  const variantClasses = {
    ember: 'ember-btn text-white font-semibold border border-white/15',
    royal:
      'royal-gradient text-white font-semibold shadow-royal hover:brightness-110 border border-white/15',
    glass:
      'bg-white/[0.06] hover:bg-white/[0.11] text-white border border-white/12 backdrop-blur-md',
    danger:
      'bg-rose-600/90 hover:bg-rose-500 text-white font-semibold border border-rose-400/25 shadow-lg shadow-rose-900/30',
    ghost: 'bg-transparent hover:bg-white/[0.07] text-slate-300 hover:text-white',
  };

  const sizeClasses = {
    sm: 'px-3.5 py-2 text-xs rounded-lg gap-1.5',
    md: 'px-5 py-2.5 text-sm rounded-xl gap-2',
    lg: 'px-7 py-3.5 text-base rounded-2xl gap-2.5',
  };

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/**
 * V30 Neo-Glass Card with optional Ember Aura
 */
export function GlassCard({
  children,
  className,
  ember = false,
}: {
  children: React.ReactNode;
  className?: string;
  ember?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl p-5 transition-all duration-300',
        ember ? 'v30-ember-card' : 'v30-glass',
        className
      )}
    >
      {children}
    </div>
  );
}

/**
 * Status & Priority Pill Badge
 */
export function StatusPill({ status, className }: { status: string; className?: string }) {
  const styles: Record<string, string> = {
    WAITING: 'bg-[#FFB000]/15 text-[#FFB000] border-[#FFB000]/35',
    CALLED: 'bg-[#FF6500]/20 text-[#FF8C42] border-[#FF6500]/45 animate-pulse',
    SERVING: 'bg-[#9200F5]/20 text-[#D49EFF] border-[#9200F5]/45',
    COMPLETED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    SKIPPED: 'bg-slate-500/20 text-slate-300 border-slate-500/35',
    CANCELLED: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    NO_SHOW: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    TRANSFERRED: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    ONLINE: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    PAUSED: 'bg-[#FFB000]/15 text-[#FFB000] border-[#FFB000]/35',
    OFFLINE: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
    URGENT: 'bg-rose-500/20 text-rose-200 border-rose-500/45',
    VIP: 'bg-[#FFB000]/20 text-[#FFD066] border-[#FFB000]/45',
    ELDERLY: 'bg-[#9200F5]/20 text-[#D8A8FF] border-[#9200F5]/40',
    APPOINTMENT: 'bg-[#5900E8]/25 text-[#BFA1FF] border-[#5900E8]/50',
    NORMAL: 'bg-white/5 text-slate-300 border-white/10',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider',
        styles[status] ?? 'bg-white/10 text-slate-200 border-white/15',
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status.replace('_', ' ')}
    </span>
  );
}

/**
 * V30 Telemetry KPI Bento Card
 */
export function StatBento({
  label,
  value,
  subtext,
  icon,
  accent = 'purple',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'purple' | 'violet' | 'orange' | 'amber';
}) {
  const accentMap = {
    purple: 'from-[#5900E8]/25 to-transparent text-[#B894FF] border-[#5900E8]/30',
    violet: 'from-[#9200F5]/25 to-transparent text-[#D99BFF] border-[#9200F5]/30',
    orange: 'from-[#FF6500]/25 to-transparent text-[#FF9B5C] border-[#FF6500]/35',
    amber: 'from-[#FFB000]/25 to-transparent text-[#FFD166] border-[#FFB000]/35',
  };

  return (
    <GlassCard className="relative overflow-hidden group hover:border-[#9200F5]/40">
      <div
        className={cn(
          'pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br blur-2xl opacity-60 transition-opacity group-hover:opacity-90',
          accentMap[accent]
        )}
      />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight text-white tabular-nums">
            {value}
          </p>
          {subtext && <p className="mt-1.5 text-xs text-slate-400">{subtext}</p>}
        </div>
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br',
            accentMap[accent]
          )}
        >
          {icon}
        </div>
      </div>
    </GlassCard>
  );
}
