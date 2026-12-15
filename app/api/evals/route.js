import { cookieOk } from '../../../lib/admin.js';
// Admin check: runs part of the test set against the live assistant and scores it.
// Only answers on the protected *.vercel.app address, never on the public domain.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getPack } from '../../../lib/packs.js';
import { answerQuestion } from '../../../lib/steward.js';
import { hasKey, MODEL } from '../../../lib/gemini.js';
import { allow } from '../../../lib/limits.js';
import wiseEvals from '../../../data/contracts/wise-foods-berwick/evals.json';
import paWineEvals from '../../../data/contracts/pa-wine-spirits-ufcw/evals.json';
import pilgrimsEvals from '../../../data/contracts/pilgrims-lufkin-ufcw-540/evals.json';
import tysonEvals from '../../../data/contracts/tyson-carthage-ufcw-540/evals.json';
import danoneEvals from '../../../data/contracts/danone-dallas-ufcw-540/evals.json';
import dayleeEvals from '../../../data/contracts/daylee-santa-fe-springs-ufcw-324/evals.json';

const EVALS = { 'wise-foods-berwick': wiseEvals, 'pa-wine-spirits-ufcw': paWineEvals, 'pilgrims-lufkin-ufcw-540': pilgrimsEvals, 'tyson-carthage-ufcw-540': tysonEvals, 'danone-dallas-ufcw-540': danoneEvals, 'daylee-santa-fe-springs-ufcw-324': dayleeEvals };

export const runtime = 'nodejs';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';
void readFileSync; void join;

const internal = (req) => /\.vercel\.app$/.test((req.headers.get('host') || '').split(':')[0]);

function score(item, r) {
  const fails = [];
  const ids = r.citations.map((c) => c.id);
  if (item.ids.length && !item.ids.some((id) => ids.includes(id))) fails.push(`no citation from ${item.ids.join('/')} (got ${ids.join(',') || 'none'})`);
  for (const pat of item.not || []) if (new RegExp(pat, 'i').test(r.answer) || r.citations.some((c) => /^A22\./.test(c.id) && /Article 22/.test(pat))) fails.push(`answer mentions ${pat}`);
  for (const pat of item.has) if (!new RegExp(pat, 'i').test(r.answer)) fails.push(`answer lacks ${pat}`);
  if (item.status && r.status !== item.status) fails.push(`status ${r.status}, wanted ${item.status}`);
  if (!item.status && r.status === 'not_in_contract') fails.push('said not in contract');
  if (r.lang !== item.lang) fails.push(`lang ${r.lang}`);
  if (r.mode !== 'ai') fails.push('fell back to search');
  return fails;
}

export async function GET(req) {
  if (!internal(req)) return new Response('Not found', { status: 404 });
  if (!hasKey()) return Response.json({ error: 'no_key' });
  const url = new URL(req.url);
  const from = Math.max(0, Number(url.searchParams.get('from') || 0));
  const n = Math.min(10, Math.max(1, Number(url.searchParams.get('n') || 8)));
  // Our own test runs: no limit when signed in as administrator; otherwise only a high
  // safety ceiling, because the vercel.app address is public.
  const gate = cookieOk(req) ? { ok: true } : await allow('evals', { bucket: 'ev:', perPerson: Number(process.env.SUS_EVAL_DAILY || 500) });
  if (!gate.ok) return Response.json({ error: 'limit' }, { status: 429 });
  const slug = url.searchParams.get('slug') || 'wise-foods-berwick';
  const pack = getPack(slug); const evals = EVALS[slug];
  if (!pack || !evals) return Response.json({ error: 'unknown_contract' }, { status: 404 });
  const batch = evals.slice(from, from + n);
  const out = await Promise.all(batch.map(async (item, i) => {
    const t = Date.now();
    try {
      const r = await answerQuestion(pack, item.q, [], item.lang);
      const fails = score(item, r);
      return { i: from + i, q: item.q, pass: fails.length === 0, fails, ms: Date.now() - t, status: r.status, cites: r.citations.map((c) => `${c.id}${c.para || ''} p.${c.page}${c.match === 'partial' ? '~' : ''}`), answer: fails.length ? r.answer.slice(0, 260) : undefined };
    } catch (e) { return { i: from + i, q: item.q, pass: false, fails: [`error ${String(e?.message).slice(0, 120)}`] }; }
  }));
  return Response.json({ model: MODEL, total: evals.length, from, passed: out.filter((o) => o.pass).length, of: out.length, results: out }, { headers: { 'Cache-Control': 'no-store' } });
}
