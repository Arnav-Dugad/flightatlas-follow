// Opens a link of FlightAtlas for Android. The key stands behind the # and
// never leaves this device. The flight lies encrypted on free public relays,
// the same ones that the app uses. Follow.kt of the app writes what is read here.
const relays = ["wss://nos.lol", "wss://relay.primal.net", "wss://nostr.mom", "wss://offchain.pub", "wss://nostr.bitcoiner.social", "wss://relay.snort.social"];
const $ = (id) => document.getElementById(id), text = new TextEncoder(), words = new TextDecoder();
const HOUR = 3600000, MINUTE = 60000;

// ----- the lock
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const hmac = async (key, data) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), data));
const named = (name) => new Uint8Array([...text.encode(name), 1]);
async function keysOf(secret) {
  const root = await hmac(text.encode("FlightAtlas share 1"), secret);
  const slot = [...(await hmac(await hmac(root, named("name")), text.encode("follow/0/0")))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
  return { slot, lock: await crypto.subtle.importKey("raw", await hmac(root, named("lock")), "AES-GCM", false, ["decrypt"]) };
}
/** Only who has the key can write what opens here, so nothing else is believed. */
async function open(keys, content) {
  const all = bytes(content);
  if (all[0] !== 1) return null;
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(1, 13), additionalData: text.encode("FlightAtlas share 1 " + keys.slot) }, keys.lock, all.slice(13)));
  const size = new DataView(plain.buffer).getUint32(0);
  const small = new Blob([plain.slice(4, 4 + size)]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return JSON.parse(words.decode(await new Response(small).arrayBuffer()));
}

// ----- the relays
let trip = null, answered = 0, found = false;
function listen(keys, url, failures = 0) {
  const line = new WebSocket(url);
  let told = false;
  line.onopen = () => line.send(JSON.stringify(["REQ", "f", { kinds: [30078], "#d": [keys.slot], limit: 4 }]));
  line.onmessage = async (m) => {
    if (typeof m.data !== "string" || m.data.length > 300000) return;
    let said; try { said = JSON.parse(m.data); } catch { return; }
    if (said[0] === "EOSE" && !told) { told = true; answered++; failures = 0; draw(); }
    if (said[0] !== "EVENT" || !said[2]?.tags?.some((t) => t[0] === "d" && t[1] === keys.slot)) return;
    const at = said[2].created_at;
    try {
      const x = await open(keys, said[2].content);
      if (x?.v !== 1 || (trip && trip.stamp >= at)) return;
      trip = { ...x, stamp: at }; found = true; draw();
    } catch { /* Somebody else has put something in this place. */ }
  };
  line.onclose = () => { if (!told) { told = true; answered++; draw(); } setTimeout(() => listen(keys, url, failures + 1), Math.min(20 * MINUTE, 4000 * 2 ** Math.min(failures, 8))); };
}

// ----- the sky and the Earth, as in the app
const RAD = Math.PI / 180;
function sun(lon, lat, ms) {
  const d = ms / 86400000 - 10957.5, g = (357.528 + 0.9856003 * d) * RAD, l = (280.46 + 0.9856474 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = (23.439 - 4e-7 * d) * RAD;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / RAD, over = ra - (280.46062 + 360.98564737 * d);
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos((lon - over) * RAD)) / RAD;
}
const low = [[-14, 13, 19, 46], [-6, 34, 54, 104], [-2, 140, 58, 70], [1, 186, 66, 42], [6, 176, 86, 22], [12, 82, 104, 130], [20, 24, 98, 164]];
const top = [[-14, 4, 7, 20], [-6, 14, 20, 54], [0, 34, 46, 98], [6, 28, 66, 124], [20, 10, 58, 122]];
function shade(h, scale) {
  const n = scale.findIndex((s) => h < s[0]), b = n < 0 ? scale.at(-1) : scale[n], a = n > 0 ? scale[n - 1] : b, t = b[0] > a[0] ? (h - a[0]) / (b[0] - a[0]) : 0;
  return `rgb(${[1, 2, 3].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)).join(" ")})`;
}
const vec = (p) => [Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lon * RAD), Math.sin(p.lat * RAD)];
const spot = (v) => ({ lon: Math.atan2(v[1], v[0]) / RAD, lat: Math.atan2(v[2], Math.hypot(v[0], v[1])) / RAD });
/** The point at a share of the shortest way. */
function between(a, b, t) {
  const x = vec(a), y = vec(b), w = Math.acos(Math.max(-1, Math.min(1, x[0] * y[0] + x[1] * y[1] + x[2] * y[2])));
  if (w < 1e-6) return a;
  return spot(x.map((_, i) => (Math.sin((1 - t) * w) * x[i] + Math.sin(t * w) * y[i]) / Math.sin(w)));
}
let land = [];
fetch("land.txt").then((r) => r.text()).then((t) => { land = t.trim().split("\n").map((l) => l.split(" ").map((p) => { const [lon, lat] = p.split(",").map(Number); return { lon, lat }; })); draw(); }).catch(() => {});

// ----- the words
const two = (n) => String(n).padStart(2, "0");
const clock = (ms, off) => { const d = new Date(ms + off * MINUTE); return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`; };
const dayOf = (ms, off) => new Date(ms + off * MINUTE).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const span = (ms) => { const m = Math.max(0, Math.round(ms / MINUTE)); return m < 60 ? `${m} min` : m < 2880 ? `${Math.floor(m / 60)} h ${two(m % 60)}` : `${Math.round(m / 1440)} days`; };
const put = (id, x) => { const e = $(id); if (e.textContent !== x) e.textContent = x; };
const make = (tag, x, cls) => { const e = document.createElement(tag); if (x !== undefined) e.textContent = x; if (cls) e.className = cls; return e; };

/** Where a flight stands. Times that the owner noted come before those of the schedule. */
function stand(l, now) {
  const start = l.off ?? l.leave, long = l.leave && l.land ? l.land - l.leave : null, eta = l.on ?? (l.off && long ? l.off + long : l.land);
  const state = l.on ? "landed" : !start || now < start ? "ahead" : eta && now < eta ? "air" : eta ? "due" : "air";
  return { start, eta, state, share: state === "ahead" ? 0 : state === "air" ? (eta ? (now - start) / (eta - start) : 0) : 1, sure: !!l.off };
}

let drawn = "";
function draw() {
  const now = Date.now();
  if (!trip) {
    if (answered >= relays.length) { put("state", "Nothing is here"); put("more", "The link may have ended, or your network does not let this page through. It looks again by itself."); }
    return;
  }
  if (trip.over || now > trip.ends) {
    put("state", "This link has ended"); put("who", ""); put("more", "The journey is over, or it was taken back.");
    for (const id of ["count", "line", "mapbox"]) $(id).hidden = true;
    $("legs").replaceChildren(); put("age", ""); put("foot", ""); drawn = ""; return;
  }
  const legs = trip.legs, all = legs.map((l) => stand(l, now));
  let i = all.findIndex((s, n) => s.state !== "landed" && !(s.state === "due" && (now - s.eta > 3 * HOUR || (all[n + 1]?.state ?? "ahead") !== "ahead"))); if (i < 0) i = legs.length - 1;
  const l = legs[i], s = all[i], last = i === legs.length - 1;
  put("who", (trip.who ? trip.who + ", " : "") + `${legs[0].from.city} to ${legs.at(-1).to.city}`);
  const said = {
    ahead: `Leaves for ${l.to.city}`, air: s.sure ? `In the air to ${l.to.city}` : `On the way to ${l.to.city}`,
    due: `Due in ${l.to.city}`, landed: `Landed in ${l.to.city}`,
  }[s.state];
  put("state", said);
  const at = s.state === "ahead" ? s.start : s.state === "air" ? s.eta : null;
  $("count").hidden = !at; if (at) put("count", span(at - now));
  const prior = i > 0 && all[i - 1].state === "landed" ? legs[i - 1] : null, goes = prior ? `Landed in ${prior.to.city} at ${clock(prior.on, prior.to.clock)}. Goes on at` : "At";
  put("more", {
    ahead: (s.start ? `${goes} ${clock(s.start, l.from.clock)}, ${dayOf(s.start, l.from.clock)}, ${l.from.city} time` : prior ? `${goes} a time that is not stated` : "The time is not stated"),
    air: (s.eta ? `Lands at ${s.sure ? "about " : ""}${clock(s.eta, l.to.clock)}, ${l.to.city} time. ` : "The time of landing is not stated. ") + (s.sure ? "Worked out from the real take-off." : "By the schedule. The real take-off is not known yet."),
    due: `It should have landed at ${s.eta ? clock(s.eta, l.to.clock) : "a time that is not stated"}, by the schedule. No word from the phone yet.`,
    landed: `At ${clock(l.on ?? s.eta, l.to.clock)}, ${l.to.city} time` + (last ? "" : `. Next to ${legs[i + 1].to.city}.`),
  }[s.state]);
  $("line").hidden = false; put("a", l.from.code); put("b", l.to.code);
  const pct = `${(s.share * 100).toFixed(2)}%`; $("done").style.width = pct; $("plane").style.left = pct;
  // A position that was heard not long ago says more than the schedule.
  const heard = l.seen && s.state === "air" && now - l.seen.at < 40 * MINUTE ? l.seen : null;
  const here = l.from.lat == null || l.to.lat == null ? null : heard ? { lon: heard.lon, lat: heard.lat } : between(l.from, l.to, s.share);
  if (here) { const h = sun(here.lon, here.lat, now); $("sky").style.setProperty("--top", shade(h, top)); $("sky").style.setProperty("--low", shade(h, low)); }
  put("where", heard ? `Heard by receivers on the ground ${span(now - heard.at)} ago` + (heard.high ? `, at ${heard.high.toLocaleString("en-US")} m.` : ".") : s.state === "air" ? "The place is worked out from the times." : "");
  $("mapbox").hidden = !here; if (here) map(legs, here, s.state === "air");
  put("age", `Word from the phone ${now - trip.at < MINUTE ? "just now" : span(now - trip.at) + " ago"}. In the air a phone is mostly offline.`);
  put("foot", `Times in large are of the place itself. The link ends by itself on ${dayOf(trip.ends, -new Date().getTimezoneOffset())}. What it shows is encrypted: the key stands in your link and goes to nobody. Who has the link can see this page.`);
  const key = trip.stamp + all.map((x) => x.state).join(); if (key === drawn) return; drawn = key;
  $("legs").replaceChildren(...legs.map((f) => {
    const box = make("article", undefined, "leg"), h = make("h2", f.number || "Number not stated"); h.append(make("span", f.line ? "  " + f.line : "")); box.append(h);
    const ends = make("div", undefined, "ends");
    for (const [name, p, plan, real, did] of [["Leaves", f.from, f.leave, f.off, "Took off"], ["Lands", f.to, f.land, f.on, "Landed"]]) {
      const e = make("div"); e.append(make("small", `${name}, ${p.city}`), make("strong", plan ? clock(plan, p.clock) : "Not stated"));
      if (plan) e.append(make("em", dayOf(plan, p.clock)));
      if (real) e.append(make("em", `${did} ${clock(real, p.clock)}`, "real"));
      const mine = -new Date(plan ?? now).getTimezoneOffset(); if (plan && mine !== p.clock) e.append(make("em", `${clock(plan, mine)}${dayOf(plan, mine) === dayOf(plan, p.clock) ? "" : ` on ${dayOf(plan, mine)}`} for you`));
      ends.append(e);
    }
    box.append(ends);
    box.append(make("p", [f.terminal ? `Terminal ${f.terminal}` : "Terminal not stated", f.gate ? `gate ${f.gate}` : "gate not stated"].join(", "), "facts"));
    return box;
  }));
}

function map(legs, here, flying) {
  const c = $("map"), k = Math.min(3, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (!W) return;
  if (c.width !== Math.round(W * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
  const g = c.getContext("2d"), css = getComputedStyle(document.documentElement), col = (n) => css.getPropertyValue("--" + n).trim();
  const ways = legs.filter((l) => l.from.lat != null && l.to.lat != null).map((l) => Array.from({ length: 49 }, (_, i) => between(l.from, l.to, i / 48))), pts = ways.flat();
  const m = pts.map(vec).reduce((a, v) => a.map((x, i) => x + v[i]), [0, 0, 0]), mid = spot(m);
  const turn = (p) => { const l = (p.lon - mid.lon) * RAD, a = p.lat * RAD, b = mid.lat * RAD; return [Math.cos(a) * Math.sin(l), Math.cos(b) * Math.sin(a) - Math.sin(b) * Math.cos(a) * Math.cos(l), Math.sin(b) * Math.sin(a) + Math.cos(b) * Math.cos(a) * Math.cos(l)]; };
  const seen = pts.map(turn), xs = seen.map((p) => p[0]), ys = seen.map((p) => p[1]), pad = 46;
  const r = Math.max(Math.min(W, H) * 0.46, Math.min((W - 2 * pad) / Math.max(1e-3, Math.max(...xs) - Math.min(...xs)), (H - 2 * pad) / Math.max(1e-3, Math.max(...ys) - Math.min(...ys)), 2600));
  const wide = r > Math.min(W, H) * 0.46, ox = W / 2 - (wide ? (Math.max(...xs) + Math.min(...xs)) / 2 * r : 0), oy = H / 2 + (wide ? (Math.max(...ys) + Math.min(...ys)) / 2 * r : 0);
  const at = (p) => { let [x, y, z] = turn(p); if (z < 0) { const d = Math.hypot(x, y) || 1e-6; x /= d; y /= d; } return [ox + x * r, oy - y * r]; };
  g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = col("sea"); g.fillRect(0, 0, W, H);
  g.fillStyle = col("land"); g.strokeStyle = col("line"); g.lineWidth = 1;
  for (const ring of land) { if (!ring.some((p) => turn(p)[2] > 0)) continue; g.beginPath(); ring.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...at(p))); g.closePath(); g.fill(); g.stroke(); }
  g.strokeStyle = col("route"); g.lineWidth = 4; g.lineCap = "round";
  for (const w of ways) { g.beginPath(); w.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...at(p))); g.stroke(); }
  g.font = "700 14px Archivo, sans-serif"; g.textAlign = "center";
  const stops = new Map(legs.flatMap((l) => [[l.from.code, l.from], [l.to.code, l.to]]));
  for (const p of stops.values()) if (p.lat != null) { const [x, y] = at(p); g.fillStyle = col("raised"); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.fillStyle = col("ink"); g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = col("sea"); g.strokeText(p.city, x, y + 25); g.fillText(p.city, x, y + 25); }
  if (flying) { const [x, y] = at(here); g.fillStyle = col("raised"); g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); g.fillStyle = col("route"); g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); }
}

async function begin() {
  const key = location.hash.slice(1).replace(/-/g, "+").replace(/_/g, "/");
  let secret = null; try { secret = bytes(key); } catch { /* not a key */ }
  if (secret?.length !== 16) { put("state", "Follow a flight"); put("more", "Open the whole link that you were sent. It ends with a # and letters behind it."); return; }
  if (!globalThis.DecompressionStream || !crypto.subtle) { put("state", "This browser is too old"); put("more", "Please open the link in a newer one."); return; }
  const keys = await keysOf(secret);
  for (const url of relays) listen(keys, url);
  setInterval(draw, 1000); addEventListener("resize", draw);
}
addEventListener("hashchange", () => location.reload());
begin();
