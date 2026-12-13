import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchBar } from './SearchBar';

describe('SearchBar', () => {
  it('calls onFilterChange with name, venue, category, date and price filters', async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();
    render(<SearchBar onFilterChange={onFilterChange} debounceMs={10} />);

    await user.type(screen.getByLabelText(/event name/i), 'Indie');
    await user.type(screen.getByLabelText(/venue/i), 'Pune');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/min price/i), '200');
    await user.type(screen.getByLabelText(/max price/i), '1500');

    await waitFor(() => {
      expect(onFilterChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          name: 'Indie',
          venue: 'Pune',
          category: 'concert',
          minPrice: '200',
          maxPrice: '1500',
        })
      );
    });
  });

  it('allows setting dateFrom and dateTo filters', async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();
    render(<SearchBar onFilterChange={onFilterChange} debounceMs={10} />);

    await user.type(screen.getByLabelText(/from date/i), '2027-01-01');
    await user.type(screen.getByLabelText(/to date/i), '2027-12-31');

    await waitFor(() => {
      expect(onFilterChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          dateFrom: '2027-01-01',
          dateTo: '2027-12-31',
        })
      );
    });
  });

  it('resets all filters when Clear filters button is clicked', async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();
    render(<SearchBar onFilterChange={onFilterChange} debounceMs={10} />);

    const nameInput = screen.getByLabelText(/event name/i) as HTMLInputElement;
    await user.type(nameInput, 'Jazz');
    expect(nameInput.value).toBe('Jazz');

    await user.click(screen.getByRole('button', { name: /clear filters/i }));

    expect(nameInput.value).toBe('');
    await waitFor(() => {
      expect(onFilterChange).toHaveBeenLastCalledWith({
        name: '',
        venue: '',
        category: '',
        dateFrom: '',
        dateTo: '',
        minPrice: '',
        maxPrice: '',
      });
    });
  });
});
