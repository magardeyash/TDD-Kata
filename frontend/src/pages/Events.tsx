import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import {
  EMPTY_FILTERS,
  fetchUpcomingEvents,
  searchEvents,
  type EventSearchFilters,
} from '../api/events';
import { BookDialog } from '../components/BookDialog';
import { EventCard } from '../components/EventCard';
import { SearchBar } from '../components/SearchBar';
import { useToast } from '../context/ToastContext';
import type { EventItem } from '../types/api';

function hasActiveFilters(filters: EventSearchFilters): boolean {
  return Object.values(filters).some((value) => Boolean(value && value.trim() !== ''));
}

export function Events() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async (activeFilters: EventSearchFilters) => {
    setLoading(true);
    setError(null);
    try {
      const data = hasActiveFilters(activeFilters)
        ? await searchEvents(activeFilters)
        : await fetchUpcomingEvents();
      setEvents(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents(filters);
  }, [filters, loadEvents]);

  function handleBookSuccess() {
    const bookedName = selectedEvent?.name ?? 'event';
    setSelectedEvent(null);
    showToast(`Booking confirmed for ${bookedName}!`, 'success');
    void loadEvents(filters);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Live Box Office</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">
          Upcoming Events
        </h1>
      </header>

      <SearchBar onFilterChange={setFilters} />

      {loading && (
        <div aria-label="Loading events" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-56 animate-pulse rounded-2xl border border-stone-200 bg-stone-200/60"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadEvents(filters)}
            className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && events.length === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-surface/70 p-10 text-center">
          <p className="font-display text-lg font-semibold text-ink">No upcoming events found</p>
          <p className="mt-1 text-sm text-muted">
            Try adjusting your filters or check back soon for new shows.
          </p>
        </div>
      )}

      {!loading && !error && events.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookDialog
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onSuccess={handleBookSuccess}
        />
      )}
    </main>
  );
}
