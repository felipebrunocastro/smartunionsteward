import test from 'node:test';
import assert from 'node:assert/strict';
import { lateMinutes, earlyMinutes, partialPoints, wiseYear, WISE_SHIFTS } from '../lib/attendance.js';
const third = WISE_SHIFTS.find((s) => s.id === '3');
const first = WISE_SHIFTS.find((s) => s.id === '1');
const T = '2026-12-31';
test('third shift: arriving 1:30 AM is 90 minutes late = ¼ point', () => {
  assert.equal(lateMinutes('00:00', '01:30'), 90);
  assert.equal(partialPoints(90), 0.25);
  assert.equal(partialPoints(91), 0.5);
  assert.equal(partialPoints(330), 0.5);
  assert.equal(partialPoints(331), 1);
  const r = wiseYear([{ id: 1, date: '2026-03-03', type: 'late', time: '01:30' }], { shift: third, today: T });
  assert.equal(r.rows[1].points, 0.25);
});
test('leaving early: first shift ends 4:00 PM', () => {
  assert.equal(earlyMinutes('08:00', 8, '14:00'), 120);
  const r = wiseYear([{ id: 1, date: '2026-03-03', type: 'early', time: '14:00' }], { shift: first, today: T });
  assert.equal(r.rows[1].points, 0.5);
});
test('3 consecutive absences count 1 point, once a year (Fri-Mon-Tue is consecutive)', () => {
  const items = [{ id: 1, date: '2026-03-06', type: 'absent' }, { id: 2, date: '2026-03-09', type: 'absent' }, { id: 3, date: '2026-03-10', type: 'absent' },
    { id: 4, date: '2026-06-01', type: 'absent' }, { id: 5, date: '2026-06-02', type: 'absent' }, { id: 6, date: '2026-06-03', type: 'absent' }];
  const r = wiseYear(items, { shift: first, today: '2026-06-30' });
  assert.equal(r.gross, 4);
  assert.deepEqual([1, 2, 3].map((i) => r.rows[i].points), [1, 0, 0]);
});
test('2 consecutive absences only when elected', () => {
  const items = [{ id: 1, date: '2026-03-03', type: 'absent' }, { id: 2, date: '2026-03-04', type: 'absent' }];
  assert.equal(wiseYear(items, { today: '2026-03-31' }).gross, 2);
  assert.equal(wiseYear(items, { elect2: '2026-03-03', today: '2026-03-31' }).gross, 1);
});
test('chronic: 4 partials in 2 calendar months add a point; documented ones do not count', () => {
  const p = (id, date, doc) => ({ id, date, type: 'late', time: '08:30', documented: doc });
  const r = wiseYear([p(1, '2026-04-02'), p(2, '2026-04-20'), p(3, '2026-05-05'), p(4, '2026-05-25')], { shift: first, today: '2026-05-31' });
  assert.equal(r.gross, 2);
  const r2 = wiseYear([p(1, '2026-04-02'), p(2, '2026-04-20'), p(3, '2026-05-05', true), p(4, '2026-05-25')], { shift: first, today: '2026-05-31' });
  assert.equal(r2.gross, 1); // four ¼ points, no chronic point because one was documented
  const r3 = wiseYear([p(1, '2026-03-02'), p(2, '2026-03-20'), p(3, '2026-05-05'), p(4, '2026-05-25')], { shift: first, today: '2026-05-31' });
  assert.equal(r3.gross, 1);
});
test('90 days with no missed hours removes the oldest point; overtime not worked', () => {
  const r = wiseYear([{ id: 1, date: '2026-01-05', type: 'absent' }, { id: 2, date: '2026-01-06', type: 'otVolunteer' }], { today: '2026-04-10' });
  assert.equal(r.gross, 2); assert.equal(r.forgiven, 1); assert.equal(r.total, 1);
});
test('green flags never count, FMLA breaks the bonus quarter', () => {
  const r = wiseYear([{ id: 1, date: '2026-02-10', type: 'fmla' }, { id: 2, date: '2026-05-10', type: 'vacation' }], { today: '2026-07-01' });
  assert.equal(r.total, 0); assert.equal(r.bonus, 1);
});
