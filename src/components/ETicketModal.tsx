import { Calendar, MapPin, Printer, Ticket, X } from 'lucide-react';
import { motion } from 'motion/react';
import { formatCurrency, formatDateTime } from '../lib/format';
import type { BookingItem, UserProfile } from '../types/api';

interface ETicketModalProps {
  booking: BookingItem;
  user: UserProfile;
  onClose: () => void;
}

function buildBarcodeBars(seedText: string): number[] {
  const widths: number[] = [];
  for (let i = 0; i < 36; i += 1) {
    const code = seedText.charCodeAt(i % seedText.length);
    widths.push(((code + i * 7) % 3) + 1);
  }
  return widths;
}

export function ETicketModal({ booking, user, onClose }: ETicketModalProps) {
  const bars = buildBarcodeBars(`${booking.id}-${booking.event.eventCode}`);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="eticket-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-2xl shadow-black/70"
      >
        <div className="flex items-center justify-between bg-gradient-to-r from-fuchsia-600 via-violet-600 to-amber-500 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Ticket className="h-5 w-5" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-white/85">
                StagePass Digital Entry
              </p>
              <h2 id="eticket-modal-title" className="text-base font-bold">
                Verified Boarding Pass
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close e-ticket pass"
            className="rounded-lg p-1.5 text-white/85 transition-colors hover:bg-black/20 hover:text-white print:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-block rounded-md border border-white/15 bg-slate-950/70 px-2.5 py-1 font-mono text-xs font-semibold text-slate-200">
                {booking.event.eventCode}
              </span>
              <h3 className="mt-2 text-xl font-bold tracking-tight text-white">
                {booking.event.name}
              </h3>
            </div>
            <span className="inline-block rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 font-mono text-xs font-semibold text-emerald-300 shrink-0">
              {booking.status}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-slate-950/70 p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-slate-400">Attendee</p>
              <p className="mt-0.5 font-semibold text-white">{user.name}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Admits</p>
              <p className="mt-0.5 font-mono font-semibold text-amber-300 tabular-nums">
                {booking.tickets} Guest{booking.tickets > 1 ? 's' : ''}
              </p>
            </div>
            <div className="flex items-start gap-2 sm:col-span-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="text-xs font-medium text-slate-400">Venue</p>
                <p className="font-medium text-white">{booking.event.venue}</p>
              </div>
            </div>
            <div className="flex items-start gap-2 sm:col-span-2">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-400" />
              <div>
                <p className="text-xs font-medium text-slate-400">Event Schedule</p>
                <p className="font-medium text-white tabular-nums">
                  {formatDateTime(booking.event.dateTime)}
                </p>
              </div>
            </div>
          </div>

          <div className="relative border-t border-dashed border-white/20 pt-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                Ref:{' '}
                <span className="font-mono font-semibold text-slate-100">
                  {booking.id.slice(0, 12).toUpperCase()}
                </span>
              </span>
              <span>
                Locked Total:{' '}
                <span className="font-mono font-semibold text-amber-300 tabular-nums">
                  {formatCurrency(booking.totalPrice)}
                </span>
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center rounded-xl border border-white/10 bg-white px-4 py-3">
              <svg
                viewBox="0 0 220 44"
                className="h-11 w-full max-w-[260px] text-slate-950"
                aria-hidden="true"
              >
                {(() => {
                  let x = 4;
                  return bars.map((width, idx) => {
                    const barWidth = width * 2;
                    const rect = (
                      <rect
                        key={idx}
                        x={x}
                        y={2}
                        width={barWidth}
                        height={40}
                        fill="currentColor"
                      />
                    );
                    x += barWidth + (idx % 2 === 0 ? 3 : 2);
                    return rect;
                  });
                })()}
              </svg>
              <p className="mt-2 font-mono text-[11px] tracking-widest text-slate-700">
                {booking.event.eventCode}-{booking.id.slice(-8).toUpperCase()}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              <Printer className="h-4 w-4" />
              Print Pass
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-gradient-to-r from-fuchsia-600 to-amber-500 px-5 py-2 text-sm font-semibold text-white hover:brightness-110"
            >
              Done
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
