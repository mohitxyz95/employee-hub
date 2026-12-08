const APP_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Today as YYYY-MM-DD in the company timezone (same rule as the backend) */
export const todayString = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE }).format(new Date());

export const formatTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-';

export const formatDate = (date: string) =>
  new Date(date).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

/** "8h 05m", or "-" when either time is missing */
export const workedDuration = (checkIn?: string | null, checkOut?: string | null) => {
  if (!checkIn || !checkOut) return '-';
  const minutes = Math.max(0, Math.round((+new Date(checkOut) - +new Date(checkIn)) / 60000));
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
};

/** "2026-12" -> { from: "2026-12-01", to: "2026-12-31" } */
export const monthRange = (month: string) => {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return { from: `${month}-01`, to: `${month}-${String(lastDay).padStart(2, '0')}` };
};

// <input type="datetime-local"> works with "YYYY-MM-DDTHH:mm" in local time
export const toInputValue = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const fromInputValue = (value: string) => (value ? new Date(value).toISOString() : null);