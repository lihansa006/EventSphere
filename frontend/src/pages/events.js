import { apiRequest } from '../api/client.js';
import { emptyState } from '../components/emptyState.js';
import { eventCard } from '../components/eventCard.js';

function isEvent(event) {
  return typeof event?.id === 'string' && typeof event.title === 'string' &&
    typeof event.venue === 'string' && typeof event.startsAt === 'string' &&
    Number.isFinite(Date.parse(event.startsAt)) &&
    [event.remaining, event.capacity, event.priceMinor].every(value => Number.isSafeInteger(value) && value >= 0) &&
    event.remaining <= event.capacity &&
    (event.priceMinor === 0 || (typeof event.currency === 'string' && /^[a-z]{3}$/i.test(event.currency)));
}

export function eventsPage(content) {
  content.innerHTML = `
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
      <div class="flex flex-col gap-space-xs max-w-2xl">
        <h1 class="font-headline-xl text-headline-xl text-on-surface tracking-tight">Upcoming Events</h1>
        <p class="font-body-lg text-body-lg text-on-surface-variant">Browse and reserve tickets for community events at partner venues.</p>
      </div>
      <div data-metrics class="self-start md:self-auto" hidden>
        <div class="flex items-center gap-space-sm bg-surface-container-low px-space-md py-space-sm rounded-xl shadow-sm">
          <div class="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">calendar_month</span>
          </div>
          <div class="flex flex-col">
            <span class="font-label-md text-label-md text-outline uppercase tracking-wide">Available Sessions</span>
            <span data-count class="font-mono-metric text-mono-metric text-on-surface font-bold"></span>
          </div>
        </div>
      </div>
    </div>
    <div class="relative w-full">
      <div class="relative flex items-center w-full bg-surface-container-lowest rounded-xl shadow-md transition-shadow focus-within:shadow-xl">
        <span class="material-symbols-outlined absolute left-space-md text-outline text-[24px] pointer-events-none" aria-hidden="true">search</span>
        <input aria-label="Search by event title or venue" class="w-full bg-transparent pl-14 pr-space-xl py-space-md font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none rounded-xl" placeholder="Search by event title or venue..." type="search" disabled>
        <button data-clear type="button" class="absolute right-space-md p-space-xs rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-low transition-colors" aria-label="Clear search" hidden>
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
        </button>
      </div>
    </div>
    <div data-results aria-busy="true">
      <p role="status" class="sr-only">Loading events…</p>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter" aria-hidden="true">
        ${Array.from({ length: 3 }, () => `
          <div class="motion-safe:animate-pulse rounded-xl bg-surface-container-lowest shadow-sm overflow-hidden">
            <div class="h-56 bg-surface-container-high"></div>
            <div class="p-space-lg space-y-space-lg">
              <div class="h-5 w-3/4 rounded bg-surface-container"></div>
              <div class="h-5 w-2/3 rounded bg-surface-container"></div>
              <div class="h-9 rounded-lg bg-surface-container-low"></div>
              <div class="h-9 w-1/2 ml-auto rounded-lg bg-surface-container-high"></div>
            </div>
          </div>`).join('')}
      </div>
    </div>`;

  const search = content.querySelector('input');
  const clear = content.querySelector('[data-clear]');
  const results = content.querySelector('[data-results]');

  async function loadEvents() {
    const response = await apiRequest('/v1/events');
    if (!content.isConnected) return;
    results.setAttribute('aria-busy', 'false');
    const items = Array.isArray(response.data) ? response.data : response.data?.items;
    if (response.error || !Array.isArray(items) || !items.every(isEvent)) {
      results.replaceChildren(emptyState({
        title: 'Could not load events',
        message: response.error?.message ?? 'The API returned an unexpected event catalogue.',
        icon: 'error',
        isError: true,
      }));
      return;
    }

    content.querySelector('[data-count]').textContent = `${items.length} Pilot ${items.length === 1 ? 'Event' : 'Events'}`;
    content.querySelector('[data-metrics]').hidden = false;
    if (items.length === 0) {
      results.replaceChildren(emptyState({ title: 'No pilot events available', icon: 'event_busy' }));
      return;
    }

    const cards = items.map(event => ({
      element: eventCard(event),
      title: event.title.toLowerCase(),
      venue: `${event.venue} ${event.venueDetail ?? ''}`.trim().toLowerCase(),
    }));
    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter';
    const noMatches = emptyState({ title: 'No matching pilot events found', message: 'Try a different event title or venue.' });
    function filter() {
      const query = search.value.trim().toLowerCase();
      const matches = cards.filter(card => card.title.includes(query) || card.venue.includes(query));
      grid.replaceChildren(...matches.map(card => card.element));
      results.replaceChildren(matches.length ? grid : noMatches);
      clear.hidden = search.value.length === 0;
    }

    search.disabled = false;
    search.addEventListener('input', filter);
    clear.addEventListener('click', () => {
      search.value = '';
      filter();
      search.focus();
    });
    filter();
  }

  void loadEvents();
}
