import type { IHealthRepository } from '../repositories/health.repository.ts';

export interface HealthStatus {
  status: 'ok' | 'degraded';
  service: string;
  database: 'connected' | 'disconnected';
  timestamp: string;
  uptimeSeconds: number;
}

export interface IHealthService {
  getHealth(): Promise<HealthStatus>;
}

export class HealthService implements IHealthService {
  private readonly healthRepository: IHealthRepository;

  constructor(healthRepository: IHealthRepository) {
    this.healthRepository = healthRepository;
  }

  async getHealth(): Promise<HealthStatus> {
    let dbConnected = false;
    try {
      dbConnected = await this.healthRepository.pingDatabase();
    } catch {
      dbConnected = false;
    }

    return {
      status: dbConnected ? 'ok' : 'degraded',
      service: 'event-ticket-booking-api',
      database: dbConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }
}
