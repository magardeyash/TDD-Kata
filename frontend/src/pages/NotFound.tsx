import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-lg flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.25em] text-accent">404 · Off Stage</p>
      <h1 className="mt-2 font-display text-4xl font-bold text-ink">Page not found</h1>
      <p className="mt-2 text-sm text-muted">
        The ticket or page you are looking for does not exist or has moved.
      </p>
      <Link
        to="/events"
        className="mt-6 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
      >
        Back to Upcoming Events
      </Link>
    </main>
  );
}
