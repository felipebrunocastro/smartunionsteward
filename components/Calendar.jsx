'use client';
// The year's calendar with the paid holidays written in the person's contract.
import { useEffect, useState } from 'react';
import { useLang } from './Lang.jsx';
import { Header } from './Chrome.jsx';
import { holidaysFor, HOLIDAY_NAMES, CONTRACT_HOLIDAYS } from '../lib/holidays.js';

const L = {
  en: { title: 'Holiday calendar', intro: 'The paid holidays written in your contract, on the day they are observed.', company: 'Company', choose: 'Choose…', year: 'Year', list: 'Paid holidays', moved: 'falls on', observed: 'observed', limited: 'only if hired before Oct 11, 2016', noMove: 'The contract does not say which day is off when a holiday falls on a weekend.', rules: 'Holiday pay has rules (working the day before and after, and more). Ask the chat or open the contract.', contract: 'Open the contract', today: 'Today', count: 'holidays', next: 'Next holiday', in: 'in', days: 'days', wd: ['S', 'M', 'T', 'W', 'T', 'F', 'S'] },
  es: { title: 'Calendario de feriados', intro: 'Los feriados pagados que dice tu contrato, en el día en que se toman.', company: 'Compañía', choose: 'Elige…', year: 'Año', list: 'Feriados pagados', moved: 'cae el', observed: 'se toma', limited: 'solo si entraste antes del 11 oct 2016', noMove: 'El contrato no dice qué día se libra cuando un feriado cae en fin de semana.', rules: 'El pago del feriado tiene reglas (trabajar el día antes y después, y más). Pregunta en el chat o abre el contrato.', contract: 'Abrir el contrato', today: 'Hoy', count: 'feriados', next: 'Próximo feriado', in: 'en', days: 'días', wd: ['D', 'L', 'M', 'M', 'J', 'V', 'S'] },
  pt: { title: 'Calendário de feriados', intro: 'Os feriados pagos que o seu contrato diz, no dia em que são folgados.', company: 'Companhia', choose: 'Escolha…', year: 'Ano', list: 'Feriados pagos', moved: 'cai em', observed: 'folga em', limited: 'só para quem entrou antes de 11/10/2016', noMove: 'O contrato não diz qual dia se folga quando o feriado cai no fim de semana.', rules: 'O pagamento do feriado tem regras (trabalhar o dia antes e depois, e outras). Pergunte no chat ou abra o contrato.', contract: 'Abrir o contrato', today: 'Hoje', count: 'feriados', next: 'Próximo feriado', in: 'em', days: 'dias', wd: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] },
};
const KEY = 'sus-calendar';
const pad = (n) => String(n).padStart(2, '0');

export default function Calendar({ contracts }) {
  const { lang } = useLang(); const t = L[lang] || L.en;
  const now = new Date(); const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const [slug, setSlug] = useState('');
  const [year, setYear] = useState(now.getFullYear());
  useEffect(() => {
    let s = ''; try { s = localStorage.getItem(KEY) || ''; } catch { /* none */ }
    if (!s) { try { s = JSON.parse(localStorage.getItem('sus-hours') || 'null')?.setup?.slug || JSON.parse(localStorage.getItem('sus-attendance') || 'null')?.slug || ''; } catch { /* none */ } }
    if (contracts.some((c) => c.slug === s)) setSlug(s);
  }, [contracts]);
  const pick = (v) => { setSlug(v); try { localStorage.setItem(KEY, v); } catch { /* private */ } };
  const loc = lang === 'pt' ? 'pt-BR' : lang === 'es' ? 'es-US' : 'en-US';
  const c = contracts.find((x) => x.slug === slug);
  const rule = CONTRACT_HOLIDAYS[slug];
  const hs = slug ? holidaysFor(slug, year) : [];
  const byDay = new Map(hs.map((h) => [h.observed, h]));
  const md = (s) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`;
  const wdName = (s) => new Date(`${s}T12:00:00`).toLocaleDateString(loc, { weekday: 'long' });
  const nextH = year === now.getFullYear() ? hs.find((h) => h.observed >= todayIso && !h.limited) : null;
  const daysTo = nextH ? Math.round((new Date(`${nextH.observed}T12:00:00`) - new Date(`${todayIso}T12:00:00`)) / 864e5) : null;

  return (
    <div className="page hours-page cal-page">
      <Header backHref="/" />
      <main className="wrap">
        <h1>📅 {t.title}</h1>
        <p className="muted">{t.intro}</p>
        <section className="tool">
          <div className="row2">
            <label>{t.company}<select value={slug} onChange={(e) => pick(e.target.value)}><option value="">{t.choose}</option>{contracts.map((x) => <option key={x.slug} value={x.slug}>{x.employer}{x.location ? ` (${x.location})` : ''}</option>)}</select></label>
            <label>{t.year}<select value={year} onChange={(e) => setYear(Number(e.target.value))}>{[now.getFullYear(), now.getFullYear() + 1].map((y) => <option key={y}>{y}</option>)}</select></label>
          </div>
          {nextH ? <p className="cal-next">🎉 {t.next}: <b>{HOLIDAY_NAMES[nextH.key][lang] || HOLIDAY_NAMES[nextH.key].en}</b>, {md(nextH.observed)} ({daysTo === 0 ? t.today : `${t.in} ${daysTo} ${t.days}`})</p> : null}
        </section>

        {rule ? (
          <>
            <section className="tool">
              <h2>{t.list} · {hs.filter((h) => !h.limited).length} {t.count}</h2>
              <ul className="cal-list">
                {hs.map((h) => (
                  <li key={h.key} className={`${h.observed < todayIso && year === now.getFullYear() ? 'past' : ''} ${h.limited ? 'lim' : ''}`}>
                    <span className="d"><b>{md(h.observed)}</b><small>{wdName(h.observed).slice(0, 3)}</small></span>
                    <span>{HOLIDAY_NAMES[h.key][lang] || HOLIDAY_NAMES[h.key].en}
                      {h.moved ? <small> · {t.moved} {wdName(h.date)} {md(h.date)}, {t.observed} {wdName(h.observed)}</small> : null}
                      {h.limited ? <small> · {t.limited}</small> : null}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="small">➕ {rule.extra[lang] || rule.extra.en}</p>
              {rule.weekend === null ? <p className="tool-note">ℹ️ {t.noMove}</p> : null}
              <p className="tool-note">{t.rules} <a href={`/c/${c.slug}`}>{t.contract}</a></p>
            </section>
            <div className="cal-grid">
              {Array.from({ length: 12 }, (_, m) => {
                const first = new Date(year, m, 1).getDay(); const n = new Date(year, m + 1, 0).getDate();
                return (
                  <div key={m} className="cal-month">
                    <b>{new Date(year, m, 1).toLocaleDateString(loc, { month: 'long' })}</b>
                    <div className="cal-days">
                      {t.wd.map((w, i) => <span key={`w${i}`} className="wd">{w}</span>)}
                      {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
                      {Array.from({ length: n }, (_, i) => {
                        const iso = `${year}-${pad(m + 1)}-${pad(i + 1)}`; const h = byDay.get(iso);
                        return <span key={iso} className={`${h ? (h.limited ? 'h lim' : 'h') : ''} ${iso === todayIso ? 'today' : ''}`} title={h ? (HOLIDAY_NAMES[h.key][lang] || HOLIDAY_NAMES[h.key].en) : undefined}>{i + 1}</span>;
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}
