import { useState } from 'react';
import { CalendarClock, QrCode, TicketCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { api, ApiClientError } from '../lib/api';
import { formatCurrency, formatDateTime } from '../lib/format';
import type { BookingItem } from '../types/api';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onBrowseEvents: () => void;
  onViewTicket: (booking: BookingItem) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function MyBookingsView({
  bookings,
  loading,
  onRefresh,
  onBrowseEvents,
  onViewTicket,
  onNotify,
}: MyBookingsViewProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      await api.cancelBooking(bookingId);
      setConfirmingId(null);
      onNotify('success', 'Booking cancelled and seats restored.');
      await onRefresh();
    } catch (error) {
      const message =
        error instanceof ApiClientError ? error.message : 'Unable to cancel booking';
      onNotify('error', message);
    } finally {
      setCancellingId(null);
    }
  };

  const nowMs = Date.now();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-300">
            Access your digital e-tickets, locked purchase totals, and manage upcoming reservations.
          </p>
        </div>
        <p className="font-mono text-sm font-medium text-slate-400 tabular-nums">
          {bookings.length} booking{bookings.length === 1 ? '' : 's'}
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-24 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-white/10 bg-slate-900/75 p-12 text-center backdrop-blur-md"
        >
          <TicketCheck className="mx-auto h-8 w-8 text-amber-300" />
          <h2 className="mt-3 text-base font-semibold text-white">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-400">
            Explore upcoming events and reserve your first seats.
          </p>
          <button
            type="button"
            onClick={onBrowseEvents}
            className="mt-5 rounded-lg bg-gradient-to-r from-fuchsia-600 to-amber-500 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-fuchsia-600/20 transition-all hover:brightness-110 active:scale-95"
          >
            Browse Upcoming Events
          </button>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 24 }}
          className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/75 shadow-xl shadow-black/30 backdrop-blur-md"
        >
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10 text-left text-sm">
              <thead className="bg-slate-950/60 text-xs font-semibold text-slate-300">
                <tr>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-5 py-3.5">Venue &amp; Schedule</th>
                  <th className="px-5 py-3.5 text-right">Tickets</th>
                  <th className="px-5 py-3.5 text-right">Locked Total</th>
                  <th className="px-5 py-3.5">Booked At</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {bookings.map((booking, index) => {
                  const isConfirmed = booking.status === 'CONFIRMED';
                  const eventStarted = new Date(booking.event.dateTime).getTime() <= nowMs;
                  const canCancel = isConfirmed && !eventStarted;
                  const isConfirming = confirmingId === booking.id;
                  const isCancelling = cancellingId === booking.id;

                  return (
                    <motion.tr
                      key={booking.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: Math.min(index * 0.04, 0.25) }}
                      className="transition-colors hover:bg-white/[0.03]"
                    >
                      <td className="px-5 py-4 align-top">
                        <p className="font-semibold text-white">{booking.event.name}</p>
                        <p className="mt-0.5 font-mono text-xs text-slate-400">
                          {booking.event.eventCode} · {booking.event.category}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-top text-slate-300">
                        <p className="text-slate-100">{booking.event.venue}</p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400 tabular-nums">
                          <CalendarClock className="h-3.5 w-3.5 text-amber-400/80" />
                          {formatDateTime(booking.event.dateTime)}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-top text-right font-mono font-medium text-white tabular-nums">
                        {booking.tickets}
                      </td>
                      <td className="px-5 py-4 align-top text-right font-mono font-semibold text-amber-300 tabular-nums">
                        {formatCurrency(booking.totalPrice)}
                      </td>
                      <td className="px-5 py-4 align-top text-xs text-slate-400 tabular-nums">
                        {formatDateTime(booking.bookedAt)}
                      </td>
                      <td className="px-5 py-4 align-top">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${
                            isConfirmed
                              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                              : 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-top text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {isConfirmed && (
                            <button
                              type="button"
                              onClick={() => onViewTicket(booking)}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-all hover:bg-amber-500/25 active:scale-95 whitespace-nowrap"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              View E-Ticket
                            </button>
                          )}

                          {canCancel ? (
                            isConfirming ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isCancelling}
                                  onClick={() => handleCancel(booking.id)}
                                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60 whitespace-nowrap"
                                >
                                  {isCancelling ? 'Cancelling...' : 'Confirm Cancel'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isCancelling}
                                  onClick={() => setConfirmingId(null)}
                                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap"
                                >
                                  Keep
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmingId(booking.id)}
                                className="rounded-lg border border-rose-400/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition-all hover:bg-rose-500/20 active:scale-95 whitespace-nowrap"
                              >
                                Cancel
                              </button>
                            )
                          ) : !isConfirmed ? null : (
                            <span className="text-xs text-slate-500">Event started</span>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  );
}
