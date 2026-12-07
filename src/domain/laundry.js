import { positiveInteger } from './packing.js';

export function validateLaundry(input = { enabled: false }) {
  const errors = {};
  if (!input || typeof input.enabled !== 'boolean') return { errors: { enabled: 'Choose whether laundry is available.' }, value: null };
  const interval = input.enabled ? positiveInteger(input.interval) : null;
  if (input.enabled && !interval) errors.interval = 'Enter a positive whole number of days between washes.';
  return { errors, value: { enabled: input.enabled, interval } };
}

export function applyLaundry(items, durationDays, settings = { enabled: false }) {
  const { errors, value } = validateLaundry(settings);
  if (Object.keys(errors).length || !positiveInteger(durationDays) || durationDays > 30) throw new Error('Invalid laundry or trip duration.');
  const quantity = value.enabled ? Math.min(durationDays, value.interval) : Number(durationDays);
  return items.map(item => ({ ...item, ...(
    item.source === 'generated' && ['shirts', 'socks', 'underwear'].includes(item.recommendationKey) ? { quantity } : {}
  ) }));
}
