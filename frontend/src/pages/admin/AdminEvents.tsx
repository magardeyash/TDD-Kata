import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ApiError } from '../../api/client';
import { addEventSeats, deleteEvent, fetchUpcomingEvents } from '../../api/events';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import type { EventItem } from '../../types/api';
import { formatCurrency, formatEventDate } from '../../utils/booking';
import { EventForm } from './EventForm';

export function AdminEvents() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [seatsByEvent, setSeatsByEvent] = useState<Record<string, string>>({});
  const [seatsError, setSeatsError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUpcomingEvents();
      setEvents(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteEvent(pendingDelete.id);
      setPendingDelete(null);
      showToast('Event deleted.', 'success');
      await loadEvents();
    } catch (err) {
      setPendingDelete(null);
      showToast(err instanceof ApiError ? err.message : 'Failed to delete event.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  function handleFormSaved() {
    setShowCreateForm(false);
    setEditingEvent(null);
    showToast('Event saved successfully.', 'success');
    void loadEvents();
  }

  async function handleAddSeats(event: EventItem) {
    setSeatsError(null);
    const raw = seatsByEvent[event.id] ?? '';
    const count = Number(raw);
    if (!raw || !Number.isInteger(count) || count < 1) {
      setSeatsError('Enter a positive whole number of seats.');
      return;
    }
    try {
      await addEventSeats(event.id, count);
      setSeatsByEvent((prev) => ({ ...prev, [event.id]: '' }));
      showToast(`Added ${count} seats to ${event.name}.`, 'success');
      await loadEvents();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to add seats.', 'error');
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Box Office Admin</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">
            Manage Events
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setShowCreateForm((prev) => !prev);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New event
        </button>
      </header>

      {(showCreateForm || editingEvent) && (
        <div className="mb-8">
          <EventForm
            initialEvent={editingEvent}
            onSaved={handleFormSaved}
            onCancel={() => {
              setShowCreateForm(false);
              setEditingEvent(null);
            }}
          />
        </div>
      )}

      {loading && <p className="text-sm text-muted">Loading events...</p>}

      {!loading && error && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {seatsError && (
        <div role="alert" className="mb-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {seatsError}
        </div>
      )}

      {!loading && !error && events.length === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-surface/70 p-10 text-center">
          <p className="font-display text-lg font-semibold text-ink">No upcoming events</p>
        </div>
      )}

      {!loading && !error && events.length > 0 && (
        <div className="space-y-4">
          {events.map((event) => (
            <article
              key={event.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-300 bg-surface p-5 shadow-sm lg:flex-row lg:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold uppercase text-accent">
                    {event.eventCode}
                  </span>
                  <span className="rounded-full border border-stone-200 bg-canvas px-2 py-0.5 font-mono text-xs text-muted">
                    {event.category}
                  </span>
                </div>
                <h2 className="mt-1 font-display text-xl font-bold text-ink">{event.name}</h2>
                <p className="mt-1 text-sm text-muted">
                  {event.venue} · {formatEventDate(event.startsAt)} ·{' '}
                  <span className="font-mono font-semibold text-ink">
                    {formatCurrency(event.ticketPrice)}
                  </span>{' '}
                  · <span className="font-mono">{event.seatsAvailable} seats</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <label htmlFor={`add-seats-${event.id}`} className="sr-only">
                    Seats to add for {event.name}
                  </label>
                  <input
                    id={`add-seats-${event.id}`}
                    type="number"
                    min="1"
                    placeholder="+ seats"
                    value={seatsByEvent[event.id] ?? ''}
                    onChange={(e) =>
                      setSeatsByEvent((prev) => ({ ...prev, [event.id]: e.target.value }))
                    }
                    className="w-24 rounded-lg border border-stone-300 bg-canvas/50 px-2.5 py-1.5 text-xs text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => void handleAddSeats(event)}
                    className="rounded-lg border border-stone-300 bg-canvas px-3 py-1.5 text-xs font-semibold text-ink hover:bg-stone-200"
                  >
                    Add seats
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm(false);
                    setEditingEvent(event);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-stone-100"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(event)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {pendingDelete && (
        <ConfirmDialog
          title="Delete this event?"
          message={`Are you sure you want to delete "${pendingDelete.name}" (${pendingDelete.eventCode})?`}
          confirmLabel="Confirm delete"
          busy={deleting}
          onConfirm={() => void handleConfirmDelete()}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </main>
  );
}
