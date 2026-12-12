import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { api, ApiClientError } from '../lib/api';
import { formatCurrency, formatDateTime, toDatetimeLocalValue } from '../lib/format';
import type { EventItem } from '../types/api';

const CATEGORIES = ['Concert', 'Conference', 'Sports', 'Theater', 'Workshop'];

interface AdminPanelProps {
  onEventsMutated: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const INITIAL_FORM: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'Concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

export function AdminPanel({ onEventsMutated, onNotify }: AdminPanelProps) {
  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [createForm, setCreateForm] = useState<EventFormState>(INITIAL_FORM);
  const [creating, setCreating] = useState(false);

  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [editForm, setEditForm] = useState<EventFormState>(INITIAL_FORM);
  const [savingEdit, setSavingEdit] = useState(false);

  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [addingSeatsId, setAddingSeatsId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadAdminEvents = async () => {
    setLoading(true);
    try {
      const list = await api.searchEvents({});
      setAllEvents(list);
    } catch (error) {
      const message =
        error instanceof ApiClientError ? error.message : 'Unable to load events';
      onNotify('error', message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAdminEvents();
  }, []);

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.createEvent({
        eventCode: createForm.eventCode.trim(),
        name: createForm.name.trim(),
        venue: createForm.venue.trim(),
        category: createForm.category.trim(),
        dateTime: new Date(createForm.dateTime).toISOString(),
        ticketPrice: Number(createForm.ticketPrice),
        seatsAvailable: Number(createForm.seatsAvailable),
      });
      setCreateForm(INITIAL_FORM);
      onNotify('success', 'Event created successfully.');
      await Promise.all([loadAdminEvents(), onEventsMutated()]);
    } catch (error) {
      const message =
        error instanceof ApiClientError ? error.message : 'Failed to create event';
      onNotify('error', message);
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (event: EventItem) => {
    setEditingEvent(event);
    setEditForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDatetimeLocalValue(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
  };

  const handleUpdate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingEvent) return;
    setSavingEdit(true);
    try {
      await api.updateEvent(editingEvent.id, {
        eventCode: editForm.eventCode.trim(),
        name: editForm.name.trim(),
        venue: editForm.venue.trim(),
        category: editForm.category.trim(),
        dateTime: new Date(editForm.dateTime).toISOString(),
        ticketPrice: Number(editForm.ticketPrice),
        seatsAvailable: Number(editForm.seatsAvailable),
      });
      setEditingEvent(null);
      onNotify('success', 'Event updated successfully.');
      await Promise.all([loadAdminEvents(), onEventsMutated()]);
    } catch (error) {
      const message =
        error instanceof ApiClientError ? error.message : 'Failed to update event';
      onNotify('error', message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleAddSeats = async (eventId: string) => {
    const raw = seatInputs[eventId] ?? '';
    const seats = Number(raw);
    if (!Number.isInteger(seats) || seats < 1) {
      onNotify('error', 'Enter a positive whole integer for seats to add.');
      return;
    }

    setAddingSeatsId(eventId);
    try {
      const updated = await api.addSeats(eventId, seats);
      setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
      onNotify('success', `Added ${seats} seats. ${updated.seatsAvailable} seats now available.`);
      await Promise.all([loadAdminEvents(), onEventsMutated()]);
    } catch (error) {
      const message =
        error instanceof ApiClientError ? error.message : 'Failed to add seats';
      onNotify('error', message);
    } finally {
      setAddingSeatsId(null);
    }
  };

  const handleDelete = async (eventId: string) => {
    setDeletingId(eventId);
    try {
      await api.deleteEvent(eventId);
      setConfirmDeleteId(null);
      onNotify('success', 'Event deleted.');
      await Promise.all([loadAdminEvents(), onEventsMutated()]);
    } catch (error) {
      const message =
        error instanceof ApiClientError ? error.message : 'Failed to delete event';
      onNotify('error', message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Admin Panel</h1>
        <p className="mt-1 text-sm text-slate-300">
          Create events, expand seat capacity, edit schedules, and manage listings.
        </p>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-white/10 bg-slate-900/75 p-6 backdrop-blur-md"
      >
        <h2 className="text-base font-bold text-white">Create New Event</h2>
        <form onSubmit={handleCreate} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="create-code" className="block text-xs font-medium text-slate-300">
              Event Code
            </label>
            <input
              id="create-code"
              type="text"
              required
              value={createForm.eventCode}
              onChange={(e) => setCreateForm((p) => ({ ...p, eventCode: e.target.value }))}
              placeholder="EVT-CON-301"
              className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="create-name" className="block text-xs font-medium text-slate-300">
              Event Name
            </label>
            <input
              id="create-name"
              type="text"
              required
              value={createForm.name}
              onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Jazz Quartet Evening"
              className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="create-category" className="block text-xs font-medium text-slate-300">
              Category
            </label>
            <select
              id="create-category"
              value={createForm.category}
              onChange={(e) => setCreateForm((p) => ({ ...p, category: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/90 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="create-venue" className="block text-xs font-medium text-slate-300">
              Venue
            </label>
            <input
              id="create-venue"
              type="text"
              required
              value={createForm.venue}
              onChange={(e) => setCreateForm((p) => ({ ...p, venue: e.target.value }))}
              placeholder="Civic Auditorium, Portland"
              className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="create-datetime" className="block text-xs font-medium text-slate-300">
              Date &amp; Time
            </label>
            <input
              id="create-datetime"
              type="datetime-local"
              required
              value={createForm.dateTime}
              onChange={(e) => setCreateForm((p) => ({ ...p, dateTime: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="create-price" className="block text-xs font-medium text-slate-300">
                Price ($)
              </label>
              <input
                id="create-price"
                type="number"
                required
                min={0}
                step="0.01"
                value={createForm.ticketPrice}
                onChange={(e) => setCreateForm((p) => ({ ...p, ticketPrice: e.target.value }))}
                placeholder="75"
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="create-seats" className="block text-xs font-medium text-slate-300">
                Seats
              </label>
              <input
                id="create-seats"
                type="number"
                required
                min={0}
                step={1}
                value={createForm.seatsAvailable}
                onChange={(e) => setCreateForm((p) => ({ ...p, seatsAvailable: e.target.value }))}
                placeholder="150"
                className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-2">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-fuchsia-600 to-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-fuchsia-600/20 transition-all hover:brightness-110 active:scale-95 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {creating ? 'Creating Event...' : 'Create Event'}
            </button>
          </div>
        </form>
      </motion.section>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/75 backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="text-base font-bold text-white">Manage Events</h2>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {allEvents.length} total
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-lg bg-slate-800/70" />
            ))}
          </div>
        ) : allEvents.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">No events found in database.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10 text-left text-sm">
              <thead className="bg-slate-950/60 text-xs font-semibold text-slate-300">
                <tr>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Venue &amp; Date</th>
                  <th className="px-5 py-3 text-right">Price</th>
                  <th className="px-5 py-3 text-right">Seats</th>
                  <th className="px-5 py-3">+ Add Seats</th>
                  <th className="px-5 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {allEvents.map((event) => (
                  <tr key={event.id} className="transition-colors hover:bg-white/[0.03]">
                    <td className="px-5 py-3.5 align-top">
                      <p className="font-semibold text-white">{event.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-slate-400">
                        {event.eventCode} · {event.category}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 align-top text-slate-300">
                      <p className="text-slate-100">{event.venue}</p>
                      <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                        {formatDateTime(event.dateTime)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 align-top text-right font-mono font-medium text-amber-300 tabular-nums">
                      {formatCurrency(event.ticketPrice)}
                    </td>
                    <td className="px-5 py-3.5 align-top text-right font-mono font-semibold text-white tabular-nums">
                      {event.seatsAvailable}
                    </td>
                    <td className="px-5 py-3.5 align-top">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          step={1}
                          aria-label={`Seats to add for ${event.name}`}
                          value={seatInputs[event.id] ?? ''}
                          onChange={(e) =>
                            setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                          }
                          placeholder="+25"
                          className="w-20 rounded-md border border-white/15 bg-slate-950/70 px-2.5 py-1 font-mono text-xs text-white tabular-nums focus:border-amber-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={addingSeatsId === event.id}
                          onClick={() => handleAddSeats(event.id)}
                          className="rounded-md border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 active:scale-95 disabled:opacity-50 whitespace-nowrap"
                        >
                          {addingSeatsId === event.id ? 'Adding...' : '+ Add'}
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 align-top text-right">
                      {confirmDeleteId === event.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingId === event.id}
                            onClick={() => handleDelete(event.id)}
                            className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500 whitespace-nowrap"
                          >
                            {deletingId === event.id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(event)}
                            aria-label={`Edit ${event.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(event.id)}
                            aria-label={`Delete ${event.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-400/35 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-200 hover:bg-rose-500/20 whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editingEvent && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-event-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-slate-900/95 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 id="edit-event-title" className="text-lg font-bold text-white">
                Edit Event
              </h2>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                aria-label="Close edit modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit-code" className="block text-xs font-medium text-slate-300">
                    Event Code
                  </label>
                  <input
                    id="edit-code"
                    type="text"
                    required
                    value={editForm.eventCode}
                    onChange={(e) => setEditForm((p) => ({ ...p, eventCode: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-category" className="block text-xs font-medium text-slate-300">
                    Category
                  </label>
                  <select
                    id="edit-category"
                    value={editForm.category}
                    onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/90 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="edit-name" className="block text-xs font-medium text-slate-300">
                  Event Name
                </label>
                <input
                  id="edit-name"
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="edit-venue" className="block text-xs font-medium text-slate-300">
                  Venue
                </label>
                <input
                  id="edit-venue"
                  type="text"
                  required
                  value={editForm.venue}
                  onChange={(e) => setEditForm((p) => ({ ...p, venue: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="edit-datetime" className="block text-xs font-medium text-slate-300">
                    Date &amp; Time
                  </label>
                  <input
                    id="edit-datetime"
                    type="datetime-local"
                    required
                    value={editForm.dateTime}
                    onChange={(e) => setEditForm((p) => ({ ...p, dateTime: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-price" className="block text-xs font-medium text-slate-300">
                    Price ($)
                  </label>
                  <input
                    id="edit-price"
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={editForm.ticketPrice}
                    onChange={(e) => setEditForm((p) => ({ ...p, ticketPrice: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-seats" className="block text-xs font-medium text-slate-300">
                    Seats
                  </label>
                  <input
                    id="edit-seats"
                    type="number"
                    required
                    min={0}
                    step={1}
                    value={editForm.seatsAvailable}
                    onChange={(e) => setEditForm((p) => ({ ...p, seatsAvailable: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-gradient-to-r from-fuchsia-600 to-amber-500 px-5 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
