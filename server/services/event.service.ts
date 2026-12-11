import type { Event } from '@prisma/client';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../errors/app.error.ts';
import type {
  CreateEventRecord,
  EventSearchCriteria,
  IEventRepository,
  UpdateEventRecord,
} from '../repositories/event.repository.ts';

export interface CreateEventInput {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateTime?: unknown;
  ticketPrice?: unknown;
  seatsAvailable?: unknown;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface SearchEventsQuery {
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
}

export interface IEventService {
  listUpcoming(): Promise<Event[]>;
  getById(id: string): Promise<Event>;
  search(query: SearchEventsQuery): Promise<Event[]>;
  create(input: CreateEventInput): Promise<Event>;
  update(id: string, input: UpdateEventInput): Promise<Event>;
  remove(id: string): Promise<void>;
}

function parseRequiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestError(`${field} is required`);
  }
  return value.trim();
}

function parseDate(value: unknown, field: string): Date {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new BadRequestError(`${field} must be a valid date`);
    }
    return value;
  }

  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestError(`${field} must be a valid ISO date string`);
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`${field} must be a valid ISO date string`);
  }
  return parsed;
}

function parseNonNegativeNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new BadRequestError(`${field} must be a non-negative number`);
  }
  return value;
}

function parseNonNegativeInteger(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new BadRequestError(`${field} must be a non-negative integer`);
  }
  return value;
}

function parseOptionalQueryString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseOptionalQueryNumber(value: unknown, field: string): number | undefined {
  if (value === undefined || value === '') {
    return undefined;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new BadRequestError(`${field} must be a non-negative number`);
  }
  return parsed;
}

function parseOptionalQueryDate(value: unknown, field: string): Date | undefined {
  if (value === undefined || value === '') {
    return undefined;
  }
  return parseDate(value, field);
}

function getPrismaErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return (error as { code?: string }).code;
  }
  return undefined;
}

export class EventService implements IEventService {
  private readonly eventRepository: IEventRepository;

  constructor(eventRepository: IEventRepository) {
    this.eventRepository = eventRepository;
  }

  async listUpcoming(): Promise<Event[]> {
    return this.eventRepository.findUpcoming(new Date());
  }

  async getById(id: string): Promise<Event> {
    const event = await this.eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  }

  async search(query: SearchEventsQuery): Promise<Event[]> {
    const criteria: EventSearchCriteria = {
      name: parseOptionalQueryString(query.name),
      venue: parseOptionalQueryString(query.venue),
      category: parseOptionalQueryString(query.category),
      startDate: parseOptionalQueryDate(query.startDate, 'startDate'),
      endDate: parseOptionalQueryDate(query.endDate, 'endDate'),
      minPrice: parseOptionalQueryNumber(query.minPrice, 'minPrice'),
      maxPrice: parseOptionalQueryNumber(query.maxPrice, 'maxPrice'),
    };

    if (
      criteria.startDate &&
      criteria.endDate &&
      criteria.startDate.getTime() > criteria.endDate.getTime()
    ) {
      throw new BadRequestError('startDate cannot be after endDate');
    }

    if (
      criteria.minPrice !== undefined &&
      criteria.maxPrice !== undefined &&
      criteria.minPrice > criteria.maxPrice
    ) {
      throw new BadRequestError('minPrice cannot exceed maxPrice');
    }

    return this.eventRepository.search(criteria);
  }

  async create(input: CreateEventInput): Promise<Event> {
    const record: CreateEventRecord = {
      eventCode: parseRequiredString(input.eventCode, 'eventCode'),
      name: parseRequiredString(input.name, 'name'),
      venue: parseRequiredString(input.venue, 'venue'),
      category: parseRequiredString(input.category, 'category'),
      dateTime: parseDate(input.dateTime, 'dateTime'),
      ticketPrice: parseNonNegativeNumber(input.ticketPrice, 'ticketPrice'),
      seatsAvailable: parseNonNegativeInteger(input.seatsAvailable, 'seatsAvailable'),
    };

    const existing = await this.eventRepository.findByEventCode(record.eventCode);
    if (existing) {
      throw new ConflictError(`An event with eventCode "${record.eventCode}" already exists`);
    }

    try {
      return await this.eventRepository.create(record);
    } catch (error) {
      if (getPrismaErrorCode(error) === 'P2002') {
        throw new ConflictError(`An event with eventCode "${record.eventCode}" already exists`);
      }
      throw error;
    }
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updates: UpdateEventRecord = {};

    if (input.eventCode !== undefined) {
      const eventCode = parseRequiredString(input.eventCode, 'eventCode');
      if (eventCode !== existing.eventCode) {
        const duplicate = await this.eventRepository.findByEventCode(eventCode);
        if (duplicate && duplicate.id !== id) {
          throw new ConflictError(`An event with eventCode "${eventCode}" already exists`);
        }
      }
      updates.eventCode = eventCode;
    }

    if (input.name !== undefined) {
      updates.name = parseRequiredString(input.name, 'name');
    }
    if (input.venue !== undefined) {
      updates.venue = parseRequiredString(input.venue, 'venue');
    }
    if (input.category !== undefined) {
      updates.category = parseRequiredString(input.category, 'category');
    }
    if (input.dateTime !== undefined) {
      updates.dateTime = parseDate(input.dateTime, 'dateTime');
    }
    if (input.ticketPrice !== undefined) {
      updates.ticketPrice = parseNonNegativeNumber(input.ticketPrice, 'ticketPrice');
    }
    if (input.seatsAvailable !== undefined) {
      updates.seatsAvailable = parseNonNegativeInteger(input.seatsAvailable, 'seatsAvailable');
    }

    if (Object.keys(updates).length === 0) {
      throw new BadRequestError('At least one field must be provided for update');
    }

    try {
      return await this.eventRepository.update(id, updates);
    } catch (error) {
      const code = getPrismaErrorCode(error);
      if (code === 'P2002') {
        throw new ConflictError('An event with this eventCode already exists');
      }
      if (code === 'P2025') {
        throw new NotFoundError('Event not found');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    try {
      await this.eventRepository.delete(id);
    } catch (error) {
      const code = getPrismaErrorCode(error);
      if (code === 'P2025') {
        throw new NotFoundError('Event not found');
      }
      if (code === 'P2003') {
        throw new ConflictError('Cannot delete event with existing bookings');
      }
      throw error;
    }
  }
}
