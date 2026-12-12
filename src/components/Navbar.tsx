import { LogOut, Ticket } from 'lucide-react';
import type { ActiveTab, UserProfile } from '../types/api';

interface NavbarProps {
  user: UserProfile;
  activeTab: ActiveTab;
  activeBookingsCount: number;
  emberEnabled: boolean;
  onToggleEmber: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function Navbar({
  user,
  activeTab,
  activeBookingsCount,
  emberEnabled,
  onToggleEmber,
  onSelectTab,
  onLogout,
}: NavbarProps) {
  const navItems: Array<{ id: ActiveTab; label: string; count?: number }> = [
    { id: 'events', label: 'Upcoming Events' },
    { id: 'bookings', label: 'My Bookings', count: activeBookingsCount },
    ...(user.role === 'ADMIN' ? [{ id: 'admin' as const, label: 'Admin Panel' }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090B14]/85 backdrop-blur-xl print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectTab('events')}
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-fuchsia-500 via-violet-500 to-amber-400 text-slate-950 shadow-md shadow-fuchsia-500/25">
            <Ticket className="h-4 w-4" />
          </span>
          <span className="bg-gradient-to-r from-white via-fuchsia-100 to-amber-200 bg-clip-text text-transparent">
            StagePass
          </span>
        </button>

        <nav className="flex items-center gap-5 overflow-x-auto" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`inline-flex items-center gap-2 border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  active
                    ? 'border-amber-400 text-white'
                    : 'border-transparent text-slate-400 hover:border-white/25 hover:text-slate-100'
                }`}
              >
                <span>{item.label}</span>
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      active
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                        : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleEmber}
            aria-pressed={emberEnabled}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
              emberEnabled
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-200 shadow-sm shadow-amber-500/20 hover:bg-amber-500/25'
                : 'border-white/15 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200'
            }`}
          >
            <span aria-hidden="true">🔥</span>
            <span>Ember FX: {emberEnabled ? 'On' : 'Off'}</span>
          </button>

          <div className="hidden md:flex items-center gap-2 text-xs whitespace-nowrap shrink-0">
            <span className="font-semibold text-slate-100">{user.name}</span>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                user.role === 'ADMIN'
                  ? 'border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              {user.role}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:bg-white/10 hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
