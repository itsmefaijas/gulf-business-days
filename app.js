(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var now = new Date(), today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  var st = {};
  try { st = JSON.parse(localStorage.getItem('gbd') || '{}'); } catch (_) {}
  $('country').value = st.country || 'OM'; $('weekend').value = st.weekend || 'fri-sat';
  $('a').value = st.a || today; $('b').value = st.b || today.slice(0, 4) + '-12-31'; $('s').value = st.s || today;
  if (st.n != null) $('n').value = st.n;

  function years() {
    var ys = {};
    [$('a').value, $('b').value, $('s').value].forEach(function (d) { if (d) ys[+d.slice(0, 4)] = 1; });
    var y = +($('s').value || today).slice(0, 4); ys[y + 1] = 1; // deadlines can cross into next year
    return Object.keys(ys).map(Number).sort();
  }
  function loadPreset() {
    var c = $('country').value, lines = [];
    if (c !== 'none') years().forEach(function (y) { Workdays.expectedHolidays(c, y).forEach(function (h) { lines.push(h.date + ' ' + h.name); }); });
    $('hol').value = lines.join('\n');
  }
  function holidays() {
    return $('hol').value.split('\n').map(function (l) {
      var m = /^\s*(\d{4}-\d{2}-\d{2})\s*(.*)$/.exec(l); return m ? { date: m[1], name: m[2] || 'Holiday' } : null;
    }).filter(Boolean);
  }
  function fmt(iso) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); }

  function render() {
    var wk = $('weekend').value, hs = holidays();
    try {
      var r = Workdays.countBetween($('a').value, $('b').value, wk, hs);
      $('count').textContent = r.workdays + ' working days';
      $('countInfo').textContent = r.calendarDays + ' calendar days · ' + r.weekendDays + ' weekend days · ' + r.holidays.length + ' holidays' + (r.holidays.length ? ': ' + r.holidays.map(function (h) { return h.date + ' ' + h.name; }).join(', ') : '');
    } catch (e) { $('count').textContent = ''; $('countInfo').textContent = 'Pick both dates.'; }
    try { $('deadline').textContent = fmt(Workdays.addWorkdays($('s').value, parseInt($('n').value, 10) || 0, wk, hs)); }
    catch (e) { $('deadline').textContent = ''; }
    localStorage.setItem('gbd', JSON.stringify({ country: $('country').value, weekend: wk, a: $('a').value, b: $('b').value, s: $('s').value, n: $('n').value, hol: $('hol').value }));
  }

  function ics() {
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//gulf-business-days//EN'];
    holidays().forEach(function (h, i) {
      var d = h.date.replace(/-/g, ''), next = new Date(Date.UTC(+h.date.slice(0, 4), +h.date.slice(5, 7) - 1, +h.date.slice(8)) + 86400000).toISOString().slice(0, 10).replace(/-/g, '');
      lines.push('BEGIN:VEVENT', 'UID:' + d + '-' + i + '@gulf-business-days', 'DTSTAMP:' + d + 'T000000Z', 'DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + next, 'SUMMARY:' + h.name.replace(/[,;]/g, ' '), 'TRANSP:TRANSPARENT', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' })); a.download = 'holidays.ics'; a.click();
  }

  if (st.hol) $('hol').value = st.hol; else loadPreset();
  $('country').addEventListener('change', function () { $('weekend').value = $('country').value === 'AE' ? 'sat-sun' : 'fri-sat'; loadPreset(); render(); });
  ['weekend', 'a', 'b', 's', 'n', 'hol'].forEach(function (id) { $(id).addEventListener('input', render); $(id).addEventListener('change', render); });
  $('load').addEventListener('click', function () { loadPreset(); render(); });
  $('ics').addEventListener('click', ics);
  render();
})();
