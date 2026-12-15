import { getPack } from '../../../lib/packs.js';

export async function GET(req) {
  const url = new URL(req.url);
  const pack = getPack(url.searchParams.get('slug') || '');
  const chunk = pack?.chunks.find((c) => c.id === url.searchParams.get('id'));
  if (!chunk) return Response.json({ error: 'not_found' }, { status: 404 });
  const notes = pack.notes.filter((n) => n.ids.includes(chunk.id)).map((n) => n.text);
  return Response.json(
    { id: chunk.id, label: chunk.label, title: chunk.title, summary: chunk.summary, segs: chunk.segs.map((s) => ({ page: s.printed, text: s.text })), notes },
    { headers: { 'Cache-Control': 'public, max-age=3600' } },
  );
}
