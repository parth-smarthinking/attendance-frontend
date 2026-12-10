/** Date and time helpers. Dates are 'YYYY-MM-DD' strings in the phone's local time. */

const pad = (n: number) => String(n).padStart(2, '0');

export const toYmd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromYmd = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const todayYmd = () => toYmd(new Date());
export const addDays = (s: string, n: number) => {
  const d = fromYmd(s);
  d.setDate(d.getDate() + n);
  return toYmd(d);
};
export const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** 12 Dec */
export const fmtDate = (s: string) => {
  const d = fromYmd(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
/** Thursday, 12 December */
export const fmtLongDate = (s: string) => {
  const d = fromYmd(s);
  return `${WEEKDAYS_LONG[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]}`;
};
export const fmtWeekday = (s: string) => WEEKDAYS[fromYmd(s).getDay()];
/** December 2026 */
export const fmtMonth = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS_LONG[m - 1]} ${y}`;
};

/** '09:30' -> '9:30 AM' */
export const fmtHm = (hm: string | null | undefined) => {
  if (!hm) return '–';
  const [h, m] = hm.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
};
/** ISO time -> '9:30 AM' */
export const fmtTime = (iso: string | null | undefined) => {
  if (!iso) return '–';
  const d = new Date(iso);
  return fmtHm(`${d.getHours()}:${d.getMinutes()}`);
};
/** 545 -> '9h 05m' */
export const fmtMinutes = (min: number | null | undefined) => {
  if (!min) return '–';
  const h = Math.floor(min / 60);
  return h ? `${h}h ${pad(min % 60)}m` : `${min}m`;
};
/** '3 min ago', '2 h ago', '12 Dec' */
export const fmtAgo = (iso: string, now = Date.now()) => {
  const min = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  if (min < 24 * 60) return `${Math.round(min / 60)} h ago`;
  return fmtDate(toYmd(new Date(iso)));
};

export const greeting = (d = new Date()) => (d.getHours() < 12 ? 'Good morning' : d.getHours() < 17 ? 'Good afternoon' : 'Good evening');
