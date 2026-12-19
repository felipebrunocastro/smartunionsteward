// Attendance rules for the personal attendance log. Wise Foods follows Appendix E of its contract
// (and Articles 18 and 22); other contracts have no point system in the text, so points are typed by hand.

export const WISE_SHIFTS = [
  { id: '1', start: '08:00', len: 8 }, // Art. 9 Sec. 7(b): 8-hour first shift starts 8:00 A.M.
  { id: '2', start: '16:00', len: 8 }, // 7(c): second shift 4:00 P.M.
  { id: '3', start: '00:00', len: 8 }, // 7(d): third shift 12:00 A.M.
  { id: 'day12', start: '06:00', len: 12, custom: true }, // 12-hour "day" shift starts between 6:00 and 8:00 A.M.
  { id: 'night12', start: '18:00', len: 12, custom: true }, // 12-hour "night" shift starts between 6:00 and 8:00 P.M.
];

// kind: 'point' types count, 'green' types never count. base = points before the automatic rules.
export const WISE_TYPES = [
  { id: 'absent', kind: 'point', base: 1, src: 'APP-E.1' },
  { id: 'late', kind: 'point', auto: 'late', src: 'APP-E.2' },
  { id: 'early', kind: 'point', auto: 'early', src: 'APP-E.2' },
  { id: 'otDrafted', kind: 'point', base: 0.5, src: 'APP-E.2' },
  { id: 'otVolunteer', kind: 'point', base: 1, src: 'APP-E.2' },
  { id: 'otVolEmergency', kind: 'point', base: 0.5, src: 'APP-E.2' },
  { id: 'ncns', kind: 'point', base: 1, src: 'A22.S13' },
  { id: 'earlyOk', kind: 'green', src: null },
  { id: 'excused', kind: 'green', src: null },
  { id: 'sentHome', kind: 'green', src: 'A9.S5' },
  { id: 'fmla', kind: 'green', src: 'APP-E.1' },
  { id: 'ada', kind: 'green', src: 'APP-E.1' },
  { id: 'vacation', kind: 'green', src: 'A12' },
  { id: 'bonusDay', kind: 'green', src: 'APP-E.4' },
  { id: 'holiday', kind: 'green', src: 'A13' },
  { id: 'bereavement', kind: 'green', src: 'A14' },
  { id: 'jury', kind: 'green', src: 'A15.S1' },
  { id: 'injury', kind: 'green', src: 'A9.S5' },
  { id: 'loa', kind: 'green', src: 'A18.S1' },
];

export const GENERIC_TYPES = [
  { id: 'absent', kind: 'point', base: 1 }, { id: 'late', kind: 'point', base: 0.5 }, { id: 'early', kind: 'point', base: 0.5 },
  { id: 'ncns', kind: 'point', base: 1 }, { id: 'otRefused', kind: 'point', base: 0.5 },
  { id: 'earlyOk', kind: 'green' }, { id: 'excused', kind: 'green' }, { id: 'sentHome', kind: 'green' }, { id: 'fmla', kind: 'green' },
  { id: 'vacation', kind: 'green' }, { id: 'holiday', kind: 'green' }, { id: 'bereavement', kind: 'green' }, { id: 'jury', kind: 'green' }, { id: 'injury', kind: 'green' },
];

// Consecutive scheduled days without notice that end seniority, by contract.
export const NCNS_LIMIT = { 'wise-foods-berwick': 3, 'pilgrims-lufkin-ufcw-540': 3, 'danone-dallas-ufcw-540': 2, 'daylee-santa-fe-springs-ufcw-324': 3 };

const toMin = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
// Minutes late: arrival after the shift start (handles the midnight third shift).
export function lateMinutes(start, arrival) { const d = (toMin(arrival) - toMin(start) + 1440) % 1440; return d > 720 ? 0 : d; }
// Minutes missed by leaving before the shift ends.
export function earlyMinutes(start, len, left) { const end = (toMin(start) + len * 60) % 1440; const d = (end - toMin(left) + 1440) % 1440; return d > 720 ? 0 : d; }
// Appendix E.2: 1½ hours or less = ¼; over 1½ up to 5½ = ½; over 5½ = 1.
export function partialPoints(min) { if (min <= 0) return 0; return min <= 90 ? 0.25 : min <= 330 ? 0.5 : 1; }

const DAY = 86400000;
const t = (d) => new Date(`${d}T12:00:00Z`).getTime();
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
// Next scheduled day: Monday–Friday schedule, so Friday is followed by Monday.
function nextWorkday(d) { let x = t(d) + DAY; while ([0, 6].includes(new Date(x).getUTCDay())) x += DAY; return iso(x); }

export function minutesFor(item, shift) {
  if (!shift) return Number(item.minutes || 0);
  if (item.type === 'late' && item.time) return lateMinutes(item.start || shift.start, item.time);
  if (item.type === 'early' && item.time) return earlyMinutes(item.start || shift.start, shift.len, item.time);
  return Number(item.minutes || 0);
}

// Works out one calendar year of the Wise policy.
// items: [{ id, date, type, time?, start?, minutes?, documented?, doctor?, override? }]
export function wiseYear(items, { shift, elect2 = null, today = iso(Date.now()) } = {}) {
  const list = [...items].sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
  const kind = (it) => WISE_TYPES.find((x) => x.id === it.type)?.kind || 'point';
  const rows = {}; const extras = []; const notes = [];
  for (const it of list) {
    const ty = WISE_TYPES.find((x) => x.id === it.type);
    let p = 0; let min = 0;
    if (ty?.kind === 'point') {
      if (ty.auto) { min = minutesFor(it, shift); p = partialPoints(min); } else p = ty.base;
    }
    if (it.override != null && it.override !== '') p = Number(it.override);
    rows[it.id] = { points: p, minutes: min, tags: [] };
  }

  // 3-for-1 (or elected 2-for-1) consecutive absence forgiveness, once per calendar year (Appendix E.3).
  const abs = list.filter((i) => i.type === 'absent');
  const runs = []; let cur = [];
  for (const a of abs) {
    if (cur.length && nextWorkday(cur[cur.length - 1].date) === a.date) cur.push(a); else { if (cur.length) runs.push(cur); cur = [a]; }
  }
  if (cur.length) runs.push(cur);
  const use = runs.find((r) => r.length >= 3 || (r.length === 2 && elect2 === r[0].date));
  if (use) {
    const n = use.length >= 3 ? 3 : 2;
    use.slice(0, n).forEach((a, i) => { rows[a.id].points = i === 0 ? 1 : 0; rows[a.id].tags.push(n === 3 ? 'three4one' : 'two4one'); });
  }

  // Chronic tardiness / leaving early: 4 partial occurrences within 2 calendar months = 1 more point.
  let win = [];
  for (const it of list) {
    const r = rows[it.id];
    if (!['late', 'early'].includes(it.type) || it.documented || !(r.points > 0 && r.points < 1)) continue;
    const m = Number(it.date.slice(0, 4)) * 12 + Number(it.date.slice(5, 7));
    win = win.filter((w) => w >= m - 1); win.push(m);
    if (win.length >= 4) { extras.push({ date: it.date, points: 1, why: 'chronic' }); win = []; }
  }

  // Points in date order, then 90-day forgiveness: each 90 consecutive days with no missed hours removes the oldest point.
  const breaks = (it) => !['vacation', 'bonusDay', 'holiday', 'sentHome'].includes(it.type);
  const events = [...list.map((it) => ({ date: it.date, pts: rows[it.id].points, brk: breaks(it) })), ...extras.map((e) => ({ date: e.date, pts: e.points, brk: false }))]
    .sort((a, b) => a.date.localeCompare(b.date));
  const year = list[0]?.date.slice(0, 4) || today.slice(0, 4);
  let balance = 0; let forgiven = 0; let streak = t(`${year}-01-01`);
  const apply = (until) => {
    let blocks = Math.floor((until - streak) / (90 * DAY));
    while (blocks-- > 0) { streak += 90 * DAY; if (balance > 0) { const f = Math.min(1, balance); balance -= f; forgiven += f; } }
  };
  for (const e of events) {
    apply(t(e.date));
    balance += e.pts;
    if (e.brk) streak = t(e.date) + DAY;
  }
  const end = Math.min(t(today), t(`${year}-12-31`) + DAY);
  apply(end);
  const nextForgive = iso(streak + 90 * DAY);

  // Attendance bonus: a paid day for each 3-month period of perfect attendance (estimate by calendar quarter), up to 4.
  let bonus = 0;
  for (let q = 0; q < 4; q++) {
    const from = `${year}-${String(q * 3 + 1).padStart(2, '0')}-01`;
    const toD = new Date(Date.UTC(Number(year), q * 3 + 3, 0)); const to = iso(toD.getTime());
    if (to > today) break;
    if (!list.some((i) => i.date >= from && i.date <= to && breaks(i))) bonus++;
  }

  // Warnings that the contract ties to counts.
  const occ = list.filter((i) => kind(i) === 'point' && rows[i.id].points > 0 && !i.doctor).length;
  if (occ >= 12) notes.push('seniority12');
  let ncnsRun = 0; let last = null;
  for (const i of list.filter((x) => x.type === 'ncns')) { ncnsRun = last && nextWorkday(last) === i.date ? ncnsRun + 1 : 1; last = i.date; if (ncnsRun >= 3) { notes.push('ncns3'); break; } }
  let fRun = 0; last = null;
  for (const i of list.filter((x) => x.type === 'fmla')) { fRun = last && nextWorkday(last) === i.date ? fRun + 1 : 1; last = i.date; if (fRun > 5) { notes.push('fmlaFile'); break; } }
  if (list.filter((x) => x.type === 'fmla').length >= 5) notes.push('fmlaVacation');
  if (use) notes.push(use.length >= 3 ? 'used3' : 'used2');

  const gross = events.reduce((x, e) => x + e.pts, 0);
  const total = Math.max(0, Math.round((gross - forgiven) * 100) / 100);
  return { rows, extras, gross, forgiven, total, bonus, notes, nextForgive, runs2: runs.filter((r) => r.length === 2).map((r) => r[0].date) };
}

export function wisePartialPreview(item, shift) { const min = minutesFor(item, shift); return { minutes: min, points: partialPoints(min) }; }
