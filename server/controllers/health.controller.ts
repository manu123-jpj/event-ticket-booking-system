import type { NextFunction, Request, Response } from 'express';
import type { IHealthService } from '../services/health.service.ts';

export class HealthController {
  private readonly healthService: IHealthService;

  constructor(healthService: IHealthService) {
    this.healthService = healthService;
  }

  public check = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const health = await this.healthService.getHealth();
      const statusCode = health.status === 'ok' ? 200 : 503;
      res.status(statusCode).json(health);
    } catch (error) {
      next(error);
    }
  };
}
