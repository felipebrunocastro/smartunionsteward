// Quote verification: a citation is shown only if its words really are in the contract.
const strip = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '');

// Normalised copy of a string (lowercase letters and digits, single spaces) with a
// map from each normalised character back to its index in the original.
export function normWithMap(src) {
  let out = ''; const map = [];
  let pendingSpace = false;
  for (let i = 0; i < src.length; i++) {
    const ch = strip(src[i]).toLowerCase();
    if (/[a-z0-9]/.test(ch)) {
      if (pendingSpace && out.length) { out += ' '; map.push(i); }
      pendingSpace = false;
      for (const c of ch) { out += c; map.push(i); }
    } else pendingSpace = true;
  }
  return { norm: out, map };
}
export const norm = (s) => normWithMap(s).norm;
export const chunkText = (chunk) => chunk.segs.map((s) => s.text).join('\n');

function fullText(chunk) {
  let text = ''; const bounds = [];
  chunk.segs.forEach((s, i) => {
    if (i) text += '\n';
    bounds.push({ from: text.length, pdf: s.pdf, printed: s.printed });
    text += s.text;
  });
  return { text, bounds };
}
const pageAt = (bounds, pos) => { let b = bounds[0]; for (const x of bounds) if (x.from <= pos) b = x; return b; };

// The lettered or numbered paragraph a position falls under, e.g. "(b)" or "Step Two".
// Finds the lettered or numbered paragraph that holds position `pos`.
// Returns [label, line index] so the caller can tell a marker on the section's own first line.
// A line that starts "(16) hours" after a line ending "sixteen" is the number written twice, not a paragraph.
const NUMWORD = /(?:^|[\s-])(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)$/i;
function paragraphInfo(text, pos) {
  const lines = text.slice(0, pos).split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    const ln = `${lines[i].trim()} `;
    let m;
    if ((m = ln.match(/^(?:[A-C]\.\s+)?Step (One|Two|Three|Four|\d|II?I?)\b/))) return [`Step ${m[1]}`, i];
    if ((m = ln.match(/^[A-M]\.\s+(\d{1,2})\.\s/))) return [`(${m[1]})`, i];
    if ((m = ln.match(/^(\d{1,2})\.\s+\(?([a-l])[.)]\s/))) return [`(${m[1]})(${m[2]})`, i];
    if ((m = ln.match(/^(?:Section \d+[:.]\s*)?([a-l])\.\s/))) return [`(${m[1]})`, i];
    if ((m = ln.match(/^\(([a-z]|\d{1,2})\)\s/)) && !(/\d/.test(m[1]) && i > 0 && NUMWORD.test(lines[i - 1].trim()))) return [`(${m[1]})`, i];
    if ((m = ln.match(/^(\d{1,2}[a-f])\.\)?\s/))) return [`(${m[1]})`, i];
    if ((m = ln.match(/^(\d{1,2})(?:[).]|\.\))\s/))) return [`(${m[1]})`, i];
    if ((m = ln.match(/^([A-M])\.\s/))) return [`(${m[1]})`, i];
    if (/^Section \d+[:.]/.test(ln)) return [null, i];
  }
  return [null, -1];
}
export function paragraphAt(text, pos) { return paragraphInfo(text, pos)[0]; }

// A section that is itself "Section E" or "Section 3" should not repeat its own marker as the paragraph.
function paragraphIn(chunk, text, pos) {
  const [para, line] = paragraphInfo(text, pos);
  if (!para || chunk.kind !== 'section') return para;
  const all = text.split('\n'); const first = all.findIndex((l) => /^(\d|[A-M]\.|\(|Section \d|Step )/.test(l.trim()));
  if (line !== first || /^Section \d/.test(all[first].trim())) return para;
  if (/^\d{1,2}\.\s/.test(all[first].trim()) && !/^\d{1,2}\.\s+\(?[a-l][.)]\s/.test(all[first].trim())) return null;
  const m = all[first].trim().match(/^[A-M]\.\s+(\d{1,2})\.\s|^(\d{1,2})\.\s+\(?([a-l])[.)]\s/);
  if (m) return m[1] ? `(${m[1]})` : `(${m[3]})`;
  return null;
}

function locate(chunk, quoteNorm) {
  const { text, bounds } = fullText(chunk);
  const { norm: n, map } = normWithMap(text);
  const at = n.indexOf(quoteNorm);
  if (at < 0) return null;
  const start = map[at]; const end = map[at + quoteNorm.length - 1] + 1;
  const pg = pageAt(bounds, start);
  return { id: chunk.id, start, end, pdf: pg.pdf, printed: pg.printed, para: paragraphIn(chunk, text, start), exact: text.slice(start, end) };
}

// Find a quote: first in the section the model named, then anywhere in the contract,
// then the longest run of at least 6 consecutive words. Returns null when nothing matches.
export function verifyQuote(pack, id, quote) {
  const q = norm(String(quote || ''));
  const words = q.split(' ').filter(Boolean);
  if (words.length < 3) return null;
  const named = pack.chunks.find((c) => c.id === id);
  const order = named ? [named, ...pack.chunks.filter((c) => c !== named)] : pack.chunks;
  for (const c of order) { const hit = locate(c, q); if (hit) return { ...hit, match: 'full' }; }
  for (let len = Math.min(words.length - 1, 14); len >= 6; len--) {
    for (let i = 0; i + len <= words.length; i++) {
      const part = words.slice(i, i + len).join(' ');
      for (const c of order) { const hit = locate(c, part); if (hit) return { ...hit, match: 'partial' }; }
    }
  }
  return null;
}

// First sentence of a section, used when the site answers without the model.
export function leadQuote(chunk) {
  const { text } = fullText(chunk);
  const body = text.replace(/^(ARTICLE [^\n]*|APPENDIX [^\n]*|Section \d+[:.])\s*/i, '');
  const m = body.replace(/\s+/g, ' ').match(/^(.{40,220}?[.;:])(\s|$)/);
  return (m ? m[1] : body.replace(/\s+/g, ' ').slice(0, 160)).trim();
}
