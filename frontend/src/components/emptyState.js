export function emptyState({ title, message, icon = 'search_off', isError = false }) {
  const element = document.createElement('section');
  element.className = 'flex flex-col items-center justify-center p-space-xl bg-surface-container-lowest rounded-xl shadow-sm text-center';
  element.setAttribute('role', isError ? 'alert' : 'status');
  element.innerHTML = `
    <div class="w-12 h-12 rounded-full bg-surface-container-high flex items-center justify-center text-outline mb-space-sm">
      <span class="material-symbols-outlined text-[28px]" aria-hidden="true"></span>
    </div>
    <h2 class="font-headline-sm text-headline-sm text-on-surface font-semibold"></h2>
    <p class="font-body-md text-body-md text-outline max-w-sm mt-space-xs"></p>`;
  element.querySelector('span').textContent = icon;
  element.querySelector('h2').textContent = title;
  element.querySelector('p').textContent = message;
  element.querySelector('p').hidden = !message;
  return element;
}
