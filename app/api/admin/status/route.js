import { cookieOk, dbKey } from '../../../../lib/admin.js';
import { hasDb, rpc } from '../../../../lib/db.js';

export async function POST(req) {
  if (!cookieOk(req) || !hasDb()) return Response.json({ error: 'denied' }, { status: 401 });
  let b; try { b = await req.json(); } catch { b = {}; }
  const status = ['new', 'reviewing', 'done', 'declined'].includes(b?.status) ? b.status : null;
  if (!status || !Number.isInteger(b?.id)) return Response.json({ error: 'bad_request' }, { status: 400 });
  const ok = await rpc('sus_admin_request_status', { p_hash: dbKey(), p_id: b.id, p_status: status });
  return Response.json({ ok: Boolean(ok) });
}
