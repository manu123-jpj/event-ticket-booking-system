import { useState, type FormEvent } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { api, ApiClientError } from '../lib/api';
import { formatCurrency, formatDateTime } from '../lib/format';
import type { EventItem } from '../types/api';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onBooked: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function BookingModal({ event, onClose, onBooked, onNotify }: BookingModalProps) {
  const [tickets, setTickets] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const maxTickets = Math.max(1, event.seatsAvailable);
  const totalPrice = event.ticketPrice * tickets;

  const updateTickets = (next: number) => {
    const clamped = Math.max(1, Math.min(maxTickets, Math.floor(next)));
    setTickets(clamped);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const booking = await api.bookTickets(event.id, tickets);
      onNotify(
        'success',
        `Booked ${booking.tickets} ticket${booking.tickets > 1 ? 's' : ''} for ${event.name} (${formatCurrency(booking.totalPrice)})`,
      );
      await onBooked();
      onClose();
    } catch (error) {
      const message =
        error instanceof ApiClientError ? error.message : 'Failed to complete booking';
      setErrorMessage(message);
      onNotify('error', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-medium text-slate-700">
                {event.eventCode}
              </span>
              <span className="font-medium text-indigo-700">{event.category}</span>
            </div>
            <h2 id="booking-modal-title" className="mt-2 text-lg font-bold text-slate-900">
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center justify-between gap-4">
            <span>Venue</span>
            <span className="font-medium text-slate-900 text-right">{event.venue}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span>Date &amp; Time</span>
            <span className="font-medium text-slate-900 tabular-nums">
              {formatDateTime(event.dateTime)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span>Ticket Price</span>
            <span className="font-mono font-medium text-slate-900 tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span>Available Seats</span>
            <span className="font-mono font-medium text-slate-900 tabular-nums">
              {event.seatsAvailable}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="ticket-quantity" className="block text-sm font-medium text-slate-700">
              Ticket Quantity
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => updateTickets(tickets - 1)}
                disabled={tickets <= 1}
                aria-label="Decrease ticket quantity"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={maxTickets}
                step={1}
                value={tickets}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val)) {
                    updateTickets(val);
                  }
                }}
                className="h-10 w-24 rounded-lg border border-slate-300 text-center font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => updateTickets(tickets + 1)}
                disabled={tickets >= maxTickets}
                aria-label="Increase ticket quantity"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-indigo-100 bg-indigo-50/60 px-4 py-3">
            <span className="text-sm font-medium text-slate-700">Locked Total Price</span>
            <span className="font-mono text-lg font-bold text-indigo-900 tabular-nums">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || event.seatsAvailable === 0}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
