import QRCode from 'qrcode';
import { apiRequest } from '../api/client.js';
import { emptyState } from '../components/emptyState.js';
import { eventVenue, formatEventDate, setText } from '../components/eventDetails.js';

function ticketStatus(status, compact = false) {
  const used = status === 'USED';
  const tone = used ? 'bg-secondary-container text-on-secondary-container' : 'bg-tertiary-fixed text-on-tertiary-fixed';
  const dot = used ? 'bg-secondary' : 'bg-tertiary motion-safe:animate-pulse';
  const size = compact ? 'px-space-sm font-label-md text-label-md font-bold uppercase' : 'px-space-md font-label-lg text-label-lg shadow-sm';
  return `
    <span class="inline-flex items-center gap-1.5 py-space-xs rounded-full tracking-wider ${tone} ${size}">
      <span class="w-2 h-2 rounded-full ${dot}"></span><span data-status></span>
    </span>`;
}

function ticketFields(ticket) {
  const date = formatEventDate(ticket.event?.startsAt);
  return {
    status: ticket.status, reference: ticket.reservationId, category: ticket.event?.category,
    title: ticket.event?.title, day: date.day, time: date.time, venue: eventVenue(ticket.event),
    'ticket-type': ticket.ticketType, 'ticket-id': ticket.id,
  };
}

function fullTicket(ticket) {
  const card = document.createElement('article');
  card.className = 'relative w-full rounded-2xl bg-surface-container-lowest shadow-[0_4px_24px_rgba(15,23,42,0.06)] overflow-hidden';
  card.innerHTML = `
    <div class="absolute inset-0 bg-gradient-to-r from-surface-container-low/40 via-surface-container-lowest to-surface-container-low/20 pointer-events-none"></div>
    <div class="relative flex flex-col lg:flex-row w-full">
      <div class="flex-1 min-w-0 p-space-lg lg:p-space-xl flex flex-col justify-between gap-space-lg">
        <div class="flex flex-wrap items-center justify-between gap-space-md">
          <div class="flex flex-wrap items-center gap-space-sm">${ticketStatus(ticket.status)}</div>
          <div class="flex flex-wrap items-center gap-space-xs bg-surface-container-low px-space-md py-space-xs rounded-lg">
            <span class="font-label-md text-label-md text-outline uppercase tracking-wider">Booking Ref:</span>
            <span data-reference class="font-mono-ticket-code text-mono-ticket-code font-bold text-on-surface break-all"></span>
          </div>
        </div>
        <div class="flex flex-col gap-space-sm my-space-xs">
          <div class="flex items-center gap-space-xs text-primary font-label-lg text-label-lg uppercase tracking-widest">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">theater_comedy</span>
            <span data-category></span>
          </div>
          <h2 data-title class="font-headline-xl text-headline-xl text-on-surface font-extrabold tracking-tight leading-tight"></h2>
          <div class="flex flex-wrap items-center gap-x-space-lg gap-y-space-xs text-on-surface-variant font-body-lg text-body-lg">
            <div class="flex items-center gap-space-xs text-on-surface font-semibold">
              <span class="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">calendar_today</span><span data-day></span>
            </div>
            <div class="flex items-center gap-space-xs">
              <span class="material-symbols-outlined text-secondary text-[20px]" aria-hidden="true">schedule</span><span data-time></span>
            </div>
            <div class="flex items-center gap-space-xs">
              <span class="material-symbols-outlined text-secondary text-[20px]" aria-hidden="true">location_on</span><span data-venue></span>
            </div>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-space-md pt-space-md bg-surface-container-low/60 p-space-md rounded-xl">
          <div class="flex flex-col">
            <span class="font-label-md text-label-md uppercase tracking-wider text-outline">Ticket Type</span>
            <span data-ticket-type class="font-headline-sm text-headline-sm font-bold text-on-surface"></span>
          </div>
          <div class="flex flex-col min-w-0">
            <span class="font-label-md text-label-md uppercase tracking-wider text-outline">Booking Ref</span>
            <span data-reference class="font-mono-ticket-code text-headline-sm font-bold text-primary break-all"></span>
          </div>
          <div class="flex flex-col">
            <span class="font-label-md text-label-md uppercase tracking-wider text-outline">Status</span>
            <span data-status class="font-headline-sm text-headline-sm font-bold ${ticket.status === 'USED' ? 'text-secondary' : 'text-tertiary'}"></span>
          </div>
        </div>
      </div>
      <div class="relative flex items-center justify-center lg:flex-col" aria-hidden="true">
        <div class="w-6 h-6 rounded-full bg-surface absolute -top-3 lg:top-[-12px] left-1/2 lg:left-auto lg:-translate-x-1/2 -translate-x-1/2 shadow-inner"></div>
        <div class="w-full lg:w-[2px] h-[2px] lg:h-full border-t-2 lg:border-t-0 lg:border-l-2 border-dashed border-outline-variant my-space-sm lg:my-space-md"></div>
        <div class="w-6 h-6 rounded-full bg-surface absolute -bottom-3 lg:bottom-[-12px] left-1/2 lg:left-auto lg:-translate-x-1/2 -translate-x-1/2 shadow-inner"></div>
      </div>
      <div class="w-full lg:w-80 p-space-lg lg:p-space-xl flex flex-col items-center justify-center bg-surface-container-low/40 text-center gap-space-md">
        <div class="flex flex-col items-center gap-space-xs">
          <span class="font-label-md text-label-md uppercase tracking-wider text-primary font-bold">Ticket QR code</span>
        </div>
        <div data-qr-box class="p-space-md rounded-2xl bg-surface-container-lowest shadow-md flex flex-col items-center justify-center">
          <canvas class="w-48 h-48" role="img" aria-label="Ticket QR code"></canvas>
        </div>
        <div class="flex flex-col items-center gap-space-xs w-full">
          <span class="font-label-md text-label-md uppercase tracking-wider text-outline">Ticket ID</span>
          <div class="inline-flex items-center justify-center gap-space-xs bg-surface-container-highest/60 px-space-md py-space-xs rounded-md w-full">
            <span data-ticket-id class="font-mono-ticket-code text-mono-ticket-code font-bold text-on-surface tracking-wider break-all"></span>
          </div>
        </div>
      </div>
    </div>`;
  setText(card, ticketFields(ticket));
  QRCode.toCanvas(card.querySelector('canvas'), ticket.id, { width: 192, margin: 4 }).catch(() => {
    card.querySelector('[data-qr-box]').textContent = 'Could not generate the ticket QR code.';
  });
  return card;
}

function historyTicket(ticket) {
  const card = document.createElement('details');
  card.className = 'group rounded-xl bg-surface-container-lowest shadow-sm hover:shadow-md transition-shadow';
  card.innerHTML = `
    <summary class="flex flex-col justify-between p-space-lg gap-space-md list-none cursor-pointer">
      <div class="flex items-start justify-between gap-space-md">
        <div class="flex flex-col gap-space-xs">
          <div class="flex items-center gap-space-xs text-outline font-label-md text-label-md uppercase tracking-wider">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">confirmation_number</span><span data-category></span>
          </div>
          <h4 data-title class="font-headline-sm text-headline-sm font-bold text-on-surface"></h4>
          <div class="flex items-center gap-space-xs text-on-surface-variant font-body-md text-body-md mt-space-xs">
            <span class="material-symbols-outlined text-[18px] text-outline" aria-hidden="true">calendar_month</span><span data-day></span>
          </div>
        </div>
        ${ticketStatus(ticket.status, true)}
      </div>
      <div class="flex flex-wrap items-center justify-between gap-space-xs bg-surface-container-low/50 px-space-md py-space-sm rounded-lg">
        <span class="font-label-md text-label-md text-outline">Ticket Reference</span>
        <span data-ticket-id class="font-mono-ticket-code text-mono-ticket-code font-semibold text-on-surface break-all"></span>
        <span class="material-symbols-outlined text-[18px] group-open:rotate-180" aria-hidden="true">expand_more</span>
      </div>
    </summary>`;
  setText(card, ticketFields(ticket));
  card.addEventListener('toggle', () => {
    if (card.open && !card.querySelector('article')) card.append(fullTicket(ticket));
  });
  return card;
}

export function ticketsPage(content) {
  content.innerHTML = `
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
      <div class="flex flex-col gap-space-xs">
        <h1 class="font-headline-xl text-headline-xl text-on-surface font-extrabold tracking-tight">My Digital Tickets</h1>
        <p class="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">Present your ticket QR code at the venue entrance.</p>
      </div>
      <button data-refresh type="button" class="self-start md:self-auto inline-flex items-center gap-space-xs px-space-md py-space-sm rounded-lg bg-surface-container-lowest text-primary font-label-lg text-label-lg shadow-sm hover:bg-surface-container-high disabled:opacity-50">
        <span class="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>Refresh
      </button>
    </div>
    <div data-results class="flex flex-col gap-space-xl"><p role="status" class="text-outline">Loading tickets…</p></div>`;
  const results = content.querySelector('[data-results]');
  const refresh = content.querySelector('[data-refresh]');

  async function load() {
    refresh.disabled = true;
    results.setAttribute('aria-busy', 'true');
    const response = await apiRequest('/v1/tickets/me');
    if (!content.isConnected) return;
    refresh.disabled = false;
    results.setAttribute('aria-busy', 'false');

    const items = Array.isArray(response.data) ? response.data : response.data?.items;
    if (response.error || !Array.isArray(items) ||
        !items.every(ticket => typeof ticket?.id === 'string' && ['ISSUED', 'USED'].includes(ticket.status))) {
      results.replaceChildren(emptyState({ title: 'Could not load tickets', message: response.error?.message, icon: 'error', isError: true }));
      return;
    }
    const active = items.filter(ticket => ticket.status === 'ISSUED');
    const history = items.filter(ticket => ticket.status === 'USED');
    results.innerHTML = `
      <section data-active class="flex flex-col gap-space-sm">
        <div class="flex items-center gap-space-xs">
          <h2 class="font-label-lg text-label-lg uppercase tracking-wider text-on-surface-variant">Active Tickets</h2>
          <span data-active-count class="text-outline font-mono-ticket-code text-label-md"></span>
        </div>
      </section>
      ${history.length ? `<section class="flex flex-col gap-space-md mt-space-md">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-space-sm">
            <span class="material-symbols-outlined text-secondary text-[24px]" aria-hidden="true">history</span>
            <h2 class="font-headline-md text-headline-md text-on-surface font-bold">Ticket History</h2>
          </div>
          <span data-history-count class="font-mono-ticket-code text-body-sm text-outline"></span>
        </div>
        <div data-history class="grid grid-cols-1 md:grid-cols-2 gap-space-md items-start"></div>
      </section>` : ''}`;
    setText(results, {
      'active-count': '(' + active.length + ')',
      'history-count': history.length + (history.length === 1 ? ' record' : ' records'),
    });
    const activeSection = results.querySelector('[data-active]');
    activeSection.append(...active.map(fullTicket));
    if (!items.length) activeSection.append(emptyState({ title: 'No tickets yet', message: 'Issued tickets will appear here.', icon: 'confirmation_number' }));
    results.querySelector('[data-history]')?.append(...history.map(historyTicket));
  }

  refresh.addEventListener('click', load);
  void load();
}

