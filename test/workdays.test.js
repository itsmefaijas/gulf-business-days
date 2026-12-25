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
