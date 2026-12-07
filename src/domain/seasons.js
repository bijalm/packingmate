import { calendarDayNumber, durationFromDates } from './dates.js';

export const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter'];

export function seasonFor(startDate, latitude) {
  if (calendarDayNumber(startDate) === null || !Number.isFinite(latitude) || Math.abs(latitude) > 90) return null;
  const month = Number(startDate.slice(5, 7));
  const north = month <= 2 || month === 12 ? 'Winter' : month <= 5 ? 'Spring' : month <= 8 ? 'Summer' : 'Fall';
  if (latitude >= 0) return north;
  return { Winter: 'Summer', Spring: 'Fall', Summer: 'Winter', Fall: 'Spring' }[north];
}

// Representation contract only; no scheduler, cloud mutation or date deletion
// is implemented until the trusted database/lifecycle milestones.
export function tripLifecycle({ startDate = null, endDate = null, season = null }) {
  if (startDate !== null || endDate !== null) return durationFromDates(startDate, endDate) && season === null ? 'dated' : 'invalid';
  return season === null ? 'legacy' : SEASONS.includes(season) ? 'season-only' : 'invalid';
}
