export function validateCapacity(value) {
  const text = String(value ?? '').trim();
  const capacity = Number(text);
  return /^\d+$/.test(text) && Number.isSafeInteger(capacity) && capacity >= 1 ? capacity : null;
}

export function validateEventForm(fields) {
  const title = String(fields.title ?? '').trim();
  const venue = String(fields.venue ?? '').trim();
  if (!title) return { field: 'title', error: 'Enter an event title.' };
  if (!venue) return { field: 'venue', error: 'Enter a venue.' };

  const date = new Date(fields.startsAt || NaN);
  if (!Number.isFinite(date.getTime())) return { field: 'startsAt', error: 'Enter a valid date and time.' };
  const capacity = validateCapacity(fields.capacity);
  if (capacity === null) return { field: 'capacity', error: 'Capacity must be a whole number of at least 1.' };

  const price = String(fields.price ?? '').trim();
  const [pounds, fraction = ''] = price.split('.');
  const priceMinor = Number(pounds) * 100 + Number(fraction.padEnd(2, '0'));
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(price) || !Number.isSafeInteger(priceMinor)) {
    return { field: 'price', error: 'Enter a price of at least £0.00 with up to two decimal places.' };
  }

  return { data: { title, venue, startsAt: date.toISOString(), capacity, priceMinor } };
}
