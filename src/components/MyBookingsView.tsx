import { useState } from 'react';
import { CalendarClock, QrCode, TicketCheck } from 'lucide-react';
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your digital e-tickets, locked purchase totals, and manage upcoming reservations.
          </p>
        </div>
        <p className="font-mono text-sm font-medium text-slate-600 tabular-nums">
          {bookings.length} booking{bookings.length === 1 ? '' : 's'}
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <TicketCheck className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            Explore upcoming events and reserve your first seats.
          </p>
          <button
            type="button"
            onClick={onBrowseEvents}
            className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Browse Upcoming Events
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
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
              <tbody className="divide-y divide-slate-100">
                {bookings.map((booking) => {
                  const isConfirmed = booking.status === 'CONFIRMED';
                  const eventStarted = new Date(booking.event.dateTime).getTime() <= nowMs;
                  const canCancel = isConfirmed && !eventStarted;
                  const isConfirming = confirmingId === booking.id;
                  const isCancelling = cancellingId === booking.id;

                  return (
                    <tr key={booking.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 align-top">
                        <p className="font-semibold text-slate-900">{booking.event.name}</p>
                        <p className="mt-0.5 font-mono text-xs text-slate-500">
                          {booking.event.eventCode} · {booking.event.category}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-top text-slate-600">
                        <p className="text-slate-800">{booking.event.venue}</p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 tabular-nums">
                          <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                          {formatDateTime(booking.event.dateTime)}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-top text-right font-mono font-medium text-slate-900 tabular-nums">
                        {booking.tickets}
                      </td>
                      <td className="px-5 py-4 align-top text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(booking.totalPrice)}
                      </td>
                      <td className="px-5 py-4 align-top text-xs text-slate-600 tabular-nums">
                        {formatDateTime(booking.bookedAt)}
                      </td>
                      <td className="px-5 py-4 align-top">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${
                            isConfirmed
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-rose-200 bg-rose-50 text-rose-700'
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
                              className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 whitespace-nowrap"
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
                                  className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 whitespace-nowrap"
                                >
                                  {isCancelling ? 'Cancelling...' : 'Confirm Cancel'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isCancelling}
                                  onClick={() => setConfirmingId(null)}
                                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                                >
                                  Keep
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmingId(booking.id)}
                                className="rounded-md border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 whitespace-nowrap"
                              >
                                Cancel
                              </button>
                            )
                          ) : !isConfirmed ? null : (
                            <span className="text-xs text-slate-400">Event started</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
