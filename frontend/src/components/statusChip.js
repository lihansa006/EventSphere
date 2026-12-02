const tones = {
  available: { badge: 'bg-emerald-50 text-emerald-900', dot: 'bg-emerald-600', value: 'text-emerald-800' },
  low: { badge: 'bg-amber-50 text-amber-900', dot: 'bg-amber-600 motion-safe:animate-ping', value: 'text-amber-800' },
  critical: { badge: 'bg-error-container text-on-error-container', dot: 'bg-error motion-safe:animate-ping', value: 'text-error' },
  soldOut: { badge: 'bg-error-container text-on-error-container', dot: 'bg-error', value: 'text-on-error-container' },
};

export function availabilityTone(remaining, capacity) {
  if (remaining === 0) return tones.soldOut;
  const share = remaining / capacity;
  if (share < 0.075) return tones.critical;
  if (share < 0.1) return tones.low;
  return tones.available;
}

export function statusChip(label, tone) {
  const badge = document.createElement('span');
  badge.className = `inline-flex items-center gap-1.5 px-space-sm py-space-xs rounded-full font-label-md text-label-md font-bold shadow-sm ${tone.badge}`;
  const dot = document.createElement('span');
  dot.className = `w-1.5 h-1.5 rounded-full ${tone.dot}`;
  dot.setAttribute('aria-hidden', 'true');
  badge.append(dot, label);
  return badge;
}
