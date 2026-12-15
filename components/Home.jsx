'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { isExpired } from './expired.js';
import { useLang } from './Lang.jsx';
import { Header, Footer } from './Chrome.jsx';

const fmt = (iso, lang) => new Date(`${iso}T12:00:00`).toLocaleDateString(lang, { year: 'numeric', month: 'short', day: 'numeric' });

export default function Home({ contracts }) {
  const { t, lang } = useLang();
  const [q, setQ] = useState('');
  const [today, setToday] = useState(null);
  useEffect(() => { setToday(new Date()); }, []);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? contracts.filter((c) => `${c.employer} ${c.union} ${c.location} ${c.state} ${c.unit}`.toLowerCase().includes(s)) : contracts;
  }, [q, contracts]);

  return (
    <div className="page">
      <Header />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="kicker">{t.tagline}</p>
            <h1>{t.heroTitle}</h1>
            <p className="lead">{t.heroText}</p>
            <label className="search">
              <span>{t.find}</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchPh} type="search" />
            </label>
          </div>
          <div className="hero-art"><img src="/mascot/portrait.webp" alt="" width="380" height="416" /></div>
        </section>

        <section className="cards" aria-label={t.find}>
          {shown.length === 0 ? <p className="empty">{t.none}</p> : shown.map((c) => (
            <Link key={c.slug} href={`/c/${c.slug}`} className="card">
              <div className="card-clip" aria-hidden="true" />
              <h2>{c.employer}</h2>
              <p className="card-union">{c.union}</p>
              <dl>
                <div><dt>{t.unit}</dt><dd>{c.unit} · {c.location}</dd></div>
                <div><dt>{t.term}</dt><dd>{fmt(c.effective, lang)} {t.to} {fmt(c.expires, lang)}{today && isExpired(c.expires, today) ? <span className="expired-tag">{t.expiredTag}</span> : null}</dd></div>
              </dl>
              <span className="card-go">{t.open} →</span>
            </Link>
          ))}
        </section>

        <section className="how">
          <h2>{t.howTitle}</h2>
          <ol>
            {t.how.map(([title, text], i) => (<li key={title}><span className="num">{i + 1}</span><h3>{title}</h3><p>{text}</p></li>))}
          </ol>
        </section>

        <section className="add">
          <img src="/mascot/offering.webp" alt="" width="96" height="96" />
          <div><h2>{t.addTitle}</h2><p>{t.reqIntro}</p><Link className="add-btn" href="/request">{t.reqTitle} →</Link></div>
        </section>

        <section className="sharebox">
          <img src="/qr.svg" alt="QR code: smartunionsteward.com" width="132" height="132" />
          <div><h2>{t.shareTitle}</h2><p>{t.shareText}</p><p className="link">smartunionsteward.com</p><p className="muted small">{t.install}</p></div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
