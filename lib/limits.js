// Best-effort usage limits kept in memory. They reset when the server instance
// restarts, so the shared database limiter (next stage) replaces them before launch.
const PER_IP = Number(process.env.SUS_DAILY_PER_PERSON || 40);
const GLOBAL = Number(process.env.SUS_DAILY_TOTAL || 2000);
let day = ''; let total = 0; const byIp = new Map();

export function allow(ip) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; total = 0; byIp.clear(); }
  const n = byIp.get(ip) || 0;
  if (total >= GLOBAL) return { ok: false, reason: 'site' };
  if (n >= PER_IP) return { ok: false, reason: 'person' };
  byIp.set(ip, n + 1); total += 1;
  return { ok: true };
}
