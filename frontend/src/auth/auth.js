import { demoToken, demoUsers } from './demoUsers.js';

const env = import.meta.env;
export const authMode = env.VITE_AUTH_MODE ?? 'mock';
const sessionKey = 'eventsphere.mockToken';

export const roles = {
  attendee: 'Attendee',
  organiser: 'Organiser',
  venue_staff: 'Venue Staff',
};

let session;
let manager;

function jwtClaims(token) {
  try {
    const encoded = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return {};
  }
}

export function parseCognitoRoles(idToken) {
  const groups = jwtClaims(idToken)?.['cognito:groups'];
  return Array.isArray(groups) ? [...new Set(groups.filter(role => typeof role === 'string' && Object.hasOwn(roles, role)))] : [];
}

function mockSession(token) {
  if (!token) return undefined;
  const role = Object.keys(demoUsers).find(group => token === demoToken(group));
  if (!role) return undefined;
  return { token, name: demoUsers[role].name, groups: [role] };
}

export async function initAuth() {
  if (authMode === 'mock') {
    session = mockSession(sessionStorage.getItem(sessionKey));
    return;
  }

  if (authMode !== 'cognito') throw new Error('Set VITE_AUTH_MODE to mock or cognito.');

  const authority = env.VITE_COGNITO_AUTHORITY;
  const clientId = env.VITE_COGNITO_CLIENT_ID;
  const redirectUri = env.VITE_COGNITO_REDIRECT_URI;
  if (!authority || !clientId || !redirectUri) throw new Error('Cognito configuration is incomplete.');

  const { UserManager, WebStorageStateStore } = await import('oidc-client-ts');
  manager = new UserManager({
    authority,
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    disablePKCE: false,
    scope: 'openid profile',
    automaticSilentRenew: false,
    loadUserInfo: false,
    userStore: new WebStorageStateStore({ store: sessionStorage }),
    stateStore: new WebStorageStateStore({ store: sessionStorage }),
  });

  const url = new URL(window.location.href);
  const isCallback = url.searchParams.has('state') &&
    (url.searchParams.has('code') || url.searchParams.has('error'));
  let user;
  if (isCallback) {
    try {
      user = await manager.signinRedirectCallback();
    } finally {
      for (const key of ['code', 'state', 'error', 'error_description', 'iss']) url.searchParams.delete(key);
      history.replaceState(null, '', url);
    }
  } else {
    user = await manager.getUser();
  }

  if (!user || user.expired) return;
  session = {
    token: user.access_token,
    name: user.profile.name || user.profile.preferred_username || user.profile['cognito:username'] || 'Signed-in user',
    groups: parseCognitoRoles(user.id_token),
    expiresAt: user.expires_at,
  };
}

export function currentUser() {
  if (session?.expiresAt && session.expiresAt * 1000 <= Date.now()) return undefined;
  return session;
}

export async function signIn(role) {
  if (authMode === 'mock') {
    session = mockSession(demoToken(role));
    sessionStorage.setItem(sessionKey, session.token);
    location.hash = '/events';
    return;
  }
  if (!manager) throw new Error('Cognito sign-in is unavailable.');
  await manager.signinRedirect();
}

export async function signOut() {
  session = undefined;
  if (authMode === 'mock') {
    sessionStorage.removeItem(sessionKey);
  } else if (manager) {
    await manager.removeUser();
    const authorizeUrl = await manager.metadataService.getAuthorizationEndpoint().catch(() => undefined);
    if (authorizeUrl) {
      const logoutUrl = new URL('/logout', authorizeUrl);
      logoutUrl.search = new URLSearchParams({
        client_id: env.VITE_COGNITO_CLIENT_ID,
        logout_uri: env.VITE_COGNITO_REDIRECT_URI,
      }).toString();
      location.assign(logoutUrl);
      return;
    }
  }
  location.hash = '/signin';
}
