// Daily question limits. Counted in the database when it is configured; otherwise
// (or if the database is unreachable) a best-effort in-memory count is used.
import { hasDb, rpc, visitorKey } from './db.js';

const PER_PERSON = Number(process.env.SUS_DAILY_PER_PERSON || 40);
const TOTAL = Number(process.env.SUS_DAILY_TOTAL || 2000);
let day = ''; let total = 0; const byIp = new Map();

function memory(ip, perPerson) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; total = 0; byIp.clear(); }
  const n = byIp.get(ip) || 0;
  if (total >= TOTAL) return { ok: false, reason: 'site' };
  if (n >= perPerson) return { ok: false, reason: 'person' };
  byIp.set(ip, n + 1); total += 1;
  return { ok: true };
}

export async function allow(ip, { bucket = '', perPerson = PER_PERSON } = {}) {
  if (hasDb()) {
    try {
      const r = await rpc('sus_hit', { p_who: `${bucket}${visitorKey(ip)}`, p_person: perPerson, p_total: TOTAL }, 2500);
      return r === 'ok' ? { ok: true, store: 'db' } : { ok: false, reason: r };
    } catch (e) { console.error('limit db failed', e?.message); }
  }
  return { ...memory(`${bucket}${ip}`, perPerson), store: 'memory' };
}
export const clientIp = (req) => (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
