import test from 'node:test';
import assert from 'node:assert/strict';
import { holidaysFor } from '../lib/holidays.js';

test('Wise 2026: nine holidays, July 4 (Saturday) observed Friday July 3', () => {
  const h = holidaysFor('wise-foods-berwick', 2026);
  assert.equal(h.length, 9);
  const j = h.find((x) => x.key === 'july4');
  assert.equal(j.observed, '2026-07-03'); assert.equal(j.moved, true);
  assert.equal(h.find((x) => x.key === 'goodFriday').observed, '2026-04-03');
  assert.equal(h.find((x) => x.key === 'thanksgiving').observed, '2026-11-26');
});
test('Wise 2027: Christmas Eve Friday and Christmas Saturday stay on their days (A13.S3)', () => {
  const h = holidaysFor('wise-foods-berwick', 2027);
  assert.equal(h.find((x) => x.key === 'xmas').observed, '2027-12-25');
  assert.equal(h.find((x) => x.key === 'xmasEve').observed, '2027-12-24');
});
test('Day-Lee moves a Saturday holiday to Monday; Pilgrim\'s does not move it', () => {
  assert.equal(holidaysFor('daylee-santa-fe-springs-ufcw-324', 2026).find((x) => x.key === 'july4').observed, '2026-07-06');
  assert.equal(holidaysFor('pilgrims-lufkin-ufcw-540', 2026).find((x) => x.key === 'july4').observed, '2026-07-04');
});
