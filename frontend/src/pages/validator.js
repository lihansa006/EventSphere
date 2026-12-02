import { apiRequest } from '../api/client.js';
import { formatStepTime, setText } from '../components/eventDetails.js';

const success = {
  title: 'Admitted (ticket now USED)', short: 'Admitted', icon: 'check_circle', largeIcon: 'verified',
  background: 'bg-tertiary-container text-on-tertiary', badge: 'text-tertiary-container',
  side: 'bg-black/25 text-tertiary-fixed', metadata: 'bg-black/15',
  history: 'bg-emerald-50 text-emerald-800',
};
const duplicate = {
  title: 'Already used', short: 'Already used', icon: 'dangerous', largeIcon: 'block',
  background: 'bg-error text-on-error', badge: 'text-error',
  side: 'bg-black/25 text-error-container', metadata: 'bg-black/15',
  history: 'bg-error-container text-on-error-container',
};
const unverified = {
  title: 'Validation unavailable', short: 'Unavailable', icon: 'help_center', largeIcon: 'sync_problem',
  background: 'bg-secondary-container text-on-secondary-container', badge: 'text-secondary',
  side: 'bg-surface-container-high text-secondary', metadata: 'bg-surface-container-high/60',
  history: 'bg-secondary-container text-on-secondary-container',
};

function validationResult(response) {
  const { status, data, error } = response;
  const state = status === 200 && !error ? success : status === 409 ? duplicate
    : status === 404 ? { ...unverified, title: 'Ticket not found', short: 'Ticket not found' }
    : status === 403 ? { ...unverified, title: 'Not allowed', short: 'Not allowed' }
    : unverified;
  return {
    state, status, message: error?.message,
    ticketId: data?.ticketId ?? data?.id ?? error?.details?.ticketId,
    event: data?.event?.title, attendee: data?.attendeeName,
    originalTime: status === 409 ? error?.details?.validatedAt : undefined,
    time: data?.checkedAt ?? data?.validatedAt ?? error?.details?.checkedAt,
  };
}

function resultCard(result) {
  const { state, status } = result;
  const card = document.createElement('article');
  card.className = 'validation-display-card w-full rounded-xl shadow-xl overflow-hidden flex flex-col md:flex-row items-stretch transition-all ' + state.background;
  card.innerHTML = `
    <div class="p-space-lg sm:p-space-xl flex flex-col justify-between flex-1 min-w-0 gap-space-lg">
      <div class="flex flex-col gap-space-sm">
        <div class="flex items-center justify-between">
          <span class="inline-flex items-center gap-space-xs px-space-md py-1 rounded-full bg-surface-container-lowest ${state.badge} font-mono-ticket-code text-label-md font-bold tracking-wide uppercase shadow-sm">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">${state.icon}</span>
            <span data-http></span>
          </span>
        </div>
        <h2 class="font-headline-lg text-headline-lg tracking-tight mt-space-xs" data-heading></h2>
        <p class="font-body-lg text-body-lg empty:hidden" data-message></p>
      </div>
      <dl class="grid grid-cols-1 sm:grid-cols-3 gap-space-md p-space-md rounded-lg ${state.metadata} empty:hidden" data-metadata></dl>
    </div>
    <div class="w-full md:w-56 ${state.side} flex flex-col items-center justify-center p-space-lg text-center gap-space-xs">
      <span class="material-symbols-outlined text-[64px]" aria-hidden="true">${state.largeIcon}</span>
      <span data-short class="font-headline-sm text-headline-sm font-bold uppercase tracking-wider"></span>
    </div>`;
  setText(card, {
    http: status ? 'HTTP ' + status : state.short, heading: state.title,
    message: result.message === state.title ? '' : result.message, short: state.short,
  });
  const metadata = card.querySelector('[data-metadata]');
  for (const [label, value] of [
    ['Ticket ID', result.ticketId], ['Event', result.event], ['Attendee', result.attendee],
    ['First validated', formatStepTime(result.originalTime)],
  ]) {
    if (!value) continue;
    const field = document.createElement('div');
    field.className = 'min-w-0 flex flex-col';
    const name = document.createElement('dt');
    name.className = 'font-label-md text-label-md uppercase';
    name.textContent = label;
    const text = document.createElement('dd');
    text.className = 'font-label-lg text-label-lg font-semibold break-words';
    text.textContent = value;
    field.append(name, text);
    metadata.append(field);
  }
  return card;
}

function historyRow(result) {
  const row = document.createElement('tr');
  row.className = 'hover:bg-surface transition-colors';
  row.innerHTML = `
    <td data-ticket class="py-3 px-space-sm sm:px-space-lg font-mono-ticket-code text-body-sm break-all"></td>
    <td data-time class="py-3 px-space-xs sm:px-space-md font-mono-metric text-body-sm"></td>
    <td class="py-3 px-space-xs sm:px-space-md">
      <span data-outcome class="inline-flex px-space-xs sm:px-space-sm py-1 rounded-full font-label-md text-label-md ${result.state.history}"></span>
    </td>`;
  setText(row, {
    ticket: result.ticketId, time: formatStepTime(result.time),
    outcome: result.status === null ? result.state.short : result.status + ' · ' + result.state.short,
  });
  return row;
}

export function validatorPage(content, user, recent) {
  content.innerHTML = `
    <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
      <div class="flex flex-col gap-space-xs">
        <h1 class="font-headline-xl text-headline-xl text-on-surface tracking-tight">Ticket Validator</h1>
        <p class="font-body-lg text-body-lg text-on-surface-variant">Enter a ticket ID to check admission.</p>
      </div>
      <div class="flex items-center gap-space-md bg-surface-container-lowest p-space-sm rounded-xl shadow-sm self-start lg:self-auto">
        <div class="flex items-center gap-space-sm px-space-sm">
          <span class="material-symbols-outlined text-outline text-[20px]" aria-hidden="true">badge</span>
          <div class="flex flex-col">
            <span class="font-label-md text-label-md text-outline">Operator</span>
            <span data-operator class="font-label-lg text-label-lg text-on-surface font-semibold"></span>
          </div>
        </div>
      </div>
    </div>
    <form class="w-full bg-surface-container-lowest rounded-xl shadow-md p-space-lg flex flex-col gap-space-md" novalidate>
      <label class="font-label-lg text-label-lg text-on-surface font-semibold" for="ticket-input">Ticket ID</label>
      <div class="flex flex-col sm:flex-row gap-space-sm items-stretch">
        <div class="relative flex-1 min-w-0">
          <div class="absolute inset-y-0 left-0 pl-space-md flex items-center pointer-events-none text-outline">
            <span class="material-symbols-outlined" aria-hidden="true">qr_code_scanner</span>
          </div>
          <input class="w-full pl-12 pr-space-md py-3 rounded-lg bg-surface font-mono-ticket-code text-headline-sm text-on-surface tracking-wider shadow-inner focus:bg-surface-container-lowest focus:shadow-md transition-all" id="ticket-input" name="ticket" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" required>
        </div>
        <button class="px-space-xl py-3 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-space-sm min-w-[160px] disabled:opacity-50" type="submit">
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">fact_check</span>Validate
        </button>
      </div>
      <p data-input-error class="font-body-sm text-body-sm text-error" role="alert"></p>
    </form>
    <div data-announcement role="status" aria-live="polite" aria-atomic="true" class="sr-only"></div>
    <div data-result class="empty:hidden"></div>
    <section class="flex flex-col gap-space-md">
      <h2 class="font-headline-md text-headline-md text-on-surface tracking-tight flex items-center gap-space-xs">
        <span class="material-symbols-outlined text-outline" aria-hidden="true">history</span>Recent validations
      </h2>
      <div class="w-full bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <table class="w-full text-left border-collapse table-fixed">
          <thead>
            <tr class="bg-surface-container-low text-on-surface-variant font-label-md text-label-md uppercase tracking-wider">
              <th scope="col" class="w-2/5 py-3 px-space-sm sm:px-space-lg">Ticket reference</th>
              <th scope="col" class="py-3 px-space-xs sm:px-space-md">Time</th>
              <th scope="col" class="py-3 px-space-xs sm:px-space-md">Result</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-surface-container font-body-md text-body-md text-on-surface"></tbody>
        </table>
        <p data-empty class="px-space-lg py-space-md text-outline">No validations yet.</p>
      </div>
    </section>`;

  setText(content, { operator: user.name });
  const form = content.querySelector('form');
  const input = form.elements.ticket;
  const submit = form.querySelector('button');
  const resultArea = content.querySelector('[data-result]');
  const history = content.querySelector('tbody');

  function renderHistory() {
    history.replaceChildren(...recent.map(historyRow));
    content.querySelector('[data-empty]').hidden = recent.length > 0;
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const ticketId = input.value.trim();
    input.removeAttribute('aria-invalid');
    if (!ticketId) {
      input.setAttribute('aria-invalid', 'true');
      setText(form, { 'input-error': 'Enter a ticket ID.' });
      input.focus();
      return;
    }

    setText(form, { 'input-error': '' });
    submit.disabled = true;
    resultArea.textContent = 'Validating ticket…';
    setText(content, { announcement: 'Validating ticket…' });
    const submittedAt = new Date().toISOString();
    const response = await apiRequest('/v1/tickets/' + encodeURIComponent(ticketId) + '/validate', { method: 'POST' });
    const result = validationResult(response);
    recent.unshift({ ...result, ticketId, time: formatStepTime(result.time) ? result.time : submittedAt });
    if (recent.length > 10) recent.pop();
    if (!content.isConnected) return;
    submit.disabled = false;
    resultArea.replaceChildren(resultCard(result));
    setText(content, { announcement: [result.state.title, result.ticketId, result.event].filter(Boolean).join('. ') });
    renderHistory();
  });

  renderHistory();
}

