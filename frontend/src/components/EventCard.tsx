import type { EventItem } from '../types/api';

interface EventCardProps {
  event: EventItem;
  onBook?: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  return (
    <article className="flex flex-col justify-between rounded-2xl border border-stone-300 bg-surface p-5 shadow-sm transition hover:shadow-ticket">
      <div>
        <h2 className="font-display text-xl font-bold text-ink">{event.name}</h2>
        <p className="mt-1 text-sm text-muted">{event.venue}</p>
      </div>
      {onBook && (
        <button
          type="button"
          onClick={() => onBook(event)}
          className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          Book
        </button>
      )}
    </article>
  );
}
