'use client';
import { useState } from 'react';
import { useLang } from '../../components/Lang.jsx';
import { Header, Footer } from '../../components/Chrome.jsx';

export default function RequestPage() {
  const { t } = useLang();
  const [f, setF] = useState({ kind: 'add', employer: '', union: '', location: '', message: '', contact: '', website: '' });
  const [file, setFile] = useState(null);
  const [state, setState] = useState('idle');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setState('sending');
    try {
      const okFile = file && file.type === 'application/pdf' && file.size <= 25 * 1024 * 1024 ? file : null;
      const res = await fetch('/api/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, hasFile: Boolean(okFile) }) });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error('send');
      if (okFile && data.uploadUrl) {
        const up = await fetch(data.uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'application/pdf' }, body: okFile });
        if (!up.ok) throw new Error('upload');
      }
      setState('done');
    } catch { setState('fail'); }
  }

  return (
    <div className="page">
      <Header backHref="/" />
      <main className="doc">
        <h1>{t.reqTitle}</h1><p>{t.reqIntro}</p>
        {state === 'done' ? <p className="ok-box" style={{ marginTop: 16 }}>{t.reqDone}</p> : (
          <form className="form" onSubmit={submit}>
            <label>{t.reqKind}
              <select value={f.kind} onChange={set('kind')}><option value="add">{t.reqAdd}</option><option value="remove">{t.reqRemove}</option><option value="other">{t.reqOther}</option></select>
            </label>
            <label>{t.reqEmployer}<input value={f.employer} onChange={set('employer')} maxLength={160} /></label>
            <label>{t.reqUnion}<input value={f.union} onChange={set('union')} maxLength={160} /></label>
            <label>{t.reqLocation}<input value={f.location} onChange={set('location')} maxLength={160} /></label>
            <label>{t.reqMessage}<textarea value={f.message} onChange={set('message')} maxLength={2000} /></label>
            <label>{t.reqContact}<input value={f.contact} onChange={set('contact')} maxLength={200} /></label>
            {f.kind === 'add' ? <label>{t.reqFile}<input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} /></label> : null}
            <label className="hp" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} /></label>
            {state === 'fail' ? <p className="err-box">{t.reqFail}</p> : null}
            <button className="btn" type="submit" disabled={state === 'sending' || (!f.message.trim() && !f.employer.trim())}>{state === 'sending' ? t.reqSending : t.reqSend}</button>
            <p className="muted small">{t.reqPrivacy}</p>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
