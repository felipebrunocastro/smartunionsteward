'use client';
import { useMemo, useState } from 'react';
import { useLang } from './Lang.jsx';

import { iso, deadlineFor } from './deadlines.js';
import { useLang as useLangBc } from './Lang.jsx';
export { grievanceDeadline, calendarDeadline, weekdaysAfterDeadline, calendarAfterDeadline, deadlineFor } from './deadlines.js';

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
  const deadline = deadlineFor(g, when);
  const tx = (o, fallback) => (o && (o[lang] || o.en)) || fallback;

  const w = tools.wages;
  const rows = w?.rows || [];
  const depts = useMemo(() => [...new Map(rows.map((r) => [r.dept, r.deptName])).entries()], [rows]);
  const [dept, setDept] = useState(depts[0]?.[0] || '');
  const jobs = rows.filter((r) => r.dept === dept);
  const [job, setJob] = useState('');
  const [date, setDate] = useState(iso(new Date()));
  const row = jobs.find((r) => r.job === job) || jobs[0];
  const starts = (w?.effective || []).map((d, i) => (i === 0 && row?.maintenance ? w.maintenanceFirst : d));
  let idx = -1; starts.forEach((d, i) => { if (date >= d) idx = i; });
  const fmt = (d) => new Date(`${d}T12:00:00`).toLocaleDateString(lang, { year: 'numeric', month: 'long', day: 'numeric' });
  const src = (id) => (<button type="button" className="src" onClick={() => onCite({ id, label: labels[id]?.label || id, title: labels[id]?.title, para: null, page: labels[id]?.pages?.[0], quote: '' }, false)}>{t.sources} →</button>);

  return (
    <div className="tools">
      <AppCards />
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

      {w ? (<section className="tool">
        <h2>{t.wageTitle}</h2>
        <label className="num-row"><span>{tx(w.labels?.group, t.wageDept)}</span><select value={dept} onChange={(e) => { setDept(e.target.value); setJob(''); }}>{depts.map(([no, name]) => <option key={no} value={no}>{no} · {name}</option>)}</select></label>
        <label className="num-row"><span>{tx(w.labels?.job, t.wageJob)}</span><select value={row?.job || ''} onChange={(e) => setJob(e.target.value)}>{jobs.map((r) => <option key={r.job} value={r.job}>{r.job}</option>)}</select></label>
        <label className="num-row"><span>{t.wageDate}</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {row ? (
          <div className="result">
            {idx < 0 ? <p>{t.wageBefore}</p> : (<><p className="big"><b>${row.rates[idx].toFixed(2)}</b> {t.wageResult}</p><p>{t.wageFrom} {w.effectiveText?.[idx] ? tx(w.effectiveText[idx]) : fmt(starts[idx])}</p></>)}
            {row.flag === 'typo-2025' ? <p className="warn">{t.wageTypo}</p> : null}
            {row.maintenance ? <p className="muted small">{t.wageMaint}</p> : null}
          </div>
        ) : null}
        <p className="muted small">{tx(w.note, t.wageNote)}</p>
        {row ? src((idx >= 0 && row.sections?.[idx]) || row.section) : null} {w.noteSection ? src(w.noteSection) : (labels['APP-A.note'] ? src('APP-A.note') : null)}
      </section>) : null}
    </div>
  );
}

function AppCards() {
  const { t } = useLangBc();
  return (
    <nav className="app-cards" aria-label={t.bcTitle}>
      <a className="app-card ac-hours" href="/hours">
        <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="34" r="22" fill="#fff" opacity=".18" /><circle cx="32" cy="34" r="18" fill="none" stroke="#fff" strokeWidth="4" /><path d="M32 22v12l8 6" fill="none" stroke="#facc15" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><rect x="26" y="6" width="12" height="6" rx="2" fill="#fff" /><path d="M48 14l4-4" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></svg>
        <b>{t.hoursOpen}</b>
        <small>{t.hoursSub}</small>
      </a>
      <a className="app-card ac-att" href="/attendance">
        <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="10" width="44" height="46" rx="7" fill="#fff" opacity=".18" /><rect x="14" y="16" width="36" height="36" rx="5" fill="none" stroke="#fff" strokeWidth="3.5" /><rect x="22" y="8" width="4" height="12" rx="2" fill="#fff" /><rect x="38" y="8" width="4" height="12" rx="2" fill="#fff" /><circle cx="25" cy="32" r="4" fill="#facc15" /><circle cx="39" cy="32" r="4" fill="#4ade80" /><circle cx="25" cy="43" r="4" fill="#fff" /><circle cx="39" cy="43" r="4" fill="#f87171" /></svg>
        <b>{t.attOpen}</b>
        <small>{t.attSub}</small>
      </a>
      <a className="app-card ac-codes" href="/barcodes">
        <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="12" width="52" height="40" rx="8" fill="#fff" opacity=".18" />{[12, 17, 20, 26, 29, 34, 39, 42, 47, 51].map((x, i) => <rect key={x} x={x} y="20" width={i % 3 === 0 ? 3 : 2} height="20" fill="#fff" />)}<rect x="10" y="44" width="44" height="3" rx="1.5" fill="#facc15" /></svg>
        <b>{t.bcOpen}</b>
        <small>{t.bcSub}</small>
      </a>
      <a className="app-card ac-grv" href="/grievance">
        <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="6" width="36" height="48" rx="6" fill="#fff" opacity=".18" /><rect x="15" y="9" width="30" height="42" rx="4" fill="none" stroke="#fff" strokeWidth="3.5" /><path d="M21 20h18M21 28h18M21 36h10" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" /><path d="M40 44l12-12 5 5-12 12h-5z" fill="#facc15" /></svg>
        <b>{t.grvOpen}</b>
        <small>{t.grvSub}</small>
      </a>
      <a className="app-card ac-cal" href="/calendar">
        <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="12" width="48" height="44" rx="8" fill="#fff" opacity=".18" /><rect x="11" y="16" width="42" height="37" rx="5" fill="none" stroke="#fff" strokeWidth="3.5" /><path d="M11 26h42" stroke="#fff" strokeWidth="3.5" /><rect x="20" y="8" width="4" height="12" rx="2" fill="#fff" /><rect x="40" y="8" width="4" height="12" rx="2" fill="#fff" /><path d="M32 31l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" fill="#facc15" /></svg>
        <b>{t.calOpen}</b>
        <small>{t.calSub}</small>
      </a>
      <a className="app-card ac-notes" href="/notes">
        <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="8" width="44" height="50" rx="7" fill="#fff" opacity=".18" /><rect x="14" y="12" width="36" height="42" rx="4" fill="none" stroke="#fff" strokeWidth="3.5" /><path d="M21 24h22M21 32h22M21 40h14" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" /><circle cx="46" cy="46" r="8" fill="#facc15" /><path d="M42.5 46h7M46 42.5v7" stroke="#7c2d12" strokeWidth="2.5" strokeLinecap="round" /></svg>
        <b>{t.notesOpen}</b>
        <small>{t.notesSub}</small>
      </a>
      <p className="apps-note">💾 {t.appsNote}</p>
    </nav>
  );
}
