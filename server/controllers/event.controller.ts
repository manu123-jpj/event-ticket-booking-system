import type { NextFunction, Request, Response } from 'express';
import type {
  CreateEventInput,
  IEventService,
  SearchEventsQuery,
  UpdateEventInput,
} from '../services/event.service.ts';

export class EventController {
  private readonly eventService: IEventService;

  constructor(eventService: IEventService) {
    this.eventService = eventService;
  }

  public listUpcoming = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await this.eventService.listUpcoming();
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  public getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.eventService.getById(req.params.id);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  public search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await this.eventService.search(req.query as SearchEventsQuery);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  public create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.eventService.create((req.body ?? {}) as CreateEventInput);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  };

  public update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.eventService.update(
        req.params.id,
        (req.body ?? {}) as UpdateEventInput,
      );
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  public remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.eventService.remove(req.params.id);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  };
}
