import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifyQuote, paragraphAt, leadQuote } from '../lib/text.js';
import { keywordSearch } from '../lib/retrieve.js';

const pack = JSON.parse(readFileSync(new URL('../data/contracts/wise-foods-berwick/pack.json', import.meta.url)));

test('exact quote resolves to article, paragraph and printed page', () => {
  const hit = verifyQuote(pack, 'A22.S13', "Accumulating twelve (12) occurrences without the applicable Doctor's statement");
  assert.equal(hit.id, 'A22.S13'); assert.equal(hit.printed, 23); assert.equal(hit.para, '(i)'); assert.equal(hit.match, 'full');
});
test('quote with different punctuation, case and line breaks still matches', () => {
  const hit = verifyQuote(pack, 'A23.S2', 'must be brought to the attention of the FOREMAN within five (5) work days of its occurrence');
  assert.equal(hit.printed, 23); assert.equal(hit.match, 'full');
});
test('quote attributed to the wrong section is found where it really is', () => {
  const hit = verifyQuote(pack, 'A1', 'When an employee has fifteen (15) occurrences within a calendar year');
  assert.equal(hit.id, 'APP-E.1'); assert.equal(hit.printed, 41); assert.equal(hit.para, '(5)');
});
test('section that spans two pages reports the page of the quote', () => {
  const a = verifyQuote(pack, 'A12.S1', 'The employee will earn and take his or her vacation in the same vacation year');
  const b = verifyQuote(pack, 'A12.S1', 'the employee may schedule such fifth (5th) week during weeks designated by management');
  assert.equal(a.printed, 6); assert.equal(b.printed, 7); assert.equal(a.para, '(a)'); assert.equal(b.para, '(c)');
});
test('invented quote is rejected', () => {
  assert.equal(verifyQuote(pack, 'A12.S1', 'Employees receive six weeks of vacation after their first year of service'), null);
  assert.equal(verifyQuote(pack, 'A12.S1', 'yes'), null);
});
test('partly wrong quote is accepted only as partial', () => {
  const hit = verifyQuote(pack, 'A14', 'the company will always allow straight time pay to hourly-rated employees on the payroll for three (3) days');
  assert.equal(hit.match, 'partial'); assert.equal(hit.printed, 12);
});
test('grievance steps are labelled', () => {
  const hit = verifyQuote(pack, 'A23.S3', 'By conference between the Shift Steward and the Department Manager');
  assert.equal(hit.para, 'Step Two'); assert.equal(hit.printed, 24);
});
test('every section has a lead quote that verifies', () => {
  const bad = pack.chunks.filter((c) => !verifyQuote(pack, c.id, leadQuote(c))).map((c) => c.id);
  assert.deepEqual(bad, []);
});
test('keyword search works in Portuguese, Spanish and English', () => {
  const top = (q) => keywordSearch(pack, q, 4);
  assert.ok(top('quantas semanas de férias eu tenho').includes('A12.S1'));
  assert.ok(top('com quantos pontos de falta sou demitido').includes('APP-E.1'));
  assert.ok(top('¿cuál es el plazo para presentar una queja?').some((id) => id.startsWith('A23.')));
  assert.ok(top('funeral leave for my grandmother').includes('A14'));
  assert.ok(top('boot allowance').includes('A19.S4'));
  assert.ok(top('telefone do sindicato').includes('CONTACTS'));
});
test('paragraph detection stops at the section start', () => {
  assert.equal(paragraphAt('Section 2: Something here without letters', 20), null);
});

test('every ready answer cites words that are in the contract, in the section named', () => {
  const bad = [];
  for (const item of pack.faq) for (const c of item.cites) {
    const hit = verifyQuote(pack, c.id, c.quote);
    if (!hit || hit.match !== 'full' || hit.id !== c.id) bad.push(`${item.id} -> ${c.id}: ${c.quote.slice(0, 50)} (${hit ? `${hit.match} in ${hit.id}` : 'not found'})`);
  }
  assert.deepEqual(bad, []);
});
test('ready answers exist in the three languages', () => {
  for (const item of pack.faq) for (const l of ['en', 'es', 'pt']) { assert.ok(item.q[l]?.length > 5, item.id); assert.ok(item.a[l]?.length > 20, item.id); }
});

// ---- every pack in the registry ----
const SLUGS = ['wise-foods-berwick', 'pa-wine-spirits-ufcw', 'pilgrims-lufkin-ufcw-540', 'tyson-carthage-ufcw-540', 'danone-dallas-ufcw-540', 'daylee-santa-fe-springs-ufcw-324'];
const load = (slug) => JSON.parse(readFileSync(new URL(`../data/contracts/${slug}/pack.json`, import.meta.url)));
const cite = (pk, id, q) => { const h = verifyQuote(pk, id, q); return h && { id: h.id, para: h.para, page: h.printed, match: h.match }; };

test('all packs: ready answers quote the contract in the section named, in three languages', () => {
  for (const slug of SLUGS) {
    const pk = load(slug);
    assert.ok(pk.faq.length >= 20, `${slug} has ready answers`);
    for (const item of pk.faq) {
      for (const l of ['en', 'es', 'pt']) { assert.ok(item.q[l]?.length > 5, `${slug} ${item.id}`); assert.ok(item.a[l]?.length > 20, `${slug} ${item.id}`); }
      for (const c of item.cites) { const hit = verifyQuote(pk, c.id, c.quote); assert.ok(hit && hit.match === 'full' && hit.id === c.id, `${slug} ${item.id} ${c.id}: ${c.quote}`); }
    }
  }
});
test('all packs: every section has a catalog line, a page and a lead quote; notes and test questions point to real sections', () => {
  for (const slug of SLUGS) {
    const pk = load(slug); const ids = new Set(pk.chunks.map((c) => c.id));
    for (const c of pk.chunks) { assert.ok(c.title && c.summary, `${slug} ${c.id}`); assert.ok(verifyQuote(pk, c.id, leadQuote(c)), `${slug} ${c.id} lead`); }
    for (const n of pk.notes) for (const id of n.ids) assert.ok(ids.has(id), `${slug} ${n.id} ${id}`);
    const ev = JSON.parse(readFileSync(new URL(`../data/contracts/${slug}/evals.json`, import.meta.url)));
    for (const e of ev) { for (const id of e.ids) assert.ok(ids.has(id), `${slug} eval ${id}`); for (const pat of e.has) new RegExp(pat, 'i'); }
  }
});
test('Pennsylvania liquor stores contract: letters, steps and pages', () => {
  const pk = load('pa-wine-spirits-ufcw');
  assert.deepEqual(cite(pk, 'A7.SD', 'Within seven days of the alleged grievance, the employee and/or the Union'), { id: 'A7.SD', para: 'Step One', page: 7, match: 'full' });
  assert.deepEqual(cite(pk, 'A7.SE', 'The Employer shall not demote, suspend, discharge, or take any disciplinary action'), { id: 'A7.SE', para: null, page: 8, match: 'full' });
  assert.deepEqual(cite(pk, 'A12.SE', 'Employees hired on or after October 11, 2016 shall not be eligible for'), { id: 'A12.SE', para: '(2)', page: 24, match: 'full' });
  assert.deepEqual(cite(pk, 'A12.SA', 'Regular part-time employees shall work a minimum of 13 hours'), { id: 'A12.SA', para: '(3)(a)', page: 21, match: 'full' });
  assert.deepEqual(cite(pk, 'A4', 'The Employer further agrees to deduct from the wages of employees having executed'), { id: 'A4', para: '(B)', page: 5, match: 'full' });
  assert.deepEqual(cite(pk, 'ADD-M', 'LEVEL A 17.73 1,329.75 34,680'), { id: 'ADD-M', para: null, page: 81, match: 'full' });
  assert.equal(pk.tools.wages.rows.length, 51);
  for (const r of pk.tools.wages.rows) assert.equal(r.rates.length, 4);
});
test('Pilgrim\'s Lufkin contract: sections, steps and pages', () => {
  const pk = load('pilgrims-lufkin-ufcw-540');
  assert.deepEqual(cite(pk, 'A14.STEP1', 'The grievance shall be presented in writing to the Company within five (5) days of'), { id: 'A14.STEP1', para: null, page: 24, match: 'full' });
  assert.deepEqual(cite(pk, 'A18.S3', 'shall be paid for all hours worked in excess of forty (40) in'), { id: 'A18.S3', para: null, page: 31, match: 'full' });
  assert.deepEqual(cite(pk, 'A13.S4', 'an employee is absent from work three (3) consecutive days without a'), { id: 'A13.S4', para: '(e)', page: 22, match: 'full' });
  assert.deepEqual(cite(pk, 'A13.S5', 'Employees who successfully bid downward may not bid again for six (6) months'), { id: 'A13.S5', para: '(5e)', page: 23, match: 'full' });
  assert.equal(JSON.stringify(pk).includes('GUTIERREZ'), false, 'named employees are not published');
});
