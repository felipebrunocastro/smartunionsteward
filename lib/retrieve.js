// Keyword search over the analyst's catalog. Used when the model is unavailable and
// as a safety net when the routing call returns nothing usable.
import { norm, chunkText } from './text.js';

const STOP = new Set(('the a an of to in on for and or is are do does i my me you your how what when which who can it be get at with from if this that as by we our ' +
  'o a os as um uma de do da dos das em no na nos nas para por e ou eu meu minha me que qual quais quando quanto quantos quantas como se com sou tem tenho ter posso ser ' +
  'el la los las un una del al en y u yo mi mis que cual cuales cuando cuanto cuantos cuantas como si con soy tiene tengo puedo ser es son me le lo').split(' '));

const index = new WeakMap();
function build(pack) {
  const rows = pack.chunks.map((c) => ({
    id: c.id,
    head: ` ${norm(`${c.title} ${c.kw} ${c.label}`)} `,
    sum: ` ${norm(c.summary)} `,
    body: ` ${norm(chunkText(c))} `,
  }));
  index.set(pack, rows);
  return rows;
}

export function keywordSearch(pack, question, limit = 5) {
  const rows = index.get(pack) || build(pack);
  const terms = [...new Set(norm(question).split(' ').filter((w) => w.length > 2 && !STOP.has(w)))];
  if (!terms.length) return [];
  const scored = rows.map((r) => {
    let s = 0;
    for (const t of terms) {
      const stem = t.length > 5 ? t.slice(0, t.length - 2) : t;
      if (r.head.includes(` ${t}`)) s += 6; else if (r.head.includes(stem)) s += 3;
      if (r.sum.includes(` ${t}`)) s += 3; else if (r.sum.includes(stem)) s += 1.5;
      if (r.body.includes(` ${t} `)) s += 1;
    }
    return { id: r.id, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  return scored.slice(0, limit).map((x) => x.id);
}
