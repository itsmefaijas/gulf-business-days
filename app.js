(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var now = new Date(), today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  var st = {};
  try { st = JSON.parse(localStorage.getItem('gbd') || '{}'); } catch (_) {}
  (function () { // settings from a shared link (no holidays in the link; they load from the preset)
    var q = new URLSearchParams(location.search), keys = ['country', 'weekend', 'a', 'b', 's', 'n'], any = false;
    keys.forEach(function (k) { if (q.get(k) != null) { st[k] = q.get(k); any = true; } });
    if (any && !q.get('hol')) delete st.hol;
  })();
  $('country').value = st.country || 'OM'; $('weekend').value = st.weekend || 'fri-sat';
  $('a').value = st.a || today; $('b').value = st.b || today.slice(0, 4) + '-12-31'; $('s').value = st.s || today;
  if (st.n != null) $('n').value = st.n;

  function years() {
    var ys = {};
    [$('a').value, $('b').value, $('s').value].forEach(function (d) { if (d) ys[+d.slice(0, 4)] = 1; });
    var y = +($('s').value || today).slice(0, 4); ys[y + 1] = 1; // deadlines can cross into next year
    if ($('ty') && $('ty').value) ys[+$('ty').value] = 1;
    if ($('hStart') && $('hStart').value) ys[+$('hStart').value.slice(0, 4)] = 1;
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
    var di = Workdays.dayInfo(today, wk, hs), nx = Workdays.nextWorkday(today, wk, hs);
    $('todayLine').textContent = 'Today, ' + fmt(today) + ', is ' + (di.work ? 'a working day.' : (di.reason === 'weekend' ? 'a weekend day' : 'a holiday: ' + di.reason) + '. Next working day: ' + fmt(nx) + '.');
    $('todayLine').className = 'today ' + (di.work ? 'on' : 'off');
    try { var ho = Workdays.addWorkHours($('hStart').value, parseFloat($('hHours').value) || 0, wk, hs, $('hOpen').value, $('hClose').value); var p2 = ho.split('T'); $('hOut').textContent = fmt(p2[0]) + ' at ' + p2[1]; } catch (e) { $('hOut').textContent = $('hStart').value ? e.message : ''; }
    var yr = +$('ty').value, rows = Workdays.monthTable(yr, wk, hs), tb = $('mtBody'), tot = [0, 0, 0, 0]; tb.innerHTML = '';
    rows.forEach(function (r) { var tr = document.createElement('tr'); [r.name, r.workdays, r.weekendDays, r.holidays, r.calendarDays].forEach(function (v) { var td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }); tb.appendChild(tr); tot[0] += r.workdays; tot[1] += r.weekendDays; tot[2] += r.holidays; tot[3] += r.calendarDays; });
    $('mtFoot').innerHTML = ''; var ft = document.createElement('tr'); ['Year ' + yr].concat(tot).forEach(function (v) { var td = document.createElement('td'); td.textContent = v; ft.appendChild(td); }); $('mtFoot').appendChild(ft);
    lastRows = rows;
    var bl = $('bList'); bl.innerHTML = '';
    var br = Workdays.bridges(yr, wk, hs, +$('bMax').value).filter(function (b) { return b.leave[0] >= today || yr > +today.slice(0, 4); });
    if (!br.length) { var li0 = document.createElement('li'); li0.textContent = 'No bridge days left in ' + yr + ' with these settings.'; bl.appendChild(li0); }
    br.slice(0, 12).forEach(function (b) {
      var li = document.createElement('li'), t = document.createElement('b'), d = document.createElement('span');
      t.textContent = 'Take ' + b.leaveDays + ' day' + (b.leaveDays > 1 ? 's' : '') + ', get ' + b.daysOff + ' days off';
      d.textContent = 'Leave on ' + b.leave.map(fmt).join(' and ') + ' · off from ' + fmt(b.from) + ' to ' + fmt(b.to) + (b.holidays.length ? ' · ' + b.holidays.join(', ') : '');
      li.appendChild(t); li.appendChild(d); bl.appendChild(li);
    });
    localStorage.setItem('gbd', JSON.stringify({ country: $('country').value, weekend: wk, a: $('a').value, b: $('b').value, s: $('s').value, n: $('n').value, hol: $('hol').value }));
  }

  var lastRows = [];
  var Y0 = now.getFullYear(); for (var yy = Y0 - 1; yy <= Y0 + 5; yy++) { var o = document.createElement('option'); o.value = o.textContent = yy; $('ty').appendChild(o); }
  $('ty').value = String(Y0 + (now.getMonth() === 11 && now.getDate() > 15 ? 1 : 0));
  $('hStart').value = today + 'T09:00';
  $('mtCsv').addEventListener('click', function () {
    var csv = 'month,working_days,weekend_days,holidays,calendar_days\n' + lastRows.map(function (r) { return [r.name, r.workdays, r.weekendDays, r.holidays, r.calendarDays].join(','); }).join('\n') + '\n';
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'working-days-' + $('country').value + '-' + $('ty').value + '.csv'; a.click();
  });
  $('share').addEventListener('click', function () {
    var q = new URLSearchParams({ country: $('country').value, weekend: $('weekend').value, a: $('a').value, b: $('b').value, s: $('s').value, n: $('n').value });
    var url = location.origin + location.pathname + '?' + q.toString();
    if (navigator.clipboard) navigator.clipboard.writeText(url); $('share').textContent = 'Link copied'; setTimeout(function () { $('share').textContent = 'Copy link to these settings'; }, 1400);
  });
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
  $('ty').addEventListener('change', function () { var y = $('ty').value; if ($('country').value !== 'none' && $('hol').value.indexOf(y + '-') < 0) { var add = Workdays.expectedHolidays($('country').value, +y).map(function (h) { return h.date + ' ' + h.name; }); $('hol').value = ($('hol').value.trim() ? $('hol').value.trim() + '\n' : '') + add.join('\n'); } render(); });
  ['weekend', 'a', 'b', 's', 'n', 'hol', 'hStart', 'hHours', 'hOpen', 'hClose', 'bMax'].forEach(function (id) { $(id).addEventListener('input', render); $(id).addEventListener('change', render); });
  $('load').addEventListener('click', function () { loadPreset(); render(); });
  $('ics').addEventListener('click', ics);
  render();
})();
