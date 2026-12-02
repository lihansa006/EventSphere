import { describe, expect, it } from 'vitest';
import { validateCapacity, validateEventForm } from '../../frontend/src/pages/organiserValidation.js';

const fields = { title: '  Cloud pilot  ', venue: '  Pilot hall ', startsAt: '2027-03-18T19:30', capacity: '1', price: '1.09' };

describe('organiser form validation', () => {
  it('trims fields, generates an ISO timestamp and converts GBP to whole pence', () => {
    expect(validateEventForm(fields)).toEqual({ data: {
      title: 'Cloud pilot', venue: 'Pilot hall', startsAt: new Date(fields.startsAt).toISOString(), capacity: 1, priceMinor: 109,
    } });
    expect(validateEventForm({ ...fields, price: '0' }).data.priceMinor).toBe(0);
  });

  it.each([
    ['title', ' '], ['venue', ''], ['startsAt', ''], ['startsAt', 'invalid'], ['capacity', ''],
    ['capacity', '0'], ['capacity', '-1'], ['capacity', '1.5'], ['price', ''], ['price', '-1'], ['price', '1.001'],
  ])('reports invalid %s when it contains %s', (field, value) => {
    expect(validateEventForm({ ...fields, [field]: value })).toEqual({ field, error: expect.any(String) });
  });

  it('requires a positive safe integer when changing capacity', () => {
    expect(validateCapacity('500')).toBe(500);
    for (const value of ['', '0', '-1', '1.5', '1e5', '9007199254740992']) expect(validateCapacity(value)).toBeNull();
  });
});
