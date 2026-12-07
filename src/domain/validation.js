import { TRIP_TYPES, positiveInteger } from './packing.js';
import { calendarDayNumber, durationFromDates, dateAtDestination, isResolvedDestination } from './dates.js';

export const validTitle = value => typeof value === 'string' && [...value.trim()].length >= 1 && [...value.trim()].length <= 100;

function sameDestination(first, second) {
  if (!first || !second) return first == null && second == null;
  return ['id', 'latitude', 'longitude', 'timezone'].every(key => first[key] === second[key]);
}

// previous is the trusted persisted context for an edit, never a client proof
// of permission. The future RPC boundary must independently enforce ownership.
export function validateTripDetails(input, { operation = 'create', previous = null, now = new Date() } = {}) {
  const errors = {};
  const tripType = input.tripType == null || input.tripType === '' ? null : input.tripType;
  if (tripType !== null && !TRIP_TYPES.includes(tripType)) errors.tripType = 'Choose one supported trip type or leave it blank.';
  const unchangedContext = previous && operation === 'edit'
    && (input.startDate ?? null) === (previous.startDate ?? null)
    && (input.endDate ?? null) === (previous.endDate ?? null)
    && sameDestination(input.destination, previous.destination);
  let durationDays;
  if (unchangedContext) {
    durationDays = positiveInteger(previous.durationDays);
    if (!durationDays || durationDays > 30) errors.durationDays = 'The saved duration must be from 1 to 30 days.';
  } else {
    if (!isResolvedDestination(input.destination)) errors.destination = 'Choose a city from search results.';
    if (calendarDayNumber(input.startDate) === null) errors.startDate = 'Choose a valid start date.';
    if (calendarDayNumber(input.endDate) === null) errors.endDate = 'Choose a valid end date.';
    durationDays = durationFromDates(input.startDate, input.endDate);
    if (!errors.startDate && !errors.endDate && durationDays === null) errors.endDate = 'Choose an end date on or after the start, within 30 days.';
    if (!errors.startDate && !errors.destination) {
      const today = dateAtDestination(input.destination.timezone, now);
      if (!today) errors.startDate = 'The destination date could not be determined.';
      else if (calendarDayNumber(input.startDate) < calendarDayNumber(today)) errors.startDate = 'Choose today or a future date at your destination.';
    }
  }
  return { errors, value: {
    destination: input.destination ?? null,
    startDate: input.startDate ?? null, endDate: input.endDate ?? null,
    durationDays, tripType,
  } };
}
