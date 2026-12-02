import { roles } from '../auth/auth.js';

const links = [
  { path: 'events', label: 'Events' },
  { path: 'reservations', label: 'My Reservations', group: 'attendee' },
  { path: 'tickets', label: 'My Tickets', group: 'attendee' },
  { path: 'organiser', label: 'Organiser', group: 'organiser' },
  { path: 'validator', label: 'Validator', group: 'venue_staff' },
];

export function renderNavbar(container, user, active, onSignOut) {
  const activeLink = active === 'reserve' ? 'events' : active;
  const navLinks = links.filter(link => !link.group || user?.groups.includes(link.group)).map(({ path, label }) => `
    <a href="#/${path}" ${activeLink === path ? 'aria-current="page"' : ''} class="px-space-md py-space-sm rounded-lg transition-all ${activeLink === path
      ? 'bg-primary-container text-on-primary font-semibold'
      : 'text-on-surface-variant font-label-lg text-label-lg hover:bg-surface-container-high hover:text-on-surface'}">${label}</a>`).join('');

  container.innerHTML = `
    <header class="fixed top-0 w-full z-50 bg-surface-container-lowest/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div class="h-16 w-full max-w-[1440px] mx-auto px-margin-sm md:px-margin lg:px-margin-lg flex items-center justify-between gap-space-sm lg:gap-gutter">
        <div class="flex items-center gap-space-lg">
          <a href="#/${user ? 'events' : 'signin'}" class="flex items-center gap-space-sm">
            <div class="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-on-primary shadow-sm">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">confirmation_number</span>
            </div>
            <div class="flex items-baseline gap-space-xs">
              <span class="font-headline-sm text-headline-sm text-on-surface font-bold tracking-tight">EventSphere</span>
              <span class="px-space-sm py-space-xs rounded-full bg-secondary-container text-on-secondary-container font-label-md text-label-md font-semibold tracking-wide uppercase">Pilot</span>
            </div>
          </a>
          ${user ? `<nav aria-label="Main navigation" class="hidden lg:flex items-center gap-space-xs">${navLinks}</nav>` : ''}
        </div>
        ${user ? `
          <div class="flex items-center gap-space-sm md:pl-space-md">
            <div class="hidden sm:flex flex-col text-right">
              <div class="flex items-center justify-end gap-space-xs">
                <span data-user class="font-label-lg text-label-lg text-on-surface font-semibold"></span>
                <span data-role class="px-space-sm py-space-xs rounded-full bg-surface-container-high text-on-surface-variant font-label-md text-label-md font-medium"></span>
              </div>
              <button data-sign-out type="button" class="self-end font-body-sm text-body-sm text-outline hover:text-error transition-colors">Sign out</button>
            </div>
            <div class="hidden lg:flex w-8 h-8 rounded-full bg-primary items-center justify-center">
              <span class="material-symbols-outlined text-on-primary text-[18px]" aria-hidden="true">person</span>
            </div>
            <details class="lg:hidden">
              <summary aria-label="Navigation menu" class="list-none cursor-pointer w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <span class="material-symbols-outlined text-on-primary text-[18px]" aria-hidden="true">menu</span>
              </summary>
              <div class="absolute top-16 right-margin-sm bg-surface-container-lowest p-space-sm rounded-lg shadow-xl">
                <nav aria-label="Mobile navigation" class="flex flex-col gap-space-xs">${navLinks}</nav>
                <p data-user class="sm:hidden px-space-md pt-space-sm font-label-md text-label-md"></p>
                <p data-role class="sm:hidden px-space-md font-body-sm text-body-sm text-outline"></p>
                <button data-sign-out type="button" class="sm:hidden px-space-md py-space-sm font-body-sm text-body-sm text-outline">Sign out</button>
              </div>
            </details>
          </div>` : ''}
      </div>
    </header>`;

  if (!user) return;
  container.querySelectorAll('[data-user]').forEach(element => { element.textContent = user.name; });
  container.querySelectorAll('[data-role]').forEach(element => {
    element.textContent = user.groups.map(group => roles[group]).join(' · ');
    element.hidden = user.groups.length === 0;
  });
  container.querySelectorAll('[data-sign-out]').forEach(button => button.addEventListener('click', onSignOut));
  container.querySelector('details nav').addEventListener('click', event => {
    if (event.target.closest('a')) event.currentTarget.closest('details').open = false;
  });
}
