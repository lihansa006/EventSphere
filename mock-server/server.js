import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import cors from 'cors';
import express from 'express';
import { demoToken, demoUsers } from '../frontend/src/auth/demoUsers.js';

const seed = JSON.parse(await readFile(new URL('./data/seed.json', import.meta.url), 'utf8'));
const events = seed.events.map(({ owner, ...event }) => event);
export const app = express();
const demoTokens = new Map(Object.entries(demoUsers).map(([role, user]) => [demoToken(role), { ...user, role }]));
const seededEvent = eventId => ({ ...events.find(event => event.id === eventId) });
const reservations = new Map(seed.reservations.map(({ owner, ...record }) => [record.id, {
  owner, record: { ...record, event: seededEvent(record.eventId) },
}]));
const tickets = new Map(seed.tickets.map(({ owner, attendeeName, eventId, ...record }) => [record.id, {
  owner, attendeeName, record: { ...record, event: seededEvent(eventId) },
}]));
const idempotency = new Map();
const eventOwners = new Map(seed.events.map(event => [event.id, event.owner ?? demoUsers.organiser.sub]));

function nextEventId() {
  const limit = 0x10000;
  const start = randomInt(limit);
  for (let offset = 0; offset < limit; offset += 1) {
    const code = ((start + offset) % limit).toString(16).toUpperCase().padStart(4, '0');
    const id = `EVT-${code}`;
    if (!eventOwners.has(id)) return id;
  }
  return null;
}

function nextReservationId() {
  const limit = 90_000;
  const start = randomInt(limit);
  for (let offset = 0; offset < limit; offset += 1) {
    const id = `RES-${10_000 + (start + offset) % limit}`;
    if (!reservations.has(id)) return id;
  }
  return null;
}

function nextTicketId(year) {
  let id;
  do {
    const code = randomBytes(4).toString('hex').toUpperCase();
    id = `TKT-${year}-${code.slice(0, 4)}-${code.slice(4)}`;
  } while (tickets.has(id));
  return id;
}

app.use((req, res, next) => {
  const requestedId = req.get('X-Correlation-Id');
  res.locals.correlationId = /^[\w-]{1,128}$/.test(requestedId ?? '') ? requestedId : randomUUID();
  res.set('X-Correlation-Id', res.locals.correlationId);
  next();
});

app.use(cors({ exposedHeaders: ['X-Correlation-Id'] }));

function sendError(res, status, code, message, details) {
  return res.status(status).json({ error: { code, message, correlationId: res.locals.correlationId, details } });
}

app.use('/v1', (req, res, next) => {
  const token = /^Bearer (\S+)$/i.exec(req.get('Authorization') ?? '')?.[1];
  const identity = demoTokens.get(token);
  if (!identity) {
    return sendError(res, 401, 'UNAUTHORIZED', 'Sign in with a local demo account.');
  }
  res.locals.identity = identity;
  next();
});

app.use(express.json());

app.get('/v1/events', (req, res) => {
  if (req.query.mine !== 'true') return res.json({ items: events, message: `Fetched ${events.length} pilot events.` });
  const { role, sub } = res.locals.identity;
  if (role !== 'organiser') return sendError(res, 403, 'FORBIDDEN', 'Only organisers can view their events.');
  const items = events.filter(event => eventOwners.get(event.id) === sub);
  res.json({ items, message: 'Fetched your events.' });
});

app.get('/v1/events/:eventId', (req, res) => {
  const event = events.find(({ id }) => id === req.params.eventId);
  if (!event) return sendError(res, 404, 'EVENT_NOT_FOUND', 'This event could not be found.');
  res.json(event);
});

const validCapacity = capacity => Number.isSafeInteger(capacity) && capacity >= 1;

app.post('/v1/events', (req, res) => {
  const { role, sub } = res.locals.identity;
  if (role !== 'organiser') return sendError(res, 403, 'FORBIDDEN', 'Only organisers can create events.');
  const { title, venue, startsAt, capacity, priceMinor } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim() || typeof venue !== 'string' || !venue.trim()) {
    return sendError(res, 400, 'INVALID_EVENT', 'Enter an event title and venue.');
  }
  if (typeof startsAt !== 'string' || !Number.isFinite(Date.parse(startsAt))) {
    return sendError(res, 400, 'INVALID_EVENT', 'Enter a valid date and time.');
  }
  if (!validCapacity(capacity)) return sendError(res, 400, 'INVALID_CAPACITY', 'Capacity must be a whole number of at least 1.');
  if (!Number.isSafeInteger(priceMinor) || priceMinor < 0) {
    return sendError(res, 400, 'INVALID_PRICE', 'Price must be zero or a positive number of pence.');
  }

  const id = nextEventId();
  if (!id) return sendError(res, 503, 'EVENT_IDS_EXHAUSTED', 'The mock has no event references left.');
  const event = {
    id, title: title.trim(), venue: venue.trim(), startsAt: new Date(startsAt).toISOString(),
    capacity, remaining: capacity, priceMinor, currency: 'GBP', bookingFeeMinor: 0, admission: 'General Admission',
  };
  events.push(event);
  eventOwners.set(event.id, sub);
  res.status(201).json({ ...event, message: 'Event created.' });
});

app.patch('/v1/events/:eventId', (req, res) => {
  const { role, sub } = res.locals.identity;
  const event = events.find(item => item.id === req.params.eventId);
  if (role !== 'organiser' || (event && eventOwners.get(event.id) !== sub)) {
    return sendError(res, 403, 'FORBIDDEN', 'You can only edit your own events');
  }
  if (!event) return sendError(res, 404, 'EVENT_NOT_FOUND', 'This event could not be found.');
  const { capacity } = req.body ?? {};
  if (!validCapacity(capacity)) return sendError(res, 400, 'INVALID_CAPACITY', 'Capacity must be a whole number of at least 1.');
  const reserved = event.capacity - event.remaining;
  if (capacity < reserved) {
    return sendError(res, 409, 'CAPACITY_BELOW_RESERVED', 'Capacity cannot be reduced below the number already reserved');
  }
  event.capacity = capacity;
  event.remaining = capacity - reserved;
  res.json({ ...event, message: 'Capacity updated.' });
});

function reservationData({ record }) {
  return record;
}

function issueTickets(entry) {
  const { owner, record } = entry;
  const issuedAt = new Date().toISOString();
  for (let count = 0; count < record.quantity; count += 1) {
    const id = nextTicketId(issuedAt.slice(0, 4));
    tickets.set(id, { owner, attendeeName: entry.attendeeName, record: {
      id, reservationId: record.id, event: record.event, ticketType: record.ticketType, status: 'ISSUED', issuedAt,
    } });
    record.ticketIds.push(id);
  }
  record.status = 'TICKET_ISSUED';
  record.ticketIssuedAt = issuedAt;
}

app.post('/v1/reservations', (req, res) => {
  const { sub: owner, role, name: attendeeName } = res.locals.identity;
  if (role !== 'attendee') return sendError(res, 403, 'FORBIDDEN', 'Only attendees can make reservations.');

  const key = req.get('Idempotency-Key');
  const { eventId, quantity } = req.body ?? {};
  if (!key || key.length > 128 || typeof eventId !== 'string' || !eventId ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > 4) {
    return sendError(res, 400, 'INVALID_RESERVATION', 'Select between 1 and 4 tickets and provide a valid event and request key.');
  }

  const requestKey = `${owner}:${key}`;
  const previous = idempotency.get(requestKey);
  if (previous) {
    if (previous.eventId !== eventId || previous.quantity !== quantity) {
      return sendError(res, 400, 'IDEMPOTENCY_KEY_REUSED', 'This request key already belongs to a different reservation.');
    }
    if (previous.soldOut) return sendError(res, 409, 'SOLD_OUT', 'Sold out – no places left');
    return res.status(201).json(previous.response);
  }

  const event = events.find(item => item.id === eventId);
  if (!event) return sendError(res, 400, 'INVALID_EVENT', 'The selected event could not be found.');

  const failureStatuses = { timeout: 504, unavailable: 503 };
  const failure = process.env.MOCK_FAIL_MODE;
  if (Object.hasOwn(failureStatuses, failure)) {
    return sendError(res, failureStatuses[failure], failure === 'timeout' ? 'TIMEOUT' : 'SERVICE_UNAVAILABLE',
      'Service temporarily unavailable – please retry');
  }
  if (quantity > event.remaining) {
    idempotency.set(requestKey, { eventId, quantity, soldOut: true });
    return sendError(res, 409, 'SOLD_OUT', 'Sold out – no places left');
  }

  // No async work runs between checking inventory, reserving it, and recording the key.
  const id = nextReservationId();
  if (!id) return sendError(res, 503, 'RESERVATION_IDS_EXHAUSTED', 'The mock has no reservation references left.');
  event.remaining -= quantity;
  const now = new Date().toISOString();
  const record = {
    id, eventId, event: { ...event }, quantity, ticketType: event.admission, status: 'CONFIRMED',
    totalMinor: event.priceMinor * quantity + (event.bookingFeeMinor ?? 0), currency: event.currency,
    reservedAt: now, confirmedAt: now, ticketIds: [],
  };
  const entry = { owner, attendeeName, record };
  const response = {
    ...record, ticketIds: [], message: 'Reservation created – ticket will be issued shortly',
  };
  reservations.set(id, entry);
  idempotency.set(requestKey, { eventId, quantity, response });
  setTimeout(() => issueTickets(entry), 3000);
  res.status(201).json(response);
});

app.get('/v1/reservations/me', (req, res) => {
  const items = Array.from(reservations.values()).filter(entry => entry.owner === res.locals.identity.sub).reverse().map(reservationData);
  res.json({ items, message: 'Fetched your reservations.' });
});

app.get('/v1/reservations/:id', (req, res) => {
  const entry = reservations.get(req.params.id);
  if (!entry) return sendError(res, 404, 'RESERVATION_NOT_FOUND', 'This reservation could not be found.');
  if (entry.owner !== res.locals.identity.sub) {
    return sendError(res, 403, 'FORBIDDEN', 'You can only view your own reservations');
  }
  res.json(reservationData(entry));
});

app.get('/v1/tickets/me', (req, res) => {
  const items = Array.from(tickets.values()).filter(entry => entry.owner === res.locals.identity.sub).reverse().map(({ record }) => record);
  res.json({ items, message: 'Fetched your tickets.' });
});

app.post('/v1/tickets/:ticketId/validate', (req, res) => {
  const { ticketId } = req.params;
  const checkedAt = new Date().toISOString();
  if (res.locals.identity.role !== 'venue_staff') {
    return sendError(res, 403, 'FORBIDDEN', 'Not allowed', { ticketId, checkedAt });
  }
  const entry = tickets.get(ticketId);
  if (!entry) return sendError(res, 404, 'TICKET_NOT_FOUND', 'Ticket not found', { ticketId, checkedAt });
  const { record } = entry;
  if (record.status === 'USED') {
    return sendError(res, 409, 'ALREADY_USED', 'Already used', { ticketId, checkedAt, validatedAt: record.validatedAt });
  }
  // The check and update run together before the server handles another request.
  record.status = 'USED';
  record.validatedAt = checkedAt;
  res.json({ ...record, attendeeName: entry.attendeeName, checkedAt, message: 'Admitted (ticket now USED)' });
});

app.use((req, res) => sendError(res, 404, 'ROUTE_NOT_FOUND', 'This API route could not be found.'));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof URIError) return sendError(res, 400, 'INVALID_PATH', 'The request path is invalid.');
  if (error.type === 'entity.parse.failed') return sendError(res, 400, 'INVALID_JSON', 'The request body must be valid JSON.');
  return sendError(res, 500, 'SERVER_ERROR', 'The mock API could not complete the request.');
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  app.listen(4000, 'localhost', error => {
    if (error) {
      console.error(`Mock API could not listen on port 4000 (${error.code ?? 'startup error'}).`);
      process.exitCode = 1;
      return;
    }
    console.log('Mock API listening at http://localhost:4000');
  });
}
