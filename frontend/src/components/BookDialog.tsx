import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { ApiError } from '../api/client';
import { bookEvent } from '../api/bookings';
import type { EventItem } from '../types/api';
import { computeTotalPrice, formatCurrency } from '../utils/booking';

interface BookDialogProps {
  event: EventItem;
  onClose: () => void;
  onSuccess: () => void;
}

export function BookDialog({ event, onClose, onSuccess }: BookDialogProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const total = computeTotalPrice(event.ticketPrice, tickets);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  async function handleConfirm() {
    setError(null);
    setSubmitting(true);
    try {
      await bookEvent(event.id, tickets);
      onSuccess();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-stone-300 bg-surface p-6 shadow-ticket">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-accent">
              {event.eventCode}
            </p>
            <h2 id="book-dialog-title" className="mt-1 font-display text-2xl font-bold text-ink">
              {event.name}
            </h2>
            <p className="text-sm text-muted">{event.venue}</p>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-stone-100 hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <div className="mt-6 rounded-xl border border-stone-200 bg-canvas/60 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-ink">Tickets</p>
              <p className="text-xs text-muted">{event.seatsAvailable} available</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={tickets <= 1 || submitting}
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-300 bg-surface text-ink transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span data-testid="ticket-count" className="w-6 text-center font-mono text-base font-semibold">
                {tickets}
              </span>
              <button
                type="button"
                aria-label="Increase tickets"
                disabled={tickets >= event.seatsAvailable || submitting}
                onClick={() => setTickets((prev) => Math.min(event.seatsAvailable, prev + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-300 bg-surface text-ink transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-dashed border-stone-300 pt-3">
            <span className="text-sm font-medium text-muted">Total price</span>
            <span data-testid="live-total" className="font-mono text-xl font-bold text-ink">
              {formatCurrency(total)}
            </span>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-ink hover:bg-stone-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleConfirm()}
            className="rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
          >
            {submitting ? 'Booking...' : 'Confirm booking'}
          </button>
        </div>
      </div>
    </div>
  );
}
