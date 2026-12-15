import { notFound } from 'next/navigation';
import { getPack } from '../../../lib/packs.js';
import { resolveCites } from '../../../lib/steward.js';

export const metadata = { title: 'Review | Smart Union Steward', robots: { index: false, follow: false } };

export default async function Review({ params }) {
  const { slug } = await params;
  const pack = getPack(slug);
  if (!pack) notFound();
  return (
    <main className="adm">
      <h1>Respostas prontas para aprovação</h1>
      <p>{pack.meta.employer} · {pack.meta.union}. {pack.meta.analysis?.approved ? 'Contrato publicado na página inicial.' : 'Contrato em prévia: funciona neste endereço, mas ainda não aparece na página inicial.'} <a href={`/c/${pack.meta.slug}`}>Abrir o contrato</a>. São {pack.faq.length} respostas, cada uma em inglês, espanhol e português. Cada citação foi conferida automaticamente contra o texto do contrato. {pack.meta.faqPublished ? 'Estas respostas já estão publicadas.' : 'Elas ainda não aparecem no site.'}</p>
      <h2>Contradições e erros encontrados no contrato ({pack.notes.length})</h2>
      {pack.notes.map((n) => (<section key={n.id} className="rev"><div className="l" style={{ borderTop: 0, paddingTop: 0, marginTop: 0 }}><b>{n.id} · {n.ids.join(', ')}</b><span>{n.text}</span></div></section>))}
      <h2>Respostas prontas ({pack.faq.length})</h2>
      {pack.faq.map((f, i) => {
        const cites = resolveCites(pack, f.cites);
        return (
          <section key={f.id} className="rev">
            <h3>{i + 1}. {f.q.pt}{f.conflict ? ' (o contrato diz duas coisas)' : ''}</h3>
            {['pt', 'es', 'en'].map((l) => (<div key={l} className="l"><b>{l}</b><span>{f.q[l]}</span><span>{f.a[l]}</span></div>))}
            <div className="l"><b>Onde está escrito</b>{cites.map((c, j) => (<span key={j}>{c.label}{c.para ? ` ${c.para}` : ''} · p. {c.page}<q>{c.quote}</q></span>))}</div>
          </section>
        );
      })}
    </main>
  );
}
