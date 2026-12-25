# Gulf Business Days

Count **working days** between two dates or find a **deadline N working days away**, with Gulf weekends and expected public holidays for **Oman** and the **UAE**.

**Live demo:** https://itsmefaijas.github.io/gulf-business-days/

- Weekends: Friday–Saturday (Oman, most of the Gulf), Saturday–Sunday (UAE), Friday only, Sunday only
- Expected holidays generated for any year:
  - **Oman** (Royal Decree 88/2022 and later changes): Accession Day 11 Jan, Isra and Mi'raj, Eid al-Fitr from 29 Ramadan to 3 Shawwal, Eid al-Adha 9–12 Dhu al-Hijjah, Islamic New Year, Prophet's Birthday, National Day 20–21 Nov
  - **UAE**: New Year, Eid al-Fitr, Arafat Day, Eid al-Adha, Islamic New Year, Prophet's Birthday, Commemoration Day, National Day
- Islamic dates come from the Umm al-Qura calendar; edit them once the official dates are announced
- Holiday list is editable, saved on your device, and downloadable as an `.ics` calendar

Holiday rules change and governments sometimes move days. Always check the official announcement.

## Library

```js
const W = require('./workdays.js');
W.countBetween('2027-01-03', '2027-01-16', 'fri-sat', W.expectedHolidays('OM', 2027)).workdays; // 8
W.addWorkdays('2027-01-07', 1, 'fri-sat', []); // '2027-01-10'
```

## Tests

```bash
node --test
```

## License

MIT © Faijas Thacharakkal
