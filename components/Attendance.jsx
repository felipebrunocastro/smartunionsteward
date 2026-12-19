'use client';
// Personal attendance record: call-offs, lates, early leaves, FMLA, refused overtime, with points or a green flag.
// Kept only in this phone's browser storage.
import { useEffect, useMemo, useState } from 'react';
import { useLang } from './Lang.jsx';
import { Header } from './Chrome.jsx';

const TYPES = ['callOff', 'late', 'earlyNo', 'earlyOk', 'fmla', 'refuseOT', 'threeOff', 'other'];
const S = {
  en: { title: 'My attendance', intro: 'Write down each day you called off, came late or left early, and keep count of your points.', company: 'Company', choose: 'Choose…', year: 'Year', add: 'Add an occurrence', date: 'Date', type: 'Type', missed: 'Time missed (minutes)', status: 'Result', point: 'Point', green: 'Green flag (allowed, no point)', points: 'Points', note: 'Note', notePh: 'Optional note (doctor note, who approved…)', save: 'Save', cancel: 'Cancel', edit: 'Edit', del: 'Delete', confirm: 'Delete this occurrence?', total: 'Points this year', greens: 'Green flags', empty: 'Nothing recorded yet.', now: 'You are at', next: 'Next step at', chronic: 'Contract rule: 4 partial occurrences (late or left early) within 2 calendar months add 1 more point. Check with your steward.', wiseHint: 'Points filled in by the Wise Foods rules (Appendix E). You can change them.', otHint: 'Wise: ½ point if drafted, 1 point if you volunteered. Change it if needed.', privacy: 'Saved only on this phone. Nothing is sent to our server. This is your own record; the company record is the official one.', contract: 'Open the contract',
    types: { callOff: 'Call-off', late: 'Late', earlyNo: 'Left early without permission', earlyOk: 'Left early with permission (no points)', fmla: 'FMLA', refuseOT: 'Refused overtime', threeOff: '3 off / 1 point', other: 'Other' } },
  es: { title: 'Mi asistencia', intro: 'Anota cada día que llamaste para faltar, llegaste tarde o saliste temprano, y lleva la cuenta de tus puntos.', company: 'Compañía', choose: 'Elige…', year: 'Año', add: 'Agregar una ocurrencia', date: 'Fecha', type: 'Tipo', missed: 'Tiempo perdido (minutos)', status: 'Resultado', point: 'Punto', green: 'Bandera verde (permitido, sin punto)', points: 'Puntos', note: 'Nota', notePh: 'Nota opcional (nota del médico, quién aprobó…)', save: 'Guardar', cancel: 'Cancelar', edit: 'Editar', del: 'Borrar', confirm: '¿Borrar esta ocurrencia?', total: 'Puntos este año', greens: 'Banderas verdes', empty: 'Todavía no hay nada anotado.', now: 'Estás en', next: 'Siguiente paso en', chronic: 'Regla del contrato: 4 ocurrencias parciales (tarde o salida temprano) en 2 meses calendario suman 1 punto más. Consulta con tu delegado.', wiseHint: 'Puntos llenados según las reglas de Wise Foods (Apéndice E). Puedes cambiarlos.', otHint: 'Wise: ½ punto si te asignaron, 1 punto si te ofreciste. Cámbialo si hace falta.', privacy: 'Se guarda solo en este teléfono. No se envía nada a nuestro servidor. Es tu propio registro; el de la compañía es el oficial.', contract: 'Abrir el contrato',
    types: { callOff: 'Call-off (falta avisada)', late: 'Tarde', earlyNo: 'Salí temprano sin permiso', earlyOk: 'Salí temprano con permiso (sin puntos)', fmla: 'FMLA', refuseOT: 'No hice horas extra', threeOff: '3 off / 1 punto', other: 'Otro' } },
  pt: { title: 'Minhas faltas', intro: 'Anote cada dia em que você faltou, chegou atrasado ou saiu mais cedo, e acompanhe seus pontos.', company: 'Companhia', choose: 'Escolha…', year: 'Ano', add: 'Adicionar ocorrência', date: 'Data', type: 'Tipo', missed: 'Tempo perdido (minutos)', status: 'Resultado', point: 'Ponto', green: 'Bandeira verde (permitido, sem ponto)', points: 'Pontos', note: 'Nota', notePh: 'Nota opcional (atestado, quem autorizou…)', save: 'Salvar', cancel: 'Cancelar', edit: 'Editar', del: 'Apagar', confirm: 'Apagar esta ocorrência?', total: 'Pontos neste ano', greens: 'Bandeiras verdes', empty: 'Nada anotado ainda.', now: 'Você está em', next: 'Próximo passo em', chronic: 'Regra do contrato: 4 ocorrências parciais (atraso ou saída cedo) em 2 meses do calendário somam mais 1 ponto. Confirme com seu steward.', wiseHint: 'Pontos preenchidos pelas regras da Wise Foods (Apêndice E). Você pode mudar.', otHint: 'Wise: ½ ponto se foi escalado, 1 ponto se você se ofereceu. Mude se precisar.', privacy: 'Fica salvo só neste celular. Nada é enviado ao nosso servidor. É o seu registro; o da companhia é o oficial.', contract: 'Abrir o contrato',
    types: { callOff: 'Call-off (falta avisada)', late: 'Atraso', earlyNo: 'Saí cedo sem permissão', earlyOk: 'Saí cedo com permissão (sem ponto)', fmla: 'FMLA', refuseOT: 'Recusei hora extra', threeOff: '3 off / 1 ponto', other: 'Outro' } },
};
const KEY = 'sus-attendance';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { slug: '', items: [] }; } catch { return { slug: '', items: [] }; } };
const store = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const GREEN = { earlyOk: true, fmla: true };
const byMinutes = (m) => (m <= 90 ? 0.25 : m <= 330 ? 0.5 : 1); // Wise Appendix E.2

function defaults(type, minutes, wise) {
  if (GREEN[type]) return { flag: 'green', points: 0 };
  if (type === 'late' || type === 'earlyNo') return { flag: 'point', points: wise ? byMinutes(Number(minutes || 0)) : 0.5 };
  if (type === 'refuseOT') return { flag: 'point', points: 0.5 };
  return { flag: 'point', points: 1 };
}

export default function Attendance({ contracts }) {
  const { t: base, lang } = useLang(); const t = S[lang] || S.en;
  const [data, setData] = useState({ slug: '', items: [] });
  const [form, setForm] = useState(null);
  const [year, setYear] = useState(new Date().getFullYear());
  useEffect(() => { setData(load()); }, []);
  const put = (next) => { setData(next); store(next); };
  const c = contracts.find((x) => x.slug === data.slug);
  const wise = Boolean(c?.wiseRules);

  const blank = () => ({ date: today(), type: 'callOff', minutes: '', note: '', ...defaults('callOff', 0, wise) });
  const change = (k) => (e) => {
    const v = e.target.value; const next = { ...form, [k]: v };
    if (k === 'type' || k === 'minutes') Object.assign(next, defaults(next.type, next.minutes, wise));
    if (k === 'flag') next.points = v === 'green' ? 0 : (Number(form.points) || defaults(form.type, form.minutes, wise).points || 1);
    setForm(next);
  };
  const save = (e) => {
    e.preventDefault();
    const item = { ...form, id: form.id || Date.now(), points: form.flag === 'green' ? 0 : Number(form.points || 0) };
    put({ ...data, items: [...data.items.filter((x) => x.id !== item.id), item].sort((a, b) => b.date.localeCompare(a.date)) });
    setForm(null);
  };
  const del = (id) => { if (window.confirm(t.confirm)) put({ ...data, items: data.items.filter((x) => x.id !== id) }); };

  const items = data.items.filter((x) => x.date.startsWith(String(year)));
  const total = items.reduce((x, i) => x + (i.flag === 'green' ? 0 : Number(i.points || 0)), 0);
  const greens = items.filter((i) => i.flag === 'green').length;
  const steps = c?.steps || [];
  const reached = [...steps].reverse().find(([n]) => total >= n);
  const next = steps.find(([n]) => total < n);
  const chronic = useMemo(() => {
    if (!wise) return false;
    const months = {};
    for (const i of items) if (i.flag !== 'green' && (i.type === 'late' || i.type === 'earlyNo') && Number(i.points) < 1) { const m = i.date.slice(0, 7); months[m] = (months[m] || 0) + 1; }
    return Object.keys(months).some((m) => { const d = new Date(`${m}-15`); d.setMonth(d.getMonth() - 1); const prev = d.toISOString().slice(0, 7); return months[m] + (months[prev] || 0) >= 4 || months[m] >= 4; });
  }, [items, wise]);
  const years = [...new Set([new Date().getFullYear(), ...data.items.map((i) => Number(i.date.slice(0, 4)))])].sort((a, b) => b - a);
  const loc = lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-US' : 'en-US';
  const fmt = (s) => new Date(`${s}T12:00:00`).toLocaleDateString(loc, { weekday: 'short', month: 'short', day: 'numeric' });
  const pts = (n) => Number(n).toLocaleString(loc, { maximumFractionDigits: 2 });

  return (
    <div className="page hours-page att-page">
      <Header backHref="/" />
      <main className="wrap">
        <h1>📋 {t.title}</h1>
        <p className="muted">{t.intro}</p>
        <section className="tool">
          <div className="row2">
            <label>{t.company}<select value={data.slug} onChange={(e) => put({ ...data, slug: e.target.value })}><option value="">{t.choose}</option>{contracts.map((x) => <option key={x.slug} value={x.slug}>{x.employer}{x.location ? ` (${x.location})` : ''}</option>)}</select></label>
            <label>{t.year}<select value={year} onChange={(e) => setYear(Number(e.target.value))}>{years.map((y) => <option key={y}>{y}</option>)}</select></label>
          </div>
          <div className={`att-total ${reached && reached[0] >= 14 ? 'hot' : ''}`}>
            <p><span>{t.total}</span><b>{pts(total)}</b></p>
            <p><span>{t.greens}</span><b className="g">{greens}</b></p>
          </div>
          {reached ? <p>{t.now} <b>{reached[0]}</b>: {base.steps?.[reached[1]] || reached[1]}</p> : null}
          {next ? <p>{t.next} <b>{next[0]}</b>: {base.steps?.[next[1]] || next[1]}</p> : null}
          {chronic ? <p className="warn">⚠️ {t.chronic}</p> : null}
          {c ? <a href={`/c/${c.slug}`}>{t.contract}</a> : null}
        </section>

        {!form ? <button type="button" className="btn-in" onClick={() => setForm(blank())}>＋ {t.add}</button> : (
          <form className="tool hours-form" onSubmit={save}>
            <div className="row2">
              <label>{t.date}<input type="date" value={form.date} onChange={change('date')} required /></label>
              <label>{t.type}<select value={form.type} onChange={change('type')}>{TYPES.map((k) => <option key={k} value={k}>{t.types[k]}</option>)}</select></label>
            </div>
            {form.type === 'late' || form.type === 'earlyNo' ? <label>{t.missed}<input type="number" inputMode="numeric" min="0" max="900" step="5" value={form.minutes} onChange={change('minutes')} /></label> : null}
            <label>{t.status}
              <select value={form.flag} onChange={change('flag')}><option value="point">🔴 {t.point}</option><option value="green">🟢 {t.green}</option></select>
            </label>
            {form.flag === 'point' ? <label>{t.points}<input type="number" inputMode="decimal" min="0" max="5" step="0.25" value={form.points} onChange={change('points')} /></label> : null}
            {wise && form.flag === 'point' ? <p className="tool-note">{form.type === 'refuseOT' ? t.otHint : t.wiseHint}</p> : null}
            <label>{t.note}<input value={form.note || ''} onChange={change('note')} placeholder={t.notePh} maxLength={120} /></label>
            <div className="bc-actions"><button type="submit">{t.save}</button><button type="button" className="ghost" onClick={() => setForm(null)}>{t.cancel}</button></div>
          </form>
        )}

        {items.length ? (
          <ul className="att-list">
            {items.map((i) => (
              <li key={i.id} className={i.flag === 'green' ? 'green' : 'red'}>
                <button type="button" className="day" onClick={() => setForm({ ...i })} aria-label={t.edit}>
                  <span><b>{fmt(i.date)}</b> · {t.types[i.type]}{i.minutes && (i.type === 'late' || i.type === 'earlyNo') ? ` · ${i.minutes} min` : ''}</span>
                  {i.note ? <small>{i.note}</small> : null}
                </button>
                <span className="badge">{i.flag === 'green' ? '🟢' : `${pts(i.points)} pt`}</span>
                <button type="button" className="bc-del" onClick={() => del(i.id)} aria-label={t.del}>🗑</button>
              </li>
            ))}
          </ul>
        ) : <p className="muted">{t.empty}</p>}
        <p className="tool-note">🔒 {t.privacy}</p>
      </main>
    </div>
  );
}
