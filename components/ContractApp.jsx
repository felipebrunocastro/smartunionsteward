'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from './Lang.jsx';
import { speak, stopSpeaking, recognizer } from './voice.js';
import { Header } from './Chrome.jsx';
import Tools from './Tools.jsx';
import Faq from './Faq.jsx';
import { useExpired } from './expired.js';

const fmt = (iso, lang) => new Date(`${iso}T12:00:00`).toLocaleDateString(lang, { year: 'numeric', month: 'long', day: 'numeric' });

// "Article 12 (Vacation), Section 11" -> localized short label
function shortLabel(label, t) {
  return label.replace(/\s*\([^)]*\)/, '').replace(/^(Appendix \w+).*$/, '$1').replace(/^Article/, t.article).replace(/Section/, t.section).replace(/^Appendix/, t.appendix);
}

// The stored text keeps the line breaks of the printed page. Join wrapped lines back
// into paragraphs, but keep list items, table rows and headings on their own lines.
const STARTS_ITEM = /^(\(?[a-l0-9]{1,2}[).]\s|[A-I]\.\s|Step (One|Two|Three)|Section \d+[:.]|ARTICLE |APPENDIX |DEPARTMENT |[-•*]\s)/;
const IS_ROW = /\d{2}\.\d{2}\D+\d{2}\.\d{2}|^\(?\d{3}\)? ?\d{3}-\d{4}|^1-8\d{2}/;
function reflow(text) {
  return text.split(/\n\s*\n/).map((para) => {
    const lines = para.split('\n').map((l) => l.trim()).filter(Boolean);
    let out = '';
    lines.forEach((ln, i) => {
      const prev = lines[i - 1] || '';
      const own = i === 0 || STARTS_ITEM.test(ln) || IS_ROW.test(ln) || IS_ROW.test(prev) || (prev.length < 48 && !/[a-z,]$/.test(prev)) || /^[A-Z0-9 /&().,'’“”*-]+$/.test(prev);
      out += i === 0 ? ln : own ? `\n${ln}` : ` ${ln}`;
    });
    return out;
  }).join('\n\n');
}
const citeText = (c, t) => `${shortLabel(c.label, t)}${c.para ? ` ${c.para}` : ''}${c.page ? ` · ${t.page} ${c.page}` : ''}`;

function AnswerText({ text }) {
  const blocks = []; let list = null;
  text.split('\n').forEach((raw) => {
    const ln = raw.trim();
    if (!ln) { list = null; return; }
    const m = ln.match(/^[-•*]\s+(.*)$/);
    if (m) { if (!list) { list = []; blocks.push(list); } list.push(m[1]); } else { list = null; blocks.push(ln); }
  });
  return blocks.map((b, i) => (Array.isArray(b) ? <ul key={i}>{b.map((x, j) => <li key={j}>{x}</li>)}</ul> : <p key={i}>{b}</p>));
}

function SourceSheet({ slug, cite, withNotes, onClose }) {
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [shown, setShown] = useState({});
  const markRef = useRef(null);
  useEffect(() => {
    let live = true; setData(null);
    fetch(`/api/section?slug=${encodeURIComponent(slug)}&id=${encodeURIComponent(cite.id)}`).then((r) => r.json()).then((d) => { if (live) setData(d); }).catch(() => { if (live) setData({ error: true }); });
    return () => { live = false; };
  }, [slug, cite.id]);
  useEffect(() => { if (data && markRef.current) markRef.current.scrollIntoView({ block: 'center' }); }, [data]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const renderSeg = (seg) => {
    const text = reflow(seg.text);
    const quote = cite.quote ? cite.quote.replace(/\s+/g, ' ').trim() : '';
    const i = quote ? text.indexOf(quote) : -1;
    if (i < 0) return text;
    return (<>{text.slice(0, i)}<mark ref={markRef}>{quote}</mark>{text.slice(i + quote.length)}</>);
  };
  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label={cite.label} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet">
        <div className="sheet-head">
          <div><p className="sheet-kicker">{citeText(cite, t)}</p><h3>{cite.title || cite.label}</h3></div>
          <button type="button" className="x" onClick={onClose} aria-label={t.close}>×</button>
        </div>
        <div className="sheet-body">
          {!data ? <p className="muted">{t.loading}</p> : data.error ? <p className="muted">{t.errServer}</p> : (<>
            <p className="sum"><b>{t.summary}:</b> {data.summary}</p>
            {withNotes && data.notes.length ? <div className="note"><b>{t.analystNote}</b>{data.notes.map((n) => <p key={n}>{n}</p>)}</div> : null}
            {data.segs.map((seg, i) => (
              <div key={i} className="seg">
                {seg.page ? <span className="pg">{t.pageLong} {seg.page}</span> : null}
                {seg.image ? <button type="button" className="src" onClick={() => setShown((x) => ({ ...x, [i]: !x[i] }))}>{shown[i] ? t.hidePage : t.viewPage}</button> : null}
                {seg.image && shown[i] ? <img className="scan" src={seg.image} alt={`${t.pageLong} ${seg.page}`} loading="lazy" /> : null}
                <pre>{renderSeg(seg)}</pre>
              </div>
            ))}
            {cite.quote ? <p className="muted small">{t.quoteNote}</p> : null}
          </>)}
        </div>
      </div>
    </div>
  );
}

function Listen({ msg }) {
  const { t, lang } = useLang();
  const [state, setState] = useState('idle');
  useEffect(() => () => { if (state !== 'idle') stopSpeaking(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const click = () => {
    if (state !== 'idle') { stopSpeaking(); setState('idle'); return; }
    setState('loading');
    speak(msg.text, msg.data?.lang || lang, () => setState('idle')).then(() => setState((s) => (s === 'loading' ? 'playing' : s)));
  };
  return (
    <button type="button" className="listen" onClick={click} aria-label={state === 'idle' ? t.listen : t.stopListen}>
      {state === 'idle' ? `🔊 ${t.listen}` : state === 'loading' ? `⏳ ${t.listen}` : `⏹ ${t.stopListen}`}
    </button>
  );
}

function Feedback({ meta, msg, question }) {
  const { t } = useLang();
  const [sent, setSent] = useState(false);
  const send = (rating) => {
    setSent(true);
    fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: meta.slug, lang: msg.data.lang, rating, status: msg.data.status, question }) }).catch(() => {});
  };
  const share = async () => {
    const cites = (msg.data.citations || []).map((c) => `• ${citeText(c, t)}`).join('\n');
    const text = `${question}\n\n${msg.text}${cites ? `\n\n${t.sources}:\n${cites}` : ''}\n\nhttps://smartunionsteward.com/c/${meta.slug}`;
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };
  return (
    <div className="fb">
      {sent ? <span className="muted small">{t.thanks}</span> : (<><span className="muted small">{t.wasRight}</span><button type="button" onClick={() => send(1)} aria-label={t.yes}>👍</button><button type="button" onClick={() => send(-1)} aria-label={t.no}>👎</button></>)}
      <Listen msg={msg} />
      <button type="button" className="share" onClick={share}>{t.share}</button>
    </div>
  );
}

function Chat({ meta, onCite, faq, inject }) {
  const { t, lang } = useLang();
  const [msgs, setMsgs] = useState([]);
  const ready = (f) => setMsgs((m) => [...m, { role: 'user', text: f.q[lang] || f.q.en }, { role: 'bot', text: f.a[lang] || f.a.en, data: { mode: 'ready', status: f.status, lang, citations: f.citations, followUps: [], mood: f.mood } }]);
  useEffect(() => { if (inject?.item) ready(inject.item); }, [inject]); // eslint-disable-line react-hooks/exhaustive-deps
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [canTalk, setCanTalk] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);
  useEffect(() => { setCanTalk(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)); }, []);
  const talk = () => {
    if (listening) { recRef.current?.stop(); return; }
    const r = recognizer(lang); if (!r) return;
    recRef.current = r;
    r.onresult = (e) => setText(Array.from(e.results).map((x) => x[0].transcript).join(' '));
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    stopSpeaking(); setListening(true); r.start();
  };
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, busy]);

  async function ask(question) {
    const q = question.trim();
    if (!q || busy) return;
    const history = msgs.filter((m) => !m.error).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: 'user', text: q }]); setText(''); setBusy(true);
    try {
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: meta.slug, question: q, history, uiLang: lang }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error === 'limit' ? 'limit' : 'server');
      setMsgs((m) => [...m, { role: 'bot', text: data.answer, data }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: 'bot', error: true, text: e.message === 'limit' ? t.errLimit : t.errServer, data: { mood: 'thinking', citations: [], followUps: [] } }]);
    } finally { setBusy(false); }
  }
  const suggestions = meta.suggestions[lang] || meta.suggestions.en;
  const starters = faq.length ? ['points-termination', 'vacation-weeks', 'grievance-deadline', 'weekly-ot', 'holidays'].map((id) => faq.find((f) => f.id === id)).filter(Boolean) : [];
  const tag = (d) => (d.status === 'conflict' ? ['conflict', t.conflictTag] : d.status === 'not_in_contract' ? ['none', t.notFoundTag] : d.mode === 'search' ? ['search', t.searchTag] : d.mode === 'ready' ? ['ready', t.readyTag] : null);

  return (
    <div className="chat">
      <div className="msgs" aria-live="polite">
        {msgs.length === 0 ? (
          <div className="welcome">
            <img src="/mascot/waving.webp" alt="" width="112" height="112" />
            <p className="hello">{t.heroTitle}</p>
            <p className="muted">{t.tryAsking}</p>
            <div className="chips">{starters.length ? starters.map((f) => <button key={f.id} type="button" onClick={() => ready(f)}>{f.q[lang] || f.q.en}</button>) : suggestions.map((s) => <button key={s} type="button" onClick={() => ask(s)}>{s}</button>)}</div>
          </div>
        ) : null}
        {msgs.map((m, i) => (m.role === 'user' ? (
          <div key={i} className="row me"><div className="bubble">{m.text}</div></div>
        ) : (
          <div key={i} className="row bot">
            <img className="face" src={`/mascot/${m.data.mood || 'neutral'}.webp`} alt="" width="44" height="44" />
            <div className={`bubble ${m.data.status === 'conflict' ? 'is-conflict' : ''}`}>
              {tag(m.data) ? <span className={`tag tag-${tag(m.data)[0]}`}>{tag(m.data)[1]}</span> : null}
              <AnswerText text={m.text} />
              {m.data.citations?.length ? (
                <div className="cites">
                  <p className="cites-h">{t.sources}</p>
                  {m.data.citations.map((c, j) => (
                    <button key={j} type="button" className="cite" onClick={() => onCite(c, m.data.status === 'conflict')}>
                      <span className="cite-ref">{citeText(c, t)}</span>
                      {c.quote ? <span className="cite-q">“{c.quote.length > 150 ? `${c.quote.slice(0, 150)}…` : c.quote}”</span> : null}
                    </button>
                  ))}
                </div>
              ) : null}
              {(m.data.status === 'conflict' || m.data.status === 'not_in_contract') && meta.repPhone ? (
                <a className="rep" href={`tel:${meta.repPhone.replace(/[^0-9]/g, '')}`}>{t.callRep}: {meta.repPhone}</a>
              ) : null}
              {m.data.followUps?.length ? <div className="chips small">{m.data.followUps.map((s) => <button key={s} type="button" onClick={() => ask(s)}>{s}</button>)}</div> : null}
              {!m.error ? <Feedback meta={meta} msg={m} question={msgs[i - 1]?.text || ''} /> : null}
            </div>
          </div>
        )))}
        {busy ? <div className="row bot"><img className="face" src="/mascot/thinking.webp" alt="" width="44" height="44" /><div className="bubble typing">{t.thinking}</div></div> : null}
        <div ref={endRef} />
      </div>
      <form className="ask" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? t.listening : t.inputPh} maxLength={600} aria-label={t.inputPh} />
        {canTalk ? <button type="button" className={`mic${listening ? ' on' : ''}`} onClick={talk} aria-label={t.mic}>{listening ? '⏺' : '🎤'}</button> : null}
        <button type="submit" disabled={busy || !text.trim()}>{t.send}</button>
        <p className="quota">{t.quota}</p>
      </form>
    </div>
  );
}

function Browse({ catalog, onOpen }) {
  const { t } = useLang();
  const groups = useMemo(() => {
    const out = []; const by = new Map();
    catalog.forEach((c) => {
      const key = c.id.split('.')[0];
      if (!by.has(key)) { const g = { key, name: shortLabel(c.label, t).split(',')[0].split(' - ')[0], full: c.label.match(/\(([^)]*)\)/)?.[1] || c.title, items: [] }; by.set(key, g); out.push(g); }
      by.get(key).items.push(c);
    });
    return out;
  }, [catalog, t]);
  return (
    <div className="browse">
      <p className="muted">{t.browseHint}</p>
      {groups.map((g) => (
        <details key={g.key}>
          <summary><b>{g.name}</b><span>{g.full}</span></summary>
          {g.items.map((c) => (
            <button key={c.id} type="button" className="sec" onClick={() => onOpen({ id: c.id, label: c.label, title: c.title, para: null, page: c.pages[0], quote: '' }, false)}>
              <span className="sec-t">{c.title}</span><span className="sec-p">{t.page} {c.pages.join('–')}</span>
            </button>
          ))}
        </details>
      ))}
    </div>
  );
}

export default function ContractApp({ meta, catalog, faq = [], tools = null }) {
  const { t, lang } = useLang();
  const [tab, setTab] = useState('chat');
  const [open, setOpen] = useState(null);
  const [inject, setInject] = useState(null);
  const expired = useExpired(meta.expires);
  const labels = useMemo(() => Object.fromEntries(catalog.map((c) => [c.id, c])), [catalog]);
  const tabs = [['chat', t.tabChat], ...(faq.length ? [['faq', t.tabFaq]] : []), ...(tools ? [['tools', t.tabTools]] : []), ['browse', t.tabBrowse], ['about', t.tabAbout]];
  const [gate, setGate] = useState(false);
  useEffect(() => { try { if (!window.sessionStorage.getItem('sus-ok')) setGate(true); } catch { setGate(true); } }, []);
  const accept = () => { setGate(false); try { window.sessionStorage.setItem('sus-ok', '1'); } catch { /* storage unavailable */ } };
  const onCite = (cite, withNotes) => setOpen({ cite, withNotes });

  return (
    <div className="page app">
      <Header backHref="/" />
      <div className="ctx">
        <div><h1>{meta.employer}</h1><p>{meta.union} · {meta.unit} · {meta.location}</p></div>
        <p className="ctx-term">{t.expires} {fmt(meta.expires, lang)}{expired ? <span className="expired-tag">{t.expiredTag}</span> : null}</p>
      </div>
      {expired ? <p className="expired-bar" role="status">{t.expiredBar.replace('{date}', fmt(meta.expires, lang))}</p> : null}
      {meta.analysis?.approved === false ? <p className="preview-bar">{t.preview}</p> : null}
      <nav className="tabs" role="tablist">
        {tabs.map(([k, label]) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>
      <main className="panel">
        <div hidden={tab !== 'chat'}><Chat meta={meta} onCite={onCite} faq={faq} inject={inject} /></div>
        {tab === 'faq' ? <Faq faq={faq} onPick={(item) => { setInject({ item, n: Date.now() }); setTab('chat'); }} /> : null}
        {tab === 'tools' && tools ? <Tools tools={tools} onCite={onCite} labels={labels} /> : null}
        {tab === 'browse' ? <Browse catalog={catalog} onOpen={onCite} /> : null}
        {tab === 'about' ? (
          <div className="about">
            <img src="/mascot/arms-crossed.webp" alt="" width="96" height="96" />
            <h2>{t.disclaimerTitle}</h2><p>{t.disclaimer}</p>
            <h2>{t.aboutSource}</h2><p>{t.aboutSourceText} {t.term}: {fmt(meta.effective, lang)} {t.to} {fmt(meta.expires, lang)}.</p>
            <h2>{t.aboutPrivacy}</h2><p>{t.aboutPrivacyText}</p>
            {meta.repPhone ? <p><a className="rep" href={`tel:${meta.repPhone.replace(/[^0-9]/g, '')}`}>{t.callRep}: {meta.repPhone}</a></p> : null}
          </div>
        ) : null}
      </main>
      <p className="mini-disclaimer"><b>{t.disclaimerTitle}.</b> {t.disclaimer}</p>
      {open ? <SourceSheet slug={meta.slug} cite={open.cite} withNotes={open.withNotes} onClose={() => setOpen(null)} /> : null}
      {gate ? (
        <div className="sheet-wrap gate" role="dialog" aria-modal="true" aria-label={t.disclaimerTitle}>
          <div className="gate-box">
            <img src="/mascot/neutral.webp" alt="" width="72" height="72" />
            <h2>{t.disclaimerTitle}</h2><p>{t.disclaimer}</p>
            <button type="button" onClick={accept}>{t.understood}</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
