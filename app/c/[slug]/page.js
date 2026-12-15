import { notFound } from 'next/navigation';
import { getPack } from '../../../lib/packs.js';
import ContractApp from '../../../components/ContractApp.jsx';
import { resolveCites, moodFor } from '../../../lib/steward.js';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const pack = getPack(slug);
  if (!pack) return {};
  return { title: `${pack.meta.employer} · ${pack.meta.union} | Smart Union Steward`, ...(pack.meta.analysis?.approved ? {} : { robots: { index: false, follow: false } }) };
}

export default async function Page({ params }) {
  const { slug } = await params;
  const pack = getPack(slug);
  if (!pack) notFound();
  const catalog = pack.chunks.map((c) => ({ id: c.id, label: c.label, title: c.title, summary: c.summary, pages: c.pages, kind: c.kind }));
  const faq = pack.meta.faqPublished ? pack.faq.map((f) => {
    const citations = resolveCites(pack, f.cites); const status = f.conflict ? 'conflict' : 'answered';
    return { id: f.id, topic: f.topic, q: f.q, a: f.a, status, citations, mood: moodFor(status, citations) };
  }) : [];
  return <ContractApp meta={pack.meta} catalog={catalog} faq={faq} tools={pack.tools && (pack.tools.wages || pack.tools.grievance || pack.tools.attendance) ? pack.tools : null} />;
}
