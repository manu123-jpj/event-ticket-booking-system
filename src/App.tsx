import { useEffect, useState } from 'react';
import { CheckCircle2, Database, Layers, Server, ShieldCheck } from 'lucide-react';

interface HealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  database: 'connected' | 'disconnected';
  timestamp: string;
  uptimeSeconds: number;
}

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/health')
      .then(async (res) => {
        const data = (await res.json()) as HealthResponse;
        if (active) {
          setHealth(data);
        }
      })
      .catch(() => {
        if (active) {
          setError('Unable to reach /health endpoint');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              Backend Foundation
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-white">
              Event Ticket Booking System
            </h1>
          </div>
          <span
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              health?.status === 'ok'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {error ? 'Offline' : health ? `API ${health.status.toUpperCase()}` : 'Checking...'}
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <Server className="h-4 w-4 text-indigo-400" />
              Express + SOLID Layers
            </div>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Routes, controllers, services, repositories, middlewares, and custom errors separated from server startup.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <Database className="h-4 w-4 text-emerald-400" />
              Prisma + SQLite
            </div>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Database status:{' '}
              <span className="font-mono text-slate-200">
                {error ? 'unreachable' : health?.database ?? 'checking...'}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <Layers className="h-4 w-4 text-sky-400" />
              Models Provisioned
            </div>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              User (USER / ADMIN), Event (indexed search &amp; seats), and Booking (price lock &amp; status).
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
              <ShieldCheck className="h-4 w-4 text-violet-400" />
              TDD &amp; CI Ready
            </div>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Jest + Supertest configured against <code className="text-slate-300">server/app.ts</code> and GitHub Actions workflow ready.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
