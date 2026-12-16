// Internal: record the ready answers ahead of time, so workers who press "Listen" get the
// stored clip and spend no credits. Only on the *.vercel.app address (not the public domain).
import { getPack } from '../../../../lib/packs.js';
import { voiceOn, cleanForSpeech, cached, synthesize } from '../../../../lib/voice.js';

export const runtime = 'nodejs';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const internal = (req) => /\.vercel\.app$/.test((req.headers.get('host') || '').split(':')[0]);

export async function GET(req) {
  if (!internal(req)) return new Response('Not found', { status: 404 });
  if (!voiceOn()) return Response.json({ error: 'off' });
  const url = new URL(req.url);
  const pack = getPack(url.searchParams.get('slug') || '');
  if (!pack) return Response.json({ error: 'slug' }, { status: 404 });
  const topics = (url.searchParams.get('topics') || '').split(',').filter(Boolean);
  const from = Math.max(0, Number(url.searchParams.get('from') || 0));
  const n = Math.min(8, Math.max(1, Number(url.searchParams.get('n') || 6)));
  const langs = (url.searchParams.get('langs') || 'en,es,pt').split(',').filter((l) => ['en', 'es', 'pt'].includes(l));
  const items = pack.faq.filter((f) => !topics.length || topics.includes(f.topic));
  const jobs = [];
  for (const f of items.slice(from, from + n)) for (const lang of langs) jobs.push({ id: f.id, lang, text: cleanForSpeech(f.a[lang]) });
  const out = [];
  let i = 0;
  const worker = async () => {
    while (i < jobs.length) {
      const j = jobs[i++];
      try {
        if (await cached(j.lang, j.text)) { out.push({ id: j.id, lang: j.lang, s: 'had' }); continue; }
        await synthesize(j.lang, j.text); out.push({ id: j.id, lang: j.lang, s: 'new', chars: j.text.length });
      } catch (e) { out.push({ id: j.id, lang: j.lang, s: 'fail', e: String(e?.message).slice(0, 120) }); }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return Response.json({ slug: pack.meta.slug, total: items.length, from, done: out.length, next: from + n < items.length ? from + n : null, results: out });
}
