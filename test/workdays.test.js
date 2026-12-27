const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../workdays.js');

test('count with Fri-Sat weekend, no holidays', () => {
  // Sun 3 Jan 2027 .. Sat 16 Jan 2027: two weeks = 10 workdays
  const r = W.countBetween('2027-01-03', '2027-01-16', 'fri-sat', []);
  assert.equal(r.workdays, 10);
  assert.equal(r.calendarDays, 14);
  assert.equal(r.weekendDays, 4);
});

test('Sat-Sun weekend and holidays on workdays only', () => {
  const r = W.countBetween('2027-01-04', '2027-01-15', 'sat-sun', ['2027-01-11', '2027-01-09']);
  assert.equal(r.workdays, 9); // 10 weekdays, minus Mon 11 Jan; 9 Jan is a Saturday anyway
  assert.equal(r.holidays.length, 1);
});

test('reversed range gives a negative count', () => {
  assert.equal(W.countBetween('2027-01-16', '2027-01-03', 'fri-sat', []).workdays, -10);
});

test('add working days skips weekend and holidays', () => {
  assert.equal(W.addWorkdays('2027-01-07', 1, 'fri-sat', []), '2027-01-10'); // Thu + 1 -> Sun
  assert.equal(W.addWorkdays('2027-01-07', 1, 'fri-sat', ['2027-01-10']), '2027-01-11');
  assert.equal(W.addWorkdays('2027-01-10', -1, 'fri-sat', []), '2027-01-07');
  assert.equal(W.addWorkdays('2027-01-10', 0, 'fri-sat', []), '2027-01-10');
  assert.equal(W.nextWorkday('2027-01-08', 'fri-sat', []), '2027-01-10');
});

test('expected Oman holidays 2027 follow the rules', () => {
  const h = W.expectedHolidays('OM', 2027);
  const names = h.map(x => x.name);
  assert.ok(h.some(x => x.date === '2027-01-11' && /Accession/.test(x.name)));
  assert.ok(h.some(x => x.date === '2027-11-20') && h.some(x => x.date === '2027-11-21'));
  const fitr = h.filter(x => /Fitr/.test(x.name));
  assert.ok(fitr.length === 4 || fitr.length === 5);
  assert.equal(h.filter(x => /Adha/.test(x.name)).length, 4);
  assert.ok(names.includes('Islamic New Year'));
  for (let i = 1; i < h.length; i++) assert.ok(h[i].date >= h[i - 1].date);
});

test('expected UAE holidays 2027', () => {
  const h = W.expectedHolidays('AE', 2027);
  assert.ok(h.some(x => x.date === '2027-01-01'));
  assert.ok(h.some(x => x.date === '2027-12-02') && h.some(x => x.date === '2027-12-03'));
  assert.ok(h.some(x => /Arafat/.test(x.name)));
  assert.equal(W.expectedHolidays('XX', 2027).length, 0);
});

test('more Gulf countries', () => {
  const qa = W.expectedHolidays('QA', 2027); assert.ok(qa.some(x => x.date === '2027-02-09' && /Sports/.test(x.name)), '2nd Tuesday of Feb 2027 is the 9th');
  assert.ok(qa.some(x => x.date === '2027-12-18'));
  const sa = W.expectedHolidays('SA', 2027); assert.ok(sa.some(x => x.date === '2027-02-22') && sa.some(x => x.date === '2027-09-23'));
  assert.equal(sa.filter(x => /Fitr/.test(x.name)).length, 4);
  const kw = W.expectedHolidays('KW', 2027); assert.ok(kw.some(x => x.date === '2027-02-25') && kw.some(x => x.date === '2027-02-26'));
  const bh = W.expectedHolidays('BH', 2027); assert.equal(bh.filter(x => /Ashura/.test(x.name)).length, 2); assert.ok(bh.some(x => x.date === '2027-12-17'));
  assert.equal(Object.keys(W.COUNTRIES).length, 6);
});

test('month table adds up to the year', () => {
  const hs = W.expectedHolidays('OM', 2027), t = W.monthTable(2027, 'fri-sat', hs);
  assert.equal(t.length, 12); assert.equal(t.reduce((a, r) => a + r.calendarDays, 0), 365);
  assert.equal(t.reduce((a, r) => a + r.workdays, 0), W.countBetween('2027-01-01', '2027-12-31', 'fri-sat', hs).workdays);
  assert.equal(W.monthTable(2027, 'fri-sat', [])[0].workdays, 21);
});

test('working hours deadline', () => {
  assert.equal(W.addWorkHours('2027-01-07T15:00', 4, 'fri-sat', [], '08:00', '17:00'), '2027-01-10T10:00'); // Thu 3pm + 4h -> Sun 10am
  assert.equal(W.addWorkHours('2027-01-10T07:00', 9, 'fri-sat', []), '2027-01-10T17:00');
  assert.equal(W.addWorkHours('2027-01-10T18:30', 1.5, 'fri-sat', ['2027-01-11']), '2027-01-12T09:30');
  assert.equal(W.addWorkHours('2027-01-10T09:00', 0, 'fri-sat', []), '2027-01-10T09:00');
});

test('bridge days and day info', () => {
  // UAE 2027 with only a Thursday holiday: taking Friday joins it with Sat-Sun
  const b = W.bridges(2027, 'sat-sun', [{ date: '2027-01-07', name: 'Test Day' }], 2);
  assert.ok(b.length >= 1); assert.deepEqual(b[0].leave, ['2027-01-08']); assert.equal(b[0].daysOff, 4); assert.deepEqual(b[0].holidays, ['Test Day']);
  assert.equal(W.bridges(2027, 'fri-sat', [], 2).length, 0);
  assert.deepEqual(W.dayInfo('2027-01-08', 'fri-sat', []), { work: false, reason: 'weekend' });
  assert.equal(W.dayInfo('2027-01-11', 'fri-sat', W.expectedHolidays('OM', 2027)).reason, "Sultan's Accession Day");
  assert.equal(W.dayInfo('2027-01-12', 'fri-sat', []).work, true);
});
