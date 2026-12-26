const fmt = (options) => new Intl.DateTimeFormat('en-GB', options);
const day = fmt({ weekday: 'short', day: 'numeric', month: 'short' });
const long = fmt({ day: 'numeric', month: 'long', year: 'numeric' });
const time = fmt({ hour: '2-digit', minute: '2-digit' });

// Date-only strings (YYYY-MM-DD) are read as local noon so they never shift a day.
const toDate = (v) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T12:00:00` : v);

export const formatDay = (v) => day.format(toDate(v));
export const formatDate = (v) => (v ? long.format(toDate(v)) : '');
export const formatTime = (v) => time.format(toDate(v));
export const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

/** ISO timestamp -> value for <input type="datetime-local"> in the viewer's timezone. */
export function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function todayInput() {
  return toLocalInput(new Date().toISOString()).slice(0, 10);
}

export const POSITIONS = { GK: 'Goalkeeper', DF: 'Defender', MF: 'Midfielder', FW: 'Forward' };
export const NEWS_CATEGORIES = { announcement: 'Announcement', match_report: 'Match report', update: 'Update' };
export const TRANSFER_TYPES = { permanent: 'Permanent', loan: 'Loan', free: 'Free transfer', release: 'Released' };
export const STATUSES = {
  scheduled: 'Scheduled',
  live: 'Live',
  completed: 'Full time',
  postponed: 'Postponed',
  cancelled: 'Cancelled',
};
