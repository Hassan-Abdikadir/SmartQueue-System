import { useState } from 'react';
import { toast } from 'sonner';
import { MessageSquare, Star, Ticket, X } from 'lucide-react';
import { api } from '../../api/client';
import { EmberButton, GlassCard, StatusPill } from '../../components/ui';
import type { DemoTicket } from '../../data/demoData';

export function HistoryAndFeedback({
  tickets,
  onFeedbackSaved,
}: {
  tickets: DemoTicket[];
  onFeedbackSaved: (ticketId: string, rating: number, comment: string) => void;
}) {
  const [ratingTicket, setRatingTicket] = useState<DemoTicket | null>(null);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitFeedback = async () => {
    if (!ratingTicket) return;
    setSubmitting(true);
    try {
      await api.post('/feedback', {
        ticketId: ratingTicket.id,
        rating: stars,
        comment: comment.trim() || undefined,
      });
    } catch {
      // Allow demo feedback save
    } finally {
      onFeedbackSaved(ratingTicket.id, stars, comment.trim());
      toast.success('Thank you for your feedback!');
      setRatingTicket(null);
      setComment('');
      setStars(5);
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Visit & Ticket History</h2>
          <p className="text-xs text-slate-400">
            Review your past visits and rate your service experience
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tickets.map((t) => (
          <GlassCard key={t.id} className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#5900E8]/20 border border-[#9200F5]/35 font-mono text-sm font-bold text-[#D9B8FF]">
                  {t.ticketNumber}
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white">{t.serviceName}</h3>
                  <p className="text-xs text-slate-400">
                    {t.organizationName} · {t.branchName}
                  </p>
                </div>
              </div>
              <StatusPill status={t.status} />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-white/[0.07]">
              <span className="inline-flex items-center gap-1.5">
                <Ticket className="h-3.5 w-3.5 text-[#FF6500]" />
                {new Date(t.createdAt).toLocaleDateString()} · {t.counterName || 'Digital Queue'}
              </span>

              {t.feedback ? (
                <span className="inline-flex items-center gap-1 font-semibold text-[#FFB000]">
                  <Star className="h-3.5 w-3.5 fill-[#FFB000]" />
                  {t.feedback.rating}/5 Rated
                </span>
              ) : t.status === 'COMPLETED' ? (
                <EmberButton
                  size="sm"
                  variant="glass"
                  onClick={() => {
                    setRatingTicket(t);
                    setStars(5);
                    setComment('');
                  }}
                >
                  <MessageSquare className="h-3.5 w-3.5 text-[#FFB000]" />
                  Rate Visit
                </EmberButton>
              ) : null}
            </div>

            {t.feedback?.comment && (
              <p className="text-xs italic text-slate-300 bg-white/[0.03] rounded-xl px-3 py-2 border border-white/[0.06]">
                &ldquo;{t.feedback.comment}&rdquo;
              </p>
            )}
          </GlassCard>
        ))}
      </div>

      {/* 5-Star Golden Amber Feedback Modal */}
      {ratingTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <GlassCard ember className="w-full max-w-md space-y-5 relative">
            <button
              onClick={() => setRatingTicket(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#FFB000]">
                Rate Your Experience
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-white">
                {ratingTicket.serviceName} ({ratingTicket.ticketNumber})
              </h3>
              <p className="text-xs text-slate-400">{ratingTicket.organizationName}</p>
            </div>

            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStars(n)}
                  className="p-1.5 transition-transform hover:scale-110"
                >
                  <Star
                    className={`h-9 w-9 ${
                      n <= stars
                        ? 'text-[#FFB000] fill-[#FFB000] drop-shadow-[0_0_12px_rgba(255,176,0,0.5)]'
                        : 'text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Comments (Optional)
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share how our team did today..."
                className="v30-input resize-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <EmberButton
                variant="glass"
                className="flex-1"
                onClick={() => setRatingTicket(null)}
              >
                Cancel
              </EmberButton>
              <EmberButton
                className="flex-1"
                loading={submitting}
                onClick={handleSubmitFeedback}
              >
                Submit Rating
              </EmberButton>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
