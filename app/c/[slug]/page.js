import { notFound } from 'next/navigation';
import { getPack } from '../../../lib/packs.js';
import ContractApp from '../../../components/ContractApp.jsx';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const pack = getPack(slug);
  return pack ? { title: `${pack.meta.employer} · ${pack.meta.union} | Smart Union Steward` } : {};
}

export default async function Page({ params }) {
  const { slug } = await params;
  const pack = getPack(slug);
  if (!pack) notFound();
  const catalog = pack.chunks.map((c) => ({ id: c.id, label: c.label, title: c.title, summary: c.summary, pages: c.pages, kind: c.kind }));
  return <ContractApp meta={pack.meta} catalog={catalog} />;
}
