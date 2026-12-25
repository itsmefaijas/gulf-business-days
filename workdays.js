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
    ]
  };

  /** Expected holidays for a country in a Gregorian year: [{ date, name }]. */
  function expectedHolidays(country, year, adjust) {
    var rules = RULES[country]; if (!rules) return [];
    var out = [];
    rules.forEach(function (r) {
      var starts = [];
      if (r[1] === 'g') starts.push(Date.UTC(year, r[2] - 1, r[3]));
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
        if (r[5]) { var h = Hijri.toHijri({ y: new Date(t0).getUTCFullYear(), m: new Date(t0).getUTCMonth() + 1, d: new Date(t0).getUTCDate() }, 'umalqura', adjust); n = Hijri.monthLength(h.y, 9, 'umalqura', adjust) === 30 ? 5 : 4; }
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

  return { WEEKENDS: WEEKENDS, RULES: RULES, expectedHolidays: expectedHolidays, countBetween: countBetween, addWorkdays: addWorkdays, nextWorkday: nextWorkday };
});
