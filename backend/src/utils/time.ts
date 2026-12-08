// CHANGE THIS if your company is in another timezone (IANA name)
export const APP_TIMEZONE = 'Asia/Kolkata';

// Check-in after this time is marked "late"
export const LATE_AFTER = { hour: 9, minute: 30 };

/** Returns today's date as YYYY-MM-DD in the company timezone */
export function todayString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE }).format(date);
}

/** True if the given moment is later than LATE_AFTER in the company timezone */
export function isLate(date: Date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: APP_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const hour = Number(parts.find((p) => p.type === 'hour')?.value);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value);

  return hour > LATE_AFTER.hour || (hour === LATE_AFTER.hour && minute > LATE_AFTER.minute);
}