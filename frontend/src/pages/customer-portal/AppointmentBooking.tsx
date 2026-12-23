import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Ticket,
  XCircle,
} from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { EmberButton, GlassCard, StatusPill } from '../../components/ui';
import type { DemoAppointment, DemoService, DemoTicket } from '../../data/demoData';

interface Slot {
  startTime: string;
  endTime: string;
  available: boolean;
}

const DEFAULT_SLOTS: Slot[] = [
  { startTime: '08:30', endTime: '09:00', available: true },
  { startTime: '09:00', endTime: '09:30', available: true },
  { startTime: '09:30', endTime: '10:00', available: false },
  { startTime: '10:00', endTime: '10:30', available: true },
  { startTime: '10:30', endTime: '11:00', available: true },
  { startTime: '11:00', endTime: '11:30', available: true },
  { startTime: '11:30', endTime: '12:00', available: false },
  { startTime: '13:30', endTime: '14:00', available: true },
  { startTime: '14:00', endTime: '14:30', available: true },
  { startTime: '14:30', endTime: '15:00', available: true },
  { startTime: '15:00', endTime: '15:30', available: true },
  { startTime: '15:30', endTime: '16:00', available: true },
];

export function AppointmentBooking({
  services,
  appointments,
  onAppointmentCreated,
  onAppointmentUpdated,
  onCheckedInTicket,
}: {
  services: DemoService[];
  appointments: DemoAppointment[];
  onAppointmentCreated: (apt: DemoAppointment) => void;
  onAppointmentUpdated: (apt: DemoAppointment) => void;
  onCheckedInTicket: (ticket: DemoTicket) => void;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [serviceId, setServiceId] = useState(services[0]?.id ?? '');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<Slot[]>(DEFAULT_SLOTS);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(DEFAULT_SLOTS[3]);
  const [notes, setNotes] = useState('');
  const [booking, setBooking] = useState(false);

  const selectedService = services.find((s) => s.id === serviceId) ?? services[0];

  useEffect(() => {
    if (!selectedService || !date) return;
    api
      .get('/appointments/slots', {
        params: {
          branchId: selectedService.branchId,
          serviceId: selectedService.id,
          date,
        },
      })
      .then((res) => {
        if (res.data?.data?.length) setSlots(res.data.data);
      })
      .catch(() => setSlots(DEFAULT_SLOTS));
  }, [selectedService, date]);

  const handleBook = async () => {
    if (!selectedService || !selectedSlot) {
      toast.error('Please select a service and time slot');
      return;
    }
    setBooking(true);
    try {
      const res = await api.post('/appointments', {
        branchId: selectedService.branchId,
        serviceId: selectedService.id,
        appointmentDate: date,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        notes: notes.trim() || undefined,
      });
      const created = res.data.data;
      onAppointmentCreated({
        id: created.id,
        bookingCode: created.bookingCode,
        branchId: selectedService.branchId,
        branchName: selectedService.branchName,
        organizationName: selectedService.organizationName,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        customerName: user?.fullName || 'Customer',
        appointmentDate: date,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        status: 'CONFIRMED',
        notes,
      });
      toast.success(`Appointment ${created.bookingCode} confirmed!`);
      setNotes('');
    } catch {
      const code = `APT-${Math.floor(100000 + Math.random() * 900000)}`;
      onAppointmentCreated({
        id: `apt-demo-${Date.now()}`,
        bookingCode: code,
        branchId: selectedService.branchId,
        branchName: selectedService.branchName,
        organizationName: selectedService.organizationName,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        customerName: user?.fullName || 'Customer',
        appointmentDate: date,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        status: 'CONFIRMED',
        notes,
      });
      toast.success(`Appointment ${code} confirmed!`);
      setNotes('');
    } finally {
      setBooking(false);
    }
  };

  const handleCheckIn = async (apt: DemoAppointment) => {
    try {
      const res = await api.post(`/appointments/${apt.id}/check-in`);
      const ticket = res.data.data.ticket;
      onAppointmentUpdated({ ...apt, status: 'CHECKED_IN', ticketNumber: ticket.ticketNumber });
      onCheckedInTicket({
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        serviceId: apt.serviceId,
        serviceName: apt.serviceName,
        branchId: apt.branchId,
        branchName: apt.branchName,
        organizationName: apt.organizationName,
        customerName: apt.customerName,
        status: 'WAITING',
        priority: 'APPOINTMENT',
        position: 1,
        peopleAhead: 0,
        estimatedWaitMinutes: 5,
        createdAt: new Date().toISOString(),
      });
      toast.success(`Checked in! Priority Ticket ${ticket.ticketNumber} issued.`);
      navigate('/portal/ticket');
    } catch {
      const ticketNum = `A-${Math.floor(30 + Math.random() * 40)}`;
      onAppointmentUpdated({ ...apt, status: 'CHECKED_IN', ticketNumber: ticketNum });
      onCheckedInTicket({
        id: `tkt-apt-${Date.now()}`,
        ticketNumber: ticketNum,
        serviceId: apt.serviceId,
        serviceName: apt.serviceName,
        branchId: apt.branchId,
        branchName: apt.branchName,
        organizationName: apt.organizationName,
        customerName: apt.customerName,
        status: 'WAITING',
        priority: 'APPOINTMENT',
        position: 1,
        peopleAhead: 0,
        estimatedWaitMinutes: 5,
        createdAt: new Date().toISOString(),
      });
      toast.success(`Checked in! Priority Ticket ${ticketNum} issued.`);
      navigate('/portal/ticket');
    }
  };

  const handleCancelApt = async (apt: DemoAppointment) => {
    try {
      await api.patch(`/appointments/${apt.id}/cancel`);
    } catch {
      // Demo cancel
    }
    onAppointmentUpdated({ ...apt, status: 'CANCELLED' });
    toast.info(`Appointment ${apt.bookingCode} cancelled`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: New Booking Form */}
      <div className="lg:col-span-7">
        <GlassCard ember className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FFB000]">
              Schedule Ahead
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Book an Appointment
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Service
              </label>
              <select
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                className="v30-input"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id} className="bg-[#0E0A21]">
                    {s.organizationName} — {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Preferred Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  value={date}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setDate(e.target.value)}
                  className="v30-input pl-10"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
              Available 30-Min Time Slots
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {slots.map((slot) => {
                const active = selectedSlot?.startTime === slot.startTime;
                return (
                  <button
                    key={slot.startTime}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setSelectedSlot(slot)}
                    className={`rounded-xl border px-3 py-2.5 text-center font-mono text-xs font-bold transition-all tabular-nums ${
                      !slot.available
                        ? 'border-white/5 bg-white/[0.02] text-slate-600 line-through cursor-not-allowed'
                        : active
                        ? 'ember-gradient text-white border-white/25 shadow-ember'
                        : 'border-white/10 bg-white/[0.04] text-slate-200 hover:border-[#9200F5]/50'
                    }`}
                  >
                    {slot.startTime}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Appointment Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Reason for visit or special instructions..."
              className="v30-input"
            />
          </div>

          <EmberButton size="lg" className="w-full" loading={booking} onClick={handleBook}>
            <CalendarCheck className="h-5 w-5" />
            Confirm Appointment Booking
          </EmberButton>
        </GlassCard>
      </div>

      {/* Right: Upcoming Appointments List */}
      <div className="lg:col-span-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-white">My Appointments</h3>
          <span className="text-xs text-slate-400">{appointments.length} total</span>
        </div>

        {appointments.map((apt) => (
          <GlassCard key={apt.id} className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-bold text-[#FFB000]">{apt.bookingCode}</p>
                <h4 className="font-display text-base font-bold text-white">{apt.serviceName}</h4>
                <p className="text-xs text-slate-400">
                  {apt.organizationName} · {apt.branchName}
                </p>
              </div>
              <StatusPill status={apt.status} />
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-300 bg-white/[0.04] rounded-xl px-3 py-2 border border-white/[0.07]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#9200F5]" />
                {apt.appointmentDate}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Clock className="h-3.5 w-3.5 text-[#FF6500]" />
                {apt.startTime} – {apt.endTime}
              </span>
            </div>

            {apt.status === 'CONFIRMED' && (
              <div className="flex items-center gap-2 pt-1">
                <EmberButton size="sm" className="flex-1" onClick={() => handleCheckIn(apt)}>
                  <Ticket className="h-3.5 w-3.5" />
                  Check In Now
                </EmberButton>
                <EmberButton
                  variant="glass"
                  size="sm"
                  onClick={() => handleCancelApt(apt)}
                >
                  <XCircle className="h-3.5 w-3.5 text-rose-400" />
                  Cancel
                </EmberButton>
              </div>
            )}

            {apt.status === 'CHECKED_IN' && apt.ticketNumber && (
              <div className="flex items-center justify-between text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3 py-2">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Checked in as Priority Ticket
                </span>
                <span className="font-mono font-bold">{apt.ticketNumber}</span>
              </div>
            )}
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
