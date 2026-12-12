import { useState, type FormEvent, type MouseEvent } from 'react';
import { Calendar, MapPin, RotateCcw, Search, SlidersHorizontal, Ticket } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { formatCurrency, formatDateTime } from '../lib/format';
import type { EventItem, SearchFilters } from '../types/api';
import { BookingModal } from './BookingModal';

const CATEGORIES = ['All', 'Concert', 'Conference', 'Sports', 'Theater', 'Workshop'];

const EMPTY_FILTERS: SearchFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

function computeSeatBarPercent(seatsAvailable: number): number {
  if (seatsAvailable <= 0) return 0;
  if (seatsAvailable < 10) return Math.max(10, Math.round((seatsAvailable / 40) * 100));
  return Math.min(100, Math.max(18, Math.round((seatsAvailable / 250) * 100)));
}

interface InteractiveEventCardProps {
  event: EventItem;
  index: number;
  nowMs: number;
  onSelect: (event: EventItem) => void;
}

function InteractiveEventCard({ event, index, nowMs, onSelect }: InteractiveEventCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [spot, setSpot] = useState({ x: 0, y: 0, active: false });

  const eventStarted = new Date(event.dateTime).getTime() <= nowMs;
  const soldOut = event.seatsAvailable === 0;
  const fillingFast = event.seatsAvailable > 0 && event.seatsAvailable < 10;
  const bookDisabled = eventStarted || soldOut;
  const fillPercent = computeSeatBarPercent(event.seatsAvailable);

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width - 0.5;
    const py = y / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 8).toFixed(2)),
      ry: Number((px * 8).toFixed(2)),
    });
    setSpot({ x, y, active: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
    setSpot((prev) => ({ ...prev, active: false }));
  };

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        type: 'spring',
        stiffness: 320,
        damping: 24,
        delay: prefersReducedMotion ? 0 : Math.min(index * 0.05, 0.35),
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform:
          !prefersReducedMotion && spot.active
            ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-6px)`
            : undefined,
      }}
      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-slate-900/75 p-5 shadow-lg shadow-black/30 backdrop-blur-md transition-[transform,border-color,box-shadow] duration-200 ease-out hover:border-fuchsia-400/40 hover:shadow-fuchsia-950/40"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-200"
        style={{
          opacity: spot.active && !prefersReducedMotion ? 1 : 0,
          background: `radial-gradient(280px circle at ${spot.x}px ${spot.y}px, rgba(249, 115, 22, 0.16), rgba(217, 70, 239, 0.08) 45%, transparent 75%)`,
        }}
      />

      <div className="relative">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-md border border-white/10 bg-slate-950/70 px-2.5 py-0.5 font-mono text-xs font-medium text-slate-300">
            {event.eventCode}
          </span>
          <span className="rounded-full border border-fuchsia-400/30 bg-fuchsia-500/15 px-2.5 py-0.5 text-xs font-semibold text-fuchsia-200">
            {event.category}
          </span>
        </div>

        <h2 className="mt-3.5 text-lg font-bold tracking-tight text-white transition-colors group-hover:text-amber-100">
          {event.name}
        </h2>

        <dl className="mt-3 space-y-2 text-sm text-slate-300">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400/80" />
            <dd>{event.venue}</dd>
          </div>
          <div className="flex items-start gap-2">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-400/80" />
            <dd className="tabular-nums">{formatDateTime(event.dateTime)}</dd>
          </div>
        </dl>
      </div>

      <div className="relative mt-5 space-y-4 border-t border-white/10 pt-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span
              className={`font-semibold tabular-nums ${
                eventStarted
                  ? 'text-slate-400'
                  : soldOut
                    ? 'text-rose-300'
                    : fillingFast
                      ? 'text-amber-300'
                      : 'text-emerald-300'
              }`}
            >
              {eventStarted
                ? 'Event Started'
                : soldOut
                  ? 'Sold Out · 0 seats left'
                  : `${event.seatsAvailable} seats left`}
            </span>
            {!eventStarted && fillingFast && (
              <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                Filling Fast
              </span>
            )}
            {!eventStarted && soldOut && (
              <span className="rounded-full border border-rose-400/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-200">
                Unavailable
              </span>
            )}
          </div>

          <div
            className="h-2 w-full overflow-hidden rounded-full bg-slate-950/90"
            aria-hidden="true"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                soldOut
                  ? 'bg-rose-500/80'
                  : fillingFast
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                    : 'bg-gradient-to-r from-emerald-400 to-teal-400'
              }`}
              style={{ width: `${soldOut ? 100 : fillPercent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium text-slate-400">Ticket Price</p>
            <p className="font-mono text-lg font-bold text-white tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>

          <button
            type="button"
            disabled={bookDisabled}
            onClick={() => onSelect(event)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
              bookDisabled
                ? 'cursor-not-allowed border border-white/10 bg-white/5 text-slate-500'
                : 'bg-gradient-to-r from-fuchsia-600 via-violet-600 to-amber-500 text-white shadow-md shadow-fuchsia-600/20 hover:brightness-110 active:scale-95'
            }`}
          >
            {eventStarted ? 'Event Started' : soldOut ? 'Sold Out' : 'Book'}
          </button>
        </div>
      </div>
    </motion.article>
  );
}

interface EventsDashboardProps {
  events: EventItem[];
  loading: boolean;
  onSearch: (filters: SearchFilters) => Promise<void>;
  onReset: () => Promise<void>;
  onBookingComplete: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function EventsDashboard({
  events,
  loading,
  onSearch,
  onReset,
  onBookingComplete,
  onNotify,
}: EventsDashboardProps) {
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [searching, setSearching] = useState(false);
  const [renderBatch, setRenderBatch] = useState(0);

  const runSearch = async (nextFilters: SearchFilters) => {
    setSearching(true);
    try {
      await onSearch(nextFilters);
      setRenderBatch((n) => n + 1);
    } finally {
      setSearching(false);
    }
  };

  const handleCategoryClick = async (categoryLabel: string) => {
    const nextCategory = categoryLabel === 'All' ? '' : categoryLabel;
    const nextFilters = { ...filters, category: nextCategory };
    setFilters(nextFilters);
    await runSearch(nextFilters);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await runSearch(filters);
  };

  const handleReset = async () => {
    setFilters(EMPTY_FILTERS);
    setSearching(true);
    try {
      await onReset();
      setRenderBatch((n) => n + 1);
    } finally {
      setSearching(false);
    }
  };

  const nowMs = Date.now();
  const activeCategory = filters.category || 'All';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
          {CATEGORIES.map((category) => {
            const isActive = activeCategory.toLowerCase() === category.toLowerCase();
            return (
              <button
                key={category}
                type="button"
                disabled={searching}
                onClick={() => void handleCategoryClick(category)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white shadow-md shadow-fuchsia-600/20'
                    : 'border border-white/15 bg-slate-900/70 text-slate-300 hover:border-white/30 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <p className="font-mono text-xs font-medium text-slate-400 tabular-nums">
          {events.length} upcoming event{events.length === 1 ? '' : 's'}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-white/10 bg-slate-900/75 p-4 sm:p-5 space-y-4 backdrop-blur-md"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="filter-name" className="block text-xs font-medium text-slate-300">
                Event Name
              </label>
              <input
                id="filter-name"
                type="text"
                value={filters.name}
                onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Search by title (e.g. Symphony, Summit)"
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="filter-venue" className="block text-xs font-medium text-slate-300">
                Venue or City
              </label>
              <input
                id="filter-venue"
                type="text"
                value={filters.venue}
                onChange={(e) => setFilters((prev) => ({ ...prev, venue: e.target.value }))}
                placeholder="e.g. San Francisco, Seattle"
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-200 transition-all hover:bg-white/10 active:scale-95 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4" />
              {showAdvanced ? 'Hide Dates & Price' : 'Dates & Price'}
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-200 transition-all hover:bg-white/10 active:scale-95 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Filters
            </button>

            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-fuchsia-600 to-amber-500 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-fuchsia-600/20 transition-all hover:brightness-110 active:scale-95 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4" />
              {searching ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>

        {showAdvanced && (
          <div className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-start-date" className="block text-xs font-medium text-slate-300">
                Start Date
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="filter-end-date" className="block text-xs font-medium text-slate-300">
                End Date
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-300">
                Min Price ($)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                step="0.01"
                value={filters.minPrice}
                onChange={(e) => setFilters((prev) => ({ ...prev, minPrice: e.target.value }))}
                placeholder="0"
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-300">
                Max Price ($)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                step="0.01"
                value={filters.maxPrice}
                onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
                placeholder="500"
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>
        )}
      </form>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-64 animate-pulse rounded-2xl border border-white/10 bg-slate-900/60 p-5"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-slate-900/75 p-12 text-center backdrop-blur-md">
          <Ticket className="mx-auto h-8 w-8 text-amber-300" />
          <h2 className="mt-3 text-base font-semibold text-white">No matching events found</h2>
          <p className="mt-1 text-sm text-slate-400">
            Adjust your category, date, or price criteria to view upcoming events.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-5 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event, index) => (
            <InteractiveEventCard
              key={`${renderBatch}-${event.id}`}
              event={event}
              index={index}
              nowMs={nowMs}
              onSelect={setSelectedEvent}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBooked={onBookingComplete}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
