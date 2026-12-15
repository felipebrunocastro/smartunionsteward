import { getPack } from '../../../lib/packs.js';
import { allow, clientIp } from '../../../lib/limits.js';
import { hasDb, rpc } from '../../../lib/db.js';

export async function POST(req) {
  let b;
  try { b = await req.json(); } catch { return Response.json({ error: 'bad_request' }, { status: 400 }); }
  const pack = getPack(String(b?.slug || ''));
  const rating = Number(b?.rating);
  if (!pack || (rating !== 1 && rating !== -1)) return Response.json({ error: 'bad_request' }, { status: 400 });
  if (!hasDb()) return Response.json({ ok: false, stored: false });
  const gate = await allow(clientIp(req), { bucket: 'fb:', perPerson: 60 });
  if (!gate.ok) return Response.json({ error: 'limit' }, { status: 429 });
  try {
    await rpc('sus_feedback_add', { p_slug: pack.meta.slug, p_lang: String(b?.lang || '').slice(0, 8), p_rating: rating, p_status: String(b?.status || '').slice(0, 24), p_question: String(b?.question || '').slice(0, 600) });
    return Response.json({ ok: true, stored: true });
  } catch (e) { console.error('feedback failed', e?.message); return Response.json({ error: 'server' }, { status: 500 }); }
}
