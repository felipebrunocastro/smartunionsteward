'use client';
import { useEffect, useState } from 'react';

// Painel do administrador (em português). Custo estimado por pergunta: valor aproximado
// para o Gemini Flash-Lite com o fluxo de duas chamadas.
const COST = 0.004;
const when = (s) => new Date(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export default function Admin() {
  const [data, setData] = useState(null);
  const [state, setState] = useState('loading');
  const [pw, setPw] = useState('');

  async function load() {
    const r = await fetch('/api/admin/report', { cache: 'no-store' });
    if (r.status === 401) return setState('login');
    if (r.status === 503) return setState('off');
    const j = await r.json(); setData(j); setState(j.error ? 'dberror' : 'ready');
  }
  useEffect(() => { load(); }, []);
  async function login(e) {
    e.preventDefault();
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
    setPw(''); if (r.ok) { setState('loading'); load(); } else setState(r.status === 429 ? 'locked' : 'wrong');
  }
  async function mark(id, status) {
    await fetch('/api/admin/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) }); load();
  }

  if (state === 'loading') return <main className="adm"><p>Carregando…</p></main>;
  if (state === 'off') return <main className="adm"><h1>Painel</h1><p className="err-box">O painel está desligado. Crie a variável ADMIN_PASSWORD (10 caracteres ou mais) no projeto da Vercel e publique de novo.</p></main>;
  if (['login', 'wrong', 'locked'].includes(state)) return (
    <main className="adm"><h1>Painel do administrador</h1>
      <form className="form" onSubmit={login} style={{ maxWidth: 360 }}>
        <label>Senha<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></label>
        {state === 'wrong' ? <p className="err-box">Senha incorreta.</p> : null}
        {state === 'locked' ? <p className="err-box">Muitas tentativas hoje. Tente amanhã.</p> : null}
        <button className="btn" type="submit">Entrar</button>
      </form>
    </main>
  );

  const days = data.days || []; const today = days[0];
  const total30 = days.reduce((a, d) => a + d.questions, 0);
  return (
    <main className="adm">
      <h1>Painel do administrador</h1>
      {state === 'dberror' ? <p className="err-box">Não consegui ler o banco de dados ({data.error}).</p> : null}
      <div className="kpis">
        <div className="kpi"><b>{today?.questions ?? 0}</b><span>perguntas no último dia com uso</span></div>
        <div className="kpi"><b>{total30}</b><span>perguntas em 30 dias</span></div>
        <div className="kpi"><b>US$ {(total30 * COST).toFixed(2)}</b><span>custo estimado do Gemini em 30 dias</span></div>
        <div className="kpi"><b>{data.totals?.up ?? 0} 👍 / {data.totals?.down ?? 0} 👎</b><span>avaliações</span></div>
        <div className="kpi"><b>{data.gemini ? 'ligado' : 'sem chave'}</b><span>{data.model}</span></div>
        <div className="kpi"><b>{data.db ? 'ligado' : 'desligado'}</b><span>banco de dados</span></div>
      </div>

      <h2>Contratos</h2>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Empresa</th><th>Sindicato</th><th>Vence</th><th>Seções</th><th>Situação</th><th>Respostas prontas</th><th></th></tr></thead>
        <tbody>{data.contracts.map((c) => (<tr key={c.slug}><td>{c.employer}</td><td>{c.union}</td><td>{c.expires}</td><td>{c.sections}</td><td>{c.approved ? 'publicado na página inicial' : 'prévia: aguardando a sua aprovação'}</td><td>{c.faqPublished ? `${c.readyAnswers} publicadas` : <a href={`/review/${c.slug}`}>{c.readyAnswers} aguardando a sua aprovação</a>}</td><td><a href={`/c/${c.slug}`}>abrir</a></td></tr>))}</tbody></table></div>

      <h2>Uso por dia</h2>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Dia</th><th>Perguntas</th><th>Com IA</th><th>Só busca</th><th>Contradição</th><th>Fora do contrato</th><th>Tempo médio</th></tr></thead>
        <tbody>{days.length ? days.map((d) => (<tr key={d.day}><td>{d.day}</td><td>{d.questions}</td><td>{d.ai}</td><td>{d.search}</td><td>{d.conflict}</td><td>{d.not_found}</td><td>{d.avg_ms ? `${(d.avg_ms / 1000).toFixed(1)} s` : ''}</td></tr>)) : <tr><td colSpan={7}>Ainda sem uso registrado.</td></tr>}</tbody></table></div>

      <h2>Perguntas que o site não soube responder</h2>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Quando</th><th>Idioma</th><th>Situação</th><th>Pergunta</th></tr></thead>
        <tbody>{(data.unanswered || []).length ? data.unanswered.map((u, i) => (<tr key={i}><td>{when(u.created_at)}</td><td>{u.lang}</td><td>{u.status} / {u.mode}</td><td>{u.question}</td></tr>)) : <tr><td colSpan={4}>Nenhuma por enquanto.</td></tr>}</tbody></table></div>

      <h2>Avaliações</h2>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Quando</th><th>Nota</th><th>Idioma</th><th>Situação</th><th>Pergunta</th></tr></thead>
        <tbody>{(data.feedback || []).length ? data.feedback.map((u, i) => (<tr key={i}><td>{when(u.created_at)}</td><td>{u.rating > 0 ? '👍' : '👎'}</td><td>{u.lang}</td><td>{u.status}</td><td>{u.question}</td></tr>)) : <tr><td colSpan={5}>Nenhuma por enquanto.</td></tr>}</tbody></table></div>

      <h2>Pedidos recebidos</h2>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Quando</th><th>Tipo</th><th>Empresa / sindicato / local</th><th>Mensagem</th><th>Contato</th><th>PDF</th><th>Situação</th></tr></thead>
        <tbody>{(data.requests || []).length ? data.requests.map((r) => (<tr key={r.id}><td>{when(r.created_at)}</td><td>{r.kind}</td><td>{[r.employer, r.union_name, r.location].filter(Boolean).join(' · ')}</td><td>{r.message}</td><td>{r.contact}</td><td>{r.file_path ? <code>{r.file_path}</code> : ''}</td>
          <td><select value={r.status} onChange={(e) => mark(r.id, e.target.value)}><option value="new">novo</option><option value="reviewing">em análise</option><option value="done">concluído</option><option value="declined">recusado</option></select></td></tr>)) : <tr><td colSpan={7}>Nenhum por enquanto.</td></tr>}</tbody></table></div>
      <p className="muted small" style={{ marginTop: 10 }}>Os PDFs enviados ficam no Supabase, em Storage → contract-requests, no caminho mostrado na coluna PDF. Publicar um contrato novo ainda é feito pela análise e por uma atualização do site.</p>
    </main>
  );
}
