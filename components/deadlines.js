// Grievance deadline arithmetic, shared by the Tools tab and the tests.
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// The nine paid holidays of the contract for a year, on the day they are observed
// (Saturday moves to Friday, Sunday to Monday, Article 13 Section 3).
function holidays(year) {
  const nth = (m, wd, n) => { const d = new Date(year, m, 1); let c = 0; while (true) { if (d.getDay() === wd && ++c === n) return new Date(d); d.setDate(d.getDate() + 1); } };
  const last = (m, wd) => { const d = new Date(year, m + 1, 0); while (d.getDay() !== wd) d.setDate(d.getDate() - 1); return d; };
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - dd - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const easter = new Date(year, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
  const goodFriday = new Date(easter); goodFriday.setDate(easter.getDate() - 2);
  const thanks = nth(10, 4, 4); const after = new Date(thanks); after.setDate(thanks.getDate() + 1);
  const list = [new Date(year, 0, 1), goodFriday, last(4, 1), new Date(year, 6, 4), nth(8, 1, 1), thanks, after, new Date(year, 11, 24), new Date(year, 11, 25)];
  return list.map((d) => { const o = new Date(d); if (o.getDay() === 6) o.setDate(o.getDate() - 1); if (o.getDay() === 0) o.setDate(o.getDate() + 1); return iso(o); });
}
export function grievanceDeadline(dateStr, workDays) {
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const off = new Set([...holidays(d.getFullYear()), ...holidays(d.getFullYear() + 1)]);
  const isWork = (x) => x.getDay() !== 0 && x.getDay() !== 6 && !off.has(iso(x));
  let count = 0; const cur = new Date(d);
  for (let guard = 0; guard < 40; guard++) {
    if (isWork(cur) && ++count === workDays) return new Date(cur);
    cur.setDate(cur.getDate() + 1);
  }
  return null;
}

// For contracts that give the limit in plain "days": calendar days, with the day it happened as day one.
export function calendarDeadline(dateStr, days) {
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + days - 1);
  return d;
}

// "weekdays-after": Monday to Friday only, starting the day after the event (no holiday list).
export function weekdaysAfterDeadline(dateStr, days) {
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  let count = 0;
  for (let guard = 0; guard < 60; guard++) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6 && ++count === days) return new Date(d);
  }
  return null;
}

// "calendar-after": calendar days, starting the day after the event.
export function calendarAfterDeadline(dateStr, days) {
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + days);
  return d;
}

export function deadlineFor(g, when) {
  if (!g || !when) return null;
  if (g.mode === 'calendar') return calendarDeadline(when, g.days);
  if (g.mode === 'calendar-after') return calendarAfterDeadline(when, g.days);
  if (g.mode === 'weekdays-after') return weekdaysAfterDeadline(when, g.days);
  return grievanceDeadline(when, g.workDays);
}

