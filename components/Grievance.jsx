'use client';
// Grievance preparation: the worker tells what happened, the site organizes it and points to the
// contract sections that may apply, for the worker to hand to their union steward. Not a filing.
import { useEffect, useState } from 'react';
import { useLang } from './Lang.jsx';
import { Header } from './Chrome.jsx';
import { deadlineFor, iso } from './deadlines.js';

const L = {
  en: {
    left: 'days left', title: 'Prepare a grievance', intro: 'Tell what happened. We organize it and show the parts of your contract that may apply, so you can hand it to your union steward.',
    notice: 'This is not an official grievance. In most contracts the union files grievances on its own form. Give this to your steward, not to your supervisor.',
    company: 'Company', choose: 'Choose…', reason: 'What is it about?', date: 'Date it happened', story: 'What happened?', storyPh: 'Tell it in your own words: what happened, when, who said what.',
    witnesses: 'Who was there? (optional)', witnessesPh: 'Names of coworkers who saw it', wants: 'What do you want fixed? (optional)', wantsPh: 'e.g. be paid the missing hours, remove the write-up',
    mine: 'Your details for the printout (optional, stay on this phone)', name: 'Your name', dept: 'Department / position', shift: 'Shift', phone: 'Phone',
    make: 'Prepare', making: 'Preparing… (about 15 seconds)', again: 'Prepare again', edit: 'Edit my story',
    reasons: { pay: 'Pay or hours missing', overtime: 'Overtime', discipline: 'Warning or write-up', attendance: 'Attendance points', discharge: 'Suspension or termination', seniority: 'Seniority, bidding, layoff', timeoff: 'Vacation, holiday, leave', safety: 'Safety', respect: 'Unfair treatment, harassment, discrimination', other: 'Something else' },
    docTitle: 'Grievance preparation for my union steward', worker: 'Worker', employer: 'Employer', happened: 'Date it happened', topic: 'Topic',
    deadline: 'Time limit: the grievance is due by', deadlineNote: 'Counted by the site from the date it happened. Do not wait for the last day.', noDate: 'Add the date it happened to see the time limit.',
    facts: 'What happened', factsLocal: 'In my language', articles: 'Contract sections that may apply', page: 'page', para: 'paragraph', remedy: 'What I am asking for', missing: 'My steward may ask me', witnessesH: 'Witnesses',
    notFit: 'We could not find a section of the contract that clearly relates to this. Your steward can still look at it.',
    print: 'Print or save as PDF', copy: 'Copy text', copied: 'Copied', whatsapp: 'Send by WhatsApp',
    footer: 'Prepared with smartunionsteward.com, an independent site. It is not legal advice and not an official union form. The union and the contract decide.',
    errShort: 'Tell a little more about what happened.', errLimit: 'You reached today’s limit for preparing grievances. Try again tomorrow.', errServer: 'Something went wrong. Please try again.',
    search: 'The assistant is not available right now. These sections may help your steward:', privacy: 'Your story is sent to our server only to prepare this text and is not stored. Your name and phone never leave this phone.',
  },
  es: {
    left: 'días quedan', title: 'Preparar una queja', intro: 'Cuenta lo que pasó. Lo organizamos y te mostramos las partes del contrato que pueden aplicar, para que se lo des a tu delegado sindical.',
    notice: 'Esto no es una queja oficial. En la mayoría de los contratos el sindicato presenta las quejas en su propio formulario. Dáselo a tu delegado, no a tu supervisor.',
    company: 'Compañía', choose: 'Elige…', reason: '¿Sobre qué es?', date: 'Fecha en que pasó', story: '¿Qué pasó?', storyPh: 'Cuéntalo con tus palabras: qué pasó, cuándo, quién dijo qué.',
    witnesses: '¿Quién estaba? (opcional)', witnessesPh: 'Nombres de compañeros que lo vieron', wants: '¿Qué quieres que arreglen? (opcional)', wantsPh: 'ej. que me paguen las horas que faltan, quitar la amonestación',
    mine: 'Tus datos para imprimir (opcional, se quedan en este teléfono)', name: 'Tu nombre', dept: 'Departamento / puesto', shift: 'Turno', phone: 'Teléfono',
    make: 'Preparar', making: 'Preparando… (unos 15 segundos)', again: 'Preparar de nuevo', edit: 'Editar mi relato',
    reasons: { pay: 'Pago u horas que faltan', overtime: 'Horas extra', discipline: 'Advertencia o amonestación', attendance: 'Puntos de asistencia', discharge: 'Suspensión o despido', seniority: 'Antigüedad, bidding, despidos temporales', timeoff: 'Vacaciones, feriados, permisos', safety: 'Seguridad', respect: 'Trato injusto, acoso, discriminación', other: 'Otra cosa' },
    docTitle: 'Preparación de queja para mi delegado sindical', worker: 'Trabajador', employer: 'Empresa', happened: 'Fecha en que pasó', topic: 'Tema',
    deadline: 'Plazo: la queja vence el', deadlineNote: 'Calculado por el sitio desde la fecha en que pasó. No esperes al último día.', noDate: 'Agrega la fecha en que pasó para ver el plazo.',
    facts: 'Lo que pasó', factsLocal: 'En mi idioma', articles: 'Secciones del contrato que pueden aplicar', page: 'página', para: 'párrafo', remedy: 'Lo que pido', missing: 'Mi delegado me puede preguntar', witnessesH: 'Testigos',
    notFit: 'No encontramos una sección del contrato claramente relacionada. Tu delegado igual puede revisarlo.',
    print: 'Imprimir o guardar como PDF', copy: 'Copiar texto', copied: 'Copiado', whatsapp: 'Enviar por WhatsApp',
    footer: 'Preparado con smartunionsteward.com, un sitio independiente. No es asesoría legal ni un formulario oficial del sindicato. El sindicato y el contrato deciden.',
    errShort: 'Cuenta un poco más de lo que pasó.', errLimit: 'Llegaste al límite de hoy para preparar quejas. Intenta mañana.', errServer: 'Algo salió mal. Inténtalo de nuevo.',
    search: 'El asistente no está disponible ahora. Estas secciones pueden ayudar a tu delegado:', privacy: 'Tu relato se envía a nuestro servidor solo para preparar este texto y no se guarda. Tu nombre y teléfono nunca salen de este teléfono.',
  },
  pt: {
    left: 'dias restantes', title: 'Preparar um grievance', intro: 'Conte o que aconteceu. A gente organiza e mostra as partes do contrato que podem se aplicar, para você entregar ao seu steward do sindicato.',
    notice: 'Isto não é um grievance oficial. Na maioria dos contratos o sindicato abre o grievance no formulário dele. Entregue ao seu steward, não ao supervisor.',
    company: 'Companhia', choose: 'Escolha…', reason: 'Sobre o que é?', date: 'Data em que aconteceu', story: 'O que aconteceu?', storyPh: 'Conte com suas palavras: o que aconteceu, quando, quem disse o quê.',
    witnesses: 'Quem estava lá? (opcional)', witnessesPh: 'Nomes de colegas que viram', wants: 'O que você quer que corrijam? (opcional)', wantsPh: 'ex. pagar as horas que faltaram, tirar a advertência',
    mine: 'Seus dados para imprimir (opcional, ficam neste celular)', name: 'Seu nome', dept: 'Departamento / função', shift: 'Turno', phone: 'Telefone',
    make: 'Preparar', making: 'Preparando… (uns 15 segundos)', again: 'Preparar de novo', edit: 'Editar meu relato',
    reasons: { pay: 'Pagamento ou horas faltando', overtime: 'Hora extra', discipline: 'Advertência ou write-up', attendance: 'Pontos de falta', discharge: 'Suspensão ou demissão', seniority: 'Antiguidade, bidding, layoff', timeoff: 'Férias, feriados, licenças', safety: 'Segurança', respect: 'Tratamento injusto, assédio, discriminação', other: 'Outra coisa' },
    docTitle: 'Preparação de grievance para o meu steward', worker: 'Trabalhador', employer: 'Empresa', happened: 'Data em que aconteceu', topic: 'Assunto',
    deadline: 'Prazo: o grievance vence em', deadlineNote: 'Calculado pelo site a partir da data do ocorrido. Não espere o último dia.', noDate: 'Coloque a data em que aconteceu para ver o prazo.',
    facts: 'O que aconteceu', factsLocal: 'No meu idioma', articles: 'Seções do contrato que podem se aplicar', page: 'página', para: 'parágrafo', remedy: 'O que eu peço', missing: 'Meu steward pode me perguntar', witnessesH: 'Testemunhas',
    notFit: 'Não encontramos uma seção do contrato claramente ligada a isto. Seu steward ainda pode olhar.',
    print: 'Imprimir ou salvar como PDF', copy: 'Copiar texto', copied: 'Copiado', whatsapp: 'Enviar pelo WhatsApp',
    footer: 'Preparado com smartunionsteward.com, um site independente. Não é conselho jurídico nem formulário oficial do sindicato. O sindicato e o contrato decidem.',
    errShort: 'Conte um pouco mais do que aconteceu.', errLimit: 'Você atingiu o limite de hoje para preparar grievances. Tente amanhã.', errServer: 'Algo deu errado. Tente de novo.',
    search: 'O assistente não está disponível agora. Estas seções podem ajudar o seu steward:', privacy: 'Seu relato vai ao nosso servidor só para preparar este texto e não é guardado. Seu nome e telefone nunca saem deste celular.',
  },
};
const KEY = 'sus-grievance';
const blank = { slug: '', reason: 'pay', date: '', story: '', witnesses: '', wants: '', name: '', dept: '', shift: '', phone: '' };

export default function Grievance({ contracts }) {
  const { lang } = useLang(); const t = L[lang] || L.en;
  const [f, setF] = useState(blank);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* none */ }
    const q = new URLSearchParams(window.location.search);
    const next = { ...blank, ...(saved?.f || {}) };
    if (q.get('slug')) next.slug = q.get('slug');
    if (q.get('reason')) next.reason = q.get('reason');
    if (q.get('date')) next.date = q.get('date');
    if (q.get('story')) { next.story = q.get('story'); next.witnesses = ''; next.wants = ''; }
    setF(next);
    if (!q.get('story') && saved?.res) setRes(saved.res);
  }, []);
  const save = (nf, nr) => { try { localStorage.setItem(KEY, JSON.stringify({ f: nf, res: nr })); } catch { /* private mode */ } };
  const set = (k) => (e) => { const nf = { ...f, [k]: e.target.value }; setF(nf); save(nf, res); };

  const c = contracts.find((x) => x.slug === f.slug);
  const due = c?.grievance && f.date ? deadlineFor(c.grievance, f.date) : null;
  const loc = lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-US' : 'en-US';
  const fmtD = (d) => d.toLocaleDateString(loc, { weekday: 'long', year: 'numeric', month: 'numeric', day: 'numeric' });
  const fmtIso = (s) => (s ? new Date(`${s}T12:00:00`).toLocaleDateString(loc, { year: 'numeric', month: 'numeric', day: 'numeric' }) : '');
  const daysLeft = due ? Math.round((new Date(`${iso(due)}T12:00:00`) - new Date(`${iso(new Date())}T12:00:00`)) / 864e5) : null;

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (f.story.trim().length < 15) { setErr(t.errShort); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/grievance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: f.slug, reason: f.reason, date: f.date, story: f.story, witnesses: f.witnesses, wants: f.wants, uiLang: lang }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 429) setErr(t.errLimit);
      else if (r.status === 400 && j.error === 'short') setErr(t.errShort);
      else if (!r.ok) setErr(t.errServer);
      else { setRes(j); save(f, j); setTimeout(() => document.getElementById('grv-doc')?.scrollIntoView({ behavior: 'smooth' }), 50); }
    } catch { setErr(t.errServer); }
    setBusy(false);
  };

  const text = () => {
    if (!res) return '';
    const L2 = [];
    L2.push(t.docTitle.toUpperCase());
    if (f.name || f.dept || f.shift || f.phone) L2.push(`${t.worker}: ${[f.name, f.dept, f.shift, f.phone].filter(Boolean).join(' · ')}`);
    if (c) L2.push(`${t.employer}: ${c.employer}${c.location ? ` (${c.location})` : ''}`);
    L2.push(`${t.topic}: ${t.reasons[f.reason]}`);
    if (f.date) L2.push(`${t.happened}: ${fmtIso(f.date)}`);
    if (due) L2.push(`${t.deadline} ${fmtD(due)}`);
    if (res.mode === 'ai') {
      L2.push('', `${t.facts}:`, res.facts_en);
      if (res.lang !== 'en' && res.facts_local) L2.push('', `${t.factsLocal}:`, res.facts_local);
      if (f.witnesses) L2.push('', `${t.witnessesH}: ${f.witnesses}`);
      if (res.articles.length) {
        L2.push('', `${t.articles}:`);
        for (const a of res.articles) L2.push(`- ${a.label}${a.para ? `, ${t.para} ${a.para}` : ''}${a.page ? `, ${t.page} ${a.page}` : ''}: "${a.quote}" ${res.lang !== 'en' ? a.why_local : a.why_en}`);
      }
      L2.push('', `${t.remedy}:`, res.lang !== 'en' && res.remedy_local ? `${res.remedy_en}\n(${res.remedy_local})` : res.remedy_en);
    } else {
      L2.push('', `${t.facts}:`, f.story);
      L2.push('', t.search, ...res.sections.map((s) => `- ${s.label}${s.page ? `, ${t.page} ${s.page}` : ''}`));
    }
    L2.push('', t.footer);
    return L2.join('\n');
  };
  const copy = async () => { try { await navigator.clipboard.writeText(text()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt(t.copy, text()); } };

  return (
    <div className="page hours-page grv-page">
      <div className="no-print"><Header backHref="/" /></div>
      <main className="wrap">
        <div className="no-print">
          <h1>📝 {t.title}</h1>
          <p className="muted">{t.intro}</p>
          <p className="grv-notice">⚖️ {t.notice}</p>
          <form className="tool" onSubmit={submit}>
            <label>{t.company}<select value={f.slug} onChange={set('slug')} required><option value="">{t.choose}</option>{contracts.map((x) => <option key={x.slug} value={x.slug}>{x.employer}{x.location ? ` (${x.location})` : ''}</option>)}</select></label>
            <div className="row2">
              <label>{t.reason}<select value={f.reason} onChange={set('reason')}>{Object.entries(t.reasons).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label>{t.date}<input type="date" value={f.date} onChange={set('date')} max={iso(new Date())} /></label>
            </div>
            {c?.grievance ? (due ? <p className={`grv-due ${daysLeft != null && daysLeft <= 2 ? 'hot' : ''}`}>⏳ {t.deadline} <b>{fmtD(due)}</b>{daysLeft != null ? ` (${daysLeft >= 0 ? daysLeft : 0} ${t.left})` : ''}</p> : <p className="tool-note">⏳ {t.noDate}</p>) : null}
            <label>{t.story}<textarea rows={7} value={f.story} onChange={set('story')} placeholder={t.storyPh} maxLength={2500} required /></label>
            <label>{t.witnesses}<input value={f.witnesses} onChange={set('witnesses')} placeholder={t.witnessesPh} maxLength={300} /></label>
            <label>{t.wants}<input value={f.wants} onChange={set('wants')} placeholder={t.wantsPh} maxLength={600} /></label>
            <details className="grv-mine"><summary>{t.mine}</summary>
              <div className="row2">
                <label>{t.name}<input value={f.name} onChange={set('name')} maxLength={80} /></label>
                <label>{t.phone}<input value={f.phone} onChange={set('phone')} inputMode="tel" maxLength={30} /></label>
                <label>{t.dept}<input value={f.dept} onChange={set('dept')} maxLength={80} /></label>
                <label>{t.shift}<input value={f.shift} onChange={set('shift')} maxLength={30} /></label>
              </div>
            </details>
            {err ? <p className="warn">{err}</p> : null}
            <button type="submit" className="btn-in" disabled={busy || !f.slug}>{busy ? t.making : (res ? t.again : t.make)}</button>
            <p className="tool-note">🔒 {t.privacy}</p>
          </form>
        </div>

        {res ? (
          <article id="grv-doc" className="grv-doc">
            <h2>{t.docTitle}</h2>
            <dl>
              {f.name || f.dept || f.shift || f.phone ? <><dt>{t.worker}</dt><dd>{[f.name, f.dept, f.shift, f.phone].filter(Boolean).join(' · ')}</dd></> : null}
              {c ? <><dt>{t.employer}</dt><dd>{c.employer}{c.location ? ` (${c.location})` : ''} · {c.union}</dd></> : null}
              <dt>{t.topic}</dt><dd>{t.reasons[f.reason]}</dd>
              {f.date ? <><dt>{t.happened}</dt><dd>{fmtIso(f.date)}</dd></> : null}
            </dl>
            {due ? <p className="grv-due">⏳ {t.deadline} <b>{fmtD(due)}</b>. {t.deadlineNote}{res.deadlineSection ? ` (${res.deadlineSection.label}${res.deadlineSection.page ? `, ${t.page} ${res.deadlineSection.page}` : ''})` : ''}</p> : null}
            {res.mode === 'ai' ? (
              <>
                <h3>{t.facts}</h3>
                <p className="pre">{res.facts_en}</p>
                {res.lang !== 'en' && res.facts_local ? <><h4>{t.factsLocal}</h4><p className="pre local">{res.facts_local}</p></> : null}
                {f.witnesses ? <><h3>{t.witnessesH}</h3><p>{f.witnesses}</p></> : null}
                <h3>{t.articles}</h3>
                {res.articles.length ? (
                  <ol className="grv-arts">
                    {res.articles.map((a) => (
                      <li key={`${a.id}${a.quote}`}>
                        <b>{a.label}</b>{a.para ? `, ${t.para} ${a.para}` : ''}{a.page ? `, ${t.page} ${a.page}` : ''}
                        <blockquote>“{a.quote}”</blockquote>
                        <p>{a.why_en}</p>
                        {res.lang !== 'en' && a.why_local ? <p className="local">{a.why_local}</p> : null}
                      </li>
                    ))}
                  </ol>
                ) : <p>{t.notFit}</p>}
                <h3>{t.remedy}</h3>
                <p>{res.remedy_en}</p>
                {res.lang !== 'en' && res.remedy_local ? <p className="local">{res.remedy_local}</p> : null}
                {res.missing?.length ? <div className="no-print"><h3>{t.missing}</h3><ul>{res.missing.map((m) => <li key={m}>{m}</li>)}</ul></div> : null}
              </>
            ) : (
              <>
                <h3>{t.facts}</h3><p className="pre">{f.story}</p>
                <p>{t.search}</p>
                <ul>{res.sections.map((s) => <li key={s.id}>{s.label}{s.page ? `, ${t.page} ${s.page}` : ''}</li>)}</ul>
              </>
            )}
            <p className="grv-foot">{t.footer}</p>
            <div className="bc-actions no-print">
              <button type="button" onClick={() => window.print()}>🖨 {t.print}</button>
              <button type="button" className="ghost" onClick={copy}>{copied ? `✓ ${t.copied}` : `📋 ${t.copy}`}</button>
              <a className="btn-link wa" href={`https://wa.me/?text=${encodeURIComponent(text())}`} target="_blank" rel="noopener noreferrer">💬 {t.whatsapp}</a>
            </div>
          </article>
        ) : null}
      </main>
    </div>
  );
}
