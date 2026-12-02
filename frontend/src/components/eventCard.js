import { availabilityTone, statusChip } from './statusChip.js';
import { formatEventDate, formatMoney } from './eventDetails.js';

export function eventCard(event) {
  const article = document.createElement('article');
  article.className = 'event-card group flex flex-col bg-surface-container-lowest rounded-xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden transform hover:-translate-y-1';
  article.innerHTML = `
    <div data-hero class="relative h-56 w-full overflow-hidden bg-gradient-to-br from-primary-container via-inverse-surface to-on-surface">
      <div class="absolute inset-0 bg-gradient-to-t from-on-surface/80 via-transparent to-black/20"></div>
      <div class="absolute top-space-md left-space-md">
        <span data-category class="inline-flex items-center px-space-sm py-space-xs rounded-full bg-surface-container-lowest/90 backdrop-blur-md text-on-surface font-label-md text-label-md font-semibold shadow-sm"></span>
      </div>
      <div data-availability class="absolute top-space-md right-space-md"></div>
      <div class="absolute bottom-space-md left-space-md right-space-md text-on-primary">
        <p data-subtitle class="font-mono-ticket-code text-mono-ticket-code text-on-primary/80 uppercase tracking-widest text-[11px]"></p>
        <h2 data-title class="font-headline-md text-headline-md font-bold text-on-primary tracking-tight leading-snug"></h2>
      </div>
    </div>
    <div class="flex-1 flex flex-col justify-between p-space-lg gap-space-lg">
      <div class="flex flex-col gap-space-md">
        <div class="space-y-space-sm">
          <div class="flex items-start gap-space-sm text-on-surface-variant">
            <span class="material-symbols-outlined text-[20px] text-primary shrink-0 mt-0.5" aria-hidden="true">location_on</span>
            <div class="flex flex-col">
              <span data-venue class="font-body-md text-body-md text-on-surface font-semibold"></span>
              <span data-venue-detail class="font-body-sm text-body-sm text-outline"></span>
            </div>
          </div>
          <div class="flex items-center gap-space-sm text-on-surface-variant">
            <span class="material-symbols-outlined text-[20px] text-primary shrink-0" aria-hidden="true">schedule</span>
            <time class="font-mono-ticket-code text-mono-ticket-code text-on-surface"></time>
          </div>
        </div>
        <div class="p-space-sm bg-surface-container-low rounded-lg flex flex-wrap items-center justify-between gap-x-space-sm">
          <div class="flex items-center gap-space-xs text-on-surface-variant">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">group</span>
          </div>
          <span class="font-mono-ticket-code text-mono-ticket-code text-on-surface font-semibold"><span data-remaining></span><span data-capacity></span></span>
        </div>
      </div>
      <div class="pt-space-md flex flex-wrap gap-space-sm items-center justify-between bg-surface-container-lowest">
        <div class="flex flex-col">
          <span data-admission class="font-label-md text-label-md text-outline uppercase tracking-wider"></span>
          <div class="flex items-baseline gap-space-xs">
            <span data-price class="font-headline-md text-headline-md text-on-surface font-bold"></span>
            <span data-rsvp class="font-label-md text-label-md text-outline font-medium" hidden>(RSVP)</span>
          </div>
        </div>
        <a class="inline-flex items-center justify-center gap-space-xs px-space-lg py-space-sm rounded-lg bg-primary hover:bg-primary-container text-on-primary font-label-lg text-label-lg shadow-sm hover:shadow-md transition-all active:scale-95">
          <span>View &amp; Reserve</span>
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
        </a>
      </div>
    </div>`;

  const field = name => article.querySelector(`[data-${name}]`);
  for (const name of ['category', 'subtitle', 'title', 'venue', 'admission']) {
    field(name).textContent = event[name] ?? '';
  }
  field('venue-detail').textContent = event.venueDetail ?? '';

  if (typeof event.image === 'string' && /^[\w-]+\.jpg$/i.test(event.image)) {
    const image = document.createElement('img');
    image.className = 'w-full h-full object-cover transition-transform duration-500 group-hover:scale-105';
    image.alt = '';
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = `${import.meta.env.BASE_URL}images/${event.image}`;
    field('hero').prepend(image);
  }

  const time = article.querySelector('time');
  time.dateTime = event.startsAt;
  time.textContent = formatEventDate(event.startsAt).full;
  const tone = availabilityTone(event.remaining, event.capacity);
  field('availability').append(statusChip(`${event.remaining} left`, tone));
  field('remaining').textContent = event.remaining;
  field('remaining').classList.add(tone.value);
  field('capacity').textContent = ` of ${event.capacity} places left`;

  if (event.priceMinor === 0) {
    field('price').textContent = 'Free';
    field('price').classList.replace('text-on-surface', 'text-emerald-800');
    field('rsvp').hidden = false;
  } else {
    field('price').textContent = formatMoney(event.priceMinor, event.currency);
  }
  article.querySelector('a').href = `#/reserve/${encodeURIComponent(event.id)}`;
  return article;
}
