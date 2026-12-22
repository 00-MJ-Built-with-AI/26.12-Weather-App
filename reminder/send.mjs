/* Morning reminder sender. Runs in GitHub Actions (see .github/workflows/morning-reminder.yml).
   The REMINDER_DEVICES secret holds one or more phone codes made by the app ("AMW1....").
   Each code carries that phone's push address, its own signing key and its settings.
   Never print a code or a push address: this repository's logs are public. */
import fs from "node:fs";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

const TZ = "Asia/Amman", WINDOW = 240; // keep trying for 4 hours after the chosen time
const STATE = process.env.STATE_FILE || "reminder-state.json";

export const TXT = {
  en: { title: "{p} today", body: "{lo}–{hi}, {c}.", rain: "Rain likely from {a} ({pc}%).", dry: "No rain expected.", c: ["sunny", "partly cloudy", "cloudy", "rainy"], am: "AM", pm: "PM", today: "today", on: "on {d}",
    cold: "{p}: {h} tomorrow will be {t}, below your {x}.", hot: "{p}: tomorrow feels like up to {t}, above your {x}.", wrain: "{p}: rain likely {d} at {h} ({pc}%).", dust: "{p}: dust reaches {n} µg/m³ tomorrow." },
  ar: { title: "{p} اليوم", body: "من {lo} إلى {hi}، {c}.", rain: "يُرجّح المطر من {a} ({pc}%).", dry: "لا يُتوقع مطر.", c: ["مشمس", "غائم جزئياً", "غائم", "ماطر"], am: "ص", pm: "م", today: "اليوم", on: "يوم {d}",
    cold: "{p}: ستكون الحرارة {t} الساعة {h} غداً، أقل من {x}.", hot: "{p}: الإحساس الفعلي غداً يصل إلى {t}، أعلى من {x}.", wrain: "{p}: يُرجّح المطر {d} الساعة {h} ({pc}%).", dust: "{p}: يصل الغبار إلى {n} ميكروغرام/م³ غداً." }
};
const fill = (s, v) => Object.entries(v).reduce((a, [k, x]) => a.split("{" + k + "}").join(x), s);
export const addDay = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export function ammanNow(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}

export function parseDevices(secret) {
  const out = [];
  for (const m of (secret || "").matchAll(/AMW1\.([A-Za-z0-9_-]+)/g)) {
    try {
      const d = JSON.parse(Buffer.from(m[1], "base64url").toString("utf8"));
      if (!String(d.sub?.endpoint).startsWith("https://") || !d.sub.keys?.p256dh || !d.sub.keys?.auth || !d.pub || !d.key || !isFinite(d.lat) || !isFinite(d.lon)) throw 0;
      out.push({ ...d, id: crypto.createHash("sha256").update(d.sub.endpoint).digest("hex").slice(0, 16) });
    } catch { console.log(`Phone code ${out.length + 1} can't be read. Copy it from the app again.`); process.exitCode = 1; }
  }
  return out;
}
export const dueMin = d => { const [h, m] = String(d.time || "07:00").split(":").map(Number); return h * 60 + m; };
export const isDue = (d, now, state) => now.min >= dueMin(d) && now.min < dueMin(d) + WINDOW && state[d.id] !== now.day;

async function getJSON(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error("weather service answered " + r.status);
  return r.json();
}
const base = (host, path, w, a, b) => `https://${host}.open-meteo.com/v1/${path}?latitude=${w.lat}&longitude=${w.lon}&timezone=${encodeURIComponent(TZ)}&start_date=${a}&end_date=${b}`;

export async function buildMessage(d, now, get = getJSON) {
  const L = TXT[d.lang] || TXT.en;
  const deg = c => Math.round(d.unit === "f" ? c * 9 / 5 + 32 : c) + "°";
  const hr = h => ((h % 12) || 12) + " " + (h < 12 ? L.am : L.pm);
  const H0 = Math.floor(now.min / 60), tom = addDay(now.day, 1);
  const j = await get(base("api", "forecast", d, now.day, now.day) + "&daily=temperature_2m_max,temperature_2m_min&hourly=precipitation_probability,precipitation,cloud_cover");
  const H = j.hourly, cl = H.cloud_cover.slice(7, 17), cloud = cl.reduce((a, b) => a + (b || 0), 0) / cl.length;
  const wet = H.precipitation.slice(H0).reduce((a, b) => a + (b || 0), 0) >= 1;
  const lines = [fill(L.body, { lo: deg(j.daily.temperature_2m_min[0]), hi: deg(j.daily.temperature_2m_max[0]), c: L.c[wet ? 3 : cloud < 30 ? 0 : cloud < 65 ? 1 : 2] })];
  const r = H.precipitation_probability.findIndex((p, i) => i >= H0 && p >= 40);
  lines[0] += " " + (r >= 0 ? fill(L.rain, { a: hr(r), pc: H.precipitation_probability[r] }) : L.dry);
  for (const w of d.watches || []) {
    try {
      const p = w.name || d.name;
      if (w.type === "dust") {
        const q = await get(base("air-quality-api", "air-quality", w, tom, tom) + "&hourly=dust");
        const mx = Math.max(0, ...q.hourly.dust.map(v => v || 0));
        if (mx >= 150) lines.push(fill(L.dust, { p, n: Math.round(mx) }));
        continue;
      }
      const q = (await get(base("api", "forecast", w, now.day, w.type === "rain" ? addDay(now.day, Math.min(7, w.days || 3)) : tom) + "&hourly=temperature_2m,apparent_temperature,precipitation_probability")).hourly;
      if (w.type === "cold") {
        const i = q.time.indexOf(`${tom}T${String(w.hour).padStart(2, "0")}:00`);
        if (i >= 0 && q.temperature_2m[i] < w.val) lines.push(fill(L.cold, { p, h: hr(w.hour), t: deg(q.temperature_2m[i]), x: deg(w.val) }));
      } else if (w.type === "hot") {
        const mx = Math.max(...q.time.map((t, i) => t.startsWith(tom) ? q.apparent_temperature[i] : -99));
        if (mx > w.val) lines.push(fill(L.hot, { p, t: deg(mx), x: deg(w.val) }));
      } else if (w.type === "rain") {
        const i = q.time.findIndex((t, k) => (t.slice(0, 10) > now.day || Number(t.slice(11, 13)) >= H0) && (q.precipitation_probability[k] || 0) >= 50);
        if (i >= 0) { const day = q.time[i].slice(0, 10); lines.push(fill(L.wrain, { p, d: day === now.day ? L.today : fill(L.on, { d: day.slice(8) + "/" + day.slice(5, 7) }), h: hr(Number(q.time[i].slice(11, 13))), pc: q.precipitation_probability[i] })); }
      }
    } catch { console.log("A watch alert couldn't be checked this time."); }
  }
  return { title: fill(L.title, { p: d.name }), body: lines.join("\n") };
}

async function main() {
  const devices = parseDevices(process.env.REMINDER_DEVICES), now = ammanNow(), test = process.env.TEST === "true";
  let state = {}; try { state = JSON.parse(fs.readFileSync(STATE, "utf8")); } catch {}
  const due = devices.filter(d => test || isDue(d, now, state));
  console.log(`${devices.length} phone(s) set up, ${due.length} to send now.`);
  if (process.argv.includes("--check")) { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `due=${due.length > 0}\n`); return; }
  if (!due.length) return;
  const webpush = (await import("web-push")).default;
  const subject = `https://github.com/${process.env.GITHUB_REPOSITORY || "00-MJ-Built-with-AI/26.12-Weather-App"}`;
  let changed = false;
  for (const [i, d] of due.entries()) {
    const n = i + 1;
    let msg;
    try { msg = await buildMessage(d, now); }
    catch (e) {
      const last = test || now.min >= dueMin(d) + WINDOW - 20;
      console.log(`Phone ${n}: ${e.message}. ${last ? "Giving up for today." : "Trying again on the next run."}`);
      if (last) process.exitCode = 1;
      continue;
    }
    try {
      await webpush.sendNotification(d.sub, JSON.stringify(msg), { TTL: 4 * 3600, urgency: "high", timeout: 20000, vapidDetails: { subject, publicKey: d.pub, privateKey: d.key } });
      console.log(`Phone ${n}: sent.`);
      if (!test) { state[d.id] = now.day; changed = true; }
    } catch (e) {
      process.exitCode = 1;
      const gone = e.statusCode === 404 || e.statusCode === 410;
      console.log(`Phone ${n}: ${gone ? "this phone code no longer works. Make a new one in the app." : "the push service refused it (" + (e.statusCode || "no answer") + ")."}`);
      if (!test && e.statusCode >= 400 && e.statusCode < 500 && e.statusCode !== 429) { state[d.id] = now.day; changed = true; } // don't repeat a permanent failure every 15 minutes
    }
  }
  if (changed) {
    const keep = new Set(devices.map(d => d.id));
    fs.writeFileSync(STATE, JSON.stringify(Object.fromEntries(Object.entries(state).filter(([k]) => keep.has(k)))));
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, "changed=true\n");
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await main();
