import { adminEnabled, cookieOk, dbKey } from '../../../../lib/admin.js';
import { hasDb, rpc } from '../../../../lib/db.js';
import { listAllContracts } from '../../../../lib/packs.js';
import { MODEL, hasKey } from '../../../../lib/gemini.js';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (!adminEnabled()) return Response.json({ error: 'not_configured' }, { status: 503 });
  if (!cookieOk(req)) return Response.json({ error: 'denied' }, { status: 401 });
  const base = { contracts: listAllContracts().map((c) => ({ slug: c.slug, employer: c.employer, union: c.union, expires: c.expires, sections: c.sections, readyAnswers: c.readyAnswers, approved: c.approved, faqPublished: Boolean(c.faqPublished) })), model: MODEL, gemini: hasKey(), db: hasDb() };
  if (!hasDb()) return Response.json(base);
  try {
    const report = await rpc('sus_admin_report', { p_hash: dbKey() }, 8000);
    if (report?.error) return Response.json({ ...base, error: 'db_denied' }, { status: 403 });
    return Response.json({ ...base, ...report }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { console.error('report failed', e?.message); return Response.json({ ...base, error: 'db' }, { status: 500 }); }
}
