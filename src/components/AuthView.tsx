import { useState, type FormEvent } from 'react';
import { Ticket } from 'lucide-react';
import { motion } from 'motion/react';
import { api, ApiClientError } from '../lib/api';
import type { UserProfile, UserRole } from '../types/api';

interface AuthViewProps {
  onAuthenticated: (token: string, user: UserProfile) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function AuthView({ onAuthenticated, onNotify }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('USER');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fillDemoCredentials = (demoRole: UserRole) => {
    setMode('login');
    setErrorMessage(null);
    if (demoRole === 'ADMIN') {
      setEmail('admin@eventhub.com');
      setPassword('Admin123!');
    } else {
      setEmail('user@eventhub.com');
      setPassword('User123!');
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const result =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register(name, email, password, role);

      onNotify(
        'success',
        mode === 'login'
          ? `Welcome back, ${result.user.name}`
          : `Account created for ${result.user.name}`,
      );
      onAuthenticated(result.token, result.user);
    } catch (error) {
      const message =
        error instanceof ApiClientError ? error.message : 'Unable to complete authentication';
      setErrorMessage(message);
      onNotify('error', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative z-10 min-h-screen px-4 py-12 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="grid w-full max-w-5xl grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="lg:col-span-6 space-y-5"
        >
          <div className="inline-flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-fuchsia-500 via-violet-500 to-amber-400 text-slate-950 shadow-lg shadow-fuchsia-500/25">
              <Ticket className="h-4 w-4" />
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-white">
              StagePass
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
            Curated Live Experiences,{' '}
            <span className="bg-gradient-to-r from-fuchsia-400 via-amber-300 to-orange-400 bg-clip-text text-transparent">
              Instant Seat Lock.
            </span>
          </h1>
          <p className="text-base text-slate-300 leading-relaxed max-w-lg">
            Discover concerts, conferences, sports, theater, and workshops. Reserve seats atomically at checkout with locked ticket pricing and instant digital boarding passes.
          </p>

          <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6 max-w-lg">
            <div>
              <p className="text-xs font-medium text-slate-400">Inventory</p>
              <p className="mt-1 text-sm font-semibold text-white">Atomic seat lock</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Pricing</p>
              <p className="mt-1 text-sm font-semibold text-white">Locked at checkout</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">Entry</p>
              <p className="mt-1 text-sm font-semibold text-white">Digital E-Tickets</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 280, damping: 24, delay: 0.06 }}
          className="lg:col-span-6"
        >
          <div className="rounded-2xl border border-white/10 bg-slate-900/75 p-6 sm:p-8 shadow-2xl shadow-black/50 backdrop-blur-xl">
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/70 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMessage(null);
                }}
                className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-all active:scale-[0.98] whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMessage(null);
                }}
                className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-all active:scale-[0.98] whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Register
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-b border-white/10 pb-5">
              <span className="text-xs font-medium text-slate-400">Quick testing:</span>
              <button
                type="button"
                onClick={() => fillDemoCredentials('USER')}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition-all hover:border-white/30 hover:bg-white/10 active:scale-95 whitespace-nowrap shrink-0"
              >
                Fill Demo User
              </button>
              <button
                type="button"
                onClick={() => fillDemoCredentials('ADMIN')}
                className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 transition-all hover:bg-amber-500/25 active:scale-95 whitespace-nowrap shrink-0"
              >
                Fill Demo Admin
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-medium text-slate-200">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-sm font-medium text-slate-200">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-sm font-medium text-slate-200">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-role" className="block text-sm font-medium text-slate-200">
                    Account Role
                  </label>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="mt-1.5 w-full rounded-lg border border-white/15 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="USER">USER (Standard Attendee)</option>
                    <option value="ADMIN">ADMIN (Event Organizer)</option>
                  </select>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-sm text-rose-200"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-gradient-to-r from-fuchsia-600 via-violet-600 to-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-fuchsia-600/20 transition-all hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {submitting
                  ? mode === 'login'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
