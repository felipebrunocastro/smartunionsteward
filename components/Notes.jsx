'use client';
// A simple notepad kept only on this phone.
import { useEffect, useState } from 'react';
import { useLang } from './Lang.jsx';
import { Header } from './Chrome.jsx';

const L = {
  en: { title: 'My notes', intro: 'Quick notes for work. Saved only on this phone.', ph: 'Write a note…', add: 'Save note', update: 'Save changes', cancel: 'Cancel', edit: 'Edit', del: 'Delete', confirm: 'Delete this note?', empty: 'No notes yet.', copy: 'Copy', copied: 'Copied' },
  es: { title: 'Mis notas', intro: 'Notas rápidas para el trabajo. Se guardan solo en este teléfono.', ph: 'Escribe una nota…', add: 'Guardar nota', update: 'Guardar cambios', cancel: 'Cancelar', edit: 'Editar', del: 'Borrar', confirm: '¿Borrar esta nota?', empty: 'Todavía no hay notas.', copy: 'Copiar', copied: 'Copiado' },
  pt: { title: 'Minhas notas', intro: 'Anotações rápidas do trabalho. Ficam salvas só neste celular.', ph: 'Escreva uma nota…', add: 'Salvar nota', update: 'Salvar alterações', cancel: 'Cancelar', edit: 'Editar', del: 'Apagar', confirm: 'Apagar esta nota?', empty: 'Nenhuma nota ainda.', copy: 'Copiar', copied: 'Copiado' },
};
const KEY = 'sus-notes';

export default function Notes() {
  const { lang } = useLang(); const t = L[lang] || L.en;
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null);
  const [copied, setCopied] = useState(null);
  useEffect(() => { try { setNotes(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* none */ } }, []);
  const put = (n) => { setNotes(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* private */ } };
  const loc = lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-US' : 'en-US';
  const when = (ms) => new Date(ms).toLocaleString(loc, { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  const save = (e) => {
    e.preventDefault();
    const v = text.trim(); if (!v) return;
    if (editing) put(notes.map((n) => (n.id === editing ? { ...n, text: v, at: Date.now() } : n)).sort((a, b) => b.at - a.at));
    else put([{ id: Date.now(), text: v, at: Date.now() }, ...notes]);
    setText(''); setEditing(null);
  };
  const del = (id) => { if (window.confirm(t.confirm)) { put(notes.filter((n) => n.id !== id)); if (editing === id) { setEditing(null); setText(''); } } };
  const copy = async (n) => { try { await navigator.clipboard.writeText(n.text); setCopied(n.id); setTimeout(() => setCopied(null), 1500); } catch { /* ignore */ } };

  return (
    <div className="page hours-page notes-page">
      <Header backHref="/" />
      <main className="wrap">
        <h1>🗒️ {t.title}</h1>
        <p className="muted">{t.intro}</p>
        <form className="tool" onSubmit={save}>
          <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={t.ph} maxLength={4000} autoFocus={Boolean(editing)} />
          <div className="bc-actions">
            <button type="submit" disabled={!text.trim()}>{editing ? t.update : t.add}</button>
            {editing ? <button type="button" className="ghost" onClick={() => { setEditing(null); setText(''); }}>{t.cancel}</button> : null}
          </div>
        </form>
        {notes.length ? (
          <ul className="note-list">
            {notes.map((n) => (
              <li key={n.id} className={editing === n.id ? 'on' : ''}>
                <p>{n.text}</p>
                <div className="note-foot">
                  <small>{when(n.at)}</small>
                  <span>
                    <button type="button" className="ghost" onClick={() => copy(n)}>{copied === n.id ? `✓ ${t.copied}` : t.copy}</button>
                    <button type="button" className="ghost" onClick={() => { setEditing(n.id); setText(n.text); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>✏️ {t.edit}</button>
                    <button type="button" className="ghost" onClick={() => del(n.id)} aria-label={t.del}>🗑</button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="muted">{t.empty}</p>}
      </main>
    </div>
  );
}
