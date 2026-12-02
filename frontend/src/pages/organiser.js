import { apiRequest } from '../api/client.js';
import { emptyState } from '../components/emptyState.js';
import { eventVenue, formatEventDate, setText } from '../components/eventDetails.js';
import { validateCapacity, validateEventForm } from './organiserValidation.js';

const inputClass = 'min-w-0 w-full bg-surface-container-low text-on-surface font-body-md text-body-md px-space-md py-space-sm rounded-lg focus:bg-surface-container-lowest focus:shadow-md transition-all';
const secondaryButton = 'px-space-md py-space-sm rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-lg text-label-lg transition-colors';
const saveButton = 'px-space-md py-space-sm rounded-lg bg-primary text-on-primary font-label-lg text-label-lg shadow-sm hover:bg-primary-container transition-all flex items-center gap-space-xs disabled:opacity-50';
const labelClass = 'font-label-md text-label-md text-on-surface font-semibold';

function eventForm(prefix) {
  return `
    <form class="flex flex-col gap-space-md" data-create-form novalidate>
      <div class="flex flex-col gap-space-xs">
        <label for="${prefix}-title" class="${labelClass}">Event title</label>
        <input id="${prefix}-title" name="title" type="text" class="${inputClass}" required>
      </div>
      <div class="flex flex-col gap-space-xs">
        <label for="${prefix}-venue" class="${labelClass}">Venue</label>
        <input id="${prefix}-venue" name="venue" type="text" class="${inputClass}" required>
      </div>
      <div class="flex flex-col gap-space-xs">
        <label for="${prefix}-date" class="${labelClass}">Date &amp; time</label>
        <input id="${prefix}-date" name="startsAt" type="datetime-local" class="${inputClass}" aria-describedby="${prefix}-date-help" required>
        <p id="${prefix}-date-help" class="font-body-sm text-body-sm text-outline">Use your local time.</p>
      </div>
      <div class="grid grid-cols-2 gap-space-sm">
        <div class="min-w-0 flex flex-col gap-space-xs">
          <label for="${prefix}-capacity" class="${labelClass}">Capacity</label>
          <input id="${prefix}-capacity" name="capacity" type="number" min="1" step="1" class="${inputClass} font-mono-ticket-code" required>
        </div>
        <div class="min-w-0 flex flex-col gap-space-xs">
          <label for="${prefix}-price" class="${labelClass}">Price (£)</label>
          <input id="${prefix}-price" name="price" type="number" min="0" step="0.01" class="${inputClass} font-mono-ticket-code" required>
        </div>
      </div>
      <p data-form-error class="font-body-sm text-body-sm text-error" role="alert"></p>
      <div class="flex flex-wrap items-center justify-end gap-space-sm pt-space-xs">
        <button class="${secondaryButton}" type="${prefix === 'modal' ? 'button' : 'reset'}" ${prefix === 'modal' ? 'data-close' : ''}>Cancel</button>
        <button class="${saveButton}" type="submit">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">publish</span>Save event
        </button>
      </div>
    </form>`;
}

function dialog(title, name, content) {
  return `
    <dialog data-dialog="${name}" aria-labelledby="${name}-heading" class="w-[calc(100%-2rem)] max-w-lg bg-surface-container-lowest text-on-surface rounded-xl shadow-xl backdrop:bg-inverse-surface/40 max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between px-space-lg py-space-md bg-surface-container-low">
        <h2 id="${name}-heading" class="font-headline-md text-headline-md text-on-surface font-bold">${title}</h2>
        <button type="button" data-close aria-label="Close ${title.toLowerCase()}" class="p-space-xs rounded-lg hover:bg-surface-container-high text-outline hover:text-on-surface transition-colors">
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
        </button>
      </div>
      <div class="p-space-lg">${content}</div>
    </dialog>`;
}

function metric(label, count, capacity, barColor, textColor, showPercent) {
  const percent = capacity === 0 ? 0 : 100 * count / capacity;
  return `
    <div class="flex flex-col gap-space-xs">
      <div class="flex flex-wrap items-center justify-between gap-space-xs">
        <span class="font-label-md text-label-md text-outline">${label}</span>
        ${showPercent ? `<span class="font-label-md text-label-md ${textColor} font-bold">${Number(percent.toFixed(1))}%</span>` : ''}
      </div>
      <span class="font-mono-metric text-headline-sm ${textColor} font-bold">${count}</span>
      <div role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${capacity}" aria-valuenow="${count}" class="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden mt-1">
        <div class="${barColor} h-full rounded-full" style="width: ${percent}%"></div>
      </div>
    </div>`;
}

function isEvent(event) {
  return typeof event?.id === 'string' && Number.isSafeInteger(event.capacity) && event.capacity >= 1 &&
    Number.isSafeInteger(event.remaining) && event.remaining >= 0 && event.remaining <= event.capacity;
}

function eventCard(event, edit) {
  const card = document.createElement('article');
  card.className = 'flex flex-col bg-surface-container-lowest rounded-xl shadow-sm p-space-lg relative overflow-hidden transition-all duration-300 hover:shadow-md';
  card.innerHTML = `
    <div class="absolute left-0 top-0 bottom-0 w-1.5 bg-primary-container"></div>
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-space-md mb-space-md">
      <div class="flex flex-col gap-space-xs min-w-0">
        <div class="flex items-center gap-space-sm flex-wrap">
          <span data-category class="px-space-sm py-space-xs rounded-full bg-secondary-container text-on-secondary-container font-label-md text-label-md empty:hidden"></span>
          <span data-id class="font-mono-ticket-code text-body-sm text-outline break-all"></span>
        </div>
        <h3 data-title class="font-headline-md text-headline-md text-on-surface font-bold tracking-tight break-words"></h3>
        <div class="flex items-center gap-space-xs text-secondary font-body-sm text-body-sm">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">location_on</span>
          <span data-venue class="break-words min-w-0"></span>
        </div>
      </div>
      <div class="flex flex-wrap md:flex-col items-center md:items-end justify-between gap-space-xs bg-surface-container-low px-space-md py-space-sm rounded-lg">
        <span class="font-label-md text-label-md text-outline uppercase font-semibold">Date &amp; Time</span>
        <span data-date class="font-mono-ticket-code text-body-sm text-on-surface font-bold"></span>
      </div>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-space-md pt-space-md mt-space-sm bg-surface-container-low/60 p-space-md rounded-xl">
      ${metric('Total capacity', event.capacity, event.capacity, 'bg-outline', 'text-on-surface', false)}
      ${metric('Reserved', event.capacity - event.remaining, event.capacity, 'bg-primary-container', 'text-primary', true)}
      ${metric('Remaining', event.remaining, event.capacity, 'bg-tertiary-container', 'text-tertiary', true)}
    </div>
    <div class="flex items-center justify-end mt-space-lg pt-space-md">
      <button type="button" class="flex items-center gap-space-xs px-space-md py-space-sm rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-lg text-label-lg transition-colors">
        <span class="material-symbols-outlined text-[18px]" aria-hidden="true">tune</span>Edit capacity
      </button>
    </div>`;
  setText(card, {
    category: event.category, id: event.id, title: event.title,
    venue: eventVenue(event), date: formatEventDate(event.startsAt).full,
  });
  card.querySelector('button').addEventListener('click', () => edit(event));
  return card;
}

export function organiserPage(content, eventId) {
  content.classList.add('relative');
  content.innerHTML = `
    <div class="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-space-lg">
      <div class="flex flex-col gap-space-xs max-w-2xl">
        <h1 class="font-headline-xl text-headline-xl text-on-surface tracking-tight">My events</h1>
        <p class="font-body-lg text-body-lg text-secondary">Create events and manage ticket capacity.</p>
      </div>
      <div class="flex items-center gap-space-md shrink-0">
        <button type="button" data-open-create class="flex items-center gap-space-xs px-space-lg py-space-sm rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg shadow-md hover:bg-primary transition-all duration-200 active:scale-95">
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">add</span>Create event
        </button>
      </div>
    </div>
    <div role="status" aria-live="polite" class="sr-only" data-announcement></div>
    <div class="min-w-0 empty:hidden" data-notice></div>
    <div class="grid w-full min-w-0 grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      <section aria-label="Event list" data-events class="lg:col-span-8 min-w-0 flex flex-col gap-space-lg">
        <p role="status" class="text-outline">Loading events…</p>
      </section>
      <section class="lg:col-span-4 min-w-0 flex flex-col gap-space-md">
        <div class="bg-surface-container-lowest rounded-xl shadow-sm p-space-lg flex flex-col gap-space-md">
          <div class="flex items-center gap-space-sm pb-space-sm">
            <div class="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">event_available</span>
            </div>
            <h2 class="font-headline-sm text-headline-sm text-on-surface">Create event</h2>
          </div>
          ${eventForm('inline')}
        </div>
      </section>
    </div>
    ${dialog('Create event', 'create', eventForm('modal'))}
    ${dialog('Edit capacity', 'capacity', `
      <form data-edit-form class="flex flex-col gap-space-md" novalidate>
        <p data-edit-title class="text-body-md font-semibold text-on-surface break-words"></p>
        <div class="flex flex-col gap-space-xs">
          <label for="edit-capacity" class="${labelClass}">New capacity</label>
          <input id="edit-capacity" name="capacity" type="number" min="1" step="1" class="${inputClass} font-mono-ticket-code" required>
        </div>
        <p data-form-error class="font-body-sm text-body-sm text-error" role="alert"></p>
        <div class="flex flex-wrap items-center justify-end gap-space-sm">
          <button data-close type="button" class="${secondaryButton}">Cancel</button>
          <button type="submit" class="${saveButton}">Save event</button>
        </div>
      </form>`)}`;

  const list = content.querySelector('[data-events]');
  const notice = content.querySelector('[data-notice]');
  const create = content.querySelector('[data-dialog=create]');
  const capacity = content.querySelector('[data-dialog=capacity]');
  const editForm = capacity.querySelector('form');
  const events = new Map();
  let editing;

  function announce(message, isError = false) {
    setText(content, { announcement: message });
    notice.replaceChildren();
    const banner = document.createElement('div');
    banner.className = 'flex w-full min-w-0 items-start sm:items-center justify-between gap-space-md p-space-md rounded-xl shadow-sm ' +
      (isError ? 'bg-error-container text-on-error-container' : 'bg-tertiary-fixed text-on-tertiary-fixed');
    banner.innerHTML = `
      <div class="flex min-w-0 items-center gap-space-sm">
        <span aria-hidden="true" class="material-symbols-outlined shrink-0 text-[22px]">${isError ? 'gpp_maybe' : 'check_circle'}</span>
        <p data-banner-message class="min-w-0 break-words"></p>
      </div>
      <button type="button" class="shrink-0 p-space-xs rounded-lg hover:bg-black/10" aria-label="Dismiss notice">
        <span aria-hidden="true" class="material-symbols-outlined text-[20px]">close</span>
      </button>`;
    setText(banner, { 'banner-message': message });
    banner.querySelector('button').addEventListener('click', () => {
      banner.remove();
      setText(content, { announcement: '' });
    });
    notice.append(banner);
  }

  function renderEvents() {
    list.replaceChildren(...(events.size ? [...events.values()].map(event => eventCard(event, openCapacity))
      : [emptyState({ title: 'No events yet', message: 'Create an event to see it here.', icon: 'event_busy' })]));
  }

  function openCapacity(event) {
    editing = event.id;
    editForm.elements.capacity.value = event.capacity;
    editForm.elements.capacity.removeAttribute('aria-invalid');
    setText(editForm, { 'edit-title': event.title, 'form-error': '' });
    capacity.showModal();
    editForm.elements.capacity.focus({ preventScroll: true });
  }

  for (const modal of [create, capacity]) {
    modal.addEventListener('cancel', event => {
      if (modal.querySelector('button[type=submit]').disabled) event.preventDefault();
    });
    modal.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => {
      if (!modal.querySelector('button[type=submit]').disabled) modal.close();
    }));
  }
  content.querySelector('[data-open-create]').addEventListener('click', () => {
    create.showModal();
    create.querySelector('input').focus();
  });

  const createForms = [...content.querySelectorAll('[data-create-form]')];
  const createButtons = createForms.map(form => form.querySelector('button[type=submit]'));
  for (const form of createForms) {
    form.addEventListener('reset', () => {
      setText(form, { 'form-error': '' });
      form.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (createButtons.some(button => button.disabled)) return;
      form.querySelector('[aria-invalid]')?.removeAttribute('aria-invalid');
      const { data, field, error } = validateEventForm(Object.fromEntries(new FormData(form)));
      if (error) {
        setText(form, { 'form-error': error });
        form.elements[field].setAttribute('aria-invalid', 'true');
        form.elements[field].focus();
        return;
      }

      setText(form, { 'form-error': '' });
      createButtons.forEach(button => { button.disabled = true; });
      const response = await apiRequest('/v1/events', { method: 'POST', body: data });
      if (!content.isConnected) return;
      createButtons.forEach(button => { button.disabled = false; });
      if (response.error || !isEvent(response.data)) {
        setText(form, { 'form-error': response.error?.message ?? 'Could not read the saved event.' });
        return;
      }
      events.set(response.data.id, response.data);
      renderEvents();
      form.reset();
      if (create.open) create.close();
      announce(response.data.message ?? 'Event created.');
    });
  }

  editForm.addEventListener('submit', async event => {
    event.preventDefault();
    const button = editForm.querySelector('button[type=submit]');
    if (button.disabled) return;
    const field = editForm.elements.capacity;
    field.removeAttribute('aria-invalid');
    const value = validateCapacity(field.value);
    if (value === null) {
      field.setAttribute('aria-invalid', 'true');
      setText(editForm, { 'form-error': 'Capacity must be a whole number of at least 1.' });
      field.focus();
      return;
    }

    setText(editForm, { 'form-error': '' });
    button.disabled = true;
    const response = await apiRequest('/v1/events/' + encodeURIComponent(editing), { method: 'PATCH', body: { capacity: value } });
    if (!content.isConnected) return;
    button.disabled = false;
    if (response.status === 403) {
      capacity.close();
      announce(response.error?.message, true);
      return;
    }
    if (response.error || !isEvent(response.data)) {
      if (response.status === 409) field.setAttribute('aria-invalid', 'true');
      setText(editForm, { 'form-error': response.error?.message ?? 'Could not read the updated event.' });
      return;
    }
    capacity.close();
    events.set(response.data.id, response.data);
    renderEvents();
    const updatedIndex = [...events.keys()].indexOf(response.data.id);
    list.children[updatedIndex]?.querySelector('button')?.focus({ preventScroll: true });
    announce(response.data.message ?? 'Capacity updated.');
  });

  void (async () => {
    const response = await apiRequest('/v1/events?mine=true');
    if (!content.isConnected) return;
    const items = Array.isArray(response.data) ? response.data : response.data?.items;
    if (response.error || !Array.isArray(items) || !items.every(isEvent)) {
      if (events.size) announce(response.error?.message ?? 'Could not load events.', true);
      else list.replaceChildren(emptyState({ title: 'Could not load events', message: response.error?.message, icon: 'error', isError: true }));
    } else {
      for (const item of items) if (!events.has(item.id)) events.set(item.id, item);
      renderEvents();
    }
    if (!eventId) return;

    // Reading public event details does not grant permission to edit capacity.
    const detail = await apiRequest('/v1/events/' + eventId);
    if (!content.isConnected) return;
    if (detail.error || !isEvent(detail.data)) {
      announce(detail.error?.message ?? 'Could not load this event.', true);
    } else if (!create.open && !capacity.open) {
      openCapacity(detail.data);
    }
  })();
}

