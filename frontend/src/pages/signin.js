import { authMode, roles, signIn } from '../auth/auth.js';
import { demoUsers } from '../auth/demoUsers.js';
import { showToast } from '../components/toast.js';

const personas = {
  attendee: ['confirmation_number', 'Consumer', 'Browse events, make reservations, and view your tickets.'],
  organiser: ['storefront', 'Admin', 'Create events and manage ticket allocations.'],
  venue_staff: ['qr_code_scanner', 'Venue', 'Validate digital tickets at the venue entrance.'],
};

function demoCards() {
  return `
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      ${Object.entries(roles).map(([role, label]) => {
        const [icon, badge, description] = personas[role];
        return `
          <div class="flex flex-col justify-between bg-surface-container-low rounded-xl p-6 hover:shadow-md transition-all duration-200">
            <div>
              <div class="flex items-center justify-between mb-4">
                <span class="w-10 h-10 rounded-lg bg-surface-container-lowest flex items-center justify-center text-primary shadow-sm">
                  <span class="material-symbols-outlined text-xl" aria-hidden="true">${icon}</span>
                </span>
                <span class="px-2.5 py-0.5 rounded-full bg-surface-container text-secondary font-label-md text-label-md">${badge}</span>
              </div>
              <h2 class="font-headline-sm text-headline-sm text-on-surface mb-0.5">${label}</h2>
              <p class="font-label-lg text-label-lg text-primary mb-3">${demoUsers[role].name}</p>
              <p class="font-body-sm text-body-sm text-secondary leading-relaxed mb-6">${description}</p>
            </div>
            <button data-role="${role}" type="button" class="w-full h-11 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container hover:text-primary font-label-lg text-label-lg shadow-sm transition-colors duration-150 flex items-center justify-center gap-2">
              <span>Continue as ${label}</span><span class="material-symbols-outlined text-base" aria-hidden="true">arrow_forward</span>
            </button>
          </div>`;
      }).join('')}
    </div>
    <div class="mt-8 pt-6 flex items-center justify-center gap-2 text-center text-secondary">
      <span class="material-symbols-outlined text-base text-outline" aria-hidden="true">info</span>
      <span class="font-body-sm text-body-sm">Synthetic demo accounts for the university pilot.</span>
    </div>`;
}

function cognitoCard(isMock) {
  return `
  <div class="flex flex-col items-center text-center max-w-lg mx-auto">
    <div class="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-primary mb-4 shadow-sm">
      <span class="material-symbols-outlined text-2xl" aria-hidden="true">verified_user</span>
    </div>
    <h2 class="font-headline-md text-headline-md text-on-surface mb-2">Sign in with Amazon Cognito</h2>
    <p id="cognito-availability" class="font-body-md text-body-md text-secondary mb-6">${isMock ? 'Available when VITE_AUTH_MODE=cognito' : 'Use your EventSphere account to continue.'}</p>
    <button type="button" aria-describedby="cognito-availability" ${isMock ? 'disabled' : ''} class="w-full sm:w-auto sm:min-w-[280px] h-12 px-6 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg flex items-center justify-center gap-3 shadow-md enabled:hover:bg-primary disabled:opacity-50 transition-all duration-200">
      <span class="material-symbols-outlined text-xl" aria-hidden="true">lock_open</span><span>Sign in with Cognito</span>
    </button>
  </div>`;
}

export function signinPage(content, authError) {
  const isMock = authMode === 'mock';
  content.innerHTML = `
    <header class="text-center max-w-3xl mb-12 flex flex-col items-center">
      <h1 class="font-headline-xl text-headline-xl tracking-tight text-on-surface mb-3">EventSphere Ticketing Pilot</h1>
      <p class="font-body-lg text-body-lg text-secondary">${isMock ? 'Select a demo role' : 'Sign in with Amazon Cognito (OIDC)'}</p>
    </header>
    <div class="w-full max-w-4xl bg-surface-container-lowest rounded-xl shadow-xl p-8 sm:p-12 mb-10 relative overflow-hidden">
      <div class="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary via-surface-tint to-primary-container"></div>
      ${cognitoCard(isMock)}
      ${isMock ? `<div class="relative my-10 flex items-center justify-center">
        <div class="w-full h-px bg-surface-container-high"></div>
        <span class="absolute px-4 bg-surface-container-lowest font-label-md text-label-md text-secondary uppercase tracking-wider">or select a demo role</span>
      </div>${demoCards()}` : ''}
      <p data-error class="mt-space-md text-center text-error" role="alert" hidden></p>
    </div>`;

  if (authError) {
    const message = content.querySelector('[data-error]');
    message.textContent = authError;
    message.hidden = false;
  }
  for (const button of content.querySelectorAll('button:enabled')) {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await signIn(button.dataset.role);
      } catch {
        showToast('Sign-in could not be completed. Try again.');
      } finally {
        button.disabled = false;
      }
    });
  }
}

