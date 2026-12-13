import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../test/msw';
import { ToastProvider } from '../../context/ToastContext';
import { EventForm } from './EventForm';

const API_URL = 'http://localhost:3000/api';

describe('Admin EventForm (create)', () => {
  it('validates required fields and prevents invalid submission', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <EventForm onSaved={vi.fn()} onCancel={vi.fn()} />
      </ToastProvider>
    );

    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(screen.getByText(/event code is required/i)).toBeInTheDocument();
    expect(screen.getByText(/event name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/venue is required/i)).toBeInTheDocument();
  });

  it('creates an event and displays duplicate event code error on 409', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();

    server.use(
      http.post(`${API_URL}/events`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'EVENT_CODE_ALREADY_EXISTS',
              message: 'Event code CON-101 already exists',
              details: [],
            },
          },
          { status: 409 }
        )
      )
    );

    render(
      <ToastProvider>
        <EventForm onSaved={onSaved} onCancel={vi.fn()} />
      </ToastProvider>
    );

    await user.type(screen.getByLabelText(/event code/i), 'CON-101');
    await user.type(screen.getByLabelText(/event name/i), 'Indie Live');
    await user.type(screen.getByLabelText(/venue/i), 'Pune');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/starts at/i), '2027-11-01T18:30');
    await user.type(screen.getByLabelText(/ticket price/i), '999');
    await user.type(screen.getByLabelText(/seats available/i), '120');

    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /event code con-101 already exists/i
    );
    expect(onSaved).not.toHaveBeenCalled();

    server.use(
      http.post(`${API_URL}/events`, () =>
        HttpResponse.json(
          {
            id: 'evt-new',
            eventCode: 'CON-102',
            name: 'Indie Live',
            venue: 'Pune',
            category: 'concert',
            startsAt: '2027-11-01T18:30:00.000Z',
            ticketPrice: 999,
            seatsAvailable: 120,
          },
          { status: 201 }
        )
      )
    );

    await user.clear(screen.getByLabelText(/event code/i));
    await user.type(screen.getByLabelText(/event code/i), 'CON-102');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledTimes(1);
    });
  });

  it('prefills form in edit mode and submits PUT /events/:id', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    let capturedBody: unknown = null;

    server.use(
      http.put(`${API_URL}/events/evt-1`, async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json({
          id: 'evt-1',
          eventCode: 'CON-101',
          name: 'Indie Live Updated',
          venue: 'Pune',
          category: 'concert',
          startsAt: '2027-11-01T18:30:00.000Z',
          ticketPrice: 999,
          seatsAvailable: 120,
        });
      })
    );

    render(
      <ToastProvider>
        <EventForm
          initialEvent={{
            id: 'evt-1',
            eventCode: 'CON-101',
            name: 'Indie Live',
            venue: 'Pune',
            category: 'concert',
            startsAt: '2027-11-01T18:30:00.000Z',
            ticketPrice: 999,
            seatsAvailable: 120,
          }}
          onSaved={onSaved}
          onCancel={vi.fn()}
        />
      </ToastProvider>
    );

    const nameInput = screen.getByLabelText(/event name/i) as HTMLInputElement;
    expect(nameInput.value).toBe('Indie Live');
    expect(screen.queryByLabelText(/seats available/i)).not.toBeInTheDocument();

    await user.clear(nameInput);
    await user.type(nameInput, 'Indie Live Updated');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledTimes(1);
    });
    expect(capturedBody).toMatchObject({ name: 'Indie Live Updated' });
  });
});
