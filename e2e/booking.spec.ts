import { expect, test } from '@playwright/test';

test.describe('StagePass E2E booking smoke flow', () => {
  test('registers a user, searches upcoming events, books tickets, and cancels the booking', async ({
    page,
  }) => {
    const uniqueEmail = `e2e-${Date.now()}@example.com`;
    const password = 'E2ePassword123!';

    // 1. Register
    await page.goto('/register');
    await page.getByLabel('Full name').fill('E2E Smoke User');
    await page.getByLabel('Email').fill(uniqueEmail);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Account created. Please sign in.')).toBeVisible();

    // 2. Login
    await page.getByLabel('Email').fill(uniqueEmail);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/events$/);
    await expect(page.getByText('Indie Echoes Live')).toBeVisible();

    // 3. Search
    await page.getByLabel('Event name').fill('Indie');
    await expect(page.getByText('Indie Echoes Live')).toBeVisible();
    await expect(page.getByText('TypeScript & Craft Summit')).not.toBeVisible();

    // 4. Book 2 tickets
    const eventCard = page.locator('article', { hasText: 'Indie Echoes Live' });
    await eventCard.getByRole('button', { name: 'Book' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Increase tickets' }).click();
    await expect(dialog.getByTestId('ticket-count')).toHaveText('2');
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();

    await expect(dialog).not.toBeVisible();

    // 5. My Bookings & Cancel
    await page.getByRole('link', { name: 'My Bookings' }).click();
    await expect(page).toHaveURL(/\/my-bookings$/);

    const bookingCard = page.locator('article', { hasText: 'Indie Echoes Live' }).first();
    await expect(bookingCard.getByText('confirmed')).toBeVisible();
    await expect(bookingCard.getByText('2 tickets')).toBeVisible();

    await bookingCard.getByRole('button', { name: 'Cancel booking' }).click();
    const confirmDialog = page.getByRole('dialog');
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole('button', { name: 'Confirm cancel' }).click();

    await expect(bookingCard.getByText('cancelled')).toBeVisible();
  });
});
