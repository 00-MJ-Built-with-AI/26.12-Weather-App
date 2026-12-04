# Amman Hourly Weather

A weather website for every area of Amman, Jordan. Pick an area, a day and an hour, or review a whole period at the hours you care about.

Open `index.html` in any browser. There's no build step, no server and no API key. Weather data comes live from [Open-Meteo](https://open-meteo.com).

## Features

**Day & hour**
- Temperature, sun or no sun (minutes of sunshine per hour), feels like, humidity, wind, rain chance, UV, air quality, dust and pollen
- Hourly chart with sunshine, golden hour and prayer times; a 7-day overview
- Best time outside for 9 activities (walking, running, BBQ, laundry, car wash, stargazing, and more)
- Alerts for heat, frost, snow, dust, strong wind, thunderstorms and heavy rain
- What to wear, a commute card and a comparison of two areas
- Prayer times, Hijri date, moon phase, and the weather at suhoor and iftar during Ramadan
- The same day last year and the 10-year normal

**Period review**
- 7, 14 or 30 days, a whole month or custom dates, for any time window (for example 7 AM to 10 AM)
- Lowest and highest with date and hour, averages, rainy days and sunshine
- Calendar, chart and day-by-day table; export to CSV or save a shareable image
- Compare with the same dates last year or another period
- Find days that match a rule (for example "lowest below 8°")
- Solar panel output estimate, and heating and cooling degree days
- Days beyond the 16-day forecast show typical weather (the average of the last 3 years)

**Year overview**
- Monthly averages and records from 2015–2024
- Rain season tracker compared with a normal season

**Everywhere**
- 15 Amman areas plus 8 day-trip places (Dead Sea, Jerash, Petra, Aqaba and others), or your own location
- Arabic and English (right-to-left), °C or °F, and Auto, Light or Dark theme
- Read aloud, saved views, shareable links, watch alerts and a morning reminder
- Installs as a phone app and works offline (once hosted online)

## Run it

- **On your computer:** double-click `index.html`.
- **Online and on your phone:** host the folder on any static host (GitHub Pages, Netlify). Installing it as an app, notifications and shareable links need the site online.

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole app (HTML, CSS and JavaScript) |
| `sw.js` | Service worker: offline use, morning reminder and watch alerts |
| `manifest.webmanifest`, `icon*.png`, `icon.svg` | Phone app install |
| `CLAUDE.md` | Project notes |

## Notes

- Jordan uses UTC+3 all year, so winter sunrise in Amman is around 7:20 AM.
- Prayer times are calculated (Fajr and Isha at 18°) and can differ by a minute or two from the Ministry of Awqaf timetable.
- Solar figures are estimates for south-facing panels at 85% of ideal output.
