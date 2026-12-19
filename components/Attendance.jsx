'use client';
// Personal attendance record. For Wise Foods it follows Appendix E of the contract automatically:
// late / early points from the shift times, 3-for-1 absences, chronic lateness, 90-day forgiveness, bonus days.
// Kept only in this phone's browser storage.
import { useEffect, useMemo, useState } from 'react';
import { useLang } from './Lang.jsx';
import { Header } from './Chrome.jsx';
import { WISE_SHIFTS, WISE_TYPES, GENERIC_TYPES, NCNS_LIMIT, wiseYear, wisePartialPreview } from '../lib/attendance.js';

const L = {
  en: {
    title: 'My attendance', intro: 'Write down each day you were absent, late or left early. For Wise Foods the points follow the contract automatically.',
    company: 'Company', choose: 'Choose…', shift: 'My shift', start: 'My shift starts at', year: 'Year',
    add: 'Add a day', date: 'Date (month/day)', type: 'What happened', arrived: 'Time I arrived', left: 'Time I left', minutes: 'Minutes missed',
    documented: 'I have documentation for it (doctor note, etc.)', doctor: "I have a doctor's statement for this absence", override: 'Points (change only if HR gave a different number)',
    save: 'Save', cancel: 'Cancel', del: 'Delete', confirm: 'Delete this day?', total: 'Points now', gross: 'Before forgiveness', forgiven: 'Forgiven (90 days)', bonus: 'Bonus days earned',
    now: 'You are at', next: 'Next step at', nextForgive: 'If you miss no scheduled hours, 1 point comes off on', elect2: 'Use my yearly forgiveness on the 2 days starting', none: 'Not using it',
    empty: 'Nothing recorded yet.', willBe: 'This will count', pts: 'pt', green: 'no point',
    tags: { three4one: '3 days = 1 point', two4one: '2 days = 1 point' }, chronic: 'Chronic lateness: 4 partial occurrences in 2 calendar months',
    notes: {
      seniority12: '12 occurrences without a doctor\'s statement can end your seniority (Art. 22 Sec. 13 i). Talk to your steward.',
      ncns3: '3 scheduled days in a row without notice ends your seniority (Art. 22 Sec. 13 f).',
      fmlaFile: 'Out more than 5 days in a row: you must file FMLA with the Company\'s vendor (Art. 18 Sec. 2).',
      fmlaVacation: 'After 5 FMLA occurrences or 32 hours, you must use ½ of your vacation for FMLA time (Art. 18 Sec. 3).',
      used3: '3-for-1 forgiveness is used for this year.', used2: '2-for-1 forgiveness is used for this year. Tell your supervisor in writing when you return.',
    },
    rulesTitle: 'How Wise counts points (Appendix E)',
    rules: ['Each day absent = 1 point. Late or left early: 1½ h or less = ¼; more than 1½ up to 5½ h = ½; more than 5½ h = 1.', '4 partial points (late/early) within 2 calendar months = 1 more point, unless documented.', 'Drafted overtime not worked = ½. Volunteered overtime not worked = 1 (½ with a documented emergency).', '3 days absent in a row = 1 point, once a year (or 2 days in a row, if you choose it and tell your supervisor in writing).', 'Every 90 days in a row working all scheduled hours, including overtime, removes your oldest point.', 'Steps in a calendar year: 5 meeting, 8 warning letter, 11 second warning, 14 final warning, 15 termination (a doctor\'s statement can avoid it once in 12 months).', 'FMLA and ADA absences can be non-chargeable. The contract names no other excused absences, so keep any approval in writing.'],
    otherNote: 'This contract has no point system written in it. Use the points your company policy gives.', privacy: 'Saved only on this phone (no login). If you clear the browser data, it is erased. This is your own record; the company record is the official one.', contract: 'Open the contract',
    shifts: { 1: '1st shift (8:00 AM)', 2: '2nd shift (4:00 PM)', 3: '3rd shift (12:00 AM)', day12: '12-h day shift', night12: '12-h night shift' },
    types: { absent: 'Absent / called off', late: 'Arrived late', early: 'Left early without permission', otDrafted: 'Drafted overtime, did not work it', otVolunteer: 'Volunteered for overtime, did not work it', otVolEmergency: 'Volunteered overtime missed, documented emergency', ncns: 'No call / no show', otRefused: 'Refused / missed overtime',
      earlyOk: 'Left early with supervisor permission', excused: 'Stayed home with supervisor permission', sentHome: 'Company sent me home / no work', fmla: 'FMLA (certified)', ada: 'ADA-related absence', vacation: 'Vacation day', bonusDay: 'Attendance bonus day', holiday: 'Holiday', bereavement: 'Bereavement', jury: 'Jury duty', injury: 'Work injury (sent home)', loa: 'Leave of absence' },
    pointGroup: 'Counts points', greenGroup: 'No points (green flag)',
  },
  es: {
    title: 'Mi asistencia', intro: 'Anota cada día que faltaste, llegaste tarde o saliste temprano. En Wise Foods los puntos siguen el contrato automáticamente.',
    company: 'Compañía', choose: 'Elige…', shift: 'Mi turno', start: 'Mi turno empieza a las', year: 'Año',
    add: 'Agregar un día', date: 'Fecha (mes/día)', type: 'Qué pasó', arrived: 'Hora en que llegué', left: 'Hora en que salí', minutes: 'Minutos perdidos',
    documented: 'Tengo documentación (nota del médico, etc.)', doctor: 'Tengo nota del médico para esta falta', override: 'Puntos (cámbialo solo si Recursos Humanos dio otro número)',
    save: 'Guardar', cancel: 'Cancelar', del: 'Borrar', confirm: '¿Borrar este día?', total: 'Puntos ahora', gross: 'Antes del perdón', forgiven: 'Perdonados (90 días)', bonus: 'Días de bono ganados',
    now: 'Estás en', next: 'Siguiente paso en', nextForgive: 'Si no pierdes horas programadas, se quita 1 punto el', elect2: 'Usar mi perdón del año en los 2 días desde', none: 'No usarlo',
    empty: 'Todavía no hay nada anotado.', willBe: 'Esto cuenta', pts: 'pt', green: 'sin punto',
    tags: { three4one: '3 días = 1 punto', two4one: '2 días = 1 punto' }, chronic: 'Tardanza crónica: 4 ocurrencias parciales en 2 meses calendario',
    notes: {
      seniority12: '12 ocurrencias sin nota del médico pueden terminar tu antigüedad (Art. 22 Secc. 13 i). Habla con tu delegado.',
      ncns3: '3 días programados seguidos sin avisar terminan tu antigüedad (Art. 22 Secc. 13 f).',
      fmlaFile: 'Más de 5 días seguidos: debes presentar FMLA con el proveedor de la Compañía (Art. 18 Secc. 2).',
      fmlaVacation: 'Después de 5 ocurrencias o 32 horas de FMLA, debes usar ½ de tus vacaciones para el tiempo FMLA (Art. 18 Secc. 3).',
      used3: 'El perdón de 3 por 1 ya se usó este año.', used2: 'El perdón de 2 por 1 ya se usó este año. Avisa por escrito a tu supervisor al regresar.',
    },
    rulesTitle: 'Cómo cuenta Wise los puntos (Apéndice E)',
    rules: ['Cada día de falta = 1 punto. Tarde o salida temprano: 1½ h o menos = ¼; más de 1½ hasta 5½ h = ½; más de 5½ h = 1.', '4 puntos parciales (tarde/temprano) en 2 meses calendario = 1 punto más, salvo con documentación.', 'Horas extra asignadas no trabajadas = ½. Horas extra voluntarias no trabajadas = 1 (½ con emergencia documentada).', '3 días seguidos de falta = 1 punto, una vez al año (o 2 días seguidos, si lo eliges y avisas por escrito a tu supervisor).', 'Cada 90 días seguidos trabajando todas tus horas programadas, incluidas las extra, se quita tu punto más antiguo.', 'Pasos en el año calendario: 5 reunión, 8 carta de advertencia, 11 segunda advertencia, 14 advertencia final, 15 despido (una nota del médico lo evita una vez en 12 meses).', 'Las faltas de FMLA y ADA pueden no contar. El contrato no nombra otras faltas justificadas, así que guarda cualquier permiso por escrito.'],
    otherNote: 'Este contrato no tiene un sistema de puntos escrito. Usa los puntos que da la política de tu compañía.', privacy: 'Se guarda solo en este teléfono (sin login). Si borras los datos del navegador, se pierde. Es tu propio registro; el de la compañía es el oficial.', contract: 'Abrir el contrato',
    shifts: { 1: '1er turno (8:00 AM)', 2: '2º turno (4:00 PM)', 3: '3er turno (12:00 AM)', day12: 'Turno de día de 12 h', night12: 'Turno de noche de 12 h' },
    types: { absent: 'Falta / llamé para faltar', late: 'Llegué tarde', early: 'Salí temprano sin permiso', otDrafted: 'Horas extra asignadas, no las trabajé', otVolunteer: 'Me ofrecí para horas extra y no las trabajé', otVolEmergency: 'Horas extra voluntarias perdidas, emergencia documentada', ncns: 'No llamé / no vine', otRefused: 'Rechacé / perdí horas extra',
      earlyOk: 'Salí temprano con permiso del supervisor', excused: 'Me quedé en casa con permiso del supervisor', sentHome: 'La Compañía me mandó a casa / no hubo trabajo', fmla: 'FMLA (certificada)', ada: 'Falta relacionada con ADA', vacation: 'Día de vacaciones', bonusDay: 'Día de bono de asistencia', holiday: 'Feriado', bereavement: 'Luto', jury: 'Jurado', injury: 'Accidente de trabajo (me mandaron a casa)', loa: 'Permiso de ausencia' },
    pointGroup: 'Cuenta puntos', greenGroup: 'Sin puntos (bandera verde)',
  },
  pt: {
    title: 'Minhas faltas', intro: 'Anote cada dia em que faltou, chegou atrasado ou saiu cedo. Na Wise Foods os pontos seguem o contrato automaticamente.',
    company: 'Companhia', choose: 'Escolha…', shift: 'Meu turno', start: 'Meu turno começa às', year: 'Ano',
    add: 'Adicionar um dia', date: 'Data (mês/dia)', type: 'O que aconteceu', arrived: 'Hora que cheguei', left: 'Hora que saí', minutes: 'Minutos perdidos',
    documented: 'Tenho documento (atestado etc.)', doctor: 'Tenho atestado médico para esta falta', override: 'Pontos (mude só se o RH deu outro número)',
    save: 'Salvar', cancel: 'Cancelar', del: 'Apagar', confirm: 'Apagar este dia?', total: 'Pontos agora', gross: 'Antes do perdão', forgiven: 'Perdoados (90 dias)', bonus: 'Dias de bônus ganhos',
    now: 'Você está em', next: 'Próximo passo em', nextForgive: 'Se não perder horas programadas, sai 1 ponto em', elect2: 'Usar meu perdão do ano nos 2 dias a partir de', none: 'Não usar',
    empty: 'Nada anotado ainda.', willBe: 'Isto conta', pts: 'pt', green: 'sem ponto',
    tags: { three4one: '3 dias = 1 ponto', two4one: '2 dias = 1 ponto' }, chronic: 'Atraso crônico: 4 ocorrências parciais em 2 meses do calendário',
    notes: {
      seniority12: '12 ocorrências sem atestado médico podem acabar com sua antiguidade (Art. 22 Seç. 13 i). Fale com seu steward.',
      ncns3: '3 dias programados seguidos sem avisar acabam com sua antiguidade (Art. 22 Seç. 13 f).',
      fmlaFile: 'Mais de 5 dias seguidos: você precisa abrir FMLA com o fornecedor da Companhia (Art. 18 Seç. 2).',
      fmlaVacation: 'Depois de 5 ocorrências ou 32 horas de FMLA, você precisa usar ½ das férias no tempo de FMLA (Art. 18 Seç. 3).',
      used3: 'O perdão de 3 por 1 já foi usado neste ano.', used2: 'O perdão de 2 por 1 já foi usado neste ano. Avise o supervisor por escrito quando voltar.',
    },
    rulesTitle: 'Como a Wise conta os pontos (Apêndice E)',
    rules: ['Cada dia de falta = 1 ponto. Atraso ou saída cedo: 1½ h ou menos = ¼; mais de 1½ até 5½ h = ½; mais de 5½ h = 1.', '4 pontos parciais (atraso/saída cedo) em 2 meses do calendário = mais 1 ponto, a menos que tenha documento.', 'Hora extra escalada e não trabalhada = ½. Hora extra voluntária não trabalhada = 1 (½ com emergência documentada).', '3 dias seguidos de falta = 1 ponto, uma vez por ano (ou 2 dias seguidos, se você escolher e avisar o supervisor por escrito).', 'A cada 90 dias seguidos trabalhando todas as horas programadas, inclusive hora extra, sai o seu ponto mais antigo.', 'Passos no ano: 5 reunião, 8 carta de aviso, 11 segundo aviso, 14 aviso final, 15 demissão (um atestado evita uma vez em 12 meses).', 'Faltas de FMLA e ADA podem não contar. O contrato não cita outras faltas justificadas, então guarde qualquer autorização por escrito.'],
    otherNote: 'Este contrato não tem um sistema de pontos escrito. Use os pontos que a política da sua companhia dá.', privacy: 'Fica salvo só neste celular (sem login). Se você apagar os dados do navegador, se perde. É o seu registro; o da companhia é o oficial.', contract: 'Abrir o contrato',
    shifts: { 1: '1º turno (8:00 AM)', 2: '2º turno (4:00 PM)', 3: '3º turno (12:00 AM)', day12: 'Turno de dia de 12 h', night12: 'Turno de noite de 12 h' },
    types: { absent: 'Falta / liguei avisando', late: 'Cheguei atrasado', early: 'Saí cedo sem permissão', otDrafted: 'Hora extra escalada, não trabalhei', otVolunteer: 'Me ofereci para hora extra e não trabalhei', otVolEmergency: 'Hora extra voluntária perdida, emergência documentada', ncns: 'Não liguei / não vim', otRefused: 'Recusei / perdi hora extra',
      earlyOk: 'Saí cedo com permissão do supervisor', excused: 'Fiquei em casa com permissão do supervisor', sentHome: 'A Companhia me mandou para casa / sem trabalho', fmla: 'FMLA (certificada)', ada: 'Falta ligada a ADA', vacation: 'Dia de férias', bonusDay: 'Dia de bônus de assiduidade', holiday: 'Feriado', bereavement: 'Luto', jury: 'Júri', injury: 'Acidente de trabalho (mandado para casa)', loa: 'Licença' },
    pointGroup: 'Conta pontos', greenGroup: 'Sem pontos (bandeira verde)',
  },
};
const KEY = 'sus-attendance';
const OLD = { callOff: 'absent', earlyNo: 'early', refuseOT: 'otDrafted', threeOff: 'absent', other: 'absent' };
const migrate = (d) => ({ ...d, items: (d.items || []).map((i) => {
  if (!OLD[i.type] && !('flag' in i)) return i;
  const type = i.flag === 'green' && !['fmla', 'earlyOk'].includes(i.type) ? 'excused' : (OLD[i.type] || i.type);
  return { id: i.id, date: i.date, type, minutes: i.minutes || '', time: '', documented: false, doctor: false, override: '', note: i.note };
}) });
const load = () => { try { return migrate(JSON.parse(localStorage.getItem(KEY) || 'null') || { slug: '', items: [] }); } catch { return { slug: '', items: [] }; } };
const store = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };
const pad = (n) => String(n).padStart(2, '0');
const md = (iso) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
const wd = (iso, loc) => new Date(`${iso}T12:00:00`).toLocaleDateString(loc, { weekday: 'short' });

export default function Attendance({ contracts }) {
  const { t: base, lang } = useLang(); const t = L[lang] || L.en;
  const [data, setData] = useState({ slug: '', items: [] });
  const [form, setForm] = useState(null);
  const [year, setYear] = useState(new Date().getFullYear());
  useEffect(() => { setData(load()); }, []);
  const put = (next) => { setData(next); store(next); };
  const c = contracts.find((x) => x.slug === data.slug);
  const wise = Boolean(c?.wiseRules);
  const TYPES = wise ? WISE_TYPES : GENERIC_TYPES;
  const shiftDef = WISE_SHIFTS.find((s) => s.id === (data.shift || '1'));
  const shift = shiftDef ? { ...shiftDef, start: shiftDef.custom ? (data.start || shiftDef.start) : shiftDef.start } : null;
  const loc = lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-US' : 'en-US';
  const num = (n) => Number(n).toLocaleString(loc, { maximumFractionDigits: 2 });

  const items = data.items.filter((x) => x.date.startsWith(String(year)));
  const todayIso = new Date().toISOString().slice(0, 10);
  const res = useMemo(() => (wise ? wiseYear(items, { shift, elect2: data.elect2?.[year] || null, today: todayIso }) : null), [items, wise, shift?.start, shift?.id, data.elect2, year]); // eslint-disable-line react-hooks/exhaustive-deps
  const kindOf = (type) => TYPES.find((x) => x.id === type)?.kind || 'point';
  const ptsOf = (i) => {
    if (res) return res.rows[i.id]?.points ?? 0;
    if (kindOf(i.type) === 'green') return 0;
    return i.override !== '' && i.override != null ? Number(i.override) : (TYPES.find((x) => x.id === i.type)?.base ?? 1);
  };
  const total = res ? res.total : items.reduce((x, i) => x + ptsOf(i), 0);
  const steps = c?.steps || [];
  const reached = [...steps].reverse().find(([n]) => total >= n);
  const next = steps.find(([n]) => total < n);
  const years = [...new Set([new Date().getFullYear(), ...data.items.map((i) => Number(i.date.slice(0, 4)))])].sort((a, b) => b - a);

  const blank = () => { const d = new Date(); return { md: `${d.getMonth() + 1}/${d.getDate()}`, type: 'absent', time: '', minutes: '', documented: false, doctor: false, override: '' }; };
  const f = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const parseMd = (s) => { const m = String(s).match(/^(\d{1,2})\s*[/.-]\s*(\d{1,2})$/); if (!m) return null; const mo = Number(m[1]); const da = Number(m[2]); if (mo < 1 || mo > 12 || da < 1 || da > 31) return null; return `${year}-${pad(mo)}-${pad(da)}`; };
  const save = (e) => {
    e.preventDefault();
    const date = parseMd(form.md); if (!date) return;
    const item = { id: form.id || Date.now(), date, type: form.type, time: form.time, minutes: form.minutes, documented: form.documented, doctor: form.doctor, override: form.override };
    put({ ...data, items: [...data.items.filter((x) => x.id !== item.id), item].sort((a, b) => b.date.localeCompare(a.date)) });
    setForm(null);
  };
  const del = (id) => { if (window.confirm(t.confirm)) put({ ...data, items: data.items.filter((x) => x.id !== id) }); };
  const preview = form && wise && ['late', 'early'].includes(form.type) ? wisePartialPreview({ type: form.type, time: form.time, minutes: form.minutes }, shift) : null;
  const pointTypes = TYPES.filter((x) => x.kind === 'point'); const greenTypes = TYPES.filter((x) => x.kind === 'green');
  const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));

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
          {wise ? (
            <div className="row2">
              <label>{t.shift}<select value={data.shift || '1'} onChange={(e) => put({ ...data, shift: e.target.value })}>{WISE_SHIFTS.map((s) => <option key={s.id} value={s.id}>{t.shifts[s.id]}</option>)}</select></label>
              {shiftDef?.custom ? <label>{t.start}<input type="time" value={data.start || shiftDef.start} onChange={(e) => put({ ...data, start: e.target.value })} /></label> : <span />}
            </div>
          ) : null}
          {c ? (
            <div className={`att-total ${reached && reached[0] >= 14 ? 'hot' : ''}`}>
              <p><span>{t.total}</span><b>{num(total)}</b></p>
              {res ? <p><span>{t.bonus}</span><b className="g">{res.bonus}</b></p> : <p><span>{t.green}</span><b className="g">{items.filter((i) => kindOf(i.type) === 'green').length}</b></p>}
            </div>
          ) : null}
          {res && res.forgiven > 0 ? <p className="small">{t.gross}: <b>{num(res.gross)}</b> · {t.forgiven}: <b>−{num(res.forgiven)}</b></p> : null}
          {reached ? <p>{t.now} <b>{reached[0]}</b>: {base.steps?.[reached[1]] || reached[1]}</p> : null}
          {next ? <p>{t.next} <b>{next[0]}</b>: {base.steps?.[next[1]] || next[1]}</p> : null}
          {res && total > 0 && year === new Date().getFullYear() ? <p className="small">✅ {t.nextForgive} <b>{md(res.nextForgive)}</b></p> : null}
          {res ? res.notes.map((n) => <p key={n} className={n.startsWith('used') ? 'ok' : 'warn'}>{n.startsWith('used') ? 'ℹ️' : '⚠️'} {t.notes[n]}</p>) : null}
          {res && !res.notes.includes('used3') && res.runs2.length ? (
            <label>{t.elect2}<select value={data.elect2?.[year] || ''} onChange={(e) => put({ ...data, elect2: { ...(data.elect2 || {}), [year]: e.target.value || null } })}><option value="">{t.none}</option>{res.runs2.map((d) => <option key={d} value={d}>{md(d)}</option>)}</select></label>
          ) : null}
          {c && !wise ? <p className="tool-note">{t.otherNote}</p> : null}
          {wise ? <details><summary>{t.rulesTitle}</summary><ul className="rules">{t.rules.map((r) => <li key={r}>{r}</li>)}</ul></details> : null}
          {c ? <a href={`/c/${c.slug}`}>{t.contract}</a> : null}
        </section>

        {c ? (!form ? <button type="button" className="btn-in" onClick={() => setForm(blank())}>＋ {t.add}</button> : (
          <form className="tool hours-form" onSubmit={save}>
            <div className="att-row">
              <label className="att-date">{t.date}<input value={form.md} onChange={f('md')} inputMode="numeric" placeholder="12/19" maxLength={5} required pattern="\d{1,2}\s*[/.\-]\s*\d{1,2}" /></label>
              <label className="att-type">{t.type}
                <select value={form.type} onChange={f('type')}>
                  <optgroup label={`🔴 ${t.pointGroup}`}>{pointTypes.map((x) => <option key={x.id} value={x.id}>{t.types[x.id]}</option>)}</optgroup>
                  <optgroup label={`🟢 ${t.greenGroup}`}>{greenTypes.map((x) => <option key={x.id} value={x.id}>{t.types[x.id]}</option>)}</optgroup>
                </select>
              </label>
            </div>
            {['late', 'early'].includes(form.type) ? (
              wise ? <label>{form.type === 'late' ? t.arrived : t.left}<input type="time" value={form.time} onChange={f('time')} required /></label>
                : <label>{t.minutes}<input type="number" inputMode="numeric" min="0" max="900" value={form.minutes} onChange={f('minutes')} /></label>
            ) : null}
            {wise && ['late', 'early'].includes(form.type) ? <label className="check"><input type="checkbox" checked={form.documented} onChange={f('documented')} /> {t.documented}</label> : null}
            {['absent', 'ncns'].includes(form.type) ? <label className="check"><input type="checkbox" checked={form.doctor} onChange={f('doctor')} /> {t.doctor}</label> : null}
            {preview ? <p className="will">{t.willBe}: <b>{preview.minutes} min → {num(preview.points)} {t.pts}</b></p> : null}
            {wise && kindOf(form.type) === 'point' && !preview ? <p className="will">{t.willBe}: <b>{num(TYPES.find((x) => x.id === form.type).base)} {t.pts}</b>{form.type === 'absent' ? ' (3 = 1)' : ''}</p> : null}
            {kindOf(form.type) === 'green' ? <p className="will green">🟢 {t.green}</p> : null}
            {kindOf(form.type) === 'point' ? <label>{t.override}<input type="number" inputMode="decimal" min="0" max="5" step="0.25" value={form.override} onChange={f('override')} placeholder={wise ? 'auto' : String(TYPES.find((x) => x.id === form.type)?.base ?? 1)} /></label> : null}
            <div className="bc-actions"><button type="submit">{t.save}</button><button type="button" className="ghost" onClick={() => setForm(null)}>{t.cancel}</button></div>
          </form>
        )) : null}

        {sorted.length ? (
          <ul className="att-list">
            {res?.extras.map((x) => (
              <li key={`x${x.date}`} className="red extra"><span className="d"><b>{md(x.date)}</b><small>{wd(x.date, loc)}</small></span><span className="why">{t.chronic}</span><span className="badge">+1 {t.pts}</span><span /></li>
            ))}
            {sorted.map((i) => {
              const p = ptsOf(i); const g = kindOf(i.type) === 'green';
              const r = res?.rows[i.id];
              return (
                <li key={i.id} className={g ? 'green' : 'red'}>
                  <button type="button" className="d" onClick={() => setForm({ ...i, md: md(i.date) })}><b>{md(i.date)}</b><small>{wd(i.date, loc)}</small></button>
                  <button type="button" className="why" onClick={() => setForm({ ...i, md: md(i.date) })}>
                    {t.types[i.type]}{i.time ? ` · ${i.time}` : ''}{r?.minutes ? ` (${r.minutes} min)` : ''}
                    {r?.tags.map((tag) => <small key={tag} className="tag">{t.tags[tag]}</small>)}
                    {i.doctor || i.documented ? <small className="tag">📄</small> : null}
                  </button>
                  <span className="badge">{g ? '🟢' : `${num(p)} ${t.pts}`}</span>
                  <button type="button" className="bc-del" onClick={() => del(i.id)} aria-label={t.del}>🗑</button>
                </li>
              );
            })}
          </ul>
        ) : (c ? <p className="muted">{t.empty}</p> : null)}
        <p className="tool-note">🔒 {t.privacy}</p>
      </main>
    </div>
  );
}
