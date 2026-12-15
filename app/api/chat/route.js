import { after } from 'next/server';
import { getPack } from '../../../lib/packs.js';
import { answerQuestion } from '../../../lib/steward.js';
import { allow, clientIp } from '../../../lib/limits.js';
import { cookieOk } from '../../../lib/admin.js';
import { hasDb, rpc } from '../../../lib/db.js';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req) {
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: 'bad_request' }, { status: 400 }); }
  const pack = getPack(String(body?.slug || ''));
  if (!pack) return Response.json({ error: 'unknown_contract' }, { status: 404 });
  const question = String(body?.question || '').trim().slice(0, 600);
  if (question.length < 2) return Response.json({ error: 'empty' }, { status: 400 });
  const history = (Array.isArray(body?.history) ? body.history : []).slice(-6)
    .filter((m) => m && (m.role === 'user' || m.role === 'bot') && typeof m.text === 'string')
    .map((m) => ({ role: m.role, text: m.text.slice(0, 1200) }));
  // The site owner, signed in as administrator, is not limited and is not counted.
  const gate = cookieOk(req) ? { ok: true } : await allow(clientIp(req));
  if (!gate.ok) return Response.json({ error: 'limit', reason: gate.reason }, { status: 429 });
  const started = Date.now();
  try {
    const result = await answerQuestion(pack, question, history, String(body?.uiLang || 'en'));
    if (hasDb()) {
      // The question text is kept only when the site could not answer it properly.
      const missed = result.status === 'not_in_contract' || result.mode === 'search' || result.unverified;
      after(() => rpc('sus_log_question', { p_slug: pack.meta.slug, p_lang: result.lang, p_status: result.unverified ? 'unverified' : result.status, p_mode: result.mode, p_ms: Date.now() - started, p_question: missed ? question : null }).catch((e) => console.error('log failed', e?.message)));
    }
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('chat failed', e?.message);
    return Response.json({ error: 'server' }, { status: 500 });
  }
}
