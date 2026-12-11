import type { Booking, Event, PrismaClient } from '@prisma/client';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../errors/app.error.ts';
import type {
  BookingWithEvent,
  IBookingRepository,
} from '../repositories/booking.repository.ts';
import type { IEventRepository } from '../repositories/event.repository.ts';

export interface IBookingService {
  bookTickets(userId: string, eventId: string, tickets: unknown): Promise<Booking>;
  addSeats(eventId: string, seats: unknown): Promise<Event>;
  getUserBookings(userId: string): Promise<BookingWithEvent[]>;
  cancelBooking(userId: string, bookingId: string): Promise<BookingWithEvent>;
}

function parsePositiveInteger(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new BadRequestError(`${field} must be a whole integer of at least 1`);
  }
  return value;
}

export class BookingService implements IBookingService {
  private readonly db: PrismaClient;
  private readonly bookingRepository: IBookingRepository;
  private readonly eventRepository: IEventRepository;

  constructor(
    db: PrismaClient,
    bookingRepository: IBookingRepository,
    eventRepository: IEventRepository,
  ) {
    this.db = db;
    this.bookingRepository = bookingRepository;
    this.eventRepository = eventRepository;
  }

  async bookTickets(userId: string, eventId: string, rawTickets: unknown): Promise<Booking> {
    const tickets = parsePositiveInteger(rawTickets, 'tickets');

    return this.db.$transaction(async (tx) => {
      const event = await this.eventRepository.findById(eventId, tx);
      if (!event) {
        throw new NotFoundError('Event not found');
      }

      if (event.dateTime.getTime() <= Date.now()) {
        throw new BadRequestError('Cannot book tickets for an event that has already passed');
      }

      if (tickets > event.seatsAvailable) {
        throw new BadRequestError('Requested tickets exceed available seats');
      }

      const reserved = await this.eventRepository.decrementSeatsIfAvailable(eventId, tickets, tx);
      if (!reserved) {
        throw new BadRequestError('Requested tickets exceed available seats');
      }

      const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));

      return this.bookingRepository.create(
        {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'CONFIRMED',
        },
        tx,
      );
    });
  }

  async addSeats(eventId: string, rawSeats: unknown): Promise<Event> {
    const seats = parsePositiveInteger(rawSeats, 'seats');

    const existing = await this.eventRepository.findById(eventId);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    return this.eventRepository.incrementSeats(eventId, seats);
  }

  async getUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingWithEvent> {
    return this.db.$transaction(async (tx) => {
      const booking = await this.bookingRepository.findByIdWithEvent(bookingId, tx);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('You do not have permission to cancel this booking');
      }

      if (booking.status === 'CANCELLED') {
        throw new BadRequestError('Booking has already been cancelled');
      }

      if (booking.event.dateTime.getTime() <= Date.now()) {
        throw new BadRequestError('Cannot cancel a booking after the event has started');
      }

      const updated = await this.bookingRepository.markCancelledIfConfirmed(bookingId, tx);
      if (!updated) {
        throw new BadRequestError('Booking has already been cancelled');
      }

      const updatedEvent = await this.eventRepository.incrementSeats(
        booking.eventId,
        booking.tickets,
        tx,
      );

      return {
        ...booking,
        status: 'CANCELLED',
        event: updatedEvent,
      };
    });
  }
}
