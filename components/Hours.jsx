'use client';
// Personal hours log: clock in / out, early leave reason, and an overtime estimate by the contract's rules.
// Everything is kept only in this phone's browser storage.
import { deadlineFor, iso as isoDay } from './deadlines.js';
import { useEffect, useMemo, useState } from 'react';
import { useLang } from './Lang.jsx';
import { Header } from './Chrome.jsx';
import { weekTotals } from '../lib/hours.js';

const S = {
  en: { chkTitle: 'Check with my paycheck', chkIntro: 'Type the hours your paycheck paid for this week.', chkReg: 'Regular hours paid', chkOt: 'Overtime hours paid', chkDbl: 'Double time paid', chkOk: 'Your paycheck matches your notes.', chkShort: 'Missing on the paycheck', chkMoney: 'About', chkOver: 'The paycheck paid more than your notes. Check you logged every day.', chkMsg: 'Copy message for supervisor / steward', chkCopied: 'Copied', chkDeadline: 'If it is not fixed, a grievance about it is due by', chkDeadlineNote: 'counted from today (the day you found it). Talk to your steward now.', chkGrv: 'Prepare a grievance', msgHead: 'Hours missing on my paycheck', msgWeek: 'Week', msgLogged: 'My notes', msgPaid: 'Paycheck', msgDays: 'Days I worked (from my notes)', msgAsk: 'Please check and correct my pay. Thank you.', dedHelp: 'How do I find my %?', dedTitle: 'Find your average deductions', dedText: 'Type the gross pay (before deductions) and net pay (what you got) from your last 3 or 4 paychecks. The average fills in by itself. Example: $1,000 gross and $770 net = 23%.', dedGross: 'Gross', dedNet: 'Net', dedCheck: 'Check', dedAvg: 'Your average deductions', dedUse: 'Use this %', dedClose: 'Close', dedHow: 'Formula: (gross − net) ÷ gross × 100. Example: gross $1,000 and net $770 → 23%.', shift: 'Shift', shiftNote: 'Shift premium', grpCompany: 'Company and position', grpSheets: 'Timesheets', grpPay: 'Pay settings', grpPrefs: 'Preferences', otOn: 'Overtime', otOnHelp: 'Calculate overtime with the contract rules', fmt: 'Duration format', fmtHm: '8h 30m', fmtDec: '8.50 h', askDel: 'Ask before deleting', defTag: 'Default tag', rate: 'Hourly rate (optional)', ratePh: 'From table', deduct: 'Deductions % (taxes, dues, insurance)', breakStart: 'Start break', breakEnd: 'End break', onBreak: 'On break', onClock: 'On the clock', tag: 'Tag', note: 'Note', notePh: 'Optional note', tags: { regular: 'Regular work', ot: 'Overtime shift', holiday: 'Holiday', training: 'Training', other: 'Other' }, shifts: 'shifts', net: 'Estimated take-home', export: 'Export (CSV)', settings: 'Settings', edit: 'Edit', title: 'My hours', intro: 'Log when you start and stop work to see your hours and overtime for the week.', company: 'Company', position: 'Position', positionPh: 'Your job', sched: 'Scheduled hours per shift', weekStart: 'Week starts on', sun: 'Sunday', mon: 'Monday', full: 'I worked all my scheduled hours this week', inNow: 'Clock in now', outNow: 'Clock out now', working: 'Working since', add: 'Add a day by hand', date: 'Date', start: 'Start', end: 'End', brk: 'Unpaid break (minutes)', early: 'I left early', reason: 'Why?', own: 'My own decision', auth: 'Authorized by supervisor', noauth: 'Not authorized', point: 'Will I get an attendance point?', yes: 'Yes', no: 'No', unknown: "Don't know", save: 'Save', week: 'Week of', worked: 'Worked', regular: 'Regular', ot: 'Overtime 1.5x', dbl: 'Double time', pay: 'Estimated gross pay', del: 'Delete', confirm: 'Delete this day?', empty: 'No days logged yet.', rules: 'Overtime rules in this contract', estimate: 'This is an estimate from the contract; your paycheck may differ. Saved only on this phone, nothing is sent to our server.', contract: 'Open the contract', choose: 'Choose…', other: 'Other / not listed', h: 'h' },
  es: { chkTitle: 'Comparar con mi cheque', chkIntro: 'Escribe las horas que te pagó el cheque esta semana.', chkReg: 'Horas regulares pagadas', chkOt: 'Horas extra pagadas', chkDbl: 'Doble tiempo pagado', chkOk: 'Tu cheque coincide con tus notas.', chkShort: 'Falta en el cheque', chkMoney: 'Cerca de', chkOver: 'El cheque pagó más que tus notas. Revisa que anotaste todos los días.', chkMsg: 'Copiar mensaje para el supervisor / delegado', chkCopied: 'Copiado', chkDeadline: 'Si no lo arreglan, la queja vence el', chkDeadlineNote: 'contando desde hoy (el día que lo notaste). Habla con tu delegado ahora.', chkGrv: 'Preparar una queja', msgHead: 'Horas que faltan en mi cheque', msgWeek: 'Semana', msgLogged: 'Mis notas', msgPaid: 'Cheque', msgDays: 'Días que trabajé (de mis notas)', msgAsk: 'Por favor revisen y corrijan mi pago. Gracias.', dedHelp: '¿Cómo saco mi %?', dedTitle: 'Calcula tu promedio de descuentos', dedText: 'Escribe el pago bruto (antes de descuentos) y el neto (lo que recibiste) de tus últimos 3 o 4 cheques. El promedio se llena solo. Ejemplo: $1,000 bruto y $770 neto = 23%.', dedGross: 'Bruto', dedNet: 'Neto', dedCheck: 'Cheque', dedAvg: 'Tu promedio de descuentos', dedUse: 'Usar este %', dedClose: 'Cerrar', dedHow: 'Fórmula: (bruto − neto) ÷ bruto × 100. Ejemplo: bruto $1,000 y neto $770 → 23%.', shift: 'Turno', shiftNote: 'Diferencial de turno', grpCompany: 'Compañía y puesto', grpSheets: 'Hojas de horas', grpPay: 'Pago', grpPrefs: 'Preferencias', otOn: 'Horas extra', otOnHelp: 'Calcular horas extra con las reglas del contrato', fmt: 'Formato de duración', fmtHm: '8h 30m', fmtDec: '8.50 h', askDel: 'Preguntar antes de borrar', defTag: 'Etiqueta por defecto', rate: 'Pago por hora (opcional)', ratePh: 'De la tabla', deduct: 'Descuentos % (impuestos, cuotas, seguro)', breakStart: 'Iniciar descanso', breakEnd: 'Terminar descanso', onBreak: 'En descanso', onClock: 'Trabajando', tag: 'Etiqueta', note: 'Nota', notePh: 'Nota opcional', tags: { regular: 'Trabajo regular', ot: 'Turno extra', holiday: 'Feriado', training: 'Entrenamiento', other: 'Otro' }, shifts: 'turnos', net: 'Pago neto estimado', export: 'Exportar (CSV)', settings: 'Ajustes', edit: 'Editar', title: 'Mis horas', intro: 'Anota cuándo empiezas y terminas de trabajar para ver tus horas y horas extra de la semana.', company: 'Compañía', position: 'Puesto', positionPh: 'Tu puesto', sched: 'Horas programadas por turno', weekStart: 'La semana empieza el', sun: 'Domingo', mon: 'Lunes', full: 'Trabajé todas mis horas programadas esta semana', inNow: 'Marcar entrada ahora', outNow: 'Marcar salida ahora', working: 'Trabajando desde', add: 'Agregar un día a mano', date: 'Fecha', start: 'Entrada', end: 'Salida', brk: 'Descanso sin pago (minutos)', early: 'Salí temprano', reason: '¿Por qué?', own: 'Decisión propia', auth: 'Autorizado por el supervisor', noauth: 'No autorizado', point: '¿Me van a dar un punto de asistencia?', yes: 'Sí', no: 'No', unknown: 'No sé', save: 'Guardar', week: 'Semana del', worked: 'Trabajadas', regular: 'Regulares', ot: 'Horas extra 1.5x', dbl: 'Doble tiempo', pay: 'Pago bruto estimado', del: 'Borrar', confirm: '¿Borrar este día?', empty: 'Todavía no hay días anotados.', rules: 'Reglas de horas extra de este contrato', estimate: 'Es un cálculo según el contrato; tu cheque puede ser diferente. Se guarda solo en este teléfono, no se envía nada a nuestro servidor.', contract: 'Abrir el contrato', choose: 'Elige…', other: 'Otro / no aparece', h: 'h' },
  pt: { chkTitle: 'Conferir com meu cheque', chkIntro: 'Digite as horas que o cheque pagou nesta semana.', chkReg: 'Horas normais pagas', chkOt: 'Horas extras pagas', chkDbl: 'Hora em dobro paga', chkOk: 'Seu cheque bate com suas anotações.', chkShort: 'Falta no cheque', chkMoney: 'Cerca de', chkOver: 'O cheque pagou mais que suas anotações. Confira se anotou todos os dias.', chkMsg: 'Copiar mensagem para o supervisor / steward', chkCopied: 'Copiado', chkDeadline: 'Se não corrigirem, o grievance vence em', chkDeadlineNote: 'contando a partir de hoje (o dia em que você viu). Fale com seu steward agora.', chkGrv: 'Preparar um grievance', msgHead: 'Horas faltando no meu cheque', msgWeek: 'Semana', msgLogged: 'Minhas anotações', msgPaid: 'Cheque', msgDays: 'Dias que trabalhei (das minhas anotações)', msgAsk: 'Por favor confiram e corrijam meu pagamento. Obrigado.', dedHelp: 'Como acho meu %?', dedTitle: 'Calcule a média dos seus descontos', dedText: 'Digite o bruto (antes dos descontos) e o líquido (o que você recebeu) dos seus últimos 3 ou 4 cheques. A média se preenche sozinha. Exemplo: $1.000 bruto e $770 líquido = 23%.', dedGross: 'Bruto', dedNet: 'Líquido', dedCheck: 'Cheque', dedAvg: 'Sua média de descontos', dedUse: 'Usar este %', dedClose: 'Fechar', dedHow: 'Fórmula: (bruto − líquido) ÷ bruto × 100. Exemplo: bruto $1.000 e líquido $770 → 23%.', shift: 'Turno', shiftNote: 'Adicional de turno', grpCompany: 'Companhia e posição', grpSheets: 'Folhas de horas', grpPay: 'Pagamento', grpPrefs: 'Preferências', otOn: 'Hora extra', otOnHelp: 'Calcular hora extra pelas regras do contrato', fmt: 'Formato da duração', fmtHm: '8h 30m', fmtDec: '8,50 h', askDel: 'Perguntar antes de apagar', defTag: 'Etiqueta padrão', rate: 'Valor por hora (opcional)', ratePh: 'Da tabela', deduct: 'Descontos % (impostos, sindicato, seguro)', breakStart: 'Iniciar intervalo', breakEnd: 'Terminar intervalo', onBreak: 'Em intervalo', onClock: 'Trabalhando', tag: 'Etiqueta', note: 'Nota', notePh: 'Nota opcional', tags: { regular: 'Trabalho normal', ot: 'Turno extra', holiday: 'Feriado', training: 'Treinamento', other: 'Outro' }, shifts: 'turnos', net: 'Pagamento líquido estimado', export: 'Exportar (CSV)', settings: 'Configurações', edit: 'Editar', title: 'Minhas horas', intro: 'Anote quando começa e termina de trabalhar para ver suas horas e horas extras da semana.', company: 'Companhia', position: 'Posição', positionPh: 'Sua função', sched: 'Horas programadas por turno', weekStart: 'A semana começa no', sun: 'Domingo', mon: 'Segunda', full: 'Trabalhei todas as minhas horas programadas nesta semana', inNow: 'Bater entrada agora', outNow: 'Bater saída agora', working: 'Trabalhando desde', add: 'Adicionar um dia manualmente', date: 'Data', start: 'Entrada', end: 'Saída', brk: 'Intervalo não pago (minutos)', early: 'Saí mais cedo', reason: 'Por quê?', own: 'Decisão própria', auth: 'Autorizado pelo supervisor', noauth: 'Não autorizado', point: 'Vou levar ponto de assiduidade?', yes: 'Sim', no: 'Não', unknown: 'Não sei', save: 'Salvar', week: 'Semana de', worked: 'Trabalhadas', regular: 'Normais', ot: 'Hora extra 1,5x', dbl: 'Hora em dobro', pay: 'Pagamento bruto estimado', del: 'Apagar', confirm: 'Apagar este dia?', empty: 'Nenhum dia anotado ainda.', rules: 'Regras de hora extra deste contrato', estimate: 'É uma estimativa pelo contrato; o seu cheque pode ser diferente. Fica salvo só neste celular, nada é enviado ao nosso servidor.', contract: 'Abrir o contrato', choose: 'Escolha…', other: 'Outra / não está na lista', h: 'h' },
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
                <div className="ded-box">
                  <b>{t.dedTitle}</b>
                  <p className="tool-note">{t.dedText}</p>
                  <div className="ded-grid">
                    <span /><b>{t.dedGross}</b><b>{t.dedNet}</b>
                    {[0, 1, 2, 3].map((i) => {
                      const r = (setup.checks || [])[i] || { g: '', n: '' };
                      const setC = (k) => (e) => {
                        const checks = [0, 1, 2, 3].map((j) => ({ g: '', n: '', ...((setup.checks || [])[j] || {}) }));
                        checks[i] = { ...checks[i], [k]: e.target.value };
                        const ok = checks.filter((c) => Number(c.g) > 0 && Number(c.n) > 0 && Number(c.n) <= Number(c.g));
                        const pct = ok.length ? (ok.reduce((x, c) => x + (Number(c.g) - Number(c.n)) / Number(c.g), 0) / ok.length) * 100 : null;
                        put({ ...data, setup: { ...setup, checks, deduct: pct != null ? pct.toFixed(1) : setup.deduct } });
                      };
                      return (
                        <div key={i} className="ded-row">
                          <span>{t.dedCheck} {i + 1}</span>
                          <input type="number" inputMode="decimal" min="0" step="0.01" placeholder="$" aria-label={`${t.dedCheck} ${i + 1} ${t.dedGross}`} value={r.g} onChange={setC('g')} />
                          <input type="number" inputMode="decimal" min="0" step="0.01" placeholder="$" aria-label={`${t.dedCheck} ${i + 1} ${t.dedNet}`} value={r.n} onChange={setC('n')} />
                        </div>
                      );
                    })}
                  </div>
                  <label>{t.deduct}<input type="number" inputMode="decimal" step="0.1" min="0" max="80" value={setup.deduct || ''} onChange={(e) => setS('deduct', e.target.value)} placeholder="0" /></label>
                </div>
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
              {tot ? <PayCheck t={t} wk={wk} days={days} tot={tot} rate={rate} rule={rule} c={c} data={data} put={put} dur={dur} hours={hours} fmtDate={fmtDate} shortDate={shortDate} weekEnd={weekEnd} lang={lang} /> : null}
            </details>
          );
        }) : (c ? <p className="muted">{t.empty}</p> : null)}

        {data.days.length ? <button type="button" className="link" onClick={exportCsv}>⬆ {t.export}</button> : null}
        <p className="tool-note">🔒 {t.estimate}</p>
      </main>
    </div>
  );
}


// Compares one week of the person's own notes with what the paycheck paid (weekly totals only,
// because a paycheck does not show the days).
function PayCheck({ t, wk, days, tot, rate, rule, c, data, put, dur, hours, fmtDate, shortDate, weekEnd, lang }) {
  const [copied, setCopied] = useState(false);
  const chk = (data.checks || {})[wk] || {};
  const setC = (k) => (e) => put({ ...data, checks: { ...(data.checks || {}), [wk]: { ...chk, [k]: e.target.value } } });
  const has = chk.reg !== undefined && chk.reg !== '' ;
  const paid = { reg: Number(chk.reg || 0), ot: Number(chk.ot || 0), dbl: Number(chk.dbl || 0) };
  const miss = { reg: tot.regular - paid.reg, ot: tot.ot - paid.ot, dbl: (tot.dbl || 0) - paid.dbl };
  const tol = 0.09; // about 5 minutes of rounding
  const short = Object.values(miss).some((v) => v > tol);
  const over = !short && Object.values(miss).some((v) => v < -tol);
  const money = rate ? Math.max(0, miss.reg) * rate + Math.max(0, miss.ot) * rate * 1.5 + Math.max(0, miss.dbl) * rate * 2 : null;
  const today = isoDay(new Date());
  const due = short && c?.grievance ? deadlineFor(c.grievance, today) : null;
  const line = (label, a, b) => `${label}: ${t.msgLogged} ${dur(a)} / ${t.msgPaid} ${dur(b)}`;
  const message = [
    `${t.msgHead}`,
    `${t.msgWeek}: ${shortDate(wk)} – ${shortDate(weekEnd(wk))}${c ? ` (${c.employer})` : ''}`,
    line(t.regular, tot.regular, paid.reg),
    line(t.ot, tot.ot, paid.ot),
    ...(rule.double ? [line(t.dbl, tot.dbl || 0, paid.dbl)] : []),
    money ? `${t.chkMoney} $${money.toFixed(2)}` : null,
    '',
    `${t.msgDays}:`,
    ...days.map((d) => `- ${fmtDate(d.date)}: ${d.start}–${d.end}${Number(d.brk) ? ` (-${d.brk} min)` : ''} = ${dur(hours(d))}`),
    '',
    t.msgAsk,
  ].filter((x) => x !== null).join('\n');
  const copy = async () => {
    try { await navigator.clipboard.writeText(message); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt(t.chkMsg, message); }
  };
  const fmtDue = (d) => d.toLocaleDateString(lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-US' : 'en-US', { weekday: 'long', month: 'numeric', day: 'numeric' });
  const grvHref = c ? `/grievance?slug=${encodeURIComponent(c.slug)}&reason=pay&date=${today}&story=${encodeURIComponent(message)}` : '/grievance';
  return (
    <div className="paycheck">
      <b>🧾 {t.chkTitle}</b>
      <p className="tool-note">{t.chkIntro}</p>
      <div className={rule.double ? 'row3' : 'row2'}>
        <label>{t.chkReg}<input type="number" inputMode="decimal" min="0" step="0.01" value={chk.reg ?? ''} onChange={setC('reg')} placeholder={tot.regular.toFixed(2)} /></label>
        <label>{t.chkOt}<input type="number" inputMode="decimal" min="0" step="0.01" value={chk.ot ?? ''} onChange={setC('ot')} placeholder={tot.ot.toFixed(2)} /></label>
        {rule.double ? <label>{t.chkDbl}<input type="number" inputMode="decimal" min="0" step="0.01" value={chk.dbl ?? ''} onChange={setC('dbl')} placeholder={(tot.dbl || 0).toFixed(2)} /></label> : null}
      </div>
      {has && !short && !over ? <p className="chk ok">✅ {t.chkOk}</p> : null}
      {has && over ? <p className="chk warn">ℹ️ {t.chkOver}</p> : null}
      {has && short ? (
        <div className="chk bad">
          <p>❗ <b>{t.chkShort}:</b> {[miss.reg > tol ? `${dur(miss.reg)} ${t.regular.toLowerCase()}` : null, miss.ot > tol ? `${dur(miss.ot)} ${t.ot.toLowerCase()}` : null, miss.dbl > tol ? `${dur(miss.dbl)} ${t.dbl.toLowerCase()}` : null].filter(Boolean).join(' + ')}{money ? ` · ${t.chkMoney} $${money.toFixed(2)}` : ''}</p>
          {due ? <p>⏳ {t.chkDeadline} <b>{fmtDue(due)}</b>, {t.chkDeadlineNote}</p> : null}
          <div className="bc-actions">
            <button type="button" onClick={copy}>{copied ? `✓ ${t.chkCopied}` : `📋 ${t.chkMsg}`}</button>
            <a className="btn-link" href={grvHref}>📝 {t.chkGrv}</a>
          </div>
        </div>
      ) : null}
    </div>
  );
}
