import { useState, type FormEvent } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { motion } from 'motion/react';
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
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-900/95 p-6 shadow-2xl shadow-black/60 backdrop-blur-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded bg-white/10 px-2 py-0.5 font-mono font-medium text-slate-200">
                {event.eventCode}
              </span>
              <span className="font-semibold text-amber-300">{event.category}</span>
            </div>
            <h2 id="booking-modal-title" className="mt-2 text-lg font-bold text-white">
              {event.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2 text-sm text-slate-300">
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-400">Venue</span>
            <span className="font-medium text-white text-right">{event.venue}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-400">Date &amp; Time</span>
            <span className="font-medium text-white tabular-nums">
              {formatDateTime(event.dateTime)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-400">Ticket Price</span>
            <span className="font-mono font-medium text-white tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-400">Available Seats</span>
            <span className="font-mono font-medium text-emerald-300 tabular-nums">
              {event.seatsAvailable}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="ticket-quantity" className="block text-sm font-medium text-slate-200">
              Ticket Quantity
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => updateTickets(tickets - 1)}
                disabled={tickets <= 1}
                aria-label="Decrease ticket quantity"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-950/70 text-slate-200 transition-all hover:border-amber-400/50 hover:text-white active:scale-90 disabled:opacity-40"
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
                className="h-10 w-24 rounded-lg border border-white/15 bg-slate-950/70 text-center font-mono text-sm font-semibold text-white tabular-nums focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => updateTickets(tickets + 1)}
                disabled={tickets >= maxTickets}
                aria-label="Increase ticket quantity"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-950/70 text-slate-200 transition-all hover:border-amber-400/50 hover:text-white active:scale-90 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3">
            <span className="text-sm font-medium text-amber-100">Locked Total Price</span>
            <span className="font-mono text-lg font-bold text-amber-300 tabular-nums">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-sm text-rose-200"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || event.seatsAvailable === 0}
              className="rounded-lg bg-gradient-to-r from-fuchsia-600 to-amber-500 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-fuchsia-600/20 transition-all hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
