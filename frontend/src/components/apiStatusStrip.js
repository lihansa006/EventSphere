import { subscribeToApiResponses } from '../api/client.js';

export function mountApiStatusStrip(container) {
  container.hidden = true;
  container.className = 'w-full mt-space-lg pt-space-md border-t-0';
  container.innerHTML = `
    <details class="group bg-surface-container-low rounded-xl shadow-sm overflow-hidden">
      <summary class="w-full px-space-md py-space-sm flex items-center justify-between hover:bg-surface-container transition-colors text-left list-none cursor-pointer">
        <div class="flex min-w-0 flex-wrap items-center gap-x-space-md gap-y-space-xs font-mono-ticket-code text-body-sm">
          <span data-status class="inline-flex items-center gap-1.5 px-space-sm py-0.5 rounded font-semibold tracking-wide">
            <span data-dot class="w-1.5 h-1.5 rounded-full"></span><span data-http></span>
          </span>
          <span data-message class="min-w-0 break-words text-on-surface-variant font-medium"></span>
          <span data-separator class="text-outline" aria-hidden="true">·</span>
          <span data-correlation class="text-outline break-all"></span>
        </div>
        <div class="flex items-center gap-space-xs text-outline shrink-0 ml-space-sm">
          <span class="font-label-md text-label-md uppercase tracking-wider font-semibold">Details</span>
          <span class="material-symbols-outlined text-[18px] transition-transform duration-200 group-open:rotate-180" aria-hidden="true">expand_more</span>
        </div>
      </summary>
      <div class="px-space-md pb-space-md pt-space-xs bg-surface-container-low">
        <div class="p-space-sm rounded-lg bg-surface-container-lowest font-mono-ticket-code text-body-sm text-on-surface-variant overflow-x-auto shadow-inner">
          <div class="flex flex-wrap items-center justify-between gap-space-sm text-outline pb-space-xs mb-space-xs">
            <span data-request class="min-w-0 break-all"></span><span data-content-type class="min-w-0 break-all"></span>
          </div>
          <pre data-details class="whitespace-pre-wrap break-all text-[12px] leading-relaxed text-secondary"></pre>
        </div>
      </div>
    </details>`;

  const field = name => container.querySelector(`[data-${name}]`);
  return subscribeToApiResponses(response => {
    container.hidden = !response;
    if (!response) return;

    const success = response.status >= 200 && response.status < 300;
    field('status').classList.toggle('bg-emerald-100', success);
    field('status').classList.toggle('text-emerald-800', success);
    field('status').classList.toggle('bg-error-container', !success);
    field('status').classList.toggle('text-on-error-container', !success);
    field('dot').classList.toggle('bg-emerald-600', success);
    field('dot').classList.toggle('bg-error', !success);
    field('http').textContent = `HTTP ${response.status} ${response.statusText}`.trimEnd();
    field('message').textContent = response.message;
    field('separator').hidden = !response.correlationId;
    field('correlation').textContent = response.correlationId ? `Correlation ID: ${response.correlationId}` : '';
    field('request').textContent = `${response.method} ${response.path}`;
    field('content-type').textContent = response.contentType ? `Content-Type: ${response.contentType}` : '';
    field('details').textContent = JSON.stringify({
      status: response.status,
      code: response.code ?? undefined,
      message: response.message || undefined,
      correlationId: response.correlationId ?? undefined,
    }, null, 2);
  });
}
