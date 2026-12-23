# Amman Hourly Weather

Project home on the owner's PC: `C:\Users\Jouza\Claude-Code\amman-weather\`
Save all work for this project there.

## What it is
A website (no build step, no server) that shows the weather for any area of Amman, Jordan.
Open `index.html` in a browser. Data comes live from Open-Meteo (free, no API key).

## Files
- `index.html`: the whole app (HTML, CSS and JavaScript in one file)
- `sw.js`: service worker (offline use, morning reminder on Android)
- `manifest.webmanifest`, `icon.svg`, `icon-192.png`, `icon-512.png`: install as a phone app

## Features
- Day & hour view: temperature, sun/no sun, feels like, humidity, wind, rain chance, UV,
  air quality, dust, pollen, sunrise/sunset, hourly chart, week overview
- Period review: 7 / 14 / 30 days, whole month or custom dates, with a time window
  (e.g. 7 AM to 10 AM). Lowest/highest with date and hour, averages, rainy days, sunshine,
  calendar, chart, table, CSV export. Days beyond the long-range outlook use "typical"
  weather (average of the same dates in the last 3 years).
- 15 Amman areas + 8 day-trip places, compare two areas, use my location
- Best time outside for 9 activities, heat/frost/snow/dust/wind/storm/flood alerts
- Prayer times (calculated, Fajr/Isha 18°), golden hour, moon phase, Hijri date, Ramadan suhoor/iftar weather
- Same day last year, 10-year normal (2015–2024)
- Arabic/English (right-to-left), °C/°F, read aloud, shareable link, install as app, morning reminder
- Version 3: Year overview tab (monthly averages and records 2015–2024, rain season tracker vs normal),
  compare two periods, "find days when…" filter, saved views, solar panel estimate, heating/cooling
  degree days, what to wear, commute card, watch alerts, period report image (save/share),
  Auto/Light/Dark theme switch

## Reminders when the app is closed
- The app makes a phone code (`AMW1.` + base64url JSON: push subscription, the phone's own VAPID key, place, time, watches).
  The owner stores it in the `REMINDER_DEVICES` repository secret. `reminder/send.mjs` sends it from GitHub Actions.
- The repository is public: never log or commit a phone code, push address or key.
- "Already sent today" is kept in the Actions cache (`reminder-state.json`).

## Long-range outlook
- On since 23 Dec 2026, after a check against live data. `OUTLOOK_ON` in `index.html` switches it off.
- Days after the 16-day forecast use the 46-day ECMWF temperature forecast; their rain stays the 3-year average.

## Notes
- Jordan is UTC+3 all year since 2022, so winter sunrise is around 7:20 AM.
- Install, reminder and shareable link need the site online (e.g. Netlify Drop).
- Tested against live Open-Meteo data on 23 Dec 2026 (day view, 30-day period review, year overview).
- Open-Meteo answers 429 both for the daily limit and for too many requests at once. `getJSON` retries the second kind.
