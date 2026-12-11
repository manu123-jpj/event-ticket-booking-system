import type { Event, Prisma, PrismaClient } from '@prisma/client';

export interface CreateEventRecord {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventRecord {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export interface IEventRepository {
  findById(id: string, tx?: Prisma.TransactionClient): Promise<Event | null>;
  findByEventCode(eventCode: string): Promise<Event | null>;
  findUpcoming(now: Date): Promise<Event[]>;
  search(criteria: EventSearchCriteria): Promise<Event[]>;
  create(data: CreateEventRecord): Promise<Event>;
  update(id: string, data: UpdateEventRecord): Promise<Event>;
  delete(id: string): Promise<void>;
  decrementSeatsIfAvailable(
    id: string,
    count: number,
    tx?: Prisma.TransactionClient,
  ): Promise<boolean>;
  incrementSeats(id: string, count: number, tx?: Prisma.TransactionClient): Promise<Event>;
}

export class PrismaEventRepository implements IEventRepository {
  private readonly db: PrismaClient;

  constructor(db: PrismaClient) {
    this.db = db;
  }

  private getClient(tx?: Prisma.TransactionClient): PrismaClient | Prisma.TransactionClient {
    return tx ?? this.db;
  }

  async findById(id: string, tx?: Prisma.TransactionClient): Promise<Event | null> {
    return this.getClient(tx).event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return this.db.event.findUnique({ where: { eventCode } });
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    return this.db.event.findMany({
      where: {
        dateTime: {
          gt: now,
        },
      },
      orderBy: {
        dateTime: 'asc',
      },
    });
  }

  async search(criteria: EventSearchCriteria): Promise<Event[]> {
    const where: Prisma.EventWhereInput = {};

    if (criteria.startDate || criteria.endDate) {
      where.dateTime = {
        ...(criteria.startDate ? { gte: criteria.startDate } : {}),
        ...(criteria.endDate ? { lte: criteria.endDate } : {}),
      };
    }

    if (criteria.minPrice !== undefined || criteria.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(criteria.minPrice !== undefined ? { gte: criteria.minPrice } : {}),
        ...(criteria.maxPrice !== undefined ? { lte: criteria.maxPrice } : {}),
      };
    }

    const candidates = await this.db.event.findMany({
      where,
      orderBy: {
        dateTime: 'asc',
      },
    });

    const nameFilter = criteria.name?.toLowerCase();
    const venueFilter = criteria.venue?.toLowerCase();
    const categoryFilter = criteria.category?.toLowerCase();

    return candidates.filter((event) => {
      if (nameFilter && !event.name.toLowerCase().includes(nameFilter)) {
        return false;
      }
      if (venueFilter && !event.venue.toLowerCase().includes(venueFilter)) {
        return false;
      }
      if (categoryFilter && event.category.toLowerCase() !== categoryFilter) {
        return false;
      }
      return true;
    });
  }

  async create(data: CreateEventRecord): Promise<Event> {
    return this.db.event.create({ data });
  }

  async update(id: string, data: UpdateEventRecord): Promise<Event> {
    return this.db.event.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.event.delete({ where: { id } });
  }

  async decrementSeatsIfAvailable(
    id: string,
    count: number,
    tx?: Prisma.TransactionClient,
  ): Promise<boolean> {
    const result = await this.getClient(tx).event.updateMany({
      where: {
        id,
        seatsAvailable: {
          gte: count,
        },
      },
      data: {
        seatsAvailable: {
          decrement: count,
        },
      },
    });
    return result.count === 1;
  }

  async incrementSeats(
    id: string,
    count: number,
    tx?: Prisma.TransactionClient,
  ): Promise<Event> {
    return this.getClient(tx).event.update({
      where: { id },
      data: {
        seatsAvailable: {
          increment: count,
        },
      },
    });
  }
}
