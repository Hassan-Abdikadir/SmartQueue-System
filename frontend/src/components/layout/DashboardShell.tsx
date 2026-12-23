import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Monitor,
  Radio,
  Sparkles,
  X,
} from 'lucide-react';
import { DEMO_ACCOUNTS, useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { BrandLogo, EmberButton } from '../ui';
import { cn } from '../../utils/cn';
import type { UserRole } from '../../types';

export interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  badge?: string | number;
}

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  roleLabel: string;
  navItems: NavItem[];
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  roleLabel,
  navItems,
  headerActions,
  children,
}: DashboardShellProps) {
  const { user, logout, loginDemoRole } = useAuth();
  const { connected } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const handleRoleSwitch = async (role: UserRole) => {
    setRoleMenuOpen(false);
    await loginDemoRole(role);
    navigate(DEMO_ACCOUNTS[role].route);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#070512] v30-grid-bg text-white flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* V30 Obsidian Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-72 flex flex-col border-r border-white/[0.08] bg-[#0B071C]/95 backdrop-blur-2xl transition-transform duration-300 lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Top Brand Area */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/[0.06]">
          <Link to="/" className="flex items-center gap-2">
            <BrandLogo size="sm" />
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Role Identity Pill */}
        <div className="px-5 pt-4 pb-2">
          <div className="flex items-center justify-between rounded-xl border border-[#9200F5]/25 bg-gradient-to-r from-[#5900E8]/20 via-[#9200F5]/10 to-[#FF6500]/15 px-3.5 py-2.5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFB000]">
                Active Workspace
              </p>
              <p className="text-sm font-semibold text-white">{roleLabel}</p>
            </div>
            <Sparkles className="h-4 w-4 text-[#FF6500]" />
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1.5">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'group relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200',
                  active
                    ? 'bg-gradient-to-r from-[#5900E8]/30 via-[#9200F5]/18 to-[#FF6500]/10 text-white border border-[#9200F5]/35 shadow-[0_8px_24px_-12px_rgba(146,0,245,0.65)]'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
                )}
              >
                {active && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full ember-gradient" />
                )}
                <span className="flex items-center gap-3">
                  <span className={cn(active ? 'text-[#FFB000]' : 'text-slate-400 group-hover:text-white')}>
                    {item.icon}
                  </span>
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className="rounded-full bg-[#FF6500]/20 border border-[#FF6500]/40 px-2 py-0.5 text-[11px] font-bold text-[#FFB000] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Display Screen Shortcut + User Profile */}
        <div className="p-4 border-t border-white/[0.07] space-y-3">
          <Link
            to="/display"
            className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:border-[#FF6500]/40 hover:bg-[#FF6500]/10 hover:text-white transition-all"
          >
            <span className="flex items-center gap-2">
              <Monitor className="h-4 w-4 text-[#FF6500]" />
              Launch TV Display Screen
            </span>
            <span className="h-2 w-2 rounded-full bg-[#FF6500] animate-pulse" />
          </Link>

          <div className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {user?.fullName ?? 'Guest User'}
              </p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Telemetry Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/[0.07] bg-[#090617]/80 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:text-white"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-lg sm:text-xl font-bold tracking-tight text-white">
                {title}
              </h1>
              {subtitle && <p className="truncate text-xs text-slate-400">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {headerActions}

            {/* Live Socket Status Pill */}
            <div
              className={cn(
                'hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold',
                connected
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-[#FFB000]/30 bg-[#FFB000]/10 text-[#FFB000]'
              )}
            >
              <Radio className={cn('h-3.5 w-3.5', connected && 'animate-pulse')} />
              {connected ? 'Live Sync' : 'Preview Mode'}
            </div>

            {/* Quick Role Switcher */}
            <div className="relative">
              <EmberButton
                variant="glass"
                size="sm"
                onClick={() => setRoleMenuOpen((v) => !v)}
              >
                Switch Portal
                <ChevronDown className="h-3.5 w-3.5" />
              </EmberButton>

              {roleMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl v30-glass p-2 shadow-2xl z-50">
                  <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Jump to Dashboard
                  </p>
                  {(Object.keys(DEMO_ACCOUNTS) as UserRole[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => handleRoleSwitch(r)}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
                    >
                      <span>{DEMO_ACCOUNTS[r].label}</span>
                      <span className="text-[10px] text-[#FFB000]">{DEMO_ACCOUNTS[r].route}</span>
                    </button>
                  ))}
                  <Link
                    to="/display"
                    onClick={() => setRoleMenuOpen(false)}
                    className="mt-1 flex items-center justify-between rounded-xl border-t border-white/10 px-3 py-2 text-xs font-medium text-[#FF8C42] hover:bg-[#FF6500]/10"
                  >
                    <span>TV Display Screen</span>
                    <span>/display</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <button
              onClick={() => navigate('/portal')}
              className="relative rounded-xl border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:border-[#9200F5]/40 hover:text-white transition-colors"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#FF6500]" />
            </button>
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
