import type { EventSearchFilters } from '../api/events';

interface SearchBarProps {
  onFilterChange: (filters: EventSearchFilters) => void;
  debounceMs?: number;
}

export function SearchBar(_props: SearchBarProps) {
  return <section aria-label="Search events" />;
}
