import { useState, type FormEvent } from 'react';
import { Ticket } from 'lucide-react';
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
    <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="grid w-full max-w-5xl grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Ticket className="h-4 w-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              StagePass
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
            Curated Live Experiences, Instant Seat Lock.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-lg">
            Discover concerts, conferences, sports, theater, and workshops. Reserve seats atomically at checkout with locked ticket pricing and instant digital boarding passes.
          </p>

          <div className="grid grid-cols-3 gap-4 border-t border-slate-200 pt-6 max-w-lg">
            <div>
              <p className="text-xs font-medium text-slate-500">Inventory</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">Atomic seat lock</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Pricing</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">Locked at checkout</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Entry</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">Digital E-Tickets</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMessage(null);
                }}
                className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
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
                className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-5">
              <span className="text-xs font-medium text-slate-500">Quick testing:</span>
              <button
                type="button"
                onClick={() => fillDemoCredentials('USER')}
                className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                Fill Demo User
              </button>
              <button
                type="button"
                onClick={() => fillDemoCredentials('ADMIN')}
                className="rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 whitespace-nowrap shrink-0"
              >
                Fill Demo Admin
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-medium text-slate-700">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700">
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-role" className="block text-sm font-medium text-slate-700">
                    Account Role
                  </label>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="USER">USER (Standard Attendee)</option>
                    <option value="ADMIN">ADMIN (Event Organizer)</option>
                  </select>
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
                >
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-indigo-600"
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
        </div>
      </div>
    </div>
  );
}
