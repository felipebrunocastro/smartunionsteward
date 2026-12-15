import { randomBytes } from 'node:crypto';
import { allow, clientIp } from '../../../lib/limits.js';
import { hasDb, rpc, signedUpload } from '../../../lib/db.js';

export async function POST(req) {
  let b;
  try { b = await req.json(); } catch { return Response.json({ error: 'bad_request' }, { status: 400 }); }
  if (b?.website) return Response.json({ ok: true }); // filled only by bots
  const clean = (v, n) => String(v || '').trim().slice(0, n);
  const kind = ['add', 'remove', 'other'].includes(b?.kind) ? b.kind : 'other';
  const message = clean(b?.message, 2000); const employer = clean(b?.employer, 160);
  if (!message && !employer) return Response.json({ error: 'empty' }, { status: 400 });
  if (!hasDb()) return Response.json({ error: 'unavailable' }, { status: 503 });
  const gate = await allow(clientIp(req), { bucket: 'rq:', perPerson: 5 });
  if (!gate.ok) return Response.json({ error: 'limit' }, { status: 429 });
  try {
    let uploadUrl = null; let path = null;
    if (b?.hasFile) { path = `${new Date().toISOString().slice(0, 10)}/${randomBytes(9).toString('hex')}.pdf`; uploadUrl = await signedUpload(path); }
    const id = await rpc('sus_request_add', { p_kind: kind, p_employer: employer, p_union: clean(b?.union, 160), p_location: clean(b?.location, 160), p_message: message, p_contact: clean(b?.contact, 200), p_file: path });
    return Response.json({ ok: true, id, uploadUrl });
  } catch (e) { console.error('request failed', e?.message); return Response.json({ error: 'server' }, { status: 500 }); }
}
