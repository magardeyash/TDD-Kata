import { useState, type FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { createEvent, updateEvent } from '../../api/events';
import type { EventCategory, EventItem } from '../../types/api';

function toLocalDateTimeInput(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface EventFormProps {
  initialEvent?: EventItem | null;
  onSaved: () => void;
  onCancel: () => void;
}

interface FormErrors {
  eventCode?: string;
  name?: string;
  venue?: string;
  startsAt?: string;
  ticketPrice?: string;
  seatsAvailable?: string;
}

export function EventForm({ initialEvent, onSaved, onCancel }: EventFormProps) {
  const [eventCode, setEventCode] = useState(initialEvent?.eventCode ?? '');
  const [name, setName] = useState(initialEvent?.name ?? '');
  const [venue, setVenue] = useState(initialEvent?.venue ?? '');
  const [category, setCategory] = useState<EventCategory>(initialEvent?.category ?? 'concert');
  const [startsAt, setStartsAt] = useState(() => toLocalDateTimeInput(initialEvent?.startsAt));
  const [ticketPrice, setTicketPrice] = useState(
    initialEvent ? String(initialEvent.ticketPrice) : ''
  );
  const [seatsAvailable, setSeatsAvailable] = useState(
    initialEvent ? String(initialEvent.seatsAvailable) : ''
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (!eventCode.trim()) next.eventCode = 'Event code is required.';
    if (!name.trim()) next.name = 'Event name is required.';
    if (!venue.trim()) next.venue = 'Venue is required.';
    if (!startsAt) next.startsAt = 'Start date & time is required.';
    const price = Number(ticketPrice);
    if (!ticketPrice || Number.isNaN(price) || price < 0) {
      next.ticketPrice = 'Ticket price must be 0 or greater.';
    }
    if (!initialEvent) {
      const seats = Number(seatsAvailable);
      if (!seatsAvailable || !Number.isInteger(seats) || seats < 1) {
        next.seatsAvailable = 'Seats available must be a positive integer.';
      }
    }
    return next;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const commonPayload = {
        eventCode: eventCode.trim(),
        name: name.trim(),
        venue: venue.trim(),
        category,
        startsAt: new Date(startsAt).toISOString(),
        ticketPrice: Number(ticketPrice),
      };
      if (initialEvent) {
        await updateEvent(initialEvent.id, commonPayload);
      } else {
        await createEvent({
          ...commonPayload,
          seatsAvailable: Number(seatsAvailable),
        });
      }
      onSaved();
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Unable to save event.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-stone-300 bg-surface p-6 shadow-ticket"
    >
      <h2 className="font-display text-2xl font-bold text-ink">
        {initialEvent ? 'Edit Event' : 'Create New Event'}
      </h2>

      {serverError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {serverError}
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="evt-code" className="block text-sm font-medium text-ink">
            Event code
          </label>
          <input
            id="evt-code"
            type="text"
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink"
          />
          {errors.eventCode && <p className="mt-1 text-xs text-red-700">{errors.eventCode}</p>}
        </div>

        <div>
          <label htmlFor="evt-name" className="block text-sm font-medium text-ink">
            Event name
          </label>
          <input
            id="evt-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink"
          />
          {errors.name && <p className="mt-1 text-xs text-red-700">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="evt-venue" className="block text-sm font-medium text-ink">
            Venue
          </label>
          <input
            id="evt-venue"
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink"
          />
          {errors.venue && <p className="mt-1 text-xs text-red-700">{errors.venue}</p>}
        </div>

        <div>
          <label htmlFor="evt-category" className="block text-sm font-medium text-ink">
            Category
          </label>
          <select
            id="evt-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as EventCategory)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink"
          >
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
        </div>

        <div>
          <label htmlFor="evt-starts" className="block text-sm font-medium text-ink">
            Starts at
          </label>
          <input
            id="evt-starts"
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink"
          />
          {errors.startsAt && <p className="mt-1 text-xs text-red-700">{errors.startsAt}</p>}
        </div>

        <div>
          <label htmlFor="evt-price" className="block text-sm font-medium text-ink">
            Ticket price (₹)
          </label>
          <input
            id="evt-price"
            type="number"
            min="0"
            step="0.01"
            value={ticketPrice}
            onChange={(e) => setTicketPrice(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink"
          />
          {errors.ticketPrice && <p className="mt-1 text-xs text-red-700">{errors.ticketPrice}</p>}
        </div>

        {!initialEvent && (
          <div>
            <label htmlFor="evt-seats" className="block text-sm font-medium text-ink">
              Seats available
            </label>
            <input
              id="evt-seats"
              type="number"
              min="1"
              value={seatsAvailable}
              onChange={(e) => setSeatsAvailable(e.target.value)}
              className="mt-1 w-full rounded-lg border border-stone-300 bg-canvas/50 px-3 py-2 text-sm text-ink"
            />
            {errors.seatsAvailable && (
              <p className="mt-1 text-xs text-red-700">{errors.seatsAvailable}</p>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-ink hover:bg-stone-100"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
        >
          {submitting ? 'Saving...' : initialEvent ? 'Save changes' : 'Create event'}
        </button>
      </div>
    </form>
  );
}
