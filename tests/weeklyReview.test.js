import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeWeeklyReview } from '../src/utils/weeklyReview.js';

test('weekly review keeps travel separate and flags missing daily descriptions', () => {
  const entries = [
    { employeeId: 'a', date: '2026-12-14', normalHours: 7, normalOvertime: 1, dailyDescription: 'Fixed the frame' },
    { employeeId: 'a', date: '2026-12-19', weekendOvertime: 4, dailyDescription: ' ', description: 'Not a daily description' },
    { employeeId: 'b', date: '2026-12-14', normalHours: 5, dailyDescription: 'Installed the frame' },
  ];
  assert.deepEqual(summarizeWeeklyReview(entries, [{ hours: '1.5', kilometers: '20' }]), {
    entries: 3, employees: 2, normalHours: 12, normalOvertime: 1, weekendOvertime: 4,
    totalHours: 17, travelHours: 1.5, kilometers: 20, missingDescriptions: 1,
  });
});

test('empty week does not show missing descriptions or travel', () => {
  const totals = summarizeWeeklyReview([], []);
  assert.equal(totals.missingDescriptions, 0);
  assert.equal(totals.totalHours, 0);
  assert.equal(totals.travelHours, 0);
});
