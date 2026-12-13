import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { EMPTY_FILTERS, type EventSearchFilters } from '../api/events';
import { useDebounce } from '../hooks/useDebounce';
import type { EventCategory } from '../types/api';

interface SearchBarProps {
  onFilterChange: (filters: EventSearchFilters) => void;
  debounceMs?: number;
}

export function SearchBar({ onFilterChange, debounceMs = 250 }: SearchBarProps) {
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const debounced = useDebounce(filters, debounceMs);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    onFilterChange(debounced);
  }, [debounced, onFilterChange]);

  return (
    <section
      aria-label="Search events"
      className="mb-8 rounded-2xl border border-stone-300 bg-surface p-4 shadow-sm sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <Search className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Find Events</span>
        </div>
        <button
          type="button"
          onClick={() => setFilters(EMPTY_FILTERS)}
          className="inline-flex items-center gap-1 rounded-md border border-stone-300 px-2.5 py-1 text-xs font-medium text-ink transition hover:bg-stone-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Clear filters
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="search-name" className="block text-xs font-medium text-ink">
            Event name
          </label>
          <input
            id="search-name"
            type="text"
            placeholder="e.g. Indie, Summit"
            value={filters.name ?? ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>

        <div>
          <label htmlFor="search-venue" className="block text-xs font-medium text-ink">
            Venue
          </label>
          <input
            id="search-venue"
            type="text"
            placeholder="e.g. Pune, Mumbai"
            value={filters.venue ?? ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, venue: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>

        <div>
          <label htmlFor="search-category" className="block text-xs font-medium text-ink">
            Category
          </label>
          <select
            id="search-category"
            value={filters.category ?? ''}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                category: e.target.value as EventCategory | '',
              }))
            }
            className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          >
            <option value="">All categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="search-min-price" className="block text-xs font-medium text-ink">
              Min price (₹)
            </label>
            <input
              id="search-min-price"
              type="number"
              min="0"
              value={filters.minPrice ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, minPrice: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>
          <div>
            <label htmlFor="search-max-price" className="block text-xs font-medium text-ink">
              Max price (₹)
            </label>
            <input
              id="search-max-price"
              type="number"
              min="0"
              value={filters.maxPrice ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="search-date-from" className="block text-xs font-medium text-ink">
            From date
          </label>
          <input
            id="search-date-from"
            type="date"
            value={filters.dateFrom ?? ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>

        <div>
          <label htmlFor="search-date-to" className="block text-xs font-medium text-ink">
            To date
          </label>
          <input
            id="search-date-to"
            type="date"
            value={filters.dateTo ?? ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, dateTo: e.target.value }))}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>
      </div>
    </section>
  );
}
