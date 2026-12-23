import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../api/client';
import { EmberButton, GlassCard } from '../../components/ui';
import type { DemoNotification } from '../../data/demoData';

export function NotificationsView({
  notifications,
  onMarkAllRead,
  onMarkOneRead,
}: {
  notifications: DemoNotification[];
  onMarkAllRead: () => void;
  onMarkOneRead: (id: string) => void;
}) {
  const handleReadAll = async () => {
    try {
      await api.patch('/notifications/read-all');
    } catch {
      // Demo mode
    }
    onMarkAllRead();
    toast.success('All notifications marked as read');
  };

  const handleReadOne = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
    } catch {
      // Demo mode
    }
    onMarkOneRead(id);
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Notifications Center</h2>
          <p className="text-xs text-slate-400">
            Real-time queue updates, counter calls, and appointment confirmations
          </p>
        </div>
        <EmberButton variant="glass" size="sm" onClick={handleReadAll}>
          <CheckCheck className="h-4 w-4 text-[#FFB000]" />
          Mark All Read
        </EmberButton>
      </div>

      <div className="space-y-3">
        {notifications.map((n) => (
          <GlassCard
            key={n.id}
            ember={!n.isRead}
            className="flex items-start justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-start gap-3.5" onClick={() => handleReadOne(n.id)}>
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                  n.isRead
                    ? 'bg-white/[0.04] border-white/10 text-slate-400'
                    : 'bg-[#FF6500]/20 border-[#FFB000]/45 text-[#FFB000]'
                }`}
              >
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-white">{n.title}</p>
                  {!n.isRead && (
                    <span className="h-2 w-2 rounded-full bg-[#FF6500] animate-pulse" />
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-300">{n.message}</p>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
