// These fixed identities and unsigned tokens are for the local mock API only.
export const demoUsers = {
  attendee: { name: 'Sarah Jenkins', sub: 'demo-attendee' },
  organiser: { name: 'David Vance', sub: 'demo-organiser' },
  venue_staff: { name: 'Alex Miller', sub: 'demo-venue-staff' },
};

function encode(value) {
  return btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function demoToken(role) {
  const { sub, name } = demoUsers[role];
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub, name, 'cognito:groups': [role] })}.`;
}
