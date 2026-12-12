import { useState, type FormEvent } from 'react';
import { Calendar, MapPin, RotateCcw, Search, SlidersHorizontal, Ticket } from 'lucide-react';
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

  const runSearch = async (nextFilters: SearchFilters) => {
    setSearching(true);
    try {
      await onSearch(nextFilters);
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
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <p className="font-mono text-xs font-medium text-slate-500 tabular-nums">
          {events.length} upcoming event{events.length === 1 ? '' : 's'}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="filter-name" className="block text-xs font-medium text-slate-600">
                Event Name
              </label>
              <input
                id="filter-name"
                type="text"
                value={filters.name}
                onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Search by title (e.g. Symphony, Summit)"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="filter-venue" className="block text-xs font-medium text-slate-600">
                Venue or City
              </label>
              <input
                id="filter-venue"
                type="text"
                value={filters.venue}
                onChange={(e) => setFilters((prev) => ({ ...prev, venue: e.target.value }))}
                placeholder="e.g. San Francisco, Seattle"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4" />
              {showAdvanced ? 'Hide Dates & Price' : 'Dates & Price'}
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Filters
            </button>

            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4" />
              {searching ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>

        {showAdvanced && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-start-date" className="block text-xs font-medium text-slate-600">
                Start Date
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="filter-end-date" className="block text-xs font-medium text-slate-600">
                End Date
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-600">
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
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-600">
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
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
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
              className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <Ticket className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No matching events found</h2>
          <p className="mt-1 text-sm text-slate-600">
            Adjust your category, date, or price criteria to view upcoming events.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const eventStarted = new Date(event.dateTime).getTime() <= nowMs;
            const soldOut = event.seatsAvailable === 0;
            const fillingFast = event.seatsAvailable > 0 && event.seatsAvailable < 10;
            const bookDisabled = eventStarted || soldOut;
            const fillPercent = computeSeatBarPercent(event.seatsAvailable);

            return (
              <article
                key={event.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                      {event.eventCode}
                    </span>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {event.category}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold tracking-tight text-slate-900">
                    {event.name}
                  </h2>

                  <dl className="mt-3 space-y-2 text-sm text-slate-600">
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <dd>{event.venue}</dd>
                    </div>
                    <div className="flex items-start gap-2">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      <dd className="tabular-nums">{formatDateTime(event.dateTime)}</dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`font-semibold tabular-nums ${
                          eventStarted
                            ? 'text-slate-500'
                            : soldOut
                              ? 'text-rose-600'
                              : fillingFast
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                        }`}
                      >
                        {eventStarted
                          ? 'Event Started'
                          : soldOut
                            ? 'Sold Out · 0 seats left'
                            : `${event.seatsAvailable} seats left`}
                      </span>
                      {!eventStarted && fillingFast && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          Filling Fast
                        </span>
                      )}
                      {!eventStarted && soldOut && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                          Unavailable
                        </span>
                      )}
                    </div>

                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                      aria-hidden="true"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          soldOut
                            ? 'bg-rose-500'
                            : fillingFast
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                        style={{ width: `${soldOut ? 100 : fillPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-medium text-slate-500">Ticket Price</p>
                      <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {formatCurrency(event.ticketPrice)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={bookDisabled}
                      onClick={() => setSelectedEvent(event)}
                      className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        bookDisabled
                          ? 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-500'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      {eventStarted ? 'Event Started' : soldOut ? 'Sold Out' : 'Book'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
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
