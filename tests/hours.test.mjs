import test from 'node:test';
import assert from 'node:assert/strict';
import { OT_RULES, weekTotals } from '../lib/hours.js';
const days = (arr) => arr.map((w) => ({ worked: w, breakH: 0.5 }));
test('Day-Lee: daily 8, double over 12, weekly 40', () => {
  assert.deepEqual(weekTotals(days([13, 8, 8, 8, 8]), OT_RULES['daylee-santa-fe-springs-ufcw-324']), { worked: 45, regular: 40, ot: 4, dbl: 1 });
  assert.deepEqual(weekTotals(days([8, 8, 8, 8, 8, 8]), OT_RULES['daylee-santa-fe-springs-ufcw-324']), { worked: 48, regular: 40, ot: 8, dbl: 0 });
});
test('Tyson and Danone: weekly only', () => {
  assert.deepEqual(weekTotals(days([10, 10, 10, 10, 5]), OT_RULES['tyson-carthage-ufcw-540']), { worked: 45, regular: 40, ot: 5, dbl: 0 });
});
test('Wise: past the scheduled shift, and lunch counts for weekly', () => {
  // 5 x 8 h worked + 30 min lunch: weekly basis 42.5 -> 2.5 h weekly OT
  assert.deepEqual(weekTotals(days([8, 8, 8, 8, 8]), OT_RULES['wise-foods-berwick'], { scheduled: 8 }), { worked: 40, regular: 37.5, ot: 2.5, dbl: 0 });
  assert.equal(weekTotals(days([9]), OT_RULES['wise-foods-berwick'], { scheduled: 8 }).ot, 1);
});
test('Pilgrims: daily 10 only with a full week', () => {
  const r = OT_RULES['pilgrims-lufkin-ufcw-540'];
  assert.equal(weekTotals(days([11, 8]), r, { fullWeek: true }).ot, 1);
  assert.equal(weekTotals(days([11, 8]), r, { fullWeek: false }).ot, 0);
});
