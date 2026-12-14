import test from 'node:test';
import assert from 'node:assert/strict';
import { stockholmDate, getIsoWeekInfo } from '../src/utils/isoWeek.js';
import { getWorkEntryBreakdown, getWeeklyHours } from '../src/utils/workHours.js';
import { readAllPages } from '../src/utils/readAllPages.js';
import { getWorkEntryTravelDetails } from '../src/utils/reportEntryFields.js';

test('uses Stockholm’s date around both winter and summer midnight', () => {
  assert.equal(stockholmDate(new Date('2026-12-31T23:30:00Z')), '2027-01-01');
  assert.equal(stockholmDate(new Date('2026-07-15T22:05:00Z')), '2026-07-16');
});

test('keeps one Swedish reporting week across New Year with overnight hours and linked travel', () => {
  assert.deepEqual(getIsoWeekInfo('2026-01-01'), {
    week: 1, weekYear: 2026, startDate: '2025-12-29', endDate: '2026-01-04',
  });
  const entries = [
    { id: 'a', employeeId: 'e1', date: '2025-12-31', startTime: '20:00', endTime: '04:00', normalHours: 7, normalOvertime: 1 },
    { id: 'b', employeeId: 'e1', date: '2026-01-03', startTime: '08:00', endTime: '12:00', weekendOvertime: 4 },
    { id: 'c', employeeId: 'e1', date: '2026-01-05', hours: 9 },
    { id: 'd', employeeId: 'e2', date: '2026-01-03', hours: 6 },
  ];
  assert.deepEqual(getWorkEntryBreakdown(entries[0]), { normalHours: 7, normalOvertime: 1, weekendOvertime: 0 });
  assert.deepEqual(getWorkEntryBreakdown(entries[1]), { normalHours: 0, normalOvertime: 0, weekendOvertime: 4 });
  assert.equal(getWeeklyHours(entries, 'e1', '2026-01-01'), 12);
  const travel = getWorkEntryTravelDetails(entries[0], [
    { workEntryId: 'b', kilometers: 90, hours: 2 },
    { workEntryId: 'a', kilometers: 30, hours: 1 },
  ]);
  assert.equal(travel.kilometers, 30);
});

test('reads past short pages and rejects pagination that repeats a record', async () => {
  const pages = new Map([[undefined, [{ id: 'a' }]], ['a', [{ id: 'b' }]], ['b', []]]);
  assert.deepEqual(await readAllPages(cursor => pages.get(cursor)), [{ id: 'a' }, { id: 'b' }]);
  await assert.rejects(readAllPages(() => [{ id: 'a' }]), /did not advance/);
});
