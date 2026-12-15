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
