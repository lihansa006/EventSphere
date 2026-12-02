import { describe, expect, it } from 'vitest';
import { parseCognitoRoles } from '../../frontend/src/auth/auth.js';

function tokenWith(claims) {
  return `eyJhbGciOiJub25lIn0.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.`;
}

describe('Cognito role parsing', () => {
  it('keeps only supported roles from the cognito:groups claim', () => {
    expect(parseCognitoRoles(tokenWith({ 'cognito:groups': ['attendee', 'other', 'organiser', 'venue_staff', 'attendee', ['attendee'], 'constructor'] })))
      .toEqual(['attendee', 'organiser', 'venue_staff']);
  });

  it.each([undefined, '', 'broken.token.', tokenWith({ groups: ['attendee'] }), tokenWith({ 'cognito:groups': 'attendee' })])('returns no roles for %s', token => {
    expect(parseCognitoRoles(token)).toEqual([]);
  });
});
