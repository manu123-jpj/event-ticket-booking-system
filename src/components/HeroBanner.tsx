import { useEffect, useState } from 'react';
import { CalendarClock, QrCode, Ticket } from 'lucide-react';
import { formatDateTime } from '../lib/format';
import type { BookingItem, EventItem, UserProfile } from '../types/api';

interface HeroBannerProps {
  user: UserProfile;
  events: EventItem[];
  bookings: BookingItem[];
  onViewTicket: (booking: BookingItem) => void;
  onGoToBookings: () => void;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
}

function computeCountdown(targetIso: string, nowMs: number): CountdownParts {
  const diffMs = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const totalMinutes = Math.floor(diffMs / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  return { days, hours, minutes };
}

export function HeroBanner({
  user,
  events,
  bookings,
  onViewTicket,
  onGoToBookings,
}: HeroBannerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  const upcomingConfirmed = bookings
    .filter(
      (booking) =>
        booking.status === 'CONFIRMED' &&
        new Date(booking.event.dateTime).getTime() > nowMs,
    )
    .sort(
      (a, b) =>
        new Date(a.event.dateTime).getTime() - new Date(b.event.dateTime).getTime(),
    );

  const nextBooking = upcomingConfirmed[0] ?? null;
  const totalOpenSeats = events.reduce((sum, event) => sum + event.seatsAvailable, 0);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            StagePass · Curated Live Experiences
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Welcome back, {user.name}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Instant seat lock on every booking. Browse live schedules, filter by venue or price, and manage your digital passes.
          </p>
        </div>

        {nextBooking ? (
          <div className="flex flex-col gap-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-5 sm:flex-row sm:items-center lg:min-w-[430px] lg:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                <CalendarClock className="h-3.5 w-3.5" />
                <span>Next Event Countdown</span>
              </div>
              <p className="text-sm font-bold text-slate-900">{nextBooking.event.name}</p>
              <p className="text-xs text-slate-600 tabular-nums">
                {nextBooking.event.venue} · {formatDateTime(nextBooking.event.dateTime)}
              </p>
            </div>

            <div className="flex items-center gap-4">
              {(() => {
                const { days, hours, minutes } = computeCountdown(
                  nextBooking.event.dateTime,
                  nowMs,
                );
                return (
                  <div className="flex items-center gap-2 font-mono tabular-nums">
                    <div className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-center">
                      <p className="text-base font-bold text-slate-900 leading-none">{days}</p>
                      <p className="mt-1 text-[10px] font-medium text-slate-500">DAYS</p>
                    </div>
                    <div className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-center">
                      <p className="text-base font-bold text-slate-900 leading-none">
                        {String(hours).padStart(2, '0')}
                      </p>
                      <p className="mt-1 text-[10px] font-medium text-slate-500">HRS</p>
                    </div>
                    <div className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-center">
                      <p className="text-base font-bold text-slate-900 leading-none">
                        {String(minutes).padStart(2, '0')}
                      </p>
                      <p className="mt-1 text-[10px] font-medium text-slate-500">MIN</p>
                    </div>
                  </div>
                );
              })()}

              <button
                type="button"
                onClick={() => onViewTicket(nextBooking)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
              >
                <QrCode className="h-3.5 w-3.5" />
                E-Ticket
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:flex sm:items-center sm:gap-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-3.5">
              <p className="text-xs font-medium text-slate-500">Upcoming Events</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {events.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-3.5">
              <p className="text-xs font-medium text-slate-500">Open Seats</p>
              <p className="mt-1 font-mono text-2xl font-bold text-indigo-700 tabular-nums">
                {totalOpenSeats.toLocaleString()}
              </p>
            </div>
            {bookings.length > 0 && (
              <button
                type="button"
                onClick={onGoToBookings}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Ticket className="h-3.5 w-3.5 text-indigo-600" />
                View History
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
