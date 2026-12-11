import type { NextFunction, Request, Response } from 'express';
import type { IAuthService, LoginInput, RegisterInput } from '../services/auth.service.ts';

export class AuthController {
  private readonly authService: IAuthService;

  constructor(authService: IAuthService) {
    this.authService = authService;
  }

  public register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = await this.authService.register((req.body ?? {}) as RegisterInput);
      res.status(201).json(payload);
    } catch (error) {
      next(error);
    }
  };

  public login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = await this.authService.login((req.body ?? {}) as LoginInput);
      res.status(200).json(payload);
    } catch (error) {
      next(error);
    }
  };
}
