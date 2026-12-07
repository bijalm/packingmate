import { unicodeLower } from './unicode.js';

export const CATEGORIES = ['Clothing', 'Footwear', 'Toiletries', 'Documents', 'Accessories'];
export const TRIP_TYPES = ['Beach', 'City', 'Hiking', 'Business'];
export const WEATHER = ['Hot', 'Mild', 'Cold'];
export const normalizeName = name => unicodeLower(name.trim());

export function positiveInteger(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const text = String(value).trim();
  if (!text) return null;
  const number = Number(text);
  if (!Number.isSafeInteger(number) || number <= 0) return null;
  // Check decimal precision before accepting a rounded Number. For example,
  // Number('1.0000000000000001') is 1, but the original value is fractional.
  const decimal = text.match(/^[+-]?(\d+(?:\.\d*)?|\.\d+)(?:e([+-]?\d+))?$/i);
  if (decimal) {
    const fractionLength = (decimal[1].split('.')[1] || '').length;
    const fractionalDigits = fractionLength - Number(decimal[2] || 0);
    const digits = decimal[1].replace('.', '');
    if (fractionalDigits > 0 && /[1-9]/.test(digits.slice(-fractionalDigits))) return null;
  }
  return number;
}

export function validateTrip(input, { optionalTripType = false } = {}) {
  const durationDays = positiveInteger(input.durationDays);
  const errors = {};
  if (!durationDays || durationDays > 30) errors.durationDays = 'Enter a whole number from 1 to 30.';
  const omitted = input.tripType == null || input.tripType === '';
  if (!(optionalTripType && omitted) && !TRIP_TYPES.includes(input.tripType)) errors.tripType = 'Choose a trip type.';
  if (!WEATHER.includes(input.weather)) errors.weather = 'Choose the expected weather.';
  return { errors, value: { durationDays, tripType: optionalTripType && omitted ? null : input.tripType, weather: input.weather } };
}

const tripItems = {
  Beach: [['swimsuit', 'Swimsuit', 'Clothing']],
  City: [['walking-shoes', 'Comfortable walking shoes', 'Footwear']],
  Hiking: [['hiking-shoes', 'Hiking shoes', 'Footwear'], ['water-bottle', 'Reusable water bottle', 'Accessories']],
  Business: [['formal-outfit', 'Formal outfit', 'Clothing']],
};
const weatherItems = {
  Hot: [['sunscreen', 'Sunscreen', 'Toiletries']],
  Mild: [['light-jacket', 'Light jacket', 'Clothing']],
  Cold: [['warm-coat', 'Warm coat', 'Clothing'], ['gloves', 'Gloves (pair)', 'Clothing']],
};

export function generateItems(input, options) {
  const { errors, value: trip } = validateTrip(input, options);
  if (Object.keys(errors).length) throw new Error('Invalid trip inputs.');
  const rows = [
    ['shirts', trip.weather === 'Hot' ? 'Lightweight shirts' : 'Shirts', 'Clothing', trip.durationDays],
    ['socks', 'Socks (pairs)', 'Clothing', trip.durationDays],
    ['underwear', 'Underwear (sets)', 'Clothing', trip.durationDays],
    ['toothbrush', 'Toothbrush', 'Toiletries'],
    ['toothpaste', 'Toothpaste', 'Toiletries'],
    ['travel-documents', 'Travel documents', 'Documents'],
    ['phone-charger', 'Phone charger', 'Accessories'],
    ...(tripItems[trip.tripType] || []), ...weatherItems[trip.weather],
  ];
  return materializeRecommendations(rows);
}

// This rule-level seam lets collision tests exercise a real overlap without
// inventing a new product recommendation. First matching name wins, no sums.
export function materializeRecommendations(rows) {
  const names = new Set();
  return rows.filter(([, name]) => {
    const key = normalizeName(name);
    if (names.has(key)) return false;
    names.add(key);
    return true;
  }).map(([key, name, category, quantity = 1]) => ({
    id: `generated-${key}`, name: name.trim(), category, quantity, isPacked: false,
    source: 'generated', recommendationKey: key,
  }));
}

export function validateCustom(input, items) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const quantity = positiveInteger(input.quantity);
  const errors = {};
  if (!name) errors.name = 'Enter an item name.';
  else if (items.some(item => normalizeName(item.name) === normalizeName(name))) errors.name = 'This item is already on your list.';
  if (!CATEGORIES.includes(input.category)) errors.category = 'Choose a category.';
  if (!quantity) errors.quantity = 'Enter a positive whole-number quantity.';
  return { errors, value: { name, category: input.category, quantity } };
}

export function progress(items) {
  return items.length ? Math.round(items.filter(item => item.isPacked).length / items.length * 100) : 0;
}

export function emptyState() {
  return { schemaVersion: 1, formInputs: { durationDays: null, tripType: null, weather: null }, generatedFor: null, items: [] };
}

export function replaceChecklist(state, inputs) {
  const { errors, value } = validateTrip(inputs);
  if (Object.keys(errors).length) throw new Error('Invalid trip inputs.');
  return { ...state, formInputs: { ...value }, generatedFor: { ...value }, items: generateItems(value) };
}

// Persist valid field changes only. Invalid drafts remain in the form, not storage.
export function updateFormInputs(state, draft) {
  const { value, errors } = validateTrip(draft);
  const formInputs = { ...state.formInputs };
  for (const field of ['durationDays', 'tripType', 'weather']) {
    if (!errors[field]) formInputs[field] = value[field];
  }
  return { ...state, formInputs };
}
