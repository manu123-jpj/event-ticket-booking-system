import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/app.error.ts';
import type { IBookingService } from '../services/booking.service.ts';

export class BookingController {
  private readonly bookingService: IBookingService;

  constructor(bookingService: IBookingService) {
    this.bookingService = bookingService;
  }

  public bookTickets = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const booking = await this.bookingService.bookTickets(
        req.user.userId,
        req.params.id,
        req.body?.tickets,
      );
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  public addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.bookingService.addSeats(req.params.id, req.body?.seats);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  public getMyBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const bookings = await this.bookingService.getUserBookings(req.user.userId);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };

  public cancelBooking = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const booking = await this.bookingService.cancelBooking(req.user.userId, req.params.id);
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  };
}
