import { adminEnabled, passwordOk, cookieHeader } from '../../../../lib/admin.js';
import { allow, clientIp } from '../../../../lib/limits.js';

export async function POST(req) {
  if (!adminEnabled()) return Response.json({ error: 'not_configured' }, { status: 503 });
  const gate = await allow(clientIp(req), { bucket: 'login:', perPerson: 10 });
  if (!gate.ok) return Response.json({ error: 'limit' }, { status: 429 });
  let b; try { b = await req.json(); } catch { b = {}; }
  if (!passwordOk(b?.password)) return Response.json({ error: 'denied' }, { status: 401 });
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': cookieHeader() } });
}
