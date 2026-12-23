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
- Days beyond the 16-day forecast use a 46-day long-range temperature forecast, and after that typical weather (the average of the last 3 years)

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

## Morning reminder on iPhone and Android, even when the app is closed

A free GitHub Actions job sends it. Set it up once:

1. Put the site online (Settings > Pages > Deploy from a branch > `main` > `/ (root)`).
2. On the phone, open the site and add it to the Home Screen (iPhone needs iOS 16.4 or later), then open it from that icon.
3. Choose the area and a reminder time between 4 AM and 12 PM. Under **Morning reminder**, open **Reminders when the app is closed**, tap **Make my phone code** and copy it.
4. In this repository, go to Settings > Secrets and variables > Actions > New repository secret. Name it `REMINDER_DEVICES` and paste the code. For more phones, put one code on each line.
5. To test, go to Actions > Morning reminder > Run workflow.

The code is private: never put it in a file, an issue or a commit. Make a new one after changing the area, time, language or watch alerts. GitHub can start the job several minutes late, and it pauses scheduled jobs after 60 days without activity in a public repository (turn it back on in the Actions tab).

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole app (HTML, CSS and JavaScript) |
| `sw.js` | Service worker: offline use, morning reminder and watch alerts |
| `manifest.webmanifest`, `icon*.png`, `icon.svg` | Phone app install |
| `reminder/`, `.github/workflows/morning-reminder.yml` | Sends the morning reminder to phones |
| `CLAUDE.md` | Project notes |

## Notes

- Jordan uses UTC+3 all year, so winter sunrise in Amman is around 7:20 AM.
- Prayer times are calculated (Fajr and Isha at 18°) and can differ by a minute or two from the Ministry of Awqaf timetable.
- Solar figures are estimates for south-facing panels at 85% of ideal output.
