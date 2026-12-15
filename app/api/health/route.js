// Admin check: asks the assistant one fixed question end to end and reports whether
// the model answered and how many quotes were verified. No user input is accepted.
import { getPack } from '../../../lib/packs.js';
import { answerQuestion } from '../../../lib/steward.js';
import { hasKey, MODEL, lastError } from '../../../lib/gemini.js';
import { hasDb } from '../../../lib/db.js';
import { allow } from '../../../lib/limits.js';
import { adminEnabled } from '../../../lib/admin.js';

export const runtime = 'nodejs';
export const maxDuration = 30;
export const dynamic = 'force-dynamic';

let day = ''; let runs = 0;

export async function GET(req) {
  if (!/\.vercel\.app$/.test((req.headers.get('host') || '').split(':')[0])) return new Response('Not found', { status: 404 });
  const gate = await allow('health', { bucket: 'hc:', perPerson: 40 });
  const infra = { database: hasDb() ? (gate.store === 'db' ? 'ok' : 'configured_but_unreachable') : 'not_configured', adminPassword: adminEnabled() ? 'set' : 'not_set' };
  if (!hasKey()) return Response.json({ gemini: 'no_key', model: MODEL, ...infra });
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; runs = 0; }
  if (runs >= 20) return Response.json({ gemini: 'check_limit_reached' }, { status: 429 });
  runs += 1;
  const pack = getPack('wise-foods-berwick');
  const started = Date.now();
  const r = await answerQuestion(pack, 'Com quantos pontos de falta eu sou demitido?', [], 'pt');
  return Response.json({
    gemini: r.mode === 'ai' ? 'ok' : 'fell_back_to_search', ...infra,
    model: MODEL, ms: Date.now() - started, status: r.status, lang: r.lang,
    citations: r.citations.map((c) => `${c.label}${c.para ? ` ${c.para}` : ''} p.${c.page} [${c.match}]`),
    answer: r.answer.slice(0, 700),
    error: r.mode === 'ai' ? null : lastError(),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
