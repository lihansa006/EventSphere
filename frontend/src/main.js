import './styles/main.css';
import { currentUser, initAuth, signOut } from './auth/auth.js';
import { resetApiStatus } from './api/client.js';
import { mountApiStatusStrip } from './components/apiStatusStrip.js';
import { renderFooter } from './components/footer.js';
import { renderNavbar } from './components/navbar.js';
import { showToast } from './components/toast.js';
import { eventsPage } from './pages/events.js';
import { organiserPage } from './pages/organiser.js';
import { reservationsPage } from './pages/reservations.js';
import { reservePage } from './pages/reserve.js';
import { signinPage } from './pages/signin.js';
import { ticketsPage } from './pages/tickets.js';
import { validatorPage } from './pages/validator.js';
import { startRouter } from './router.js';

const app = document.querySelector('#app');
const navbar = document.querySelector('#navbar');
let authError;
let unmountStrip;
let leavePage;
let validationSession;
let recentValidations = [];
const requiredRole = { organiser: 'organiser', validator: 'venue_staff' };

async function handleSignOut() {
  recentValidations = [];
  resetApiStatus();
  try {
    await signOut();
  } catch {
    location.hash = '/signin';
    showToast('Could not complete sign-out.');
  }
}

function renderRoute(page, id) {
  const user = currentUser();
  if (validationSession !== user) {
    validationSession = user;
    recentValidations = [];
  }
  if (!user && page !== 'signin') {
    history.replaceState(null, '', '#/signin');
    page = 'signin';
  }
  leavePage?.();
  leavePage = undefined;
  unmountStrip?.();
  renderNavbar(navbar, user, page, handleSignOut);
  const layout = document.createElement('div');
  layout.className = 'w-full max-w-[1440px] mx-auto px-margin-sm md:px-margin lg:px-margin-lg py-space-xl flex flex-col gap-space-xl';
  const content = document.createElement('div');
  content.className = 'flex flex-col gap-space-xl';
  const role = requiredRole[page];
  const blocked = role && !user?.groups.includes(role);
  app.classList.toggle('overflow-x-clip', page === 'organiser' && !blocked);
  if (page === 'organiser') {
    layout.classList.add('relative', 'overflow-clip', 'min-w-0');
    layout.innerHTML = `
      <div aria-hidden="true" class="absolute -top-32 -left-20 w-96 h-96 rounded-full bg-primary-fixed-dim/20 blur-3xl pointer-events-none"></div>
      <div aria-hidden="true" class="absolute top-1/2 -right-32 w-80 h-80 rounded-full bg-secondary-fixed/30 blur-3xl pointer-events-none"></div>`;
    content.classList.add('relative', 'min-w-0');
  }
  if (page === 'reserve') layout.classList.replace('py-space-xl', 'pt-space-lg');
  if (page === 'signin') {
    navbar.replaceChildren();
    app.classList.remove('pt-16');
    layout.className = 'w-full max-w-6xl mx-auto px-6 py-12 lg:py-16 flex flex-col items-center';
    content.className = 'w-full flex flex-col items-center';
  } else {
    app.classList.add('pt-16');
  }
  const strip = document.createElement('div');
  layout.append(content, strip);
  app.replaceChildren(layout);
  unmountStrip = blocked ? undefined : mountApiStatusStrip(strip);
  window.scrollTo(0, 0);

  if (blocked) {
    content.innerHTML = `<h1 role="alert" class="p-space-md rounded-xl bg-error-container text-on-error-container font-headline-md text-headline-md">403 – You don't have access to this page</h1>`;
    return;
  }
  if (page === 'events') eventsPage(content);
  else if (page === 'signin') signinPage(content, authError);
  else if (page === 'reserve') leavePage = reservePage(content, id);
  else if (page === 'reservations') leavePage = reservationsPage(content, id, () => {
    unmountStrip?.();
    unmountStrip = undefined;
    strip.remove();
  });
  else if (page === 'tickets') ticketsPage(content);
  else if (page === 'organiser') organiserPage(content, id);
  else if (page === 'validator') validatorPage(content, user, recentValidations);
}

async function start() {
  renderFooter(document.querySelector('#footer'));
  try {
    await initAuth();
  } catch {
    authError = 'Sign-in is unavailable. Check the authentication configuration and try again.';
  }
  startRouter(renderRoute);
}

void start();
