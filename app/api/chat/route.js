import { getPack } from '../../../lib/packs.js';
import { answerQuestion } from '../../../lib/steward.js';
import { allow } from '../../../lib/limits.js';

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
  const ip = (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const gate = allow(ip);
  if (!gate.ok) return Response.json({ error: 'limit', reason: gate.reason }, { status: 429 });
  try {
    const result = await answerQuestion(pack, question, history, String(body?.uiLang || 'en'));
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('chat failed', e?.message);
    return Response.json({ error: 'server' }, { status: 500 });
  }
}
