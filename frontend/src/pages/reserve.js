import { apiRequest } from '../api/client.js';
import { emptyState } from '../components/emptyState.js';
import { formatEventDate, formatMoney, setText } from '../components/eventDetails.js';

const circle = 'M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831';
const stepClass = 'w-10 h-10 rounded flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface disabled:opacity-30 disabled:hover:bg-transparent transition-all';

function detail(icon, label, field) {
  return `
    <div class="flex items-start gap-space-sm">
      <div class="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">${icon}</span>
      </div>
      <div class="flex flex-col">
        <span class="font-label-md text-label-md text-outline uppercase tracking-wider">${label}</span>
        <span data-${field} class="font-headline-sm text-headline-sm text-on-surface"></span>
        <span data-${field}-detail class="font-body-sm text-body-sm text-on-surface-variant"></span>
      </div>
    </div>`;
}

const workspace = `
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
    <div class="lg:col-span-5 flex flex-col gap-space-lg">
      <div class="bg-surface-container-lowest rounded-xl shadow-md overflow-hidden flex flex-col">
        <div data-poster class="relative w-full h-56 overflow-hidden bg-gradient-to-br from-primary-container to-on-surface">
          <div class="absolute inset-0 bg-gradient-to-t from-inverse-surface via-inverse-surface/40 to-transparent"></div>
          <div class="absolute top-space-md left-space-md flex items-center gap-space-xs">
            <span data-category class="px-space-sm py-space-xs rounded-full bg-surface-container-lowest/90 backdrop-blur-md text-on-surface font-label-md text-label-md font-semibold tracking-wide uppercase shadow-sm"></span>
          </div>
          <div class="absolute bottom-space-md left-space-md right-space-md">
            <span data-subtitle class="font-mono-ticket-code text-label-md text-secondary-fixed tracking-wider uppercase"></span>
            <h2 data-title class="font-headline-lg text-headline-lg text-on-primary font-bold tracking-tight leading-snug"></h2>
          </div>
        </div>
        <div class="p-space-lg flex flex-col gap-space-lg">
          <div class="space-y-space-md">
            ${detail('location_on', 'Venue', 'venue')}
            ${detail('calendar_month', 'Date &amp; Performance', 'schedule')}
          </div>
          <div class="p-space-md rounded-xl bg-surface-container-low flex flex-col gap-space-sm">
            <div class="flex items-center justify-between gap-space-xs">
              <div class="flex items-center gap-space-xs">
                <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">airplane_ticket</span>
                <span class="font-headline-sm text-headline-sm text-on-surface">General Admission</span>
              </div>
              <span class="font-headline-md text-headline-md font-bold text-primary"><span data-price></span> <span class="font-body-sm text-body-sm font-normal text-on-surface-variant">/ ticket</span></span>
            </div>
          </div>
          <div class="bg-surface-container rounded-xl p-space-md flex items-center justify-between">
            <div class="flex flex-col gap-space-xs">
              <span class="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Availability</span>
              <div class="flex items-baseline gap-space-xs">
                <span data-remaining class="font-headline-lg text-headline-lg font-bold text-on-surface"></span>
                <span class="font-body-md text-body-md text-outline">places left</span>
              </div>
              <span class="font-mono-ticket-code text-body-sm text-outline">Total Venue Capacity: <span data-capacity></span></span>
            </div>
            <div class="relative w-16 h-16 flex items-center justify-center shrink-0">
              <svg class="w-full h-full -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                <path class="text-surface-container-highest" d="${circle}" fill="none" stroke="currentColor" stroke-width="3.5"></path>
                <path data-ring class="text-primary transition-all duration-700 ease-out" d="${circle}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3.5"></path>
              </svg>
              <span data-allocated class="absolute font-mono-ticket-code text-[11px] font-bold text-on-surface" aria-label="Percentage allocated"></span>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="lg:col-span-7 flex flex-col gap-space-lg">
      <div class="bg-surface-container-lowest rounded-xl shadow-md p-space-lg flex flex-col gap-space-lg">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-space-sm gap-space-xs">
          <h3 class="font-headline-md text-headline-md text-on-surface">Select Tickets</h3>
          <div class="inline-flex items-center gap-space-xs px-space-sm py-space-xs rounded-full bg-secondary-container text-on-secondary-container font-label-md text-label-md self-start sm:self-auto shadow-sm">
            <span class="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">credit_card</span>
            <span>Mock payment – TEST_MODE</span>
          </div>
        </div>
        <div class="flex flex-col sm:flex-row sm:items-center justify-between p-space-md rounded-xl bg-surface-container-low gap-space-md">
          <div class="flex flex-col">
            <span class="font-headline-sm text-headline-sm text-on-surface">General Admission Entry</span>
            <span class="font-body-sm text-body-sm text-outline">Maximum 4 tickets per reservation</span>
          </div>
          <div class="flex items-center bg-surface-container-lowest rounded-lg p-1 shadow-sm self-start">
            <button data-decrement aria-label="Decrease quantity" class="${stepClass}" type="button">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">remove</span>
            </button>
            <div class="w-14 text-center">
              <output data-quantity aria-label="Quantity" class="font-headline-sm text-headline-sm font-bold text-on-surface"></output>
            </div>
            <button data-increment aria-label="Increase quantity" class="${stepClass}" type="button">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">add</span>
            </button>
          </div>
        </div>
        <div class="flex flex-col gap-space-sm bg-surface rounded-xl p-space-md">
          <div class="flex items-center justify-between font-body-md text-body-md text-on-surface-variant">
            <span>Subtotal (<span data-quantity></span> × <span data-price></span>)</span>
            <span data-subtotal class="font-mono-metric text-on-surface font-semibold"></span>
          </div>
          <div data-fee-row class="flex items-center justify-between font-body-md text-body-md text-on-surface-variant" hidden>
            <span>Booking fee</span><span data-fee class="font-mono-metric text-on-surface font-semibold"></span>
          </div>
          <div class="pt-space-sm mt-space-xs bg-surface-variant/30 -mx-space-md px-space-md pb-space-xs rounded-b-xl flex items-center justify-between">
            <span class="font-headline-sm text-headline-sm font-bold text-on-surface">Total Amount</span>
            <span data-total class="font-headline-lg text-headline-lg font-bold text-primary"></span>
          </div>
        </div>
        <div class="flex flex-col gap-space-xs">
          <button data-confirm class="w-full h-12 bg-primary hover:bg-on-primary-fixed-variant active:scale-[0.99] text-on-primary rounded-lg font-label-lg text-label-lg font-semibold shadow-md flex items-center justify-center gap-space-sm transition-all disabled:opacity-50" type="button">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">lock</span>
            <span data-confirm-label>Confirm reservation</span>
          </button>
        </div>
      </div>
      <div data-result></div>
    </div>
  </div>`;

function resultCard(result, retry) {
  const success = result.status === 201 && !result.error;
  const tone = success ? 'bg-tertiary-fixed text-on-tertiary-fixed'
    : retry ? 'bg-amber-100 text-amber-900' : 'bg-error-container text-on-error-container';
  const icon = success ? 'check_circle' : retry ? 'sync_problem' : result.status === 409 ? 'inventory_2' : 'error';
  const heading = success ? 'Reserved' : result.status === 409 ? 'Sold out' : retry ? 'Retry available' : 'Reservation could not be completed';
  const message = success ? result.data?.message || 'Reservation created – ticket will be issued shortly'
    : result.status === 409 ? 'Sold out – no places left'
    : [503, 504].includes(result.status) ? 'Service temporarily unavailable – please retry'
    : result.error?.message;
  const card = document.createElement('div');
  card.className = 'bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex items-start gap-space-md flex-wrap sm:flex-nowrap';
  card.setAttribute('role', success ? 'status' : 'alert');
  card.innerHTML = `
    <div class="w-10 h-10 rounded-lg ${tone} flex items-center justify-center shrink-0 shadow-sm">
      <span class="material-symbols-outlined text-[22px]" aria-hidden="true">${icon}</span>
    </div>
    <div class="flex-1 min-w-0">
      <div class="flex items-center gap-space-xs flex-wrap">
        <span data-http class="px-space-sm py-space-xs rounded-full ${tone} font-mono-ticket-code text-label-md font-bold" ${result.status === null ? 'hidden' : ''}></span>
        <span class="font-label-md text-label-md text-on-surface font-semibold">${heading}</span>
      </div>
      <p data-message class="font-body-md text-body-md text-on-surface-variant mt-1"></p>
    </div>
    ${retry ? '<button type="button" class="px-space-md py-space-sm rounded-lg bg-primary text-on-primary font-label-lg text-label-lg">Retry</button>' : ''}`;
  setText(card, { http: result.status, message });
  if (retry) card.querySelector('button').addEventListener('click', retry);
  return card;
}

export function reservePage(content, eventId) {
  content.classList.replace('gap-space-xl', 'gap-space-md');
  content.innerHTML = `
    <div class="flex items-center gap-space-sm">
      <a href="#/events" aria-label="Back to events" class="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-all shadow-sm">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
      </a>
      <h1 class="font-headline-lg text-headline-lg text-on-surface tracking-tight">Reserve Tickets</h1>
    </div>
    <div data-workspace><p role="status" class="text-outline">Loading event…</p></div>`;

  let redirect;
  const body = content.querySelector('[data-workspace]');

  async function loadEvent() {
    const response = await apiRequest('/v1/events/' + eventId);
    if (!content.isConnected) return;
    const event = response.data;
    if (response.error || typeof event?.id !== 'string' || !Number.isSafeInteger(event.priceMinor)) {
      body.replaceChildren(emptyState({ title: 'Could not load this event', message: response.error?.message, icon: 'error', isError: true }));
      return;
    }

    body.innerHTML = workspace;
    const result = body.querySelector('[data-result]');
    const decrement = body.querySelector('[data-decrement]');
    const increment = body.querySelector('[data-increment]');
    const confirm = body.querySelector('[data-confirm]');
    const money = amount => formatMoney(amount, event.currency);
    const hasFee = Number.isSafeInteger(event.bookingFeeMinor);
    const allocated = event.capacity > 0 ? (1 - event.remaining / event.capacity) * 100 : 0;
    setText(body, {
      title: event.title, category: event.category, subtitle: event.subtitle, venue: event.venue,
      'venue-detail': event.venueDetail, schedule: formatEventDate(event.startsAt).full,
      'schedule-detail': event.scheduleDetail, price: money(event.priceMinor), fee: money(event.bookingFeeMinor),
      remaining: event.remaining, capacity: event.capacity, allocated: Math.round(allocated) + '%',
    });
    body.querySelector('[data-fee-row]').hidden = !hasFee;
    body.querySelector('[data-ring]').setAttribute('stroke-dasharray', allocated + ', 100');

    if (typeof event.image === 'string' && /^[\w-]+\.jpg$/i.test(event.image)) {
      const image = document.createElement('img');
      image.className = 'w-full h-full object-cover';
      image.alt = '';
      image.addEventListener('error', () => image.remove(), { once: true });
      image.src = import.meta.env.BASE_URL + 'images/' + event.image;
      body.querySelector('[data-poster]').prepend(image);
    }

    let quantity = 1;
    let busy = false;
    let complete = false;
    let attempt;

    function update() {
      decrement.disabled = busy || complete || quantity <= 1;
      increment.disabled = busy || complete || quantity >= 4;
      confirm.disabled = busy || complete || Boolean(attempt);
      const subtotal = event.priceMinor * quantity;
      setText(body, {
        quantity, subtotal: money(subtotal), total: money(subtotal + (hasFee ? event.bookingFeeMinor : 0)),
        'confirm-label': busy ? 'Confirming reservation…' : 'Confirm reservation',
      });
    }

    function changeQuantity(delta) {
      if (busy || complete) return;
      quantity = Math.min(4, Math.max(1, quantity + delta));
      attempt = undefined;
      result.replaceChildren();
      update();
    }

    async function submit() {
      if (busy || complete) return;
      attempt ??= { key: crypto.randomUUID(), eventId: event.id, quantity };
      busy = true;
      result.replaceChildren();
      update();
      const apiResult = await apiRequest('/v1/reservations', {
        method: 'POST', headers: { 'Idempotency-Key': attempt.key },
        body: { eventId: attempt.eventId, quantity: attempt.quantity },
      });
      if (!content.isConnected) return;
      busy = false;
      complete = apiResult.status === 201 && !apiResult.error;
      const retryable = apiResult.status === null || [503, 504].includes(apiResult.status);
      if (!retryable) attempt = undefined;
      update();
      result.replaceChildren(resultCard(apiResult, retryable ? submit : undefined));
      if (complete) redirect = setTimeout(() => { location.hash = '/reservations'; }, 1400);
    }

    decrement.addEventListener('click', () => changeQuantity(-1));
    increment.addEventListener('click', () => changeQuantity(1));
    confirm.addEventListener('click', submit);
    update();
  }

  void loadEvent();
  return () => clearTimeout(redirect);
}

