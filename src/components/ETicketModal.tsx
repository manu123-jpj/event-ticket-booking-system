import { Calendar, MapPin, Printer, Ticket, X } from 'lucide-react';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="eticket-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-indigo-600 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Ticket className="h-5 w-5" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-indigo-100">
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
            className="rounded-lg p-1.5 text-indigo-100 transition-colors hover:bg-white/15 hover:text-white print:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-block rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
                {booking.event.eventCode}
              </span>
              <h3 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                {booking.event.name}
              </h3>
            </div>
            <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-700 shrink-0">
              {booking.status}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-slate-500">Attendee</p>
              <p className="mt-0.5 font-semibold text-slate-900">{user.name}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Admits</p>
              <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                {booking.tickets} Guest{booking.tickets > 1 ? 's' : ''}
              </p>
            </div>
            <div className="flex items-start gap-2 sm:col-span-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <div>
                <p className="text-xs font-medium text-slate-500">Venue</p>
                <p className="font-medium text-slate-900">{booking.event.venue}</p>
              </div>
            </div>
            <div className="flex items-start gap-2 sm:col-span-2">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <div>
                <p className="text-xs font-medium text-slate-500">Event Schedule</p>
                <p className="font-medium text-slate-900 tabular-nums">
                  {formatDateTime(booking.event.dateTime)}
                </p>
              </div>
            </div>
          </div>

          <div className="relative border-t border-dashed border-slate-300 pt-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                Ref:{' '}
                <span className="font-mono font-semibold text-slate-800">
                  {booking.id.slice(0, 12).toUpperCase()}
                </span>
              </span>
              <span>
                Locked Total:{' '}
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(booking.totalPrice)}
                </span>
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center rounded-xl border border-slate-200 bg-white px-4 py-3">
              <svg
                viewBox="0 0 220 44"
                className="h-11 w-full max-w-[260px] text-slate-900"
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
              <p className="mt-2 font-mono text-[11px] tracking-widest text-slate-500">
                {booking.event.eventCode}-{booking.id.slice(-8).toUpperCase()}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              Print Pass
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
