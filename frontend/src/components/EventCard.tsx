import { Calendar, MapPin, Ticket } from 'lucide-react';
import type { EventCategory, EventItem } from '../types/api';
import { formatCurrency, formatEventDate, hasEventStarted, isSoldOut } from '../utils/booking';

const CATEGORY_STYLES: Record<EventCategory, string> = {
  concert: 'bg-accent-soft text-accent border-accent/20',
  conference: 'bg-sky-50 text-sky-800 border-sky-200',
  sports: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  theatre: 'bg-brass-soft text-brass border-amber-200',
};

interface EventCardProps {
  event: EventItem;
  onBook?: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const started = hasEventStarted(event.startsAt);
  const soldOut = isSoldOut(event.seatsAvailable);
  const disabled = started || soldOut;

  let buttonLabel = 'Book';
  let statusReason: string | null = null;
  if (started) {
    buttonLabel = 'Event started';
    statusReason = 'Booking closed';
  } else if (soldOut) {
    buttonLabel = 'Sold out';
    statusReason = 'No seats remaining';
  }

  return (
    <article className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-300 bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-ticket">
      {(started || soldOut) && (
        <span
          className={`absolute right-0 top-0 rounded-bl-xl px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest ${
            started ? 'bg-stone-700 text-white' : 'bg-amber-600 text-white'
          }`}
        >
          {started ? 'Closed' : 'Sold Out'}
        </span>
      )}
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium uppercase tracking-wider ${CATEGORY_STYLES[event.category]}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs text-muted">{event.eventCode}</span>
        </div>

        <h2 className="mt-3 font-display text-xl font-bold leading-snug text-ink">
          {event.name}
        </h2>

        <dl className="mt-3 space-y-1.5 text-sm text-muted">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <dd>{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <dd>{formatEventDate(event.startsAt)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 border-t border-dashed border-stone-300 pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="font-mono text-lg font-semibold text-ink">
              {formatCurrency(event.ticketPrice)}
            </p>
            <p className="flex items-center gap-1 text-xs text-muted">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{event.seatsAvailable} seats left</span>
            </p>
          </div>

          {onBook && (
            <div className="text-right">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onBook(event)}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
              >
                {buttonLabel}
              </button>
              {statusReason && (
                <p className="mt-1 text-[11px] font-medium text-muted">{statusReason}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
