/* Amman Hourly Weather: service worker
   - keeps the app itself available offline
   - sends the morning reminder on browsers that support periodic background sync (installed app on Android Chrome) */
const CACHE = "amman-weather-v4";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png"];
const SETTINGS_URL = "./__settings.json";

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // weather API and fonts go straight to the network
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./index.html")))
  );
});

/* ---------- reminder settings from the page ---------- */
async function readSettings() {
  try { const r = await (await caches.open(CACHE)).match(SETTINGS_URL); return r ? await r.json() : null; } catch { return null; }
}
async function writeSettings(s) {
  const c = await caches.open(CACHE);
  await c.put(SETTINGS_URL, new Response(JSON.stringify(s), { headers: { "content-type": "application/json" } }));
}
self.addEventListener("message", e => {
  if (e.data && e.data.type === "settings") {
    e.waitUntil(readSettings().then(old => writeSettings({ ...e.data.settings, swLast: old?.swLast || "", wfired: old?.wfired || {} })));
  }
});

/* ---------- daily reminder ---------- */
const TZ = "Asia/Amman";
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const minuteNow = () => { const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()).split(":").map(Number); return (h % 24) * 60 + m; };
const TXT = {
  en: { title: "Amman weather today", body: "{p}: {lo}–{hi} today, {c}.", rain: " Rain likely from {a} ({pc}%).", c: ["sunny", "partly cloudy", "cloudy", "rainy"], am: "AM", pm: "PM" },
  ar: { title: "طقس عمّان اليوم", body: "{p}: من {lo} إلى {hi} اليوم، {c}.", rain: " يُرجّح المطر من {a} ({pc}%).", c: ["مشمس", "غائم جزئياً", "غائم", "ماطر"], am: "ص", pm: "م" }
};
const fill = (s, v) => Object.entries(v).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), s);

async function sendDaily(force) {
  const s = await readSettings();
  if (!s || (!s.on && !force)) return;
  const due = Number((s.time || "07:00").slice(0, 2)) * 60 + Number((s.time || "07:00").slice(3));
  const day = today();
  if (!force && (minuteNow() < due || s.swLast === day || s.last === day)) return;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${s.lat}&longitude=${s.lon}&timezone=${encodeURIComponent(TZ)}&start_date=${day}&end_date=${day}` +
    `&daily=temperature_2m_max,temperature_2m_min&hourly=precipitation_probability,cloud_cover,precipitation`;
  const j = await (await fetch(url)).json();
  const L = TXT[s.lang] || TXT.en;
  const conv = c => s.unit === "f" ? c * 9 / 5 + 32 : c;
  const fmt = c => Math.round(conv(c)) + "°";
  const H = j.hourly, now = Math.floor(minuteNow() / 60);
  const dayHours = H.cloud_cover.slice(7, 17);
  const cloud = dayHours.reduce((a, b) => a + b, 0) / dayHours.length;
  const rainy = H.precipitation.reduce((a, b) => a + (b || 0), 0) >= 1;
  const c = rainy ? 3 : cloud < 30 ? 0 : cloud < 65 ? 1 : 2;
  let body = fill(L.body, { p: s.name, lo: fmt(j.daily.temperature_2m_min[0]), hi: fmt(j.daily.temperature_2m_max[0]), c: L.c[c] });
  const r = H.precipitation_probability.findIndex((p, i) => i >= now && p >= 40);
  if (r >= 0) body += fill(L.rain, { a: ((r % 12) || 12) + " " + (r < 12 ? L.am : L.pm), pc: H.precipitation_probability[r] });
  await self.registration.showNotification(L.title, { body, icon: "icon-192.png", badge: "icon-192.png", tag: "amman-weather-daily" });
  await writeSettings({ ...s, swLast: day });
}
/* ---------- watch alerts ---------- */
const WTXT = {
  en: { title: "Your watch: {p}", cold: "{h} tomorrow will be {t}, below your {x}.", hot: "Tomorrow feels like up to {t}, above your {x}.", rain: "Rain likely {d} at {h} ({pc}%).", dust: "Dust reaches {n} µg/m³ tomorrow.", today: "today", on: "on {d}" },
  ar: { title: "تنبيهك: {p}", cold: "ستكون الحرارة {t} الساعة {h} غداً، أقل من {x}.", hot: "الإحساس الفعلي غداً يصل إلى {t}، أعلى من {x}.", rain: "يُرجّح المطر {d} الساعة {h} ({pc}%).", dust: "يصل الغبار إلى {n} ميكروغرام/م³ غداً.", today: "اليوم", on: "يوم {d}" }
};
const addDay = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
async function checkWatchesSW() {
  const s = await readSettings();
  if (!s || !Array.isArray(s.watches) || !s.watches.length) return;
  const L = TXT[s.lang] || TXT.en, W = WTXT[s.lang] || WTXT.en, fired = s.wfired || {};
  const day = today(), tom = addDay(day, 1), now = Math.floor(minuteNow() / 60);
  const fmt = c => Math.round(s.unit === "f" ? c * 9 / 5 + 32 : c) + "°";
  const hr = h => ((h % 12) || 12) + " " + (h < 12 ? L.am : L.pm);
  for (const w of s.watches) {
    if (fired[w.id] === day) continue;
    try {
      let msg = null;
      if (w.type === "dust") {
        const j = await (await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${w.lat}&longitude=${w.lon}&timezone=${encodeURIComponent(TZ)}&start_date=${tom}&end_date=${tom}&hourly=dust`)).json();
        const mx = Math.max(0, ...(j.hourly?.dust || []).map(v => v || 0));
        if (mx >= 150) msg = fill(W.dust, { n: Math.round(mx) });
      } else {
        const end = w.type === "rain" ? addDay(day, Math.min(7, w.days || 3)) : tom;
        const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${w.lat}&longitude=${w.lon}&timezone=${encodeURIComponent(TZ)}&start_date=${day}&end_date=${end}&hourly=temperature_2m,apparent_temperature,precipitation_probability`)).json();
        const H = j.hourly || {}, time = H.time || [];
        if (w.type === "cold") {
          const i = time.indexOf(`${tom}T${String(w.hour).padStart(2, "0")}:00`);
          if (i >= 0 && H.temperature_2m[i] < w.val) msg = fill(W.cold, { h: hr(w.hour), t: fmt(H.temperature_2m[i]), x: fmt(w.val) });
        } else if (w.type === "hot") {
          const v = time.map((x, i) => x.startsWith(tom) ? H.apparent_temperature[i] : -99);
          const mx = Math.max(...v); if (mx > w.val) msg = fill(W.hot, { t: fmt(mx), x: fmt(w.val) });
        } else if (w.type === "rain") {
          const i = time.findIndex((x, k) => (x.slice(0, 10) > day || Number(x.slice(11, 13)) >= now) && (H.precipitation_probability[k] || 0) >= 50);
          if (i >= 0) { const d = time[i].slice(0, 10), h = Number(time[i].slice(11, 13)); msg = fill(W.rain, { d: d === day ? W.today : fill(W.on, { d: d.slice(8) + "/" + d.slice(5, 7) }), h: hr(h), pc: H.precipitation_probability[i] }); }
        }
      }
      if (msg) { await self.registration.showNotification(fill(W.title, { p: w.name || "" }), { body: msg, icon: "icon-192.png", badge: "icon-192.png", tag: "amman-watch-" + w.id }); fired[w.id] = day; }
    } catch {}
  }
  await writeSettings({ ...(await readSettings()), wfired: fired });
}
self.addEventListener("periodicsync", e => {
  if (e.tag === "daily-weather") e.waitUntil(Promise.all([sendDaily(false).catch(() => {}), checkWatchesSW().catch(() => {})]));
});
/* ---------- reminders sent by the GitHub job, which arrive even when the app is closed ---------- */
self.addEventListener("push", e => {
  let m = {}; try { m = e.data ? e.data.json() : {}; } catch {}
  // iPhone cancels push for apps that receive one without showing it, so always show something
  e.waitUntil(self.registration.showNotification(m.title || TXT.en.title, { body: m.body || "", icon: "icon-192.png", badge: "icon-192.png", tag: "amman-weather-daily" }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) if ("focus" in c) return c.focus();
    return self.clients.openWindow("./");
  }));
});
