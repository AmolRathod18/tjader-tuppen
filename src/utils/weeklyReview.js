import { getWorkEntryBreakdown } from './workHours.js';
import { getDailyDescription } from './reportEntryFields.js';

export function summarizeWeeklyReview(entries, expenditures) {
  const totals = {
    entries: entries.length, employees: 0, normalHours: 0,
    normalOvertime: 0, weekendOvertime: 0, totalHours: 0,
    travelHours: 0, kilometers: 0, missingDescriptions: 0,
  };
  const employees = new Set();
  for (const entry of entries) {
    if (entry.employeeId) employees.add(entry.employeeId);
    const hours = getWorkEntryBreakdown(entry);
    totals.normalHours += hours.normalHours;
    totals.normalOvertime += hours.normalOvertime;
    totals.weekendOvertime += hours.weekendOvertime;
    if (!getDailyDescription(entry)) totals.missingDescriptions++;
  }
  const validNumber = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : 0;
  for (const expenditure of expenditures) {
    totals.travelHours += validNumber(expenditure.hours);
    totals.kilometers += validNumber(expenditure.kilometers);
  }
  totals.employees = employees.size;
  totals.totalHours = totals.normalHours + totals.normalOvertime + totals.weekendOvertime;
  return totals;
}
