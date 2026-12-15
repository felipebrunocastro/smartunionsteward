'use client';
import { useLang } from '../../components/Lang.jsx';
import { Header, Footer } from '../../components/Chrome.jsx';
import { LEGAL } from '../../components/legal.js';

export default function Page() {
  const { lang } = useLang();
  const L = LEGAL[lang] || LEGAL.en;
  return (
    <div className="page">
      <Header backHref="/" />
      <main className="doc">
        <h1>{L.privacyTitle}</h1><p className="muted small">{L.updated}</p>
        {L.privacy.map(([h, ps]) => (<section key={h}><h2>{h}</h2>{ps.map((p) => <p key={p}>{p}</p>)}</section>))}
      </main>
      <Footer />
    </div>
  );
}
