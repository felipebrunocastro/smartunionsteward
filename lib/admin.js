// Administrator sign-in. The password lives only in the ADMIN_PASSWORD environment
// variable; the browser gets a signed cookie and the database gets a derived hash.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { sha256 } from './db.js';

const pw = () => process.env.ADMIN_PASSWORD || '';
export const adminEnabled = () => pw().length >= 10;
const token = () => createHmac('sha256', pw()).update('sus-admin-v1').digest('hex');
export const dbKey = () => sha256(`sus-db:${pw()}`);

export function passwordOk(input) {
  const a = Buffer.from(String(input || '')); const b = Buffer.from(pw());
  return adminEnabled() && a.length === b.length && timingSafeEqual(a, b);
}
export function cookieOk(req) {
  if (!adminEnabled()) return false;
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)sus_admin=([a-f0-9]{64})/);
  if (!m) return false;
  const a = Buffer.from(m[1]); const b = Buffer.from(token());
  return a.length === b.length && timingSafeEqual(a, b);
}
export const cookieHeader = () => `sus_admin=${token()}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`;
