import type {
  AuthResponse,
  BookingItem,
  CreateEventPayload,
  EventItem,
  SearchFilters,
  UpdateEventPayload,
  UserProfile,
  UserRole,
} from '../types/api';

const TOKEN_STORAGE_KEY = 'eventhub_jwt_token';
const USER_STORAGE_KEY = 'eventhub_user_profile';

export class ApiClientError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
  }
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function getStoredSession(): { token: string; user: UserProfile } | null {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const rawUser = localStorage.getItem(USER_STORAGE_KEY);
    if (!token || !rawUser) {
      return null;
    }
    const parsed = JSON.parse(rawUser) as Partial<UserProfile>;
    if (
      typeof parsed.id === 'string' &&
      typeof parsed.name === 'string' &&
      typeof parsed.email === 'string' &&
      (parsed.role === 'USER' || parsed.role === 'ADMIN')
    ) {
      return {
        token,
        user: {
          id: parsed.id,
          name: parsed.name,
          email: parsed.email,
          role: parsed.role,
        },
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: UserProfile): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(
    USER_STORAGE_KEY,
    JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    }),
  );
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

async function requestJson<T>(
  path: string,
  options: RequestInit & { skipAuthRedirect?: boolean } = {},
): Promise<T> {
  const { skipAuthRedirect, headers, ...fetchOptions } = options;
  const session = getStoredSession();

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has('Content-Type') && fetchOptions.body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (session?.token && !requestHeaders.has('Authorization')) {
    requestHeaders.set('Authorization', `Bearer ${session.token}`);
  }

  const response = await fetch(path, {
    ...fetchOptions,
    headers: requestHeaders,
  });

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRedirect) {
      clearSession();
      unauthorizedHandler?.();
    }

    const message =
      (typeof data === 'object' &&
        data !== null &&
        'error' in data &&
        typeof (data as { error?: { message?: unknown } }).error?.message === 'string' &&
        (data as { error: { message: string } }).error.message) ||
      `Request failed with status ${response.status}`;

    throw new ApiClientError(message, response.status);
  }

  return data as T;
}

export const api = {
  login(email: string, password: string): Promise<AuthResponse> {
    return requestJson<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuthRedirect: true,
    });
  },

  register(name: string, email: string, password: string, role: UserRole): Promise<AuthResponse> {
    return requestJson<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
      skipAuthRedirect: true,
    });
  },

  async fetchUpcomingEvents(): Promise<EventItem[]> {
    const data = await requestJson<{ events: EventItem[] }>('/api/events');
    return data.events;
  },

  async searchEvents(filters: Partial<SearchFilters>): Promise<EventItem[]> {
    const params = new URLSearchParams();
    if (filters.name?.trim()) params.set('name', filters.name.trim());
    if (filters.venue?.trim()) params.set('venue', filters.venue.trim());
    if (filters.category?.trim()) params.set('category', filters.category.trim());
    if (filters.startDate) {
      params.set('startDate', new Date(`${filters.startDate}T00:00:00.000`).toISOString());
    }
    if (filters.endDate) {
      params.set('endDate', new Date(`${filters.endDate}T23:59:59.999`).toISOString());
    }
    if (filters.minPrice !== undefined && filters.minPrice !== '') {
      params.set('minPrice', filters.minPrice);
    }
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
      params.set('maxPrice', filters.maxPrice);
    }

    const qs = params.toString();
    const url = qs ? `/api/events/search?${qs}` : '/api/events/search';
    const data = await requestJson<{ events: EventItem[] }>(url);
    return data.events;
  },

  async createEvent(payload: CreateEventPayload): Promise<EventItem> {
    const data = await requestJson<{ event: EventItem }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return data.event;
  },

  async updateEvent(id: string, payload: UpdateEventPayload): Promise<EventItem> {
    const data = await requestJson<{ event: EventItem }>(`/api/events/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return data.event;
  },

  async deleteEvent(id: string): Promise<void> {
    await requestJson<{ message: string }>(`/api/events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async addSeats(id: string, seats: number): Promise<EventItem> {
    const data = await requestJson<{ event: EventItem }>(
      `/api/events/${encodeURIComponent(id)}/add-seats`,
      {
        method: 'POST',
        body: JSON.stringify({ seats }),
      },
    );
    return data.event;
  },

  async bookTickets(eventId: string, tickets: number): Promise<BookingItem> {
    const data = await requestJson<{ booking: BookingItem }>(
      `/api/events/${encodeURIComponent(eventId)}/book`,
      {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      },
    );
    return data.booking;
  },

  async fetchMyBookings(): Promise<BookingItem[]> {
    const data = await requestJson<{ bookings: BookingItem[] }>('/api/bookings/me');
    return data.bookings;
  },

  async cancelBooking(bookingId: string): Promise<BookingItem> {
    const data = await requestJson<{ booking: BookingItem }>(
      `/api/bookings/${encodeURIComponent(bookingId)}/cancel`,
      {
        method: 'POST',
      },
    );
    return data.booking;
  },
};
