import { useCallback, useEffect, useState } from 'react';
import { Calendar, MapPin, Ticket } from 'lucide-react';
import { ApiError } from '../api/client';
import { cancelBooking, fetchMyBookings } from '../api/bookings';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import type { Booking } from '../types/api';
import { canCancelBooking, formatCurrency, formatEventDate } from '../utils/booking';

export function MyBookings() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pendingCancel, setPendingCancel] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyBookings();
      setBookings(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  async function handleConfirmCancel() {
    if (!pendingCancel) return;
    setCancelling(true);
    try {
      await cancelBooking(pendingCancel.id);
      setPendingCancel(null);
      showToast('Booking cancelled and seats restored.', 'success');
      await loadBookings();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to cancel booking.', 'error');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Pass Holder</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">My Bookings</h1>
      </header>

      {loading && (
        <div aria-label="Loading bookings" className="space-y-4">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-2xl border border-stone-200 bg-stone-200/60"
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
            onClick={() => void loadBookings()}
            className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && bookings.length === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-surface/70 p-10 text-center">
          <p className="font-display text-lg font-semibold text-ink">No bookings yet</p>
          <p className="mt-1 text-sm text-muted">
            Reserve tickets from the upcoming events page to see your passes here.
          </p>
        </div>
      )}

      {!loading && !error && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <article
              key={booking.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-300 bg-surface p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold uppercase tracking-wider ${
                      booking.status === 'confirmed'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-stone-300 bg-stone-100 text-stone-600'
                    }`}
                  >
                    {booking.status}
                  </span>
                  {booking.event && (
                    <span className="font-mono text-xs text-muted">
                      {booking.event.eventCode}
                    </span>
                  )}
                </div>

                <h2 className="mt-2 font-display text-xl font-bold text-ink">
                  {booking.event?.name ?? 'Event'}
                </h2>

                {booking.event && (
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
                      {booking.event.venue}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-accent" aria-hidden="true" />
                      {formatEventDate(booking.event.startsAt)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col items-start gap-2 border-t border-dashed border-stone-300 pt-3 sm:items-end sm:border-t-0 sm:pt-0">
                <p className="font-mono text-lg font-bold text-ink">
                  {formatCurrency(booking.totalPrice)}
                </p>
                <p className="flex items-center gap-1 text-xs text-muted">
                  <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                  </span>
                </p>
                {canCancelBooking(booking.status, booking.event?.startsAt) && (
                  <button
                    type="button"
                    onClick={() => setPendingCancel(booking)}
                    className="mt-1 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                  >
                    Cancel booking
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {pendingCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`You are about to cancel ${pendingCancel.tickets} ticket(s) for ${pendingCancel.event?.name ?? 'this event'}.`}
          confirmLabel="Confirm cancel"
          busy={cancelling}
          onConfirm={() => void handleConfirmCancel()}
          onCancel={() => setPendingCancel(null)}
        />
      )}
    </main>
  );
}
