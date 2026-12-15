'use client';
import { useMemo, useState } from 'react';
import { useLang } from './Lang.jsx';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// The nine paid holidays of the contract for a year, on the day they are observed
// (Saturday moves to Friday, Sunday to Monday, Article 13 Section 3).
function holidays(year) {
  const nth = (m, wd, n) => { const d = new Date(year, m, 1); let c = 0; while (true) { if (d.getDay() === wd && ++c === n) return new Date(d); d.setDate(d.getDate() + 1); } };
  const last = (m, wd) => { const d = new Date(year, m + 1, 0); while (d.getDay() !== wd) d.setDate(d.getDate() - 1); return d; };
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - dd - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const easter = new Date(year, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
  const goodFriday = new Date(easter); goodFriday.setDate(easter.getDate() - 2);
  const thanks = nth(10, 4, 4); const after = new Date(thanks); after.setDate(thanks.getDate() + 1);
  const list = [new Date(year, 0, 1), goodFriday, last(4, 1), new Date(year, 6, 4), nth(8, 1, 1), thanks, after, new Date(year, 11, 24), new Date(year, 11, 25)];
  return list.map((d) => { const o = new Date(d); if (o.getDay() === 6) o.setDate(o.getDate() - 1); if (o.getDay() === 0) o.setDate(o.getDate() + 1); return iso(o); });
}
export function grievanceDeadline(dateStr, workDays) {
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const off = new Set([...holidays(d.getFullYear()), ...holidays(d.getFullYear() + 1)]);
  const isWork = (x) => x.getDay() !== 0 && x.getDay() !== 6 && !off.has(iso(x));
  let count = 0; const cur = new Date(d);
  for (let guard = 0; guard < 40; guard++) {
    if (isWork(cur) && ++count === workDays) return new Date(cur);
    cur.setDate(cur.getDate() + 1);
  }
  return null;
}

// For contracts that give the limit in plain "days": calendar days, with the day it happened as day one.
export function calendarDeadline(dateStr, days) {
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + days - 1);
  return d;
}

function Num({ label, value, onChange }) {
  return (<label className="num-row"><span>{label}</span><input type="number" min="0" max="99" inputMode="numeric" value={value} onChange={(e) => onChange(Math.max(0, Math.min(99, Number(e.target.value) || 0)))} /></label>);
}

export default function Tools({ tools, onCite, labels }) {
  const { t, lang } = useLang();
  const [p, setP] = useState({ full: 0, l1: 0, l2: 0, l3: 0, draft: 0, vol: 0 });
  const total = p.full + p.l1 * 0.25 + p.l2 * 0.5 + p.l3 + p.draft * 0.5 + p.vol;
  const steps = tools.attendance?.steps || [];
  const reached = [...steps].reverse().find(([n]) => total >= n);
  const next = steps.find(([n]) => total < n);

  const [when, setWhen] = useState('');
  const g = tools.grievance;
  const deadline = when && g ? (g.mode === 'calendar' ? calendarDeadline(when, g.days) : grievanceDeadline(when, g.workDays)) : null;
  const tx = (o, fallback) => (o && (o[lang] || o.en)) || fallback;

  const rows = tools.wages.rows;
  const depts = useMemo(() => [...new Map(rows.map((r) => [r.dept, r.deptName])).entries()], [rows]);
  const [dept, setDept] = useState(depts[0]?.[0] || '');
  const jobs = rows.filter((r) => r.dept === dept);
  const [job, setJob] = useState('');
  const [date, setDate] = useState(iso(new Date()));
  const row = jobs.find((r) => r.job === job) || jobs[0];
  const starts = tools.wages.effective.map((d, i) => (i === 0 && row?.maintenance ? tools.wages.maintenanceFirst : d));
  let idx = -1; starts.forEach((d, i) => { if (date >= d) idx = i; });
  const fmt = (d) => new Date(`${d}T12:00:00`).toLocaleDateString(lang, { year: 'numeric', month: 'long', day: 'numeric' });
  const src = (id) => (<button type="button" className="src" onClick={() => onCite({ id, label: labels[id]?.label || id, title: labels[id]?.title, para: null, page: labels[id]?.pages?.[0], quote: '' }, false)}>{t.sources} →</button>);

  return (
    <div className="tools">
      {tools.attendance ? (<section className="tool">
        <h2>{t.ptsTitle}</h2><p className="muted">{t.ptsIntro}</p>
        <Num label={t.ptsFull} value={p.full} onChange={(v) => setP({ ...p, full: v })} />
        <Num label={t.ptsL1} value={p.l1} onChange={(v) => setP({ ...p, l1: v })} />
        <Num label={t.ptsL2} value={p.l2} onChange={(v) => setP({ ...p, l2: v })} />
        <Num label={t.ptsL3} value={p.l3} onChange={(v) => setP({ ...p, l3: v })} />
        <Num label={t.ptsDraft} value={p.draft} onChange={(v) => setP({ ...p, draft: v })} />
        <Num label={t.ptsVol} value={p.vol} onChange={(v) => setP({ ...p, vol: v })} />
        <div className={`result ${reached && reached[0] >= 14 ? 'hot' : ''}`}>
          <p className="big">{t.ptsTotal}: <b>{total.toLocaleString(lang, { maximumFractionDigits: 2 })}</b></p>
          {reached ? <p>{t.ptsNow}: <b>{reached[0]}</b> ({t.steps[reached[1]]})</p> : null}
          {next ? <p>{t.ptsNext} <b>{next[0]}</b>: {t.steps[next[1]]}</p> : null}
        </div>
        <p className="muted small">{t.ptsNote}</p>
        {src(tools.attendance.section)} {src(tools.attendance.partialSection)} {src(tools.attendance.lossSection)}
      </section>) : null}

      {g ? (<section className="tool">
        <h2>{t.grvTitle}</h2>
        <label className="num-row"><span>{t.grvDate}</span><input type="date" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
        {deadline ? <div className="result"><p>{tx(g.result, t.grvResult)}</p><p className="big"><b>{deadline.toLocaleDateString(lang, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</b></p></div> : null}
        <p className="muted small">{tx(g.note, t.grvNote)}</p>
        {src(g.section)}
      </section>) : null}

      <section className="tool">
        <h2>{t.wageTitle}</h2>
        <label className="num-row"><span>{tx(tools.wages.labels?.group, t.wageDept)}</span><select value={dept} onChange={(e) => { setDept(e.target.value); setJob(''); }}>{depts.map(([no, name]) => <option key={no} value={no}>{no} · {name}</option>)}</select></label>
        <label className="num-row"><span>{tx(tools.wages.labels?.job, t.wageJob)}</span><select value={row?.job || ''} onChange={(e) => setJob(e.target.value)}>{jobs.map((r) => <option key={r.job} value={r.job}>{r.job}</option>)}</select></label>
        <label className="num-row"><span>{t.wageDate}</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {row ? (
          <div className="result">
            {idx < 0 ? <p>{t.wageBefore}</p> : (<><p className="big"><b>${row.rates[idx].toFixed(2)}</b> {t.wageResult}</p><p>{t.wageFrom} {fmt(starts[idx])}</p></>)}
            {row.flag === 'typo-2025' ? <p className="warn">{t.wageTypo}</p> : null}
            {row.maintenance ? <p className="muted small">{t.wageMaint}</p> : null}
          </div>
        ) : null}
        <p className="muted small">{tx(tools.wages.note, t.wageNote)}</p>
        {row ? src((idx >= 0 && row.sections?.[idx]) || row.section) : null} {tools.wages.noteSection ? src(tools.wages.noteSection) : (labels['APP-A.note'] ? src('APP-A.note') : null)}
      </section>
    </div>
  );
}
