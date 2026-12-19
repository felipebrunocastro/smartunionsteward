'use client';
// Personal hours log: clock in / out, early leave reason, and an overtime estimate by the contract's rules.
// Everything is kept only in this phone's browser storage.
import { useEffect, useMemo, useState } from 'react';
import { useLang } from './Lang.jsx';
import { Header } from './Chrome.jsx';
import { weekTotals } from '../lib/hours.js';

const S = {
  en: { title: 'My hours', intro: 'Log when you start and stop work to see your hours and overtime for the week.', company: 'Company', position: 'Position', positionPh: 'Your job', sched: 'Scheduled hours per shift', weekStart: 'Week starts on', sun: 'Sunday', mon: 'Monday', full: 'I worked all my scheduled hours this week', inNow: 'Clock in now', outNow: 'Clock out now', working: 'Working since', add: 'Add a day by hand', date: 'Date', start: 'Start', end: 'End', brk: 'Unpaid break (minutes)', early: 'I left early', reason: 'Why?', own: 'My own decision', auth: 'Authorized by supervisor', noauth: 'Not authorized', point: 'Will I get an attendance point?', yes: 'Yes', no: 'No', unknown: "Don't know", save: 'Save', week: 'Week of', worked: 'Worked', regular: 'Regular', ot: 'Overtime 1.5x', dbl: 'Double time', pay: 'Estimated gross pay', del: 'Delete', confirm: 'Delete this day?', empty: 'No days logged yet.', rules: 'Overtime rules in this contract', estimate: 'This is an estimate from the contract; your paycheck may differ. Saved only on this phone, nothing is sent to our server.', contract: 'Open the contract', choose: 'Choose…', other: 'Other / not listed', h: 'h' },
  es: { title: 'Mis horas', intro: 'Anota cuándo empiezas y terminas de trabajar para ver tus horas y horas extra de la semana.', company: 'Compañía', position: 'Puesto', positionPh: 'Tu puesto', sched: 'Horas programadas por turno', weekStart: 'La semana empieza el', sun: 'Domingo', mon: 'Lunes', full: 'Trabajé todas mis horas programadas esta semana', inNow: 'Marcar entrada ahora', outNow: 'Marcar salida ahora', working: 'Trabajando desde', add: 'Agregar un día a mano', date: 'Fecha', start: 'Entrada', end: 'Salida', brk: 'Descanso sin pago (minutos)', early: 'Salí temprano', reason: '¿Por qué?', own: 'Decisión propia', auth: 'Autorizado por el supervisor', noauth: 'No autorizado', point: '¿Me van a dar un punto de asistencia?', yes: 'Sí', no: 'No', unknown: 'No sé', save: 'Guardar', week: 'Semana del', worked: 'Trabajadas', regular: 'Regulares', ot: 'Horas extra 1.5x', dbl: 'Doble tiempo', pay: 'Pago bruto estimado', del: 'Borrar', confirm: '¿Borrar este día?', empty: 'Todavía no hay días anotados.', rules: 'Reglas de horas extra de este contrato', estimate: 'Es un cálculo según el contrato; tu cheque puede ser diferente. Se guarda solo en este teléfono, no se envía nada a nuestro servidor.', contract: 'Abrir el contrato', choose: 'Elige…', other: 'Otro / no aparece', h: 'h' },
  pt: { title: 'Minhas horas', intro: 'Anote quando começa e termina de trabalhar para ver suas horas e horas extras da semana.', company: 'Companhia', position: 'Posição', positionPh: 'Sua função', sched: 'Horas programadas por turno', weekStart: 'A semana começa no', sun: 'Domingo', mon: 'Segunda', full: 'Trabalhei todas as minhas horas programadas nesta semana', inNow: 'Bater entrada agora', outNow: 'Bater saída agora', working: 'Trabalhando desde', add: 'Adicionar um dia manualmente', date: 'Data', start: 'Entrada', end: 'Saída', brk: 'Intervalo não pago (minutos)', early: 'Saí mais cedo', reason: 'Por quê?', own: 'Decisão própria', auth: 'Autorizado pelo supervisor', noauth: 'Não autorizado', point: 'Vou levar ponto de assiduidade?', yes: 'Sim', no: 'Não', unknown: 'Não sei', save: 'Salvar', week: 'Semana de', worked: 'Trabalhadas', regular: 'Normais', ot: 'Hora extra 1,5x', dbl: 'Hora em dobro', pay: 'Pagamento bruto estimado', del: 'Apagar', confirm: 'Apagar este dia?', empty: 'Nenhum dia anotado ainda.', rules: 'Regras de hora extra deste contrato', estimate: 'É uma estimativa pelo contrato; o seu cheque pode ser diferente. Fica salvo só neste celular, nada é enviado ao nosso servidor.', contract: 'Abrir o contrato', choose: 'Escolha…', other: 'Outra / não está na lista', h: 'h' },
};
const KEY = 'sus-hours';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { setup: {}, days: [], open: null }; } catch { return { setup: {}, days: [], open: null }; } };
const store = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const hours = (day) => {
  const [a, b] = [day.start, day.end].map((x) => { const [h, m] = x.split(':').map(Number); return h * 60 + m; });
  let mins = b - a; if (mins <= 0) mins += 1440; // shift past midnight
  return Math.max(0, mins - Number(day.brk || 0)) / 60;
};
const weekKey = (dateStr, startDay) => { const d = new Date(`${dateStr}T12:00:00`); const back = (d.getDay() - startDay + 7) % 7; d.setDate(d.getDate() - back); return ymd(d); };
const rateOn = (c, rowIdx, dateStr) => {
  const row = c?.rows?.[rowIdx]; if (!row) return null;
  let r = null; c.effective.forEach((e, i) => { if (e <= dateStr && row.rates[i] != null) r = row.rates[i]; });
  return r;
};

export default function Hours({ contracts }) {
  const { lang } = useLang(); const t = S[lang] || S.en;
  const [data, setData] = useState({ setup: {}, days: [], open: null });
  const [form, setForm] = useState(null);
  useEffect(() => { setData(load()); }, []);
  const put = (next) => { setData(next); store(next); };
  const setup = data.setup;
  const c = contracts.find((x) => x.slug === setup.slug);
  const rule = c?.rule;
  const setS = (k, v) => put({ ...data, setup: { ...setup, [k]: v } });
  const blank = () => ({ date: ymd(new Date()), start: '07:00', end: '15:30', brk: String(rule?.breakMin ?? 30), early: false, reason: 'own', point: 'unknown' });

  const clockIn = () => { const n = new Date(); put({ ...data, open: { date: ymd(n), start: hm(n) } }); };
  const clockOut = () => { const n = new Date(); setForm({ ...blank(), date: data.open.date, start: data.open.start, end: hm(n) }); };
  const saveDay = (e) => {
    e.preventDefault();
    const day = { ...form, id: Date.now() };
    put({ ...data, open: data.open && form.date === data.open.date && form.start === data.open.start ? null : data.open, days: [...data.days.filter((d) => d.id !== form.id), day].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)) });
    setForm(null);
  };
  const del = (id) => { if (window.confirm(t.confirm)) put({ ...data, days: data.days.filter((d) => d.id !== id) }); };

  const weeks = useMemo(() => {
    const g = {};
    for (const d of data.days) (g[weekKey(d.date, Number(setup.weekStart || 0))] ||= []).push(d);
    return Object.entries(g).sort((a, b) => b[0].localeCompare(a[0]));
  }, [data.days, setup.weekStart]);
  const fmtDate = (s) => new Date(`${s}T12:00:00`).toLocaleDateString(lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-US' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const f = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <div className="page hours-page">
      <Header backHref="/" />
      <main className="wrap">
        <h1>⏱ {t.title}</h1>
        <p className="muted">{t.intro}</p>

        <section className="tool">
          <label>{t.company}
            <select value={setup.slug || ''} onChange={(e) => put({ ...data, setup: { ...setup, slug: e.target.value, row: '' } })}>
              <option value="">{t.choose}</option>
              {contracts.map((x) => <option key={x.slug} value={x.slug}>{x.employer}{x.location ? ` (${x.location})` : ''}</option>)}
            </select>
          </label>
          {c ? (
            <>
              <label>{t.position}
                {c.rows.length ? (
                  <select value={setup.row ?? ''} onChange={(e) => setS('row', e.target.value)}>
                    <option value="">{t.choose}</option>
                    {c.rows.map((r, i) => <option key={i} value={i}>{r.label}</option>)}
                    <option value="other">{t.other}</option>
                  </select>
                ) : null}
                {!c.rows.length || setup.row === 'other' ? <input value={setup.position || ''} onChange={(e) => setS('position', e.target.value)} placeholder={t.positionPh} maxLength={60} /> : null}
              </label>
              <div className="row2">
                {rule?.daily === 'scheduled' ? (
                  <label>{t.sched}<select value={setup.sched || '8'} onChange={(e) => setS('sched', e.target.value)}><option>8</option><option>10</option><option>12</option></select></label>
                ) : null}
                <label>{t.weekStart}<select value={setup.weekStart || '0'} onChange={(e) => setS('weekStart', e.target.value)}><option value="0">{t.sun}</option><option value="1">{t.mon}</option></select></label>
              </div>
              {rule?.dailyNeedsFullWeek ? <label className="check"><input type="checkbox" checked={setup.full !== false} onChange={(e) => setS('full', e.target.checked)} /> {t.full}</label> : null}
              {rule?.note ? <details><summary>{t.rules}</summary><p className="tool-note">{rule.note[lang] || rule.note.en}</p><a href={`/c/${c.slug}`}>{t.contract}</a></details> : null}
            </>
          ) : null}
        </section>

        {c ? (
          <section className="tool clock">
            {data.open ? (
              <>
                <p className="big">{t.working} <b>{data.open.start}</b> · {fmtDate(data.open.date)}</p>
                <button type="button" className="btn-out" onClick={clockOut}>■ {t.outNow}</button>
              </>
            ) : <button type="button" className="btn-in" onClick={clockIn}>▶ {t.inNow}</button>}
            {!form ? <button type="button" className="link" onClick={() => setForm(blank())}>+ {t.add}</button> : null}
          </section>
        ) : null}

        {form ? (
          <form className="tool hours-form" onSubmit={saveDay}>
            <label>{t.date}<input type="date" value={form.date} onChange={f('date')} required /></label>
            <div className="row2">
              <label>{t.start}<input type="time" value={form.start} onChange={f('start')} required /></label>
              <label>{t.end}<input type="time" value={form.end} onChange={f('end')} required /></label>
            </div>
            <label>{t.brk}<input type="number" min="0" max="240" step="5" value={form.brk} onChange={f('brk')} /></label>
            <label className="check"><input type="checkbox" checked={form.early} onChange={f('early')} /> {t.early}</label>
            {form.early ? (
              <>
                <label>{t.reason}<select value={form.reason} onChange={f('reason')}><option value="own">{t.own}</option><option value="auth">{t.auth}</option><option value="noauth">{t.noauth}</option></select></label>
                <label>{t.point}<select value={form.point} onChange={f('point')}><option value="unknown">{t.unknown}</option><option value="yes">{t.yes}</option><option value="no">{t.no}</option></select></label>
              </>
            ) : null}
            <div className="bc-actions"><button type="submit">{t.save}</button><button type="button" className="ghost" onClick={() => setForm(null)}>✕</button></div>
          </form>
        ) : null}

        {weeks.length ? weeks.map(([wk, days]) => {
          const tot = rule ? weekTotals(days.map((d) => ({ worked: hours(d), breakH: Number(d.brk || 0) / 60 })), rule, { scheduled: setup.sched || 8, fullWeek: setup.full !== false }) : null;
          const rate = c && setup.row !== '' && setup.row !== 'other' ? rateOn(c, Number(setup.row), days[days.length - 1].date) : null;
          const pay = tot && rate ? tot.regular * rate + tot.ot * rate * 1.5 + tot.dbl * rate * 2 : null;
          return (
            <section key={wk} className="tool week">
              <h2>{t.week} {fmtDate(wk)}</h2>
              <ul className="days">
                {days.map((d) => (
                  <li key={d.id}>
                    <span>{fmtDate(d.date)} · {d.start}–{d.end} · <b>{hours(d).toFixed(2)} {t.h}</b>{d.early ? ` · ↩ ${t[d.reason]}${d.point !== 'unknown' ? ` · ${t.point.replace('?', '')}: ${t[d.point]}` : ''}` : ''}</span>
                    <button type="button" className="bc-del" onClick={() => del(d.id)} aria-label={t.del}>🗑</button>
                  </li>
                ))}
              </ul>
              {tot ? (
                <div className="totals">
                  <p>{t.worked}: <b>{tot.worked} {t.h}</b></p>
                  <p>{t.regular}: <b>{tot.regular} {t.h}</b></p>
                  <p>{t.ot}: <b>{tot.ot} {t.h}</b></p>
                  {rule.double ? <p>{t.dbl}: <b>{tot.dbl} {t.h}</b></p> : null}
                  {pay != null ? <p>{t.pay}: <b>${pay.toFixed(2)}</b> <small>(${rate.toFixed(2)}/{t.h})</small></p> : null}
                </div>
              ) : null}
            </section>
          );
        }) : (c ? <p className="muted">{t.empty}</p> : null)}

        <p className="tool-note">🔒 {t.estimate}</p>
      </main>
    </div>
  );
}
