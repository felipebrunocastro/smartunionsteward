// Supabase access for the server. Every call goes through a database function,
// so the key used here can only do what those functions allow.
import { createHash } from 'node:crypto';

const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_ANON_KEY;
export const hasDb = () => Boolean(URL_ && KEY);
const headers = () => ({ apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' });

export async function rpc(fn, args, timeoutMs = 4000) {
  const res = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: headers(), body: JSON.stringify(args), signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`db ${fn} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// One-time upload address for a PDF in the private bucket. The browser sends the file
// straight to storage; nothing can be read back through the API.
export async function signedUpload(path) {
  const res = await fetch(`${URL_}/storage/v1/object/upload/sign/contract-requests/${path}`, { method: 'POST', headers: headers(), body: '{}', signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`upload sign ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  return `${URL_}/storage/v1${j.url}`;
}

// Visitors are counted by a hash that changes every day, never by their address.
export function visitorKey(ip) {
  const day = new Date().toISOString().slice(0, 10);
  return createHash('sha256').update(`${ip}|${day}|${URL_ || 'local'}`).digest('hex').slice(0, 32);
}
export const sha256 = (s) => createHash('sha256').update(s).digest('hex');
