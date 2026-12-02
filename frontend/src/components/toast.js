export function showToast(message) {
  const toast = document.createElement('p');
  toast.setAttribute('role', 'alert');
  toast.className = 'fixed bottom-space-lg right-space-lg z-50 rounded-lg bg-error-container text-on-error-container px-space-md py-space-sm shadow-md';
  document.body.append(toast);
  toast.textContent = message;
  setTimeout(() => toast.remove(), 6000);
}
