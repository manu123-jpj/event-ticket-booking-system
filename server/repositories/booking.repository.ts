import type { Booking, BookingStatus, Event, Prisma, PrismaClient } from '@prisma/client';

export interface BookingWithEvent extends Booking {
  event: Event;
}

export interface CreateBookingRecord {
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
}

export interface IBookingRepository {
  findByIdWithEvent(
    id: string,
    tx?: Prisma.TransactionClient,
  ): Promise<BookingWithEvent | null>;
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
  create(data: CreateBookingRecord, tx?: Prisma.TransactionClient): Promise<Booking>;
  markCancelledIfConfirmed(id: string, tx?: Prisma.TransactionClient): Promise<boolean>;
}

export class PrismaBookingRepository implements IBookingRepository {
  private readonly db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  private getClient(tx?: Prisma.TransactionClient): PrismaClient | Prisma.TransactionClient {
    return tx ?? this.db;
  }

  async findByIdWithEvent(
    id: string,
    tx?: Prisma.TransactionClient,
  ): Promise<BookingWithEvent | null> {
    return this.getClient(tx).booking.findUnique({
      where: { id },
      include: { event: true },
    });
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    return this.db.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async create(data: CreateBookingRecord, tx?: Prisma.TransactionClient): Promise<Booking> {
    return this.getClient(tx).booking.create({ data });
  }

  async markCancelledIfConfirmed(id: string, tx?: Prisma.TransactionClient): Promise<boolean> {
    const result = await this.getClient(tx).booking.updateMany({
      where: {
        id,
        status: 'CONFIRMED',
      },
      data: {
        status: 'CANCELLED',
      },
    });
    return result.count === 1;
  }
}
