import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { weekdaysAfterDeadline, calendarAfterDeadline, deadlineFor } from '../components/deadlines.js';
import { verifyQuote } from '../lib/text.js';

const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const load = (slug) => JSON.parse(readFileSync(new URL(`../data/contracts/${slug}/pack.json`, import.meta.url)));

test('Tyson: seven working days, Monday to Friday, starting the day after the event', () => {
  // Friday Dec 4, 2026: Mon 7 is day 1 ... Tue 15 is day 7
  assert.equal(day(weekdaysAfterDeadline('2026-12-04', 7)), '2026-12-15');
  // Wednesday Dec 16, 2026: Thu 17 day 1 ... Fri 25 day 7 (holidays are not skipped by the contract)
  assert.equal(day(weekdaysAfterDeadline('2026-12-16', 7)), '2026-12-25');
});
test('Danone: ten calendar days after the incident', () => {
  assert.equal(day(calendarAfterDeadline('2026-12-25', 10)), '2027-01-04');
  assert.equal(day(deadlineFor({ mode: 'calendar-after', days: 10 }, '2026-02-20')), '2026-03-02');
});
test('new contracts: numbered steps, appendices and wage tools', () => {
  const dn = load('danone-dallas-ufcw-540');
  const hit = verifyQuote(dn, 'A10.S3', 'The Chief Steward or his/her designee shall meet with the Department Manager');
  assert.equal(hit.match, 'full'); assert.equal(hit.printed, 10); assert.equal(hit.para, 'Step 2');
  assert.equal(dn.tools.wages.rows.length, 22);
  for (const r of dn.tools.wages.rows) assert.equal(r.rates.length, 3);
  const dl = load('daylee-santa-fe-springs-ufcw-324');
  assert.equal(dl.tools.wages.rows.length, 8);
  for (const r of dl.tools.wages.rows) { assert.equal(r.rates.length, 6); for (let i = 1; i < 6; i++) assert.ok(r.rates[i] > r.rates[i - 1]); }
  const ty = load('tyson-carthage-ufcw-540');
  assert.equal(ty.tools.wages, undefined);
  assert.equal(ty.tools.grievance.mode, 'weekdays-after');
  assert.equal(verifyQuote(ty, 'A6.S3', 'The first day shall start on the day following the event').match, 'full');
});
