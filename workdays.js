/*
 * Working-day maths and expected Gulf public holidays.
 * Needs hijri.js (window.Hijri) for Islamic holiday dates.
 * Browser: window.Workdays. Node: require('./workdays.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./hijri.js'));
  else root.Workdays = factory(root.Hijri);
})(typeof self !== 'undefined' ? self : this, function (Hijri) {
  'use strict';
  var DAY = 86400000;
  var WEEKENDS = { 'fri-sat': [5, 6], 'sat-sun': [6, 0], 'fri': [5], 'sun': [0] };

  function parse(s) { var p = String(s).split('-'); var t = Date.UTC(+p[0], +p[1] - 1, +p[2]); if (isNaN(t)) throw new Error('Bad date ' + s); return t; }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function dow(t) { return new Date(t).getUTCDay(); }

  // Rules: [name, kind, a, b, days]  kind 'g' = Gregorian month/day, 'h' = Hijri month/day
  var RULES = {
    OM: [
      ["Sultan's Accession Day", 'g', 1, 11, 1],
      ['Isra and Miraj', 'h', 7, 27, 1],
      ['Eid al-Fitr', 'h', 9, 29, 5, true],
      ['Eid al-Adha', 'h', 12, 9, 4],
      ['Islamic New Year', 'h', 1, 1, 1],
      ["Prophet's Birthday", 'h', 3, 12, 1],
      ['National Day', 'g', 11, 20, 2]
    ],
    AE: [
      ["New Year's Day", 'g', 1, 1, 1],
      ['Eid al-Fitr', 'h', 10, 1, 3],
      ['Arafat Day', 'h', 12, 9, 1],
      ['Eid al-Adha', 'h', 12, 10, 3],
      ['Islamic New Year', 'h', 1, 1, 1],
      ["Prophet's Birthday", 'h', 3, 12, 1],
      ['Commemoration Day', 'g', 12, 1, 1],
      ['National Day', 'g', 12, 2, 2]
    ],
    SA: [
      ['Founding Day', 'g', 2, 22, 1],
      ['Eid al-Fitr', 'h', 10, 1, 4],
      ['Eid al-Adha', 'h', 12, 9, 4],
      ['Saudi National Day', 'g', 9, 23, 1]
    ],
    QA: [
      ['National Sports Day', 'w', 2, 2, 1, 2],
      ['Eid al-Fitr', 'h', 10, 1, 3],
      ['Eid al-Adha', 'h', 12, 10, 3],
      ['Qatar National Day', 'g', 12, 18, 1]
    ],
    BH: [
      ["New Year's Day", 'g', 1, 1, 1],
      ['Labour Day', 'g', 5, 1, 1],
      ['Eid al-Fitr', 'h', 10, 1, 3],
      ['Arafat Day', 'h', 12, 9, 1],
      ['Eid al-Adha', 'h', 12, 10, 3],
      ['Islamic New Year', 'h', 1, 1, 1],
      ['Ashura', 'h', 1, 9, 2],
      ["Prophet's Birthday", 'h', 3, 12, 1],
      ['National Day', 'g', 12, 16, 2]
    ],
    KW: [
      ["New Year's Day", 'g', 1, 1, 1],
      ['Isra and Miraj', 'h', 7, 27, 1],
      ['National Day', 'g', 2, 25, 1],
      ['Liberation Day', 'g', 2, 26, 1],
      ['Eid al-Fitr', 'h', 10, 1, 3],
      ['Arafat Day', 'h', 12, 9, 1],
      ['Eid al-Adha', 'h', 12, 10, 3],
      ['Islamic New Year', 'h', 1, 1, 1],
      ["Prophet's Birthday", 'h', 3, 12, 1]
    ]
  };
  var COUNTRIES = { OM: 'Oman', AE: 'UAE', SA: 'Saudi Arabia', QA: 'Qatar', BH: 'Bahrain', KW: 'Kuwait' };

  /** Expected holidays for a country in a Gregorian year: [{ date, name }]. */
  function expectedHolidays(country, year, adjust) {
    var rules = RULES[country]; if (!rules) return [];
    var out = [];
    rules.forEach(function (r) {
      var starts = [];
      if (r[1] === 'g') starts.push(Date.UTC(year, r[2] - 1, r[3]));
      else if (r[1] === 'w') { // nth weekday of a month: [name, 'w', month, weekday, days, nth]
        var first = Date.UTC(year, r[2] - 1, 1), shift = (r[3] - new Date(first).getUTCDay() + 7) % 7;
        starts.push(first + (shift + 7 * (r[5] - 1)) * DAY);
      }
      else {
        // Islamic dates can fall twice in one Gregorian year: check the Hijri years that overlap
        var hy0 = Hijri.toHijri({ y: year, m: 1, d: 1 }, 'umalqura', adjust).y;
        [hy0, hy0 + 1].forEach(function (hy) {
          var g = Hijri.toGregorian({ y: hy, m: r[2], d: r[3] }, 'umalqura', adjust);
          if (!g && r[3] === 30) g = Hijri.toGregorian({ y: hy, m: r[2], d: 29 }, 'umalqura', adjust);
          if (g) starts.push(Date.UTC(g.y, g.m - 1, g.d));
        });
      }
      starts.forEach(function (t0) {
        var n = r[4];
        // Oman's Eid al-Fitr runs from 29 Ramadan to 3 Shawwal: 4 days if Ramadan has 29 days, 5 if 30
        if (r[5] === true) { var h = Hijri.toHijri({ y: new Date(t0).getUTCFullYear(), m: new Date(t0).getUTCMonth() + 1, d: new Date(t0).getUTCDate() }, 'umalqura', adjust); n = Hijri.monthLength(h.y, 9, 'umalqura', adjust) === 30 ? 5 : 4; }
        for (var i = 0; i < n; i++) {
          var t = t0 + i * DAY;
          if (new Date(t).getUTCFullYear() === year) out.push({ date: iso(t), name: r[0] + (n > 1 ? ' (day ' + (i + 1) + ')' : '') });
        }
      });
    });
    return out.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }

  function isWorkday(t, weekend, holidaySet) {
    return weekend.indexOf(dow(t)) === -1 && !holidaySet[iso(t)];
  }

  function setOf(holidays) { var s = {}; (holidays || []).forEach(function (h) { s[typeof h === 'string' ? h : h.date] = h.name || true; }); return s; }

  /** Count working days from start to end, both included. */
  function countBetween(start, end, weekendKey, holidays) {
    var a = parse(start), b = parse(end), sign = 1;
    if (b < a) { var x = a; a = b; b = x; sign = -1; }
    var wk = WEEKENDS[weekendKey] || WEEKENDS['fri-sat'], hs = setOf(holidays);
    var work = 0, weekendDays = 0, holidayDays = [], total = 0;
    for (var t = a; t <= b; t += DAY) {
      total++;
      if (wk.indexOf(dow(t)) !== -1) weekendDays++;
      else if (hs[iso(t)]) holidayDays.push({ date: iso(t), name: hs[iso(t)] === true ? 'Holiday' : hs[iso(t)] });
      else work++;
    }
    return { workdays: sign * work, calendarDays: total, weekendDays: weekendDays, holidays: holidayDays };
  }

  /** Date that is `n` working days after (n > 0) or before (n < 0) start. Start itself is not counted. */
  function addWorkdays(start, n, weekendKey, holidays) {
    var t = parse(start), wk = WEEKENDS[weekendKey] || WEEKENDS['fri-sat'], hs = setOf(holidays);
    var step = n >= 0 ? 1 : -1, left = Math.abs(n), guard = 0;
    while (left > 0) {
      t += step * DAY;
      if (isWorkday(t, wk, hs)) left--;
      if (++guard > 20000) throw new Error('Too many days');
    }
    return iso(t);
  }

  function nextWorkday(date, weekendKey, holidays) {
    var t = parse(date), wk = WEEKENDS[weekendKey] || WEEKENDS['fri-sat'], hs = setOf(holidays);
    while (!isWorkday(t, wk, hs)) t += DAY;
    return iso(t);
  }


  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  /** Working days in each month of a year: [{ month, name, calendarDays, workdays, weekendDays, holidays }]. */
  function monthTable(year, weekendKey, holidays) {
    var out = [];
    for (var m = 1; m <= 12; m++) {
      var last = new Date(Date.UTC(year, m, 0)).getUTCDate(), p = (m < 10 ? '0' : '') + m;
      var r = countBetween(year + '-' + p + '-01', year + '-' + p + '-' + last, weekendKey, holidays);
      out.push({ month: m, name: MONTHS[m - 1], calendarDays: r.calendarDays, workdays: r.workdays, weekendDays: r.weekendDays, holidays: r.holidays.length });
    }
    return out;
  }
  function hm(s) { var p = String(s).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  /**
   * Add working hours to 'YYYY-MM-DDTHH:MM' inside office hours (dayStart..dayEnd, e.g. '08:00'..'17:00').
   * Weekends and holidays are skipped. Returns 'YYYY-MM-DDTHH:MM'.
   */
  function addWorkHours(startDT, hours, weekendKey, holidays, dayStart, dayEnd) {
    var parts = String(startDT).split('T'), day = parse(parts[0]), min = hm(parts[1] || '00:00');
    var s0 = hm(dayStart || '08:00'), e0 = hm(dayEnd || '17:00'), wk = WEEKENDS[weekendKey] || WEEKENDS['fri-sat'], hs = setOf(holidays);
    if (e0 <= s0) throw new Error('Office hours must end after they start');
    var left = Math.round(hours * 60), guard = 0;
    while (true) {
      if (!isWorkday(day, wk, hs) || min >= e0) { day += DAY; min = s0; while (!isWorkday(day, wk, hs)) { day += DAY; if (++guard > 20000) throw new Error('Too many days'); } }
      if (min < s0) min = s0;
      var avail = e0 - min;
      if (left <= avail) { min += left; return iso(day) + 'T' + two(Math.floor(min / 60)) + ':' + two(min % 60); }
      left -= avail; min = e0;
      if (++guard > 20000) throw new Error('Too many days');
    }
  }
  /**
   * Bridge days: short runs of working days (up to maxLeave) sitting between days off, where taking them
   * as leave joins a holiday into a longer break. Sorted by days off gained per leave day.
   */
  function bridges(year, weekendKey, holidays, maxLeave) {
    var wk = WEEKENDS[weekendKey] || WEEKENDS['fri-sat'], hs = setOf(holidays), a = Date.UTC(year, 0, 1) - 10 * DAY, b = Date.UTC(year, 11, 31) + 10 * DAY, runs = [];
    for (var t = a; t <= b; t += DAY) {
      var off = !isWorkday(t, wk, hs), hol = !!hs[iso(t)] && wk.indexOf(dow(t)) === -1, last = runs[runs.length - 1];
      if (last && last.off === off) { last.end = t; last.len++; if (hol) last.hol = true; } else runs.push({ off: off, start: t, end: t, len: 1, hol: hol });
    }
    var out = [];
    for (var i = 1; i < runs.length - 1; i++) {
      var r = runs[i], L = runs[i - 1], R = runs[i + 1];
      if (r.off || r.len > (maxLeave || 2) || !(L.hol || R.hol)) continue;
      if (new Date(r.start).getUTCFullYear() !== year) continue;
      var total = L.len + r.len + R.len, leave = [];
      for (var t2 = r.start; t2 <= r.end; t2 += DAY) leave.push(iso(t2));
      var names = []; [L, R].forEach(function (x) { for (var t3 = x.start; t3 <= x.end; t3 += DAY) { var nm = hs[iso(t3)]; if (nm && nm !== true) { nm = String(nm).replace(/ \(day \d+\)$/, ''); if (names.indexOf(nm) < 0) names.push(nm); } } });
      out.push({ leave: leave, from: iso(L.start), to: iso(R.end), daysOff: total, leaveDays: r.len, holidays: names });
    }
    return out.sort(function (x, y) { return y.daysOff / y.leaveDays - x.daysOff / x.leaveDays || (x.leave[0] < y.leave[0] ? -1 : 1); });
  }
  /** What kind of day a date is: { work: bool, reason } */
  function dayInfo(date, weekendKey, holidays) {
    var t = parse(date), wk = WEEKENDS[weekendKey] || WEEKENDS['fri-sat'], hs = setOf(holidays);
    if (wk.indexOf(dow(t)) !== -1) return { work: false, reason: 'weekend' };
    if (hs[iso(t)]) return { work: false, reason: hs[iso(t)] === true ? 'Holiday' : hs[iso(t)] };
    return { work: true, reason: 'working day' };
  }

  return { COUNTRIES: COUNTRIES, monthTable: monthTable, addWorkHours: addWorkHours, bridges: bridges, dayInfo: dayInfo, WEEKENDS: WEEKENDS, RULES: RULES, expectedHolidays: expectedHolidays, countBetween: countBetween, addWorkdays: addWorkdays, nextWorkday: nextWorkday };
});
