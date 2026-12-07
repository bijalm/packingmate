// Calendar arithmetic uses UTC only to assign day ordinals, never elapsed
// destination-local hours. This avoids 23/25-hour daylight-saving days.
export function calendarDayNumber(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.getTime() / 86400000;
}

export function durationFromDates(startDate, endDate) {
  const start = calendarDayNumber(startDate);
  const end = calendarDayNumber(endDate);
  if (start === null || end === null) return null;
  const days = end - start + 1;
  return days >= 1 && days <= 30 ? days : null;
}

// Format date-only values in the browser locale without converting them to a
// local midnight instant (which can move the calendar day across timezones).
export function formatCalendarDate(value, locale = undefined) {
  const day = calendarDayNumber(value);
  if (day === null) return '';
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
  }).format(new Date(day * 86400000));
}

export function dateAtDestination(timezone, now = new Date()) {
  if (typeof timezone !== 'string' || !timezone || !(now instanceof Date) || !Number.isFinite(now.getTime())) return null;
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(now).map(({ type, value }) => [type, value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  } catch { return null; }
}

export function isResolvedDestination(destination) {
  return Boolean(destination && typeof destination === 'object' && !Array.isArray(destination)
    && ((typeof destination.id === 'string' && destination.id.trim()) || Number.isSafeInteger(destination.id))
    && typeof destination.name === 'string' && destination.name.trim()
    && Number.isFinite(destination.latitude) && Math.abs(destination.latitude) <= 90
    && Number.isFinite(destination.longitude) && Math.abs(destination.longitude) <= 180
    && dateAtDestination(destination.timezone, new Date('2026-01-01T00:00:00Z')));
}
