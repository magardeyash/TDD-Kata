import { apiRequest } from './client';
import type { EventCategory, EventItem } from '../types/api';

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
}

export const EMPTY_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
};

export function fetchUpcomingEvents(): Promise<EventItem[]> {
  return apiRequest<EventItem[]>('/events');
}

export function searchEvents(filters: EventSearchFilters): Promise<EventItem[]> {
  const params = new URLSearchParams();
  if (filters.name?.trim()) params.set('name', filters.name.trim());
  if (filters.venue?.trim()) params.set('venue', filters.venue.trim());
  if (filters.category) params.set('category', filters.category);
  if (filters.dateFrom) params.set('dateFrom', new Date(filters.dateFrom).toISOString());
  if (filters.dateTo) params.set('dateTo', new Date(filters.dateTo).toISOString());
  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    params.set('minPrice', filters.minPrice);
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    params.set('maxPrice', filters.maxPrice);
  }
  const query = params.toString();
  return apiRequest<EventItem[]>(query ? `/events/search?${query}` : '/events/search');
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventPayload = Partial<Omit<CreateEventPayload, 'seatsAvailable'>>;

export function createEvent(payload: CreateEventPayload): Promise<EventItem> {
  return apiRequest<EventItem>('/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateEvent(id: string, payload: UpdateEventPayload): Promise<EventItem> {
  return apiRequest<EventItem>(`/events/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteEvent(id: string): Promise<void> {
  return apiRequest<void>(`/events/${id}`, {
    method: 'DELETE',
  });
}

export function addEventSeats(id: string, seats: number): Promise<EventItem> {
  return apiRequest<EventItem>(`/events/${id}/add-seats`, {
    method: 'POST',
    body: JSON.stringify({ seats }),
  });
}
