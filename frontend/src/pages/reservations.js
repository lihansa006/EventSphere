import { apiRequest } from '../api/client.js';
import { emptyState } from '../components/emptyState.js';
import { eventVenue, formatEventDate, formatMoney, formatStepTime, setText } from '../components/eventDetails.js';

const states = {
  PENDING: { label: 'Pending', tone: 'bg-indigo-50 text-indigo-800', dot: 'bg-indigo-600 motion-safe:animate-pulse', color: 'bg-primary-fixed/30 text-primary', icon: 'hub', steps: 1 },
  CONFIRMED: { label: 'Confirmed', tone: 'bg-indigo-50 text-indigo-800', dot: 'bg-indigo-600', color: 'bg-primary-fixed/30 text-primary', icon: 'hub', steps: 2 },
  TICKET_ISSUED: { label: 'Ticket issued', tone: 'bg-emerald-50 text-emerald-800', dot: 'bg-emerald-600', color: 'bg-tertiary-container/10 text-tertiary', icon: 'theater_comedy', steps: 3 },
  FAILED_RELEASED: { label: 'Failed – released', tone: 'bg-error-container text-on-error-container', dot: 'bg-error', color: 'bg-error-container/60 text-error', icon: 'event_busy', steps: 1 },
};

function hasTicket(reservation) {
  return reservation.status === 'TICKET_ISSUED' || Boolean(reservation.ticketIds?.length || reservation.ticketId);
}

function awaitingTicket(reservation) {
  return ['PENDING', 'CONFIRMED'].includes(reservation.status) && !hasTicket(reservation);
}

function progressStep(label, time, style, icon) {
  return `
    <li class="relative z-10 flex flex-col items-center text-center bg-surface-container-low px-2">
      <div class="w-8 h-8 rounded-full ${style} flex items-center justify-center shadow-sm">
        <span class="material-symbols-outlined text-[18px]" aria-hidden="true">${icon}</span>
      </div>
      <span class="font-label-md text-label-md font-semibold text-on-surface mt-1.5">${label}</span>
      <span class="font-body-sm text-[11px] text-outline">${formatStepTime(time)}</span>
    </li>`;
}

function reservationCard(item) {
  const quantity = Number.isSafeInteger(item.quantity) ? `${item.quantity} ${item.quantity === 1 ? 'ticket' : 'tickets'}` : '';
  const totalMinor = item.totalMinor ?? item.event?.priceMinor * item.quantity + (item.event?.bookingFeeMinor ?? 0);
  const total = formatMoney(totalMinor, item.currency ?? item.event?.currency);
  const state = states[item.status];
  const failed = item.status === 'FAILED_RELEASED';
  const issued = hasTicket(item);
  const steps = issued ? 3 : state.steps;
  const progressColor = issued ? 'bg-tertiary text-on-tertiary' : 'bg-primary text-on-primary';
  const waiting = 'bg-surface-container-high text-outline';
  const lineColor = failed ? 'bg-error' : issued ? 'bg-tertiary-container' : 'bg-primary-container';
  const lineWidth = steps === 3 ? 'right-[16.667%]' : steps === 2 || failed ? 'right-1/2' : 'right-[66.667%]';
  const card = document.createElement('article');
  card.dataset.status = item.status;
  card.className = 'bg-surface-container-lowest rounded-xl shadow-sm p-space-lg flex flex-col gap-space-lg transition-all duration-300 hover:shadow-md';
  card.innerHTML = `
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
      <div class="flex items-start gap-space-md min-w-0">
        <div class="w-14 h-14 rounded-xl ${state.color} flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined text-[28px]" aria-hidden="true">${state.icon}</span>
        </div>
        <div class="flex flex-col min-w-0">
          <a data-reference class="font-mono-ticket-code text-mono-ticket-code font-bold text-primary break-all hover:underline"></a>
          <h2 data-title class="font-headline-md text-headline-md text-on-surface font-bold mt-0.5"></h2>
          <p data-quantity-total class="font-body-sm text-body-sm text-on-surface-variant empty:hidden"></p>
          <div class="flex items-center flex-wrap gap-space-xs text-on-surface-variant font-body-sm text-body-sm mt-1">
            <span class="material-symbols-outlined text-[16px] text-outline" aria-hidden="true">calendar_today</span>
            <span data-date></span><span class="mx-1 text-outline-variant" aria-hidden="true">·</span>
            <span class="material-symbols-outlined text-[16px] text-outline" aria-hidden="true">location_on</span>
            <span data-venue></span>
          </div>
        </div>
      </div>
      <div class="flex items-center flex-wrap gap-space-md self-start lg:self-center shrink-0">
        <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${state.tone}">
          <span class="w-2 h-2 rounded-full ${state.dot}"></span>
          <span class="font-label-md text-label-md font-semibold tracking-wide">${state.label}</span>
        </div>
        ${issued ? `<a href="#/tickets" class="inline-flex items-center gap-space-xs px-space-md py-space-sm rounded-lg bg-primary text-on-primary font-label-lg text-label-lg font-semibold hover:bg-primary-container transition-all shadow-sm">
          <span>View ticket</span><span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
        </a>` : ''}
      </div>
    </div>
    <div class="bg-surface-container-low/70 rounded-xl p-space-md flex flex-col gap-space-sm">
      <div class="flex items-center justify-between text-body-sm font-label-md text-on-surface mb-1">
        <span class="text-outline uppercase text-[11px] font-mono-ticket-code tracking-wider">Reservation progress</span>
        ${issued ? '<span class="text-tertiary font-semibold">Complete</span>' : ''}
      </div>
      <ol class="relative grid grid-cols-3 justify-items-center items-start w-full">
        <li aria-hidden="true" class="absolute left-[16.667%] right-[16.667%] top-3.5 h-1 bg-surface-container-highest"></li>
        <li aria-hidden="true" class="absolute left-[16.667%] ${lineWidth} top-3.5 h-1 ${lineColor}"></li>
        ${progressStep('Reserved', item.reservedAt, progressColor, 'check')}
        ${progressStep('Confirmed', item.confirmedAt,
          failed ? 'bg-error text-on-error' : steps >= 2 ? progressColor : waiting,
          failed ? 'close' : steps >= 2 ? 'check' : 'schedule')}
        ${progressStep('Ticket issued', item.ticketIssuedAt, issued ? progressColor : waiting, issued ? 'check' : 'confirmation_number')}
      </ol>
      ${failed ? '<p class="text-error font-body-sm text-body-sm">Payment failed (mock) – places released</p>' : ''}
    </div>`;

  card.querySelector('[data-reference]').href = '#/reservations/' + encodeURIComponent(item.id);
  setText(card, {
    reference: '#' + item.id, title: item.event?.title,
    'quantity-total': [quantity, total].filter(Boolean).join(' · '),
    date: formatEventDate(item.event?.startsAt).full, venue: eventVenue(item.event),
  });
  return card;
}

const allReservationsLink = '<a href="#/reservations" class="self-start text-primary font-label-md text-label-md hover:underline">All reservations</a>';

function detailErrorBanner(response) {
  const banner = document.createElement('div');
  banner.className = 'w-full bg-surface-container-highest/60 rounded-xl p-space-md shadow-sm flex items-start sm:items-center justify-between gap-space-md';
  banner.setAttribute('role', 'alert');
  banner.innerHTML = `
    <div class="flex items-start sm:items-center gap-space-md min-w-0">
      <div class="w-10 h-10 rounded-lg bg-error-container text-on-error-container flex items-center justify-center shrink-0 shadow-sm">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">gpp_bad</span>
      </div>
      <div class="flex flex-col min-w-0">
        <span data-code class="font-label-lg text-label-lg font-bold text-error"></span>
        <p data-message class="font-body-md text-body-md text-on-surface-variant mt-0.5 leading-snug"></p>
      </div>
    </div>`;
  const forbidden = response.status === 403;
  setText(banner, {
    code: forbidden ? '403 Forbidden' : '404 Not found',
    message: response.error?.message ?? (forbidden ? 'You can only view your own reservations' : 'This reservation could not be found.'),
  });
  return banner;
}

export function reservationsPage(content, id, hideApiStatus) {
  content.innerHTML = `
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-space-lg">
      <div class="flex flex-col gap-space-xs">
        ${id ? allReservationsLink : ''}
        <h1 class="font-headline-xl text-headline-xl text-on-surface font-extrabold tracking-tight">My Reservations</h1>
        <p class="font-body-lg text-body-lg text-on-surface-variant">Track your reservations and ticket status.</p>
      </div>
      <div data-metrics hidden>
        <div class="bg-surface-container-lowest px-space-lg py-space-sm rounded-xl shadow-sm flex items-center gap-space-md">
          <div class="flex flex-col">
            <span class="font-label-md text-label-md text-outline uppercase tracking-wider">Total Orders</span>
            <span data-total class="font-headline-md text-headline-md text-on-surface font-bold"></span>
          </div>
          <div class="w-px h-8 bg-surface-container-high"></div>
          <div class="flex flex-col">
            <span class="font-label-md text-label-md text-tertiary uppercase tracking-wider">Confirmed</span>
            <span data-confirmed class="font-headline-md text-headline-md text-on-surface font-bold"></span>
          </div>
          <div class="w-px h-8 bg-surface-container-high"></div>
          <div class="flex flex-col">
            <span class="font-label-md text-label-md text-primary uppercase tracking-wider">In progress</span>
            <span data-pending class="font-headline-md text-headline-md text-on-surface font-bold"></span>
          </div>
        </div>
      </div>
    </div>
    <div data-feed class="flex flex-col gap-space-lg"><p role="status" class="text-outline">Loading reservations…</p></div>`;
  const feed = content.querySelector('[data-feed]');
  let timer;
  let stopped = false;
  let polls = 0;
  let pollingNeeded = false;

  async function load() {
    const response = await apiRequest('/v1/reservations/' + (id ?? 'me'));
    if (stopped) return;
    if (id && (response.status === 403 || response.status === 404)) {
      const back = content.querySelector('a');
      content.replaceChildren(detailErrorBanner(response), back);
      hideApiStatus();
      return;
    }

    const items = id ? [response.data] : Array.isArray(response.data) ? response.data : response.data?.items;
    const valid = !response.error && Array.isArray(items) &&
      items.every(item => typeof item?.id === 'string' && Object.hasOwn(states, item.status));

    if (valid) {
      pollingNeeded = items.some(awaitingTicket);
      setText(content, {
        total: items.length, confirmed: items.filter(item => ['CONFIRMED', 'TICKET_ISSUED'].includes(item.status)).length,
        pending: items.filter(awaitingTicket).length,
      });
      content.querySelector('[data-metrics]').hidden = Boolean(id);
      feed.replaceChildren(...(items.length ? items.map(reservationCard) : [
        emptyState({ title: 'No reservations yet', message: 'Your reservations will appear here.', icon: 'receipt_long' }),
      ]));
    } else if (!pollingNeeded) {
      feed.replaceChildren(emptyState({ title: 'Could not load reservations', message: response.error?.message, icon: 'error', isError: true }));
    }

    if (pollingNeeded && polls < 20) {
      timer = setTimeout(() => {
        polls += 1;
        void load();
      }, 3000);
    }
  }

  void load();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

