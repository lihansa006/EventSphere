const dateOptions = { timeZone: 'Europe/London' };
const dayFormat = new Intl.DateTimeFormat('en-GB', {
  ...dateOptions, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  ...dateOptions, hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
});
const stepTimeFormat = new Intl.DateTimeFormat('en-GB', {
  ...dateOptions, hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'short',
});

export function formatEventDate(value) {
  const date = new Date(value ?? NaN);
  if (!Number.isFinite(date.getTime())) return { day: '', time: '', full: '' };
  const day = dayFormat.format(date);
  const time = timeFormat.format(date);
  return { day, time, full: `${day} · ${time}` };
}

export function formatStepTime(value) {
  const date = new Date(value ?? NaN);
  return Number.isFinite(date.getTime()) ? stepTimeFormat.format(date) : '';
}

export function formatMoney(minor, currency) {
  if (!Number.isSafeInteger(minor) || typeof currency !== 'string' || !/^[a-z]{3}$/i.test(currency)) return '';
  const format = new Intl.NumberFormat('en-GB', { style: 'currency', currency });
  return format.format(minor / 10 ** format.resolvedOptions().maximumFractionDigits);
}

export function eventVenue(event) {
  return [event?.venue, event?.venueDetail].filter(Boolean).join(', ');
}

export function setText(container, fields) {
  for (const [name, value] of Object.entries(fields)) {
    for (const field of container.querySelectorAll(`[data-${name}]`)) field.textContent = value ?? '';
  }
}
