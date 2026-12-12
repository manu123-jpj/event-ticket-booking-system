import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { ETicketModal } from './components/ETicketModal';
import { EventsDashboard } from './components/EventsDashboard';
import { HeroBanner } from './components/HeroBanner';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar } from './components/Navbar';
import { ToastBanner } from './components/ToastBanner';
import {
  api,
  ApiClientError,
  clearSession,
  getStoredSession,
  saveSession,
  setUnauthorizedHandler,
} from './lib/api';
import type {
  ActiveTab,
  BookingItem,
  EventItem,
  SearchFilters,
  ToastMessage,
  UserProfile,
} from './types/api';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => getStoredSession()?.user ?? null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');

  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const [activeTicket, setActiveTicket] = useState<BookingItem | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (type: 'success' | 'error', message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast],
  );

  const handleLogout = useCallback(() => {
    clearSession();
    setUser(null);
    setEvents([]);
    setBookings([]);
    setActiveTicket(null);
    setActiveTab('events');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      handleLogout();
      notify('error', 'Your session expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [handleLogout, notify]);

  const loadUpcomingEvents = useCallback(async () => {
    setEventsLoading(true);
    try {
      const list = await api.fetchUpcomingEvents();
      setEvents(list);
    } catch (error) {
      if (error instanceof ApiClientError && error.status !== 401) {
        notify('error', error.message);
      }
    } finally {
      setEventsLoading(false);
    }
  }, [notify]);

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true);
    try {
      const list = await api.fetchMyBookings();
      setBookings(list);
    } catch (error) {
      if (error instanceof ApiClientError && error.status !== 401) {
        notify('error', error.message);
      }
    } finally {
      setBookingsLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (!user) return;
    void loadUpcomingEvents();
    void loadBookings();
  }, [user, loadUpcomingEvents, loadBookings]);

  const handleAuthenticated = (token: string, profile: UserProfile) => {
    saveSession(token, profile);
    setUser(profile);
    setActiveTab('events');
  };

  const handleSearch = async (filters: SearchFilters) => {
    const hasFilter = Object.values(filters).some((value) => value.trim() !== '');
    setEventsLoading(true);
    try {
      const list = hasFilter
        ? await api.searchEvents(filters)
        : await api.fetchUpcomingEvents();
      setEvents(list);
    } catch (error) {
      const message =
        error instanceof ApiClientError ? error.message : 'Unable to search events';
      notify('error', message);
    } finally {
      setEventsLoading(false);
    }
  };

  const refreshAll = async () => {
    await Promise.all([loadUpcomingEvents(), loadBookings()]);
  };

  const activeBookingsCount = bookings.filter((b) => b.status === 'CONFIRMED').length;

  if (!user) {
    return (
      <>
        <ToastBanner toasts={toasts} onDismiss={dismissToast} />
        <AuthView onAuthenticated={handleAuthenticated} onNotify={notify} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ToastBanner toasts={toasts} onDismiss={dismissToast} />
      <Navbar
        user={user}
        activeTab={activeTab}
        activeBookingsCount={activeBookingsCount}
        onSelectTab={(tab) => {
          if (tab === 'admin' && user.role !== 'ADMIN') return;
          setActiveTab(tab);
        }}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 print:hidden">
        {activeTab === 'events' && (
          <>
            <HeroBanner
              user={user}
              events={events}
              bookings={bookings}
              onViewTicket={(booking) => setActiveTicket(booking)}
              onGoToBookings={() => setActiveTab('bookings')}
            />
            <EventsDashboard
              events={events}
              loading={eventsLoading}
              onSearch={handleSearch}
              onReset={loadUpcomingEvents}
              onBookingComplete={refreshAll}
              onNotify={notify}
            />
          </>
        )}

        {activeTab === 'bookings' && (
          <MyBookingsView
            bookings={bookings}
            loading={bookingsLoading}
            onRefresh={refreshAll}
            onBrowseEvents={() => setActiveTab('events')}
            onViewTicket={(booking) => setActiveTicket(booking)}
            onNotify={notify}
          />
        )}

        {activeTab === 'admin' && user.role === 'ADMIN' && (
          <AdminPanel onEventsMutated={refreshAll} onNotify={notify} />
        )}
      </main>

      {activeTicket && (
        <ETicketModal
          booking={activeTicket}
          user={user}
          onClose={() => setActiveTicket(null)}
        />
      )}
    </div>
  );
}
