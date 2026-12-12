import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { ETicketModal } from './components/ETicketModal';
import { EventsDashboard } from './components/EventsDashboard';
import { FireCursorCanvas } from './components/FireCursorCanvas';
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

function StageBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden print:hidden"
    >
      <div className="stage-orb-a absolute -top-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-fuchsia-600/20 blur-3xl" />
      <div className="stage-orb-b absolute top-1/3 -right-32 h-[30rem] w-[30rem] rounded-full bg-amber-500/15 blur-3xl" />
      <div className="stage-orb-a absolute -bottom-44 left-1/3 h-[26rem] w-[26rem] rounded-full bg-violet-600/20 blur-3xl" />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => getStoredSession()?.user ?? null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [emberEnabled, setEmberEnabled] = useState(true);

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

  return (
    <div className="relative min-h-screen bg-[#090B14] text-slate-100">
      <StageBackdrop />
      <FireCursorCanvas enabled={emberEnabled} />
      <ToastBanner toasts={toasts} onDismiss={dismissToast} />

      {!user ? (
        <AuthView onAuthenticated={handleAuthenticated} onNotify={notify} />
      ) : (
        <div className="relative z-10">
          <Navbar
            user={user}
            activeTab={activeTab}
            activeBookingsCount={activeBookingsCount}
            emberEnabled={emberEnabled}
            onToggleEmber={() => setEmberEnabled((prev) => !prev)}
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
      )}
    </div>
  );
}
