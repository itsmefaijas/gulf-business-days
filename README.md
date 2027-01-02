# Gulf Business Days

Count **working days** between two dates or find a **deadline N working days away**, with Gulf weekends and expected public holidays for **Oman, the UAE, Saudi Arabia, Qatar, Bahrain and Kuwait**.

**Live demo:** https://itsmefaijas.github.io/gulf-business-days/

- Weekends: Friday–Saturday (Oman, most of the Gulf), Saturday–Sunday (UAE), Friday only, Sunday only
- Expected holidays generated for any year:
  - **Oman** (Royal Decree 88/2022 and later changes): Accession Day 11 Jan, Isra and Mi'raj, Eid al-Fitr from 29 Ramadan to 3 Shawwal, Eid al-Adha 9–12 Dhu al-Hijjah, Islamic New Year, Prophet's Birthday, National Day 20–21 Nov
  - **UAE**: New Year, Eid al-Fitr, Arafat Day, Eid al-Adha, Islamic New Year, Prophet's Birthday, Commemoration Day, National Day
  - **Saudi Arabia**: Founding Day, Eid al-Fitr, Eid al-Adha, National Day
  - **Qatar**: National Sports Day (2nd Tuesday of February), Eid al-Fitr, Eid al-Adha, National Day
  - **Bahrain**: New Year, Labour Day, Eid al-Fitr, Arafat Day, Eid al-Adha, Islamic New Year, Ashura, Prophet's Birthday, National Day
  - **Kuwait**: New Year, Isra and Mi'raj, National Day, Liberation Day, Eid al-Fitr, Arafat Day, Eid al-Adha, Islamic New Year, Prophet's Birthday
- Islamic dates come from the Umm al-Qura calendar; edit them once the official dates are announced
- Today's status: working day, weekend or holiday, and the next working day
- Deadline in working hours, for promises like "reply within 48 working hours", with your office hours
- Working days in each month of a year, with totals and a CSV download (handy for payroll and planning)
- Bridge days: the leave days that join a holiday to a weekend for a longer break
- Copy a link that opens the page with your country, weekend and dates
- Holiday list is editable, saved on your device, and downloadable as an `.ics` calendar

Holiday rules change and governments sometimes move days. Always check the official announcement.

## Library

```js
const W = require('./workdays.js');
W.countBetween('2027-01-03', '2027-01-16', 'fri-sat', W.expectedHolidays('OM', 2027)).workdays; // 8
W.addWorkdays('2027-01-07', 1, 'fri-sat', []); // '2027-01-10'
W.addWorkHours('2027-01-07T15:00', 4, 'fri-sat', [], '08:00', '17:00'); // '2027-01-10T10:00'
W.bridges(2027, 'fri-sat', W.expectedHolidays('OM', 2027), 2); // leave days that make long breaks
```

## Tests

```bash
node --test
```

## License

MIT © Faijas · AutoTechServe
