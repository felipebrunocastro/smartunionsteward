'use client';
// Personal hours log: clock in / out, early leave reason, and an overtime estimate by the contract's rules.
// Everything is kept only in this phone's browser storage.
import { useEffect, useMemo, useState } from 'react';
import { useLang } from './Lang.jsx';
import { Header } from './Chrome.jsx';
import { weekTotals } from '../lib/hours.js';

const S = {
  en: { dedHelp: 'How do I find my %?', dedTitle: 'Find your average deductions', dedText: 'Look at your last 3 or 4 paychecks. On each one, find the gross pay (before deductions) and the net pay (what you actually got). Type them below and we work out your average. Taxes, union dues and insurance change a little each week, so 3 or 4 checks give a better number than 1.', dedGross: 'Gross', dedNet: 'Net', dedCheck: 'Check', dedAvg: 'Your average deductions', dedUse: 'Use this %', dedClose: 'Close', dedHow: 'Formula: (gross − net) ÷ gross × 100. Example: gross $1,000 and net $770 → 23%.', shift: 'Shift', shiftNote: 'Shift premium', grpCompany: 'Company and position', grpSheets: 'Timesheets', grpPay: 'Pay settings', grpPrefs: 'Preferences', otOn: 'Overtime', otOnHelp: 'Calculate overtime with the contract rules', fmt: 'Duration format', fmtHm: '8h 30m', fmtDec: '8.50 h', askDel: 'Ask before deleting', defTag: 'Default tag', rate: 'Hourly rate (optional)', ratePh: 'From table', deduct: 'Deductions % (taxes, dues, insurance)', breakStart: 'Start break', breakEnd: 'End break', onBreak: 'On break', onClock: 'On the clock', tag: 'Tag', note: 'Note', notePh: 'Optional note', tags: { regular: 'Regular work', ot: 'Overtime shift', holiday: 'Holiday', training: 'Training', other: 'Other' }, shifts: 'shifts', net: 'Estimated take-home', export: 'Export (CSV)', settings: 'Settings', edit: 'Edit', title: 'My hours', intro: 'Log when you start and stop work to see your hours and overtime for the week.', company: 'Company', position: 'Position', positionPh: 'Your job', sched: 'Scheduled hours per shift', weekStart: 'Week starts on', sun: 'Sunday', mon: 'Monday', full: 'I worked all my scheduled hours this week', inNow: 'Clock in now', outNow: 'Clock out now', working: 'Working since', add: 'Add a day by hand', date: 'Date', start: 'Start', end: 'End', brk: 'Unpaid break (minutes)', early: 'I left early', reason: 'Why?', own: 'My own decision', auth: 'Authorized by supervisor', noauth: 'Not authorized', point: 'Will I get an attendance point?', yes: 'Yes', no: 'No', unknown: "Don't know", save: 'Save', week: 'Week of', worked: 'Worked', regular: 'Regular', ot: 'Overtime 1.5x', dbl: 'Double time', pay: 'Estimated gross pay', del: 'Delete', confirm: 'Delete this day?', empty: 'No days logged yet.', rules: 'Overtime rules in this contract', estimate: 'This is an estimate from the contract; your paycheck may differ. Saved only on this phone, nothing is sent to our server.', contract: 'Open the contract', choose: 'Choose…', other: 'Other / not listed', h: 'h' },
  es: { dedHelp: '¿Cómo saco mi %?', dedTitle: 'Calcula tu promedio de descuentos', dedText: 'Mira tus últimos 3 o 4 cheques. En cada uno busca el pago bruto (antes de descuentos) y el pago neto (lo que realmente recibiste). Escríbelos abajo y sacamos tu promedio. Los impuestos, las cuotas del sindicato y el seguro cambian un poco cada semana, por eso 3 o 4 cheques dan un número mejor que 1.', dedGross: 'Bruto', dedNet: 'Neto', dedCheck: 'Cheque', dedAvg: 'Tu promedio de descuentos', dedUse: 'Usar este %', dedClose: 'Cerrar', dedHow: 'Fórmula: (bruto − neto) ÷ bruto × 100. Ejemplo: bruto $1,000 y neto $770 → 23%.', shift: 'Turno', shiftNote: 'Diferencial de turno', grpCompany: 'Compañía y puesto', grpSheets: 'Hojas de horas', grpPay: 'Pago', grpPrefs: 'Preferencias', otOn: 'Horas extra', otOnHelp: 'Calcular horas extra con las reglas del contrato', fmt: 'Formato de duración', fmtHm: '8h 30m', fmtDec: '8.50 h', askDel: 'Preguntar antes de borrar', defTag: 'Etiqueta por defecto', rate: 'Pago por hora (opcional)', ratePh: 'De la tabla', deduct: 'Descuentos % (impuestos, cuotas, seguro)', breakStart: 'Iniciar descanso', breakEnd: 'Terminar descanso', onBreak: 'En descanso', onClock: 'Trabajando', tag: 'Etiqueta', note: 'Nota', notePh: 'Nota opcional', tags: { regular: 'Trabajo regular', ot: 'Turno extra', holiday: 'Feriado', training: 'Entrenamiento', other: 'Otro' }, shifts: 'turnos', net: 'Pago neto estimado', export: 'Exportar (CSV)', settings: 'Ajustes', edit: 'Editar', title: 'Mis horas', intro: 'Anota cuándo empiezas y terminas de trabajar para ver tus horas y horas extra de la semana.', company: 'Compañía', position: 'Puesto', positionPh: 'Tu puesto', sched: 'Horas programadas por turno', weekStart: 'La semana empieza el', sun: 'Domingo', mon: 'Lunes', full: 'Trabajé todas mis horas programadas esta semana', inNow: 'Marcar entrada ahora', outNow: 'Marcar salida ahora', working: 'Trabajando desde', add: 'Agregar un día a mano', date: 'Fecha', start: 'Entrada', end: 'Salida', brk: 'Descanso sin pago (minutos)', early: 'Salí temprano', reason: '¿Por qué?', own: 'Decisión propia', auth: 'Autorizado por el supervisor', noauth: 'No autorizado', point: '¿Me van a dar un punto de asistencia?', yes: 'Sí', no: 'No', unknown: 'No sé', save: 'Guardar', week: 'Semana del', worked: 'Trabajadas', regular: 'Regulares', ot: 'Horas extra 1.5x', dbl: 'Doble tiempo', pay: 'Pago bruto estimado', del: 'Borrar', confirm: '¿Borrar este día?', empty: 'Todavía no hay días anotados.', rules: 'Reglas de horas extra de este contrato', estimate: 'Es un cálculo según el contrato; tu cheque puede ser diferente. Se guarda solo en este teléfono, no se envía nada a nuestro servidor.', contract: 'Abrir el contrato', choose: 'Elige…', other: 'Otro / no aparece', h: 'h' },
  pt: { dedHelp: 'Como acho meu %?', dedTitle: 'Calcule a média dos seus descontos', dedText: 'Pegue seus últimos 3 ou 4 cheques. Em cada um, veja o pagamento bruto (antes dos descontos) e o líquido (o que você recebeu de fato). Digite abaixo e a gente calcula a sua média. Impostos, sindicato e seguro mudam um pouco toda semana, por isso 3 ou 4 cheques dão um número melhor que 1.', dedGross: 'Bruto', dedNet: 'Líquido', dedCheck: 'Cheque', dedAvg: 'Sua média de descontos', dedUse: 'Usar este %', dedClose: 'Fechar', dedHow: 'Fórmula: (bruto − líquido) ÷ bruto × 100. Exemplo: bruto $1.000 e líquido $770 → 23%.', shift: 'Turno', shiftNote: 'Adicional de turno', grpCompany: 'Companhia e posição', grpSheets: 'Folhas de horas', grpPay: 'Pagamento', grpPrefs: 'Preferências', otOn: 'Hora extra', otOnHelp: 'Calcular hora extra pelas regras do contrato', fmt: 'Formato da duração', fmtHm: '8h 30m', fmtDec: '8,50 h', askDel: 'Perguntar antes de apagar', defTag: 'Etiqueta padrão', rate: 'Valor por hora (opcional)', ratePh: 'Da tabela', deduct: 'Descontos % (impostos, sindicato, seguro)', breakStart: 'Iniciar intervalo', breakEnd: 'Terminar intervalo', onBreak: 'Em intervalo', onClock: 'Trabalhando', tag: 'Etiqueta', note: 'Nota', notePh: 'Nota opcional', tags: { regular: 'Trabalho normal', ot: 'Turno extra', holiday: 'Feriado', training: 'Treinamento', other: 'Outro' }, shifts: 'turnos', net: 'Pagamento líquido estimado', export: 'Exportar (CSV)', settings: 'Configurações', edit: 'Editar', title: 'Minhas horas', intro: 'Anote quando começa e termina de trabalhar para ver suas horas e horas extras da semana.', company: 'Companhia', position: 'Posição', positionPh: 'Sua função', sched: 'Horas programadas por turno', weekStart: 'A semana começa no', sun: 'Domingo', mon: 'Segunda', full: 'Trabalhei todas as minhas horas programadas nesta semana', inNow: 'Bater entrada agora', outNow: 'Bater saída agora', working: 'Trabalhando desde', add: 'Adicionar um dia manualmente', date: 'Data', start: 'Entrada', end: 'Saída', brk: 'Intervalo não pago (minutos)', early: 'Saí mais cedo', reason: 'Por quê?', own: 'Decisão própria', auth: 'Autorizado pelo supervisor', noauth: 'Não autorizado', point: 'Vou levar ponto de assiduidade?', yes: 'Sim', no: 'Não', unknown: 'Não sei', save: 'Salvar', week: 'Semana de', worked: 'Trabalhadas', regular: 'Normais', ot: 'Hora extra 1,5x', dbl: 'Hora em dobro', pay: 'Pagamento bruto estimado', del: 'Apagar', confirm: 'Apagar este dia?', empty: 'Nenhum dia anotado ainda.', rules: 'Regras de hora extra deste contrato', estimate: 'É uma estimativa pelo contrato; o seu cheque pode ser diferente. Fica salvo só neste celular, nada é enviado ao nosso servidor.', contract: 'Abrir o contrato', choose: 'Escolha…', other: 'Outra / não está na lista', h: 'h' },
};
const KEY = 'sus-hours';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { setup: {}, days: [], open: null }; } catch { return { setup: {}, days: [], open: null }; } };
const store = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const durHm = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h${pad(m % 60)}`; };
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
  const [now, setNow] = useState(Date.now());
  const [showSet, setShowSet] = useState(false);
  const [ded, setDed] = useState(null);
  useEffect(() => { const d = load(); setShowSet(!d.setup?.slug || d.setup.row === undefined || d.setup.row === ''); setData(d); const id = setInterval(() => setNow(Date.now()), 20000); return () => clearInterval(id); }, []);
  const put = (next) => { setData(next); store(next); };
  const setup = data.setup;
  const c = contracts.find((x) => x.slug === setup.slug);
  const rule = c?.rule;
  const setS = (k, v) => put({ ...data, setup: { ...setup, [k]: v } });
  const dur = durHm; // always hours and minutes, e.g. 8h30
  const otOn = setup.ot !== false;
  const blank = () => ({ date: ymd(new Date()), start: '07:00', end: '15:30', brk: String(rule?.breakMin ?? 30), tag: setup.defTag || 'regular', shift: setup.shift || '', note: '', early: false, reason: 'own', point: 'unknown' });

  // Live clock: open = { t0, breakMs, breakAt }
  const open = data.open && data.open.t0 ? data.open : null;
  const breakMs = open ? open.breakMs + (open.breakAt ? now - open.breakAt : 0) : 0;
  const onClock = open ? (now - open.t0 - breakMs) / 3600000 : 0;
  const clockIn = () => put({ ...data, open: { t0: Date.now(), breakMs: 0, breakAt: null } });
  const toggleBreak = () => {
    const n = Date.now();
    put({ ...data, open: open.breakAt ? { ...open, breakMs: open.breakMs + (n - open.breakAt), breakAt: null } : { ...open, breakAt: n } });
  };
  const clockOut = () => {
    const n = new Date(); const s0 = new Date(open.t0);
    const mins = Math.round(breakMs / 60000);
    setForm({ ...blank(), date: ymd(s0), start: hm(s0), end: hm(n), brk: String(mins || rule?.breakMin || 0), fromClock: true });
  };
  const saveDay = (e) => {
    e.preventDefault();
    const day = { ...form, id: form.id || Date.now() }; delete day.fromClock;
    put({ ...data, open: form.fromClock ? null : data.open, days: [...data.days.filter((d) => d.id !== day.id), day].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)) });
    setForm(null);
  };
  const del = (id) => { if (setup.askDel === false || window.confirm(t.confirm)) put({ ...data, days: data.days.filter((d) => d.id !== id) }); };

  const weeks = useMemo(() => {
    const g = {};
    for (const d of data.days) (g[weekKey(d.date, Number(setup.weekStart || 0))] ||= []).push(d);
    return Object.entries(g).sort((a, b) => b[0].localeCompare(a[0]));
  }, [data.days, setup.weekStart]);
  const loc = lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-US' : 'en-US';
  const fmtDate = (s) => new Date(`${s}T12:00:00`).toLocaleDateString(loc, { weekday: 'short', month: 'short', day: 'numeric' });
  const shortDate = (s) => new Date(`${s}T12:00:00`).toLocaleDateString(loc, { month: 'short', day: 'numeric' });
  const weekEnd = (wk) => { const d = new Date(`${wk}T12:00:00`); d.setDate(d.getDate() + 6); return ymd(d); };
  const f = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const exportCsv = async () => {
    const rows = [['date', 'start', 'end', 'unpaid_break_min', 'hours', 'tag', 'left_early', 'reason', 'point', 'note']];
    for (const d of data.days) rows.push([d.date, d.start, d.end, d.brk, durHm(hours(d)), d.tag || 'regular', d.early ? 'yes' : 'no', d.early ? d.reason : '', d.early ? d.point : '', (d.note || '').replace(/"/g, "'")]);
    const csv = rows.map((r) => r.map((x) => `"${x ?? ''}"`).join(',')).join('\n');
    const file = new File([csv], 'my-hours.csv', { type: 'text/csv' });
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: t.title }); return; } } catch { /* fall back to download */ }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = 'my-hours.csv'; a.click();
  };

  return (
    <div className="page hours-page">
      <Header backHref="/" />
      <main className="wrap">
        <h1>⏱ {t.title}</h1>
        <p className="muted">{t.intro}</p>

        <details className="tool settings" open={showSet} onToggle={(e) => setShowSet(e.currentTarget.open)}>
          <summary>⚙️ {t.settings}{c ? ` · ${c.employer}` : ''}</summary>
          <h3 className="grp">{t.grpCompany}</h3>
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
              <h3 className="grp">{t.grpSheets}</h3>
              <div className="row2">
                {rule?.daily === 'scheduled' ? (
                  <label>{t.sched}<select value={setup.sched || '8'} onChange={(e) => setS('sched', e.target.value)}><option>8</option><option>10</option><option>12</option></select></label>
                ) : null}
                <label>{t.weekStart}<select value={setup.weekStart || '0'} onChange={(e) => setS('weekStart', e.target.value)}><option value="0">{t.sun}</option><option value="1">{t.mon}</option></select></label>
              </div>
              {c.shifts.length ? (
                <label>{t.shift}<select value={setup.shift || c.shifts[0].id} onChange={(e) => setS('shift', e.target.value)}>{c.shifts.map((x) => <option key={x.id} value={x.id}>{x.label[lang] || x.label.en}{x.prem ? ` (+$${x.prem.toFixed(2)}/h)` : ''}</option>)}</select></label>
              ) : null}
              <h3 className="grp">{t.grpPay}</h3>
              <div className="row2">
                <label>{t.rate}<input type="number" inputMode="decimal" step="0.01" min="0" value={setup.rate || ''} onChange={(e) => setS('rate', e.target.value)} placeholder={t.ratePh} /></label>
                <label>{t.deduct}<input type="number" inputMode="decimal" step="0.1" min="0" max="80" value={setup.deduct || ''} onChange={(e) => setS('deduct', e.target.value)} placeholder="0" /><button type="button" className="help" onClick={() => setDed([{ g: '', n: '' }, { g: '', n: '' }, { g: '', n: '' }, { g: '', n: '' }])}>ⓘ {t.dedHelp}</button></label>
              </div>
              <label className="check switch"><input type="checkbox" checked={otOn} onChange={(e) => setS('ot', e.target.checked)} /> <span><b>{t.otOn}</b><br /><small>{t.otOnHelp}</small></span></label>
              {rule?.dailyNeedsFullWeek ? <label className="check"><input type="checkbox" checked={setup.full !== false} onChange={(e) => setS('full', e.target.checked)} /> {t.full}</label> : null}
              <h3 className="grp">{t.grpPrefs}</h3>
              <div className="row2">
                <label>{t.defTag}<select value={setup.defTag || 'regular'} onChange={(e) => setS('defTag', e.target.value)}>{Object.entries(t.tags).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              </div>
              <label className="check switch"><input type="checkbox" checked={setup.askDel !== false} onChange={(e) => setS('askDel', e.target.checked)} /> <b>{t.askDel}</b></label>
              {rule?.note ? <details><summary>{t.rules}</summary><p className="tool-note">{rule.note[lang] || rule.note.en}</p><a href={`/c/${c.slug}`}>{t.contract}</a></details> : null}
            </>
          ) : null}
        </details>

        {c ? (
          <section className="tool clock">
            {open ? (
              <>
                <p className="muted">{open.breakAt ? `☕ ${t.onBreak}` : t.onClock} · {t.working} {hm(new Date(open.t0))}</p>
                <p className="timer">{dur(onClock)}</p>
                <div className="row2">
                  <button type="button" className="btn-break" onClick={toggleBreak}>{open.breakAt ? `▶ ${t.breakEnd}` : `☕ ${t.breakStart}`}</button>
                  <button type="button" className="btn-out" onClick={clockOut}>■ {t.outNow}</button>
                </div>
              </>
            ) : <button type="button" className="btn-in" onClick={clockIn}>▶ {t.inNow}</button>}
            {!form ? <button type="button" className="link" onClick={() => setForm(blank())}>+ {t.add}</button> : null}
          </section>
        ) : null}

        {form ? (
          <form className="tool hours-form" onSubmit={saveDay}>
            <p className="timer small">{dur(hours(form))}</p>
            <label>{t.date}<input type="date" value={form.date} onChange={f('date')} required /></label>
            <div className="row2">
              <label>{t.start}<input type="time" value={form.start} onChange={f('start')} required /></label>
              <label>{t.end}<input type="time" value={form.end} onChange={f('end')} required /></label>
            </div>
            <div className="row2">
              <label>{t.brk}<input type="number" min="0" max="240" step="5" value={form.brk} onChange={f('brk')} /></label>
              <label>{t.tag}<select value={form.tag || 'regular'} onChange={f('tag')}>{Object.entries(t.tags).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            </div>
            {c?.shifts.length ? (
              <label>{t.shift}<select value={form.shift || setup.shift || c.shifts[0].id} onChange={f('shift')}>{c.shifts.map((x) => <option key={x.id} value={x.id}>{x.label[lang] || x.label.en}{x.prem ? ` (+$${x.prem.toFixed(2)}/h)` : ''}</option>)}</select></label>
            ) : null}
            <label>{t.note}<input value={form.note || ''} onChange={f('note')} placeholder={t.notePh} maxLength={120} /></label>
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

        {weeks.length ? weeks.map(([wk, days], wi) => {
          const tot = rule ? (otOn ? weekTotals(days.map((d) => ({ worked: hours(d), breakH: Number(d.brk || 0) / 60 })), rule, { scheduled: setup.sched || 8, fullWeek: setup.full !== false }) : (() => { const w = days.reduce((x, d) => x + hours(d), 0); return { worked: w, regular: w, ot: 0, dbl: 0 }; })()) : null;
          const tableRate = c && setup.row !== '' && setup.row !== 'other' ? rateOn(c, Number(setup.row), days[days.length - 1].date) : null;
          const rate = Number(setup.rate) > 0 ? Number(setup.rate) : tableRate;
          const premOf = (d) => { const sh = c?.shifts.find((x) => x.id === (d.shift || setup.shift || c.shifts[0]?.id)); return sh?.prem || 0; };
          const premium = days.reduce((x, d) => x + hours(d) * premOf(d), 0);
          const pay = tot && rate ? tot.regular * rate + tot.ot * rate * 1.5 + tot.dbl * rate * 2 + premium : null;
          const net = pay != null && Number(setup.deduct) > 0 ? pay * (1 - Number(setup.deduct) / 100) : null;
          const total = days.reduce((x, d) => x + hours(d), 0);
          return (
            <details key={wk} className="tool week" open={wi === 0}>
              <summary><b>{shortDate(wk)} – {shortDate(weekEnd(wk))}</b> · {days.length} {t.shifts} · {dur(total)}</summary>
              <ul className="days">
                {days.map((d) => (
                  <li key={d.id}>
                    <button type="button" className="day" onClick={() => setForm({ ...d })} aria-label={t.edit}>
                      <span>{fmtDate(d.date)} · {d.start}–{d.end} · <b>{dur(hours(d))}</b></span>
                      <small>{c?.shifts.find((x) => x.id === d.shift)?.label[lang] ? `${c.shifts.find((x) => x.id === d.shift).label[lang]} · ` : ''}{t.tags[d.tag || 'regular']}{d.early ? ` · ↩ ${t[d.reason]}${d.point !== 'unknown' ? ` · ${t.point.replace('?', '').replace('¿', '')}: ${t[d.point]}` : ''}` : ''}{d.note ? ` · ${d.note}` : ''}</small>
                    </button>
                    <button type="button" className="bc-del" onClick={() => del(d.id)} aria-label={t.del}>🗑</button>
                  </li>
                ))}
              </ul>
              {tot ? (
                <div className="totals">
                  <p>{t.worked}: <b>{dur(tot.worked)}</b></p>
                  <p>{t.regular}: <b>{dur(tot.regular)}</b></p>
                  <p>{t.ot}: <b>{dur(tot.ot)}</b></p>
                  {rule.double ? <p>{t.dbl}: <b>{dur(tot.dbl)}</b></p> : null}
                  {pay != null ? <p>{t.pay}: <b>${pay.toFixed(2)}</b> <small>(${rate.toFixed(2)}/{t.h})</small></p> : null}
                  {premium > 0 ? <p>{t.shiftNote}: <b>${premium.toFixed(2)}</b></p> : null}
                  {net != null ? <p>{t.net}: <b>${net.toFixed(2)}</b></p> : null}
                </div>
              ) : null}
            </details>
          );
        }) : (c ? <p className="muted">{t.empty}</p> : null)}

        {data.days.length ? <button type="button" className="link" onClick={exportCsv}>⬆ {t.export}</button> : null}
        <p className="tool-note">🔒 {t.estimate}</p>
        {ded ? (() => {
          const ok = ded.filter((r) => Number(r.g) > 0 && Number(r.n) > 0 && Number(r.n) <= Number(r.g));
          const pct = ok.length ? ok.reduce((x, r) => x + (Number(r.g) - Number(r.n)) / Number(r.g), 0) / ok.length * 100 : null;
          return (
            <div className="modal" role="dialog" aria-modal="true" aria-label={t.dedTitle} onClick={(e) => { if (e.target === e.currentTarget) setDed(null); }}>
              <div className="modal-box">
                <h2>{t.dedTitle}</h2>
                <p>{t.dedText}</p>
                <p className="tool-note">{t.dedHow}</p>
                <div className="ded-grid">
                  <span /><b>{t.dedGross}</b><b>{t.dedNet}</b>
                  {ded.map((r, i) => (
                    <div key={i} className="ded-row">
                      <span>{t.dedCheck} {i + 1}</span>
                      <input type="number" inputMode="decimal" min="0" step="0.01" placeholder="$" value={r.g} onChange={(e) => setDed(ded.map((x, j) => (j === i ? { ...x, g: e.target.value } : x)))} />
                      <input type="number" inputMode="decimal" min="0" step="0.01" placeholder="$" value={r.n} onChange={(e) => setDed(ded.map((x, j) => (j === i ? { ...x, n: e.target.value } : x)))} />
                    </div>
                  ))}
                </div>
                {pct != null ? <p className="big">{t.dedAvg}: <b>{pct.toFixed(1)}%</b></p> : null}
                <div className="bc-actions">
                  {pct != null ? <button type="button" onClick={() => { setS('deduct', pct.toFixed(1)); setDed(null); }}>{t.dedUse}</button> : null}
                  <button type="button" className="ghost" onClick={() => setDed(null)}>{t.dedClose}</button>
                </div>
              </div>
            </div>
          );
        })() : null}
      </main>
    </div>
  );
}
