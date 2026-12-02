import { expect, test } from '@playwright/test';
import { demoToken } from '../../frontend/src/auth/demoUsers.js';

const api = 'http://127.0.0.1:4401/v1';
const bearer = role => ({ Authorization: `Bearer ${demoToken(role)}` });

async function signIn(page, role) {
  await page.getByRole('button', { name: `Continue as ${role}` }).click();
  await expect(page.getByRole('heading', { name: 'Upcoming Events' })).toBeVisible();
}

async function signOut(page) {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/#\/signin$/);
}

test('creates an event, reserves a place and validates its ticket exactly once', async ({ page, request }) => {
  const title = 'Synthetic workflow event';
  await page.goto('/#/signin');
  await signIn(page, 'Organiser');
  await page.getByRole('link', { name: 'Organiser' }).click();
  await expect(page.getByRole('heading', { name: 'My events' })).toBeVisible();
  await page.getByRole('button', { name: 'Create event' }).click();
  const create = page.getByRole('dialog', { name: 'Create event' });
  await create.getByRole('button', { name: 'Save event' }).click();
  await expect(create.getByRole('alert')).toHaveText('Enter an event title.');
  await expect(create.getByLabel('Event title')).toBeFocused();
  await create.getByLabel('Event title').fill(title);
  await create.getByLabel('Venue').fill('Synthetic pilot hall');
  const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
  await create.getByLabel('Date & time').fill(future);
  await create.getByLabel('Capacity').fill('2');
  await create.getByLabel('Price (£)').fill('1.09');
  await create.getByRole('button', { name: 'Save event' }).click();
  const event = page.getByRole('article').filter({ hasText: title });
  await expect(event.getByRole('progressbar', { name: 'Remaining' })).toHaveAttribute('aria-valuenow', '2');
  await expect(event.locator('[data-id]')).toHaveText(/^EVT-[A-F0-9]{4}$/);
  await event.getByRole('button', { name: 'Edit capacity' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit capacity' });
  await edit.getByLabel('New capacity').fill('1');
  await edit.getByRole('button', { name: 'Save event' }).click();
  await expect(event.getByRole('progressbar', { name: 'Total capacity' })).toHaveAttribute('aria-valuenow', '1');
  await signOut(page);

  await signIn(page, 'Attendee');
  await page.getByRole('article').filter({ hasText: title }).getByRole('link', { name: 'View & Reserve' }).click();
  await page.getByRole('button', { name: 'Increase quantity' }).click();
  await page.getByRole('button', { name: 'Confirm reservation' }).click();
  await expect(page.getByRole('alert')).toContainText('Sold out – no places left');
  await expect(page.getByRole('alert')).toContainText('409');
  await page.getByRole('button', { name: 'Decrease quantity' }).click();
  await page.getByRole('button', { name: 'Confirm reservation' }).click();
  await expect(page).toHaveURL(/#\/reservations$/);
  await page.getByRole('article').filter({ hasText: title }).getByRole('link', { name: 'View ticket' }).click({ timeout: 12_000 });
  const pass = page.getByRole('article').filter({ hasText: title });
  await expect(pass.getByRole('img', { name: 'Ticket QR code' })).toBeVisible();
  const ticketId = await pass.locator('[data-ticket-id]').textContent();
  expect(ticketId).toBeTruthy();

  await signOut(page);
  await signIn(page, 'Venue Staff');
  await page.getByRole('link', { name: 'Validator' }).click();
  await expect(page.getByRole('heading', { name: 'Ticket Validator' })).toBeVisible();
  await page.getByLabel('Ticket ID', { exact: true }).fill(ticketId);
  await page.getByRole('button', { name: 'Validate' }).click();
  await expect(page.getByRole('heading', { name: 'Admitted (ticket now USED)' })).toBeVisible();
  await expect(page.locator('[data-result]')).toContainText('HTTP 200');
  await expect(page.locator('[data-result]')).toContainText(title);
  await expect(page.locator('[data-result]')).toContainText('Sarah Jenkins');
  await page.getByRole('button', { name: 'Validate' }).click();
  await expect(page.getByRole('heading', { name: 'Already used' })).toBeVisible();
  await expect(page.locator('[data-result]')).toContainText('HTTP 409');
  await page.getByLabel('Ticket ID', { exact: true }).fill('unknown-ticket');
  await page.getByRole('button', { name: 'Validate' }).click();
  await expect(page.getByRole('heading', { name: 'Ticket not found' })).toBeVisible();
  await expect(page.locator('tbody tr')).toHaveCount(3);
  await page.getByRole('link', { name: 'Events', exact: true }).click();
  await page.getByRole('link', { name: 'Validator' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(3);

  await signOut(page);
  await signIn(page, 'Attendee');
  await page.getByRole('link', { name: 'My Tickets' }).click();
  await expect(page.getByRole('heading', { name: 'Ticket History' })).toBeVisible();
  await page.getByRole('button', { name: 'Refresh' }).click();
  const archived = page.locator('details').filter({ hasText: ticketId });
  await expect(archived).toContainText('USED');
  const denied = await request.post(`${api}/tickets/${ticketId}/validate`, { headers: bearer('attendee') });
  expect(denied.status()).toBe(403);
  for (const route of ['validator', 'organiser', 'organiser/edit/EVT-C401']) {
    await page.goto(`/#/${route}`);
    await expect(page.getByRole('alert')).toHaveText("403 – You don't have access to this page");
    await expect(page.locator('main form')).toHaveCount(0);
  }
});

test('blocks foreign reservations and protects organiser ownership and capacity', async ({ page, request }) => {
  await page.goto('/#/signin');
  await signIn(page, 'Attendee');
  const denied = page.waitForResponse(response => response.url().endsWith('/v1/reservations/RES-50001'));
  await page.goto('/#/reservations/RES-50001');
  expect((await denied).status()).toBe(403);
  await expect(page.getByRole('alert')).toContainText('You can only view your own reservations');
  await expect(page.getByRole('link', { name: 'All reservations' })).toBeVisible();
  await expect(page.getByText('Loading reservations…')).toHaveCount(0);
  await expect(page.locator('main h1, main details, main article')).toHaveCount(0);
  await page.goto('/#/reservations/RES-DOES-NOT-EXIST');
  await expect(page.getByRole('alert')).toContainText('404 Not found');
  await expect(page.getByRole('link', { name: 'All reservations' })).toBeVisible();
  await expect(page.getByText('Loading reservations…')).toHaveCount(0);
  await signOut(page);
  await signIn(page, 'Organiser');
  await page.getByRole('link', { name: 'Organiser' }).click();
  await expect(page.getByRole('heading', { name: 'A Midsummer Night\'s Dream' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Acoustic Night & Local Bands' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Community Choir Evening' })).toHaveCount(0);
  await page.getByRole('article').filter({ hasText: 'Midsummer' }).getByRole('button', { name: 'Edit capacity' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit capacity' });
  await dialog.getByLabel('New capacity').fill('1');
  await dialog.getByRole('button', { name: 'Save event' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Capacity cannot be reduced below the number already reserved');

  await page.goto('/#/organiser/edit/EVT-C401');
  await expect(dialog).toContainText('Community Choir Evening');
  await dialog.getByLabel('New capacity').fill('100');
  const outside = page.waitForResponse(response => response.request().method() === 'PATCH' && response.url().endsWith('/events/EVT-C401'));
  await dialog.getByRole('button', { name: 'Save event' }).click();
  expect((await outside).status()).toBe(403);
  await expect(page.locator('[data-banner-message]')).toHaveText('You can only edit your own events');
  const invalid = await request.post(`${api}/events`, { headers: bearer('organiser'), data: {} });
  expect(invalid.status()).toBe(400);
});

test('keeps the organiser and validator usable at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/signin');
  await signIn(page, 'Organiser');
  await page.goto('/#/organiser');
  await expect(page.getByRole('heading', { name: 'My events' })).toBeVisible();
  await expect(page.getByRole('article').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole('button', { name: 'Create event' }).click();
  await expect(page.getByRole('dialog').getByLabel('Event title')).toBeFocused();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Create event' }).click();
  const create = page.getByRole('dialog', { name: 'Create event' });
  const longTitle = `Synthetic event ${'title'.repeat(30)}`;
  const longMessage = 'Saved ' + 'success'.repeat(60);
  await page.route('**/v1/events', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    const response = await route.fetch();
    const json = await response.json();
    await route.fulfill({ response, json: { ...json, message: longMessage } });
  });
  await create.getByLabel('Event title').fill(longTitle);
  await create.getByLabel('Venue').fill('Synthetic venue');
  await create.getByLabel('Date & time').fill('2027-03-18T19:30');
  await create.getByLabel('Capacity').fill('1');
  await create.getByLabel('Price (£)').fill('5');
  await create.getByRole('button', { name: 'Save event' }).click();
  await expect(page.getByRole('heading', { name: longTitle })).toBeVisible();
  await expect(page.locator('[data-banner-message]')).toHaveText(longMessage);
  await expect(page.locator('main')).toHaveCSS('overflow-x', 'clip');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  expect(await page.locator('main').evaluate(main => main.scrollLeft)).toBe(0);
  await page.setViewportSize({ width: 1024, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1024);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/signin');
  await signIn(page, 'Venue Staff');
  await page.goto('/#/validator');
  await page.getByLabel('Ticket ID', { exact: true }).fill('UNKNOWN-TICKET-ID-FOR-375-PX-WIDE-PAGE');
  await page.getByRole('button', { name: 'Validate' }).click();
  await expect(page.getByRole('heading', { name: 'Ticket not found' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  for (let scan = 1; scan <= 10; scan += 1) {
    const ticketId = `unknown-mobile-${scan}`;
    await page.getByLabel('Ticket ID', { exact: true }).fill(ticketId);
    await page.getByRole('button', { name: 'Validate' }).click();
    await expect(page.locator('tbody tr').first()).toContainText(ticketId);
  }
  await expect(page.locator('tbody tr')).toHaveCount(10);
  await expect(page.locator('tbody')).not.toContainText('UNKNOWN-TICKET-ID-FOR-375-PX-WIDE-PAGE');
});

test('shows the catalogue fixes, reservation total, and full issued cards for a past event', async ({ page }) => {
  await page.goto('/#/signin');
  await expect(page.getByRole('button', { name: 'Sign in with Cognito' })).toBeDisabled();
  await expect(page.getByText('Available when VITE_AUTH_MODE=cognito')).toBeVisible();
  await signIn(page, 'Attendee');

  const noMatches = page.getByText('No matching pilot events found', { exact: true });
  const search = page.getByRole('searchbox');
  await expect(page.getByText('Browse and reserve tickets for community events at partner venues.')).toBeVisible();
  const lastSeat = page.getByRole('article').filter({ hasText: 'Last Seat Test Night' });
  await expect(lastSeat).toContainText('1 of 10 places left');
  await expect(lastSeat).not.toContainText('Venue Allocation');
  await expect(noMatches).toHaveCount(0);
  await search.fill('no matching title');
  await expect(noMatches).toBeVisible();
  await search.fill('Last Seat Test Night');
  await expect(lastSeat).toBeVisible();
  await expect(noMatches).toHaveCount(0);
  await lastSeat.getByRole('link', { name: 'View & Reserve' }).click();
  await page.getByRole('button', { name: 'Increase quantity' }).click();
  await page.getByRole('button', { name: 'Confirm reservation' }).click();
  await expect(page.getByRole('alert')).toContainText('409');
  await page.getByRole('link', { name: 'Back to events' }).click();

  await page.getByRole('article').filter({ hasText: 'Midsummer' }).getByRole('link', { name: 'View & Reserve' }).click();
  await page.getByRole('button', { name: 'Increase quantity' }).click();
  await page.getByRole('button', { name: 'Confirm reservation' }).click();
  const reservation = page.getByRole('article').filter({ hasText: 'Midsummer' });
  await expect(reservation).toContainText('2 tickets · £37.00');
  await expect(reservation.getByRole('link', { name: /^#RES-\d{5}$/ })).toBeVisible();
  await reservation.getByRole('link', { name: 'View ticket' }).click({ timeout: 12_000 });
  const active = page.locator('[data-active]');
  await expect(active.getByRole('img', { name: 'Ticket QR code' })).toHaveCount(2);
  await expect(active.locator('[data-active-count]')).toHaveText('(2)');
  const ids = await active.locator('[data-ticket-id]').allTextContents();
  expect(new Set(ids).size).toBe(2);
  for (const id of ids) expect(id).toMatch(/^TKT-\d{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
  for (const id of ids) await expect(page.locator('[data-history] [data-ticket-id]').filter({ hasText: id })).toHaveCount(0);
});

test('keeps the entered reference and time when a validation error has no details', async ({ page }) => {
  await page.goto('/#/signin');
  await signIn(page, 'Venue Staff');
  await page.getByRole('link', { name: 'Validator' }).click();
  await page.route('**/v1/tickets/no-details/validate', route => route.fulfill({
    status: 404,
    json: { error: { code: 'TICKET_NOT_FOUND', message: 'Ticket not found' } },
  }));
  await page.getByLabel('Ticket ID', { exact: true }).fill('no-details');
  await page.getByRole('button', { name: 'Validate' }).click();
  const row = page.locator('tbody tr').first();
  await expect(row.locator('[data-ticket]')).toHaveText('no-details');
  await expect(row.locator('[data-time]')).toHaveText(/\d{2}:\d{2}:\d{2}/);
});
