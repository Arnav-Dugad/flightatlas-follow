// The page for the family of somebody who flies. link.js opens the link,
// earth.js draws the globe, and this file says how the journey stands. Every
// time that is not known says so, and every estimate too.
import { isOn, possible, sweep, turnOff, turnOn, apple } from "./bell.js?6";
import { enter, forgetMine, leafOf, listOf, make, mineOf, tidy } from "./doors.js?6";
import { bytes, keysOf, listen, relays } from "./link.js?6";
import { Globe, between, css, gap, outside, RADIUS, skyLow, skyTop, sunAt } from "./earth.js?6";
import { answer, any, craftOf, searched } from "./any.js?6";
import { pickup, ringing } from "./pick.js?6";
import { moodOf, pane } from "./sky.js?6";
import { $, button, castOf, clock, DAY, dayOf, down, h, hint, HOUR, icon, mine, MINUTE, number, put, span, svg, two, weather, weekday } from "./parts.js?6";

let trip = null, answered = 0, waves = [], send = null, stage = "", drawn = "", shift = 0, slid = null, ticks = [], landed = null, globe = null, ring = false, example = false, get = null, place = "", own = null, inside = null, home = null;
/** A flight of somebody else that the globe shows, and who likes what. */
let chased = null, reply = null; const loves = new Map();
/** What this browser remembers for one link: a name, the way to the airport and hearts. It goes when the link ends. */
let memory = {};
const keep = (key, value) => { if (value === undefined) return memory[key]; memory[key] = value; if (place && !example) try { localStorage.setItem(`follow/${place}`, JSON.stringify({ ...memory, ends: trip?.ends ?? 0 })); } catch { /* This browser keeps nothing. */ } };
function recall() {
  try {
    memory = JSON.parse(localStorage.getItem(`follow/${place}`)) ?? {};
    for (const k of Object.keys(localStorage)) if (k.startsWith("follow/") && k !== `follow/${place}` && !(JSON.parse(localStorage.getItem(k))?.ends > Date.now())) localStorage.removeItem(k);
  } catch { memory = {}; }
}
/** The tickets were open here, and the phone closed them. */
let away = false;
const pictures = { marks: {}, flags: {}, towns: {}, photos: new Map() }, skies = new Map(), calm = matchMedia("(prefers-reduced-motion: reduce)");
const time = () => Date.now() + shift;

/** Where a flight stands. Times that the owner noted come before those of the schedule. */
function stand(l, now) {
  const start = l.off ?? l.leave, long = l.leave && l.land ? l.land - l.leave : null, eta = down(l) ?? (l.off && long ? l.off + long : l.land);
  const state = down(l) ? "landed" : !start || now < start ? "ahead" : eta && now < eta ? "air" : eta ? "due" : "air";
  // Late by the plan, but heard in the air a short while ago: then its place says more than the plan.
  if (state === "due" || state === "air") { const p = guess(l, now); if (p && (state === "due" || l.off)) return { start, eta: p, state: "air", share: Math.min(0.995, (now - start) / (p - start)), sure: !!l.off, by: "place" }; }
  return { start, eta, state, share: state === "ahead" ? 0 : state === "air" ? (eta ? (now - start) / (eta - start) : 0) : 1, sure: !!l.off };
}
/** When it lands by its last heard place and speed, with some minutes for the way around to the runway. */
function guess(l, now) {
  const p = known(l) ? seenOf(l) : null; if (!p || !(p.speed > 250) || now - p.at > 40 * MINUTE || now < p.at - 5 * MINUTE) return null;
  const rest = gap(p, l.to) * RADIUS; if (rest < 60) return null; const at = p.at + rest / p.speed * HOUR + 12 * MINUTE; return at > now ? at : null;
}
/** The flight that counts now. */
function current(all, now) {
  const i = all.findIndex((s, n) => s.state !== "landed" && !(s.state === "due" && (now - s.eta > 3 * HOUR || (all[n + 1]?.state ?? "ahead") !== "ahead")));
  return i < 0 ? all.length - 1 : i;
}
const far = (l) => l.far ?? (l.from.lat == null || l.to.lat == null ? null : gap(l.from, l.to) * RADIUS);
const known = (l) => l.from.lat != null && l.to.lat != null;
const spread = (l) => l.leave && l.land ? l.land - l.leave : null;
const spot = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Number.isFinite(p.at) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180;
/** The newest place that the phone or a PC at home has heard. It says more than the schedule. */
function seenOf(l) { const h = home?.legs?.[trip.legs.indexOf(l)]?.seen, all = [l.seen, h].filter(spot).sort((a, b) => b.at - a.at); return all[0] ?? null; }
const trackOf = (l) => { const h = home?.legs?.[trip.legs.indexOf(l)]?.track ?? [], own = l.track ?? []; return (h.length > own.length ? h : own).filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])); };
/** Where it is by now: from where it was heard, on by its last speed, and after a while by the times. */
function heardOf(l, s, now) {
  const p = seenOf(l); if (!p || s.state !== "air" || !known(l) || p.at < (s.start ?? 0) - 30 * MINUTE) return null;
  const age = Math.max(0, now - p.at), rest = gap(p, l.to) * RADIUS, fast = p.speed && age < 40 * MINUTE, share = fast ? p.speed * age / HOUR / Math.max(1, rest) : s.eta > p.at ? age / (s.eta - p.at) : 0;
  const moved = between(p, l.to, Math.min(0.995, share)); return { ...p, ...(age < 2 * MINUTE ? {} : { lat: moved.lat, lon: moved.lon }), from: p, age, rest: rest * (1 - Math.min(1, share)), fast };
}

// ----- the top of the page
function draw() {
  const now = time();
  if (!trip) {
    if (answered >= relays.length) { put($("state"), "Nothing is here"); put($("more"), "The link may have ended. The page looks again by itself."); }
    return scene([], now);
  }
  if (trip.over || now > trip.ends) {
    if (drawn === "over") return; drawn = "over"; document.title = "This link has ended";
    put($("state"), "This link has ended"); put($("who"), ""); put($("more"), "The journey is over, or it was taken back.");
    for (const id of ["count", "line", "tools"]) $(id).hidden = true;
    $("page").replaceChildren(); $("foot").replaceChildren(); trip = { over: true, legs: [], ends: 0 }; turnOff(place); return scene([], now);
  }
  const legs = trip.legs, all = legs.map((l) => stand(l, now)), i = current(all, now), l = legs[i], s = all[i], last = i === legs.length - 1;
  put($("who"), (trip.who ? trip.who + ", " : "") + `${legs[0].from.city} to ${legs.at(-1).to.city}`);
  put($("state"), { ahead: `Leaves for ${l.to.city}`, air: s.sure ? `In the air to ${l.to.city}` : `On the way to ${l.to.city}`, due: `Due in ${l.to.city}`, landed: `Landed in ${l.to.city}` }[s.state]);
  const at = s.state === "ahead" ? s.start : s.state === "air" ? s.eta : null, left = at ? Math.max(0, at - now) : 0;
  $("count").hidden = !at; if (at) { put($("big"), span(left)); put($("small"), left < 2 * DAY ? `${two(Math.floor(left / 1000) % 60)} s` : ""); }
  const prior = i > 0 && all[i - 1].state === "landed" ? legs[i - 1] : null, goes = prior ? `Landed in ${prior.to.city}${prior.on ? ` at ${clock(prior.on, prior.to.clock)}` : ""}. Goes on at` : "At";
  put($("more"), {
    ahead: s.start ? `${goes} ${clock(s.start, l.from.clock)}, ${dayOf(s.start, l.from.clock)}, ${l.from.city} time` : prior ? `${goes} a time that is not stated` : "The time is not stated",
    air: (s.eta ? `Lands at ${s.sure || s.by ? "about " : ""}${clock(s.eta, l.to.clock)}, ${l.to.city} time${s.sure || s.by ? "" : ", by the schedule"}` : "The time of landing is not stated"),
    due: `It should have landed at ${s.eta ? clock(s.eta, l.to.clock) : "a time that is not stated"}. No word yet.`,
    landed: (l.on ? `At ${clock(l.on, l.to.clock)}` : `On the ground, known since ${clock(s.eta, l.to.clock)}`) + `, ${l.to.city} time` + (last ? "" : `. Next to ${legs[i + 1].to.city}.`),
  }[s.state]);
  $("line").hidden = false; put($("a"), l.from.code); put($("b"), l.to.code);
  const pct = `${(s.share * 100).toFixed(2)}%`; $("done").style.width = pct; $("plane").style.left = pct;
  document.title = { ahead: at ? `${span(left)} to take-off` : `To ${l.to.city}`, air: at ? `${span(left)} to ${l.to.city}` : `To ${l.to.city}`, due: `Due in ${l.to.city}`, landed: `Landed in ${l.to.city}` }[s.state];

  $("tools").hidden = !legs.some(known);
  scene(legs, now, all, i);
  const key = [trip.stamp, i, all.map((x) => x.state).join()].join();
  if (key !== drawn) { drawn = key; build(legs, all, i, now); }
  for (const t of ticks) t(now, legs.map((x) => stand(x, now)));
  // The moment that everybody waits for, once.
  const count = legs.filter(down).length;
  if (landed !== null && count > landed) arrived(legs[count - 1]); else if (landed === null && s.state === "landed" && now - down(l) < HOUR) setTimeout(() => arrived(l, true), 900);
  landed = count;
}

/** What the globe shows: now, or the moment that the slider stands at. */
function scene(legs, now, all, i) {
  if (!globe) return;
  const sky = $("sky"), W = sky.clientWidth, H = sky.clientHeight, words = $("top").getBoundingClientRect(), box = sky.getBoundingClientRect(), foot = $("tools").hidden ? 40 : $("tools").offsetHeight + 24, end = words.bottom - box.top;
  const frame = W >= 900 ? { left: words.right - box.left + 70, right: W - 70, top: 120, bottom: H - foot, horizon: 70 } : { left: 40, right: W - 40, top: end + 56, bottom: H - foot, horizon: end + 12 };
  const ways = legs.filter(known);
  if (!ways.length) {
    const p = { lat: 14, lon: -mine(now) / -4 }, sun = sunAt(p, now);
    return globe.show({ whole: true, now, frame, stops: [p], ways: [], passes: [], here: p, ahead: p, lift: 0, top: skyTop(sun), low: skyLow(sun), stars: Math.max(0, Math.min(1, -sun / 8)) });
  }
  const other = chased && slid === null ? craftOf(chased, now) : null;
  if (other?.here) return foreign(other, now, frame);
  const at = slid ?? now, then = slid === null ? all : legs.map((l) => stand({ ...l, on: down(l) && down(l) <= slid ? down(l) : undefined, down: undefined, land: down(l) ?? l.land }, slid));
  let n = slid === null ? i : then.findIndex((s) => s.state === "air" || s.state === "ahead"); if (n < 0) n = legs.length - 1; if (!known(legs[n])) n = legs.findIndex(known);
  const l = legs[n], s = then[n], heard = slid === null ? heardOf(l, s, now) : null, t = Math.min(1, Math.max(0, s.share));
  const share = heard ? gap(l.from, heard) / (gap(l.from, heard) + gap(heard, l.to) || 1) : t, here = heard ?? between(l.from, l.to, share), sun = sunAt(here, at), g = gap(l.from, l.to);
  globe.show({
    now: at, frame, here, ahead: heard ? between(heard, l.to, Math.min(1, 0.03 / Math.max(0.03, gap(heard, l.to)))) : between(l.from, l.to, Math.min(1.02, share + 0.02)), lift: Math.min(g * 0.3, 0.012 + 0.11 * Math.min(1, g / 2.4)) * Math.sin(Math.PI * share) * (heard ? 0 : 1),
    stops: ways.length === legs.length ? [legs[0].from, ...legs.map((x) => x.to)] : [l.from, l.to], ways: legs.map((x, k) => known(x) && { from: x.from, to: x.to, done: k < n ? 1 : k > n ? 0 : share, via: k === n && heard ? { lat: heard.lat, lon: heard.lon } : null, track: trackOf(x).map(([lon, lat]) => ({ lon, lat })) }).filter(Boolean),
    passes: (l.over ?? []).filter((p) => p.lat != null), top: skyTop(sun), low: skyLow(sun), stars: Math.max(0, Math.min(1, (2 - sun) / 9)),
  });
  sky.style.setProperty("--top", css(skyTop(sun))); sky.style.setProperty("--low", css(skyLow(sun)));
  const near = nearby(l, share);
  put($("where"), slid !== null ? `${clock(slid, mine(slid))} for you, ${dayOf(slid, mine(slid))}. ${s.state === "air" ? `${number((far(l) ?? 0) * t)} km after ${l.from.city}` : s.state === "ahead" ? `In ${l.from.city}` : `In ${l.to.city}`}`
    : heard ? `Heard ${heard.age < 2 * MINUTE ? "just now" : `${span(heard.age)} ago, and moved on since`}. ${number(heard.rest)} km to go.` : s.state === "air" ? `${near ? near + " " : ""}An estimate from the times.` : "");
  const from = legs.find((x) => x.leave)?.leave, to = stand(legs.at(-1), now).eta, slide = $("slide"); slide.hidden = !from || !to || to <= from;
  if (slid === null && !slide.hidden) slide.value = Math.round(Math.max(0, Math.min(1, (now - from) / (to - from))) * 1000);
}
/** The globe with a flight of somebody else. */
function foreign(c, now, frame) {
  const p = c.here, sun = sunAt(p, now), trail = c.track.length > 1 ? c.track : [], first = c.from ?? trail[0] ?? p, end = c.to ?? p, whole = gap(first, p) + gap(p, end) || 1, turn = (c.seen.way ?? 0) * Math.PI / 180;
  globe.show({ now, frame, here: p, ahead: c.to && gap(p, c.to) > 0.002 ? between(p, c.to, Math.min(1, 0.03 / Math.max(0.03, gap(p, c.to)))) : { lat: Math.max(-89, Math.min(89, p.lat + Math.cos(turn))), lon: p.lon + Math.sin(turn) / Math.max(0.1, Math.cos(p.lat * Math.PI / 180)) }, lift: 0,
    stops: [c.from, c.to].filter(Boolean).length ? [c.from, c.to].filter(Boolean) : [p], ways: first === p && end === p ? [] : [{ from: first, to: end, done: gap(first, p) / whole, via: { lat: p.lat, lon: p.lon }, track: trail }], passes: [], top: skyTop(sun), low: skyLow(sun), stars: Math.max(0, Math.min(1, (2 - sun) / 9)) });
  $("sky").style.setProperty("--top", css(skyTop(sun))); $("sky").style.setProperty("--low", css(skyLow(sun))); $("slide").hidden = true;
  put($("where"), `The globe shows ${c.name}${c.to ? ` to ${c.to.city}` : ""}, heard ${c.age < 2 * MINUTE ? "just now" : span(c.age) + " ago"}.`);
}
function nearby(l, t) {
  const all = l.over ?? [], long = far(l) ?? 0, p = all.find((x) => Math.abs(x.t - t) * long < 90); if (p) return `Near ${p.n}.`;
  const next = all.find((x) => x.t > t); return next ? `${number((next.t - t) * long)} km to ${next.n}.` : "";
}

// ----- the sheets below
const tick = (f) => { ticks.push(f); };
/** The words of the owner stand in the text, and what explains a block hides behind its i. */
const block = (name, title, ...kids) => h("section", h("h2", icon(name), title), ...kids);
const tile = (label, value, more) => { const v = h("b"), m = h("em"); if (typeof value === "function") tick((n, s) => { const [a, b] = value(n, s); put(v, a); put(m, b ?? ""); }); else { put(v, value); put(m, more ?? ""); } return h("div.tile", h("small", label), v, m); };

function build(legs, all, i, now) {
  ticks = [];
  const old = $("say"), held = document.activeElement, who = trip.who || "the traveller";
  const pick = pickup({ trip, example, keep, chime, landing, awake: keepAwake, ship: (x) => ship(x) }), search = any({ who, example, chase, ship: (find, at) => send({ v: 1, at, find }, trip.ends) });
  for (const x of [pick, search]) if (x) tick((n) => (x.show ?? x.tell)(n));
  const parts = [talk(old), actions(legs), photos(), below(legs, i), live(legs, i), skiesNow(legs, i), tickets(legs), pick, elsewhere(legs, i), search, light(legs, i), ...legs.map((l, n) => [flight(l, n, all[n]), n < legs.length - 1 ? between_(l, legs[n + 1]) : null]).flat(), ...towns(legs), clocks(legs), numbers(legs)];
  $("page").replaceChildren(...parts.filter(Boolean));
  // A field that somebody writes in was taken out and put back, so it gets its cursor again.
  if (held?.isConnected && held !== document.activeElement && held !== document.body) held.focus({ preventScroll: true });
  foot();
}
/** When it lands, and how that is known. */
function landing(now) { const l = trip.legs.at(-1), s = stand(l, now); return { eta: s.eta, by: l.on ? "on" : l.down ? "down" : s.by ? "place" : s.sure ? "off" : "plan" }; }
function chase(ask) { chased = ask; slid = null; $("back").hidden = false; put($("back"), `Back to ${trip.who || "the journey"}`); draw(); $("sky").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); }
async function ship(x) { const at = Date.now(), who = keep("who") ?? ""; const id = await send({ v: 1, at, who, ...x }, trip.ends); hear({ ...x, id, at, who }); }

const chips = ["Have a good flight", "Thinking of you", "I am on my way to you", "See you soon", "Welcome!"];
function talk(kept) {
  // Links of version 1.6 have no way back to the phone, so nothing is offered that nobody would read.
  if (!example && !trip.legs.some((l) => l.from.land)) return null;
  const said = (trip.words ?? []).filter((w) => w.text), box = h("section.talk", h("h2", icon("chat"), said.length ? `Words from ${trip.who || "the traveller"}` : `Send ${trip.who || "the traveller"} a word`));
  said.slice(0, 6).forEach((w, n) => { const age = h("em"); tick((now) => put(age, now - w.at < MINUTE ? "Just now" : now - w.at < DAY ? span(now - w.at) + " ago" : dayOf(w.at, mine(w.at)))); box.append(h("div.line", h(n ? "p.said" : "p.said.big", w.text, age), h("div.back2", heart(w.at), h("button.small", { type: "button", onclick: () => answerTo(w) }, icon("chat"), "Answer")))); });
  box.append(kept ?? say());
  const list = h("div.waves"); box.append(list);
  tick(() => { const loved = trip.loved ?? [], key = [waves.map((w) => w.id).join(), loved.join(), trip.stamp].join("/"); if (list.dataset.key === key) return; list.dataset.key = key; list.replaceChildren(...waves.slice(0, 12).map((w) => { const to = w.re && said.find((x) => x.at === w.re); return h("p", to ? h("small.re", `To: ${to.text.slice(0, 50)}`) : null, h("strong", w.who || "Somebody"), " ", w.pick ? icon("car") : null, w.text, h("em", clock(w.at, mine(w.at)), loved.includes(w.id.slice(0, 12)) ? h("span.liked", icon("heart", true), `${trip.who || "They"} liked this`) : null)); })); });
  return box;
}
/** A heart under something that the traveller said or showed. */
function heart(at, cls = "") {
  const b = h("button.small.heart" + cls, { type: "button", onclick: async () => {
    const mineOnes = keep("hearts") ?? []; if (mineOnes.includes(at)) return note("You sent a heart already."); if (example) { loves.set(at, new Set([...(loves.get(at) ?? []), "me"])); keep("hearts", [...mineOnes, at]); beat(b); return draw(); }
    b.disabled = true; try { await ship({ heart: at }); keep("hearts", [...mineOnes, at].slice(-60)); beat(b); draw(); } catch { note("That did not go through. Please try again in a moment."); } finally { b.disabled = false; }
  } }, icon("heart"), h("span"));
  tick(() => { const n = loves.get(at)?.size ?? 0, own = (keep("hearts") ?? []).includes(at); put(b.lastChild, n ? String(n) : ""); b.classList.toggle("on", own); b.setAttribute("aria-label", `${own ? "You sent a heart" : "Send a heart"}${n ? `, ${n} so far` : ""}`); });
  return b;
}
/** Some small hearts fly up. */
function beat(b) { if (calm.matches) return; const r = b.getBoundingClientRect(); for (let i = 0; i < 7; i++) { const e = icon("heart", true); e.classList.add("up2"); e.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top}px;--x:${Math.round(Math.random() * 90 - 45)}px;--d:${i * 45}ms`; document.body.append(e); setTimeout(() => e.remove(), 1500); } }
function answerTo(w) { reply = w; const to = $("reto"); if (!to) return; to.hidden = false; put(to.firstChild, `Answer to: ${w.text.slice(0, 60)}`); $("say").querySelector("form input:last-of-type").focus(); }
function say() {
  const who = h("input", { maxlength: 30, value: keep("who") ?? "", oninput: (e) => keep("who", e.target.value.trim().slice(0, 30)), placeholder: "Your name", "aria-label": "Your name", autocomplete: "given-name" }), word = h("input", { maxlength: 160, placeholder: "Your own words", "aria-label": "Your own words" }), note = h("p.soft", { role: "status" }), to = h("p.reto", { id: "reto", hidden: true }, h("span"), h("button", { type: "button", "aria-label": "Not an answer", onclick: () => { reply = null; to.hidden = true; } }, icon("close")));
  const go = async (text) => {
    if (!text.trim()) return word.focus(); if (!send) { put(note, "This is only an example, so nothing is sent."); return; }
    put(note, "Sending"); keep("who", who.value.trim().slice(0, 30));
    try { await ship({ text: text.trim().slice(0, 160), ...(reply ? { re: reply.at } : {}) }); reply = null; to.hidden = true; word.value = ""; put(note, "Sent"); }
    catch { put(note, "That did not go through. Please try again in a moment."); }
  };
  return h("div", { id: "say" }, h("div.chips", chips.map((c) => h("button", { type: "button", onclick: () => go(c) }, c))), to, h("form.own", { onsubmit: (e) => { e.preventDefault(); go(word.value); } }, who, word, h("button.main", { type: "submit", "aria-label": "Send" }, icon("send"))), note);
}
const hear = (w) => {
  if (w.ask) return; if (typeof w.find === "string") { if (searched(w.find, Math.min(+w.at || 0, Date.now()), Date.now()) && trip) draw(); return; }
  if (Number.isFinite(w.heart)) { if (!loves.has(w.heart)) loves.set(w.heart, new Set()); loves.get(w.heart).add(w.id); if (trip) draw(); return; }
  if (typeof w.text !== "string" || waves.some((x) => x.id === w.id)) return; waves = [...waves, { id: w.id, at: Math.min(+w.at || 0, Date.now()), who: String(w.who ?? "").slice(0, 30), text: w.text.slice(0, 160), re: Number.isFinite(w.re) ? w.re : null, pick: !!w.pick }].sort((a, b) => b.at - a.at).slice(0, 40); if (trip) draw();
};

function actions(legs) {
  const l = legs.at(-1), push = tellMe(l); const bell = push ? null : button("bell", ring ? "It will ring" : "Ring when it lands", async () => { ring = !ring; bell.classList.toggle("on", ring); bell.setAttribute("aria-pressed", ring); put(bell.lastChild, ring ? "It will ring" : "Ring when it lands"); if (ring) { chime(0.05); keepAwake(); } }); bell?.setAttribute("aria-pressed", ring); bell?.classList.toggle("on", ring);
  return h("div.acts", down(l) ? null : push ?? bell, button("board", "Big board", () => board()), l.land && !down(l) ? button("calendar", "Calendar", () => calendar(l)) : null, button("camera", "Save a picture", () => snap(legs)), button("share", "Pass it on", async () => { try { if (navigator.share) await navigator.share({ title: document.title, url: location.href }); else { await navigator.clipboard.writeText(location.href); note("Copied"); } } catch { /* The person changed their mind. */ } }));
}

/** A message of the phone reaches this device even when the page is closed. */
let told = false, refused = false;
function tellMe() {
  if (example) return button("bell", "Tell me when it lands", () => note("This is only an example, so nothing is sent."));
  if (!trip.push || !send || refused || (!possible() && !apple())) return null;
  const b = button("bell", "", async () => {
    if (!possible()) return viewer("Messages on an iPhone", [], [], "Tap Share, then Add to Home Screen, and open the page from there. Then this button can send you a message when the page is closed.");
    b.disabled = true;
    try {
      if (told) { await turnOff(place); told = false; note("No more messages"); }
      else if (await turnOn(place, trip.push, trip.ends, (x) => ship(x))) { told = ring = true; chime(0.05); note(`You get a message when ${trip.who || "the flight"} lands`); }
      else { refused = true; note("This browser does not allow messages. The page can still ring while it is open."); return again(); }
    } catch { refused = true; note("Messages do not work here. The page can still ring while it is open."); return again(); } finally { b.disabled = false; mark(); }
  }), mark = () => { put(b.lastChild, told ? "You get a message" : "Tell me when it lands"); b.setAttribute("aria-pressed", told); b.classList.toggle("on", told); };
  mark(); return b;
}

/** Photos from the way. */
function photos() {
  const all = [...pictures.photos.values()].filter((p) => p && typeof p.picture === "string" && /^image\/(webp|jpeg|png)$/.test(p.type)).sort((a, b) => b.at - a.at); if (!all.length) return null;
  return block("camera", "Photos from the way", h("div.photos", all.map((p) => { const src = `data:${p.type};base64,${p.picture}`, words = p.text || "A photo from the way", age = `${dayOf(p.at, mine(p.at))}, ${clock(p.at, mine(p.at))}`; return h("button", { type: "button", "aria-label": `${words}, larger`, onclick: () => viewer(words, [src], [], age) }, picture(src, "", words), h("span", p.text || "", h("em", age))); }).map((b, n) => h("div.shot", b, heart(all[n].at, ".onpic")))));
}

/** Height and speed as the receivers heard them, against things that one knows. */
function live(legs, i) {
  const l = legs[i], s = stand(l, time()), p = seenOf(l); if (!p || s.state !== "air" || (!p.high && !p.speed)) return null;
  const age = h("p.soft"), top = 13000, y = (m) => 100 - m / top * 100, scale = p.high ? h("div.scale", ...[[8849, "Mount Everest"], [828, "Burj Khalifa"]].map(([m, name]) => { const e = h("span", `${name}, ${number(m)} m`); e.style.top = `${y(m)}%`; return e; }), (() => { const e = h("b.up", icon("plane", true), `${number(p.high)} m`); e.style.top = `${y(Math.min(top, p.high))}%`; return e; })()) : null;
  tick((now) => { const q = seenOf(l) ?? p; put(age, `Heard ${now - q.at < 2 * MINUTE ? "just now" : span(now - q.at) + " ago"}`); });
  return block("radar", "Heard live", hint("Volunteers with receivers on the ground hear it: ", h("a", { href: "https://adsb.fi/", target: "_blank", rel: "noreferrer noopener" }, "adsb.fi"), ", adsb.lol and the OpenSky Network. Over the sea and over empty land nobody does."), h("div.heard", scale, h("div.tiles.one", p.high ? tile("Height", `${number(p.high)} m`, `${number(p.high / 0.3048)} feet`) : null, p.speed ? tile("Speed over the ground", `${number(p.speed)} km/h`, `${number(p.speed / 1.852)} knots`) : null, tile("Still to fly", () => { const x = heardOf(l, stand(l, time()), time()); return x ? [`${number(x.rest)} km`, `to ${l.to.city}, straight on`] : ["Not stated"]; }))), age);
}

const signs = { Town: "town", River: "wave", Lake: "wave", Sea: "wave", Mountains: "peak", Peak: "peak", Desert: "sun", Island: "pin", Land: "globe" };
/** What lies under the flight, from the maps of Natural Earth. The phone worked it out. */
function below(legs, i) {
  const l = legs[i], all = (l.below ?? []).filter((x) => Array.isArray(x) && x[0] >= 0 && x[0] <= 1 && typeof x[1] === "string"); if (!all.length || !known(l) || down(l)) return null;
  const s0 = stand(l, time()), air = s0.state === "air", km = gap(l.from, l.to) * RADIUS, row = ([t, name, said, kind], now) => { const more = h("em"), e = h("li", h("span.sign." + (signs[kind] ? kind : "Land"), icon(signs[kind] ?? "globe")), h("span", h("strong", name), h("small", said ?? "")), more); e.now = now; e.t = t; e.more = more; return e; };
  const list = h("ol.below"), title = hint(""), said = title.lastChild;
  tick((now) => {
    const s = stand(l, now), x = heardOf(l, s, now), at = x ? gap(l.from, x) / (gap(l.from, x) + gap(x, l.to) || 1) : s.share, fly = s.state === "air"; let first = fly ? all.findLastIndex((p) => p[0] <= at) : 0; if (first < 0) first = 0;
    const show = fly ? all.slice(first, first + 6) : all.filter((p, n) => all.length < 9 || n % Math.ceil(all.length / 8) === 0), key = show.map((p) => p[1]).join();
    if (list.dataset.key !== key) { list.dataset.key = key; list.replaceChildren(...show.map((p) => row(p))); }
    show.forEach((p, n) => { const e = list.children[n], gone = (p[0] - at) * km, when = s.start && s.eta ? s.start + (s.eta - s.start) * p[0] : null; e.classList.toggle("here", fly && Math.abs(gone) < 90); put(e.more, fly ? (Math.abs(gone) < 90 ? "About now" : gone < 0 ? `${number(-gone)} km behind` : `${number(gone)} km ahead${when > now ? `\nin ${span(when - now)}` : ""}`) : when ? `${clock(when, mine(when))} for you` : `${number(p[0] * km)} km on`); });
    put(said, fly ? `${x ? "By the last heard place." : "By the times, on the shortest way."} A real flight can pass 100 km beside it, and clouds hide a lot. Map: Natural Earth.` : "By the schedule, on the shortest way. A real flight can pass 100 km beside it. Map: Natural Earth.");
  });
  return block("eye", air ? "Below now" : "What will lie below", title, list);
}
/** The sky at both airports, as it is now. */
function skiesNow(legs, i) {
  const l = legs[i], ends = [l.from, l.to].filter((p) => p.lat != null); if (!ends.length) return null;
  const box = h("div.ends3"); for (const p of ends) ask(p);
  tick((now) => {
    const key = ends.map((p) => skies.get(p.code)?.at ?? 0).join(); if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(...ends.map((p) => { const w = skies.get(p.code); if (!w) return h("div.wait2", h("span", h("b", p.city), "The weather is not here yet")); const [, words] = castOf(w.now.code); return h("div.sky3", pane(p, moodOf(w.now.code, w.now.wind), () => calm.matches), h("span", h("small", p.city), h("b", `${w.now.temp}°`), h("i", words), h("em"))); })); }
    ends.forEach((p, n) => { const e = box.children[n]?.querySelector("em"); if (e) put(e, `${clock(now, p.clock)} there`); });
  });
  return block("cloud", "The sky at both ends", hint("Drawn from the weather of this hour: ", h("a", { href: "https://open-meteo.com/", target: "_blank", rel: "noreferrer noopener" }, "Open-Meteo"), ", CC BY 4.0."), box);
}

/** Tickets lie under a key of their own. The phone gives it to one device after the other. */
function tickets(legs) {
  if (!trip.doors && !example) return null; const who = trip.who || "the traveller";
  if (example) return ticketList(legs, [{ name: "Boarding pass", pass: true, legs: [1], rows: [["Name", "Sam Example"], ["Seat", "21K"], ["Group", "3"]], leaves: [] }], null);
  if (inside?.list) return inside.list.length ? ticketList(legs, inside.list, inside.keys) : null;
  const door = own && trip.doors[own.name];
  if (door) { if (inside?.box !== door.box) unlock(door); return block("ticket", "Tickets and boarding passes", h("p.soft", { role: "status" }, inside?.failed ? "They did not arrive yet. The page tries again." : "Opening them for this device.")); }
  if (own?.sent) return block("lock", "Tickets and boarding passes", hint("The phone shows the same figures, so that nobody else can slip in. It has to be online for this. In a private window, keep the window open."), h("p", `Waiting for ${who} to say yes`), h("p.code", own.code), h("button.plain", { type: "button", onclick: () => knock(own.who) }, "Ask again"));
  const name = h("input", { maxlength: 30, placeholder: "Your name", "aria-label": "Your name", autocomplete: "given-name" }), note = h("p.soft", { role: "status" });
  return block("lock", "Tickets and boarding passes", hint("The link alone does not open them, and there is no password. The phone allows each device on its own."), h("p", away ? `${who[0].toUpperCase() + who.slice(1)} took the tickets away from this device` : `They open once ${who} says yes to this device`), h("form.own", { onsubmit: async (e) => { e.preventDefault(); if (!name.value.trim()) { put(note, "Your name tells them who asks."); return name.focus(); } put(note, "Asking"); if (!await knock(name.value.trim())) put(note, "That did not go through. Please try again in a moment."); } }, name, h("button.ask", { type: "submit" }, "Ask to see them")), note);
}
async function knock(who) {
  try { own ??= await make(place, who, trip.ends); await send({ v: 1, at: Date.now(), who, ask: own.ask }, trip.ends); own.sent = true; away = false; again(); return true; } catch { return false; }
}
const again = () => { if (drawn !== "over") drawn = ""; if (trip) draw(); };
async function unlock(door) {
  const now = inside = { box: door.box, urls: new Map() };
  try { now.keys = await enter(own, door); now.list = (await listOf(get, now.keys))?.slice(0, 40) ?? null; if (!now.list) throw 0; } catch { now.failed = true; setTimeout(() => { if (inside === now) { inside = null; again(); } }, 30000); }
  if (inside === now) again();
}
function ticketList(legs, list, keys) {
  return block("ticket", "Tickets and boarding passes", hint(example ? "An invented one. For a real journey they open only on devices that the traveller allows." : "Only allowed devices see them, until the link ends. A ticket can hold a booking code, so please do not pass it on."), h("div.papers", list.map((t) => {
    const l = legs[t.legs?.[0]], go = async (e) => { const b = e.currentTarget; if (b.disabled) return; b.disabled = true; const leaves = (t.leaves ?? []).slice(0, 12); if (leaves.length) note("Fetching it"); try { const urls = []; for (const leaf of leaves) { const k = `${inside?.box}/${leaf.from}`; let u = inside?.urls.get(k); if (!u && keys) { u = await leafOf(get, keys, leaf); if (u) inside?.urls.set(k, u); } if (u) urls.push(u); } if (leaves.length && !urls.length) return note("It did not arrive whole. Please try again in a moment."); note(""); viewer(t.name || "Ticket", urls, (t.rows ?? []).filter((r) => Array.isArray(r)), ""); } finally { b.disabled = false; } };
    return h("button.paper" + (t.pass ? ".pass" : ""), { type: "button", onclick: go }, l ? h("span.way", h("b", l.from.code), icon("plane"), h("b", l.to.code)) : icon("ticket"), h("span", h("strong", t.pass ? "Boarding pass" : "Ticket"), h("small", [t.pass ? l?.number : "", t.name && !(t.pass && t.name === "Boarding pass") ? String(t.name).slice(0, 60) : ""].filter(Boolean).join(", "))), icon("eye"));
  })));
}
/** Pages of a ticket or a photo, large, on white where a code has to be read. */
function viewer(title, urls, rows, more) {
  const box = h("dialog.viewer", { "aria-label": title }, h("header", h("h2", title), h("button", { type: "button", "aria-label": "Close", onclick: () => box.close() }, icon("close"))), rows.length ? h("dl", rows.slice(0, 24).map(([a, b]) => h("div", h("dt", String(a)), h("dd", String(b))))) : null, urls.map((u, i) => picture(u, "", urls.length > 1 ? `${title}, page ${i + 1}` : title)), more ? h("p.soft", more) : null);
  document.body.append(box); box.addEventListener("click", (e) => { if (e.target === box) box.close(); }); box.addEventListener("close", () => box.remove()); box.showModal();
}

/** The sky outside the window from take-off to landing. */
function light(legs, i) {
  const l = legs[i]; if (!known(l) || !l.leave || !l.land) return null;
  const s = stand(l, time()), start = s.start, end = s.eta, steps = 40, sun = Array.from({ length: steps + 1 }, (_, n) => sunAt(between(l.from, l.to, n / steps), start + (end - start) * n / steps));
  const band = h("div.band"); band.style.background = `linear-gradient(90deg,${sun.map((x, n) => `${css(outside(x))} ${(n / steps * 100).toFixed(1)}%`).join()})`;
  const now = h("i"); band.append(now); tick((t) => { const share = (t - start) / (end - start); now.hidden = share < 0 || share > 1; now.style.left = `${Math.max(0, Math.min(1, share)) * 100}%`; });
  const events = []; for (let n = 1; n <= steps; n++) for (const [up, name] of [[true, "Sunrise"], [false, "Sunset"]]) if ((sun[n - 1] <= -0.833) === up && (sun[n] > -0.833) === up) { const k = (n - 0.5) / steps, tag = h("span", `${name} ${clock(start + (end - start) * k, l.from.clock)}`); tag.style.left = `${Math.max(18, Math.min(82, k * 100))}%`; events.push(tag); }
  const share = (f) => sun.filter(f).length / sun.length, day = share((x) => x > 6), night = share((x) => x <= -6), tells = day > 0.95 ? "Daylight all the way." : night > 0.95 ? "Night all the way." : `${Math.round(day * 100)}% daylight, ${Math.round(night * 100)}% night`;
  return block("sun", "Out of the window", hint("Worked out from the times and the shortest way."), band, h("div.marks", events), h("div.ends", h("span", `${clock(start, l.from.clock)} ${l.from.city}`), h("span", `${clock(end, l.to.clock)} ${l.to.city}`)), h("p.soft", tells));
}

const picture = (src, cls, alt = "") => { const i = h("img", { alt, class: cls, decoding: "async" }); i.src = src; return i; };
const flag = (p) => pictures.flags[p.land] ? picture("data:image/png;base64," + pictures.flags[p.land], "flag") : null;
const late = (real, plan) => { const m = Math.round((real - plan) / MINUTE); return m === 0 ? "on time" : span(Math.abs(m) * MINUTE) + (m > 0 ? " late" : " early"); };
function flight(l, n, s) {
  const mark = pictures.marks[l.air], box = h("article.leg", h("h2", h("span.mark", mark ? picture("data:image/png;base64," + mark, "") : icon("plane")), h("span.num", l.number || "Number not stated", h("small", l.line || "")), h("span.badge." + s.state, { ahead: "Ahead", air: "In the air", due: "Due", landed: "Landed" }[s.state])));
  const ends = h("div.ends2");
  for (const [name, p, plan, real, did] of [["Leaves", l.from, l.leave, l.off, "Took off"], ["Lands", l.to, l.land, l.on, "Landed"]]) {
    const own = plan ? mine(plan) : 0;
    ends.append(h("div", h("small", flag(p), `${name}, ${p.city}`), h("strong", plan ? clock(plan, p.clock) : "Not stated"), plan ? h("em", dayOf(plan, p.clock)) : null, real ? h("em.real", `${did} ${clock(real, p.clock)}${plan ? ", " + late(real, plan) : ""}`) : p === l.to && l.down ? h("em.real", `On the ground, known since ${clock(l.down, p.clock)}`) : null, plan && own !== p.clock ? h("em", `${clock(plan, own)}${dayOf(plan, own) === dayOf(plan, p.clock) ? "" : ` on ${dayOf(plan, own)}`} for you`) : null));
  }
  const long = spread(l), km = far(l), bar = h("div.bar", { "aria-hidden": "true" }, h("i")); tick((_, all) => { bar.firstChild.style.width = `${all[n].share * 100}%`; });
  box.append(ends, bar, h("p.facts", [long ? span(long) : null, km ? `${number(km)} km` : null, l.plane || null].filter(Boolean).map((x) => h("span", x)), l.terminal || l.gate ? [l.terminal && h("span", `Terminal ${l.terminal}`), l.gate && h("span", `Gate ${l.gate}`)] : h("span", "Gate not stated")));
  return box;
}
function between_(a, b) {
  if (!a.land || !b.leave) return null; const plan = b.leave - (a.on ?? a.land);
  return h("p.stop", icon("clock"), h("span", h("b", span(plan)), ` in ${a.to.city}`, a.on ? " after the real landing" : " by the schedule"));
}

/** The town at the end of each flight, the last one first. */
function towns(legs) {
  const seen = new Set();
  return [...legs].reverse().map((l) => {
    const p = l.to; if (seen.has(p.code)) return null; seen.add(p.code);
    const own = pictures.towns[p.code], hour = h("b.now"), sky = h("div.sky"), box = h("section.town", own ? picture(`data:${own.type};base64,${own.picture}`, "photo", `A view of ${p.city}`) : h("div.photo.none"), h("div.over", h("h2", flag(p), p.city), h("p", p.country ?? "")), h("div.under", h("div.local", hour, h("span", `is the time in ${p.city}`)), sky, own?.about || p.about ? h("p", own?.about || p.about) : null), own ? h("details.hint.onpic2", h("summary", { "aria-label": "Photo and words" }, icon("info")), h("p", [own.about || p.about ? "Words from Wikipedia, CC BY-SA 4.0." : "", `Photo by ${own.artist}, ${own.licence}, Wikimedia Commons.`].join(" ").trim())) : null);
    const plain = box.querySelector(".none");
    tick((now) => { put(hour, clock(now, p.clock)); if (plain && p.lat != null) { const s = sunAt(p, now); plain.style.background = `linear-gradient(${css(skyTop(s))},${css(skyLow(s))})`; } const w = skies.get(p.code), key = w ? w.at + (down(l) ? "x" : "") : ""; if (sky.dataset.key !== key) { sky.dataset.key = key; sky.replaceChildren(...(w ? forecast(w, l, p) : [])); } });
    ask(p); return box;
  }).filter(Boolean);
}
function forecast(w, l, p) {
  const at = stand(l, time()).eta, hour = at && !down(l) ? w.hours.findLast((x) => x.at <= at && at - x.at < HOUR) : null, show = hour ?? w.now, [kind, words] = castOf(show.code), light = p.lat == null || sunAt(p, hour ? at : time()) > -0.833;
  return [h("div.cast", weather(kind, light), h("div", h("b", `${show.temp}°`), h("span", `${words}, ${hour ? "expected for the landing" : "now"}${hour?.rain ? `. Rain ${hour.rain}%` : ""}`))),
    h("div.days", w.days.slice(0, 5).map((d) => h("div", h("small", d.name), weather(castOf(d.code)[0], true), h("b", `${d.high}°`), h("em", `${d.low}°`)))), h("p.credit", `Open-Meteo, ${clock(w.at, mine(w.at))}`)];
}
async function ask(p) {
  const old = skies.get(p.code); if (p.lat == null || (old && Date.now() - old.at < 45 * MINUTE) || ask[p.code]) return; ask[p.code] = true;
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?current=temperature_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=10&latitude=${p.lat.toFixed(2)}&longitude=${p.lon.toFixed(2)}`); if (!r.ok) throw 0;
    const x = await r.json(), off = x.utc_offset_seconds * 1000, at = (t) => Date.parse(t + (t.length > 10 ? ":00Z" : "T00:00:00Z")) - off;
    skies.set(p.code, { at: Date.now(), now: { temp: Math.round(x.current.temperature_2m), code: x.current.weather_code, wind: x.current.wind_speed_10m ?? 12 }, hours: x.hourly.time.map((t, i) => ({ at: at(t), temp: Math.round(x.hourly.temperature_2m[i]), code: x.hourly.weather_code[i], rain: x.hourly.precipitation_probability?.[i] })).filter((q) => q.code != null), days: x.daily.time.map((t, i) => ({ name: i ? weekday(at(t), off / MINUTE) : "Today", code: x.daily.weather_code[i], high: Math.round(x.daily.temperature_2m_max[i]), low: Math.round(x.daily.temperature_2m_min[i]) })).filter((q) => q.code != null) });
    if (trip) draw();
  } catch { /* The page stays without weather and asks again later. */ } finally { setTimeout(() => { ask[p.code] = false; }, 10 * MINUTE); }
}

/** A dial for each clock on the way, with the light there now. */
function clocks(legs) {
  const now = time(), own = mine(now), stops = [legs[0].from, ...legs.map((l) => l.to)], list = [{ city: "You", clock: own }, ...stops.filter((p, i) => stops.findIndex((q) => q.city === p.city) === i)];
  if (list.every((p) => p.clock === own)) return null;
  return block("clock", "What time is it there?", h("div.dials", list.map((p) => {
    const hand = (cls, y) => svg("line", { class: cls, x1: 50, y1: 50, x2: 50, y2: y }), a = hand("hour", 28), b = hand("minute", 16), c = hand("second", 14), face = svg("circle", { cx: 50, cy: 50, r: 46, class: "face" }), text = h("b"), day = h("em");
    tick((n) => { const d = new Date(n + p.clock * MINUTE), m = d.getUTCMinutes(), hours = d.getUTCHours(); a.setAttribute("transform", `rotate(${(hours % 12) * 30 + m / 2} 50 50)`); b.setAttribute("transform", `rotate(${m * 6} 50 50)`); c.setAttribute("transform", `rotate(${d.getUTCSeconds() * 6} 50 50)`); put(text, clock(n, p.clock)); const diff = p.clock - own; put(day, p.city === "You" ? "Your clock" : diff === 0 ? "The same as yours" : `${span(Math.abs(diff) * MINUTE).replace(" 00", "")} ${diff > 0 ? "ahead of you" : "behind you"}`); face.classList.toggle("night", p.lat != null ? sunAt(p, n) < -0.833 : hours < 6 || hours > 18); });
    return h("div.dial", svg("svg", { viewBox: "0 0 100 100", "aria-hidden": "true" }, face, ...Array.from({ length: 12 }, (_, i) => svg("line", { class: "tick", x1: 50, y1: 8, x2: 50, y2: i % 3 ? 12 : 16, transform: `rotate(${i * 30} 50 50)` })), a, b, c), text, h("small", p.city), day);
  })));
}

function numbers(legs) {
  const kms = legs.map(far), all = kms.every((x) => x != null) ? kms.reduce((a, b) => a + b, 0) : null, long = legs.map(spread), air = long.every((x) => x != null) ? long.reduce((a, b) => a + b, 0) : null, lands = [...new Map([legs[0].from, ...legs.map((l) => l.to)].filter((p) => p.country).map((p) => [p.country, p])).values()];
  const ringed = all ? svg("svg", { viewBox: "0 0 120 120", class: "ring", "aria-hidden": "true" }, svg("circle", { cx: 60, cy: 60, r: 52, class: "track" }), svg("circle", { cx: 60, cy: 60, r: 52, class: "fill", pathLength: 100, "stroke-dasharray": "0 100", transform: "rotate(-90 60 60)" })) : null, done = h("b"), rest = h("em");
  if (all) tick((_, s) => { const km = s.reduce((a, x, i) => a + x.share * kms[i], 0), pct = Math.min(100, km / all * 100); ringed.lastChild.setAttribute("stroke-dasharray", `${pct} 100`); put(done, `${Math.floor(pct)}%`); put(rest, `${number(km)} of ${number(all)} km`); });
  const first = legs.find((l) => l.leave)?.leave, end = legs.at(-1).on ?? legs.at(-1).land, fast = legs.map((l, i) => long[i] && kms[i] ? kms[i] / (long[i] / HOUR) : 0), top = Math.max(...fast);
  return block("numbers", "The journey in numbers", all ? h("div.whole", ringed, h("div", done, h("span", "of the way is done"), rest)) : null, h("div.tiles",
    air ? tile("In the air", span(air), legs.length > 1 ? `on ${legs.length} flights` : "by the schedule") : null, first && end ? tile("Door to door of the airports", span(end - first), "from the first gate to the last") : null,
    all ? tile("Around the Earth", `${Math.floor(all / 40075 * 100)}%`, "of the way around it") : null, top > 0 ? tile("Speed on the way", `${number(top)} km/h`, "distance over time from gate to gate") : null,
    air && all ? tile("Each minute", `${(all / (air / MINUTE)).toFixed(1)} km`, "further, on average") : null, lands.length ? tile(lands.length > 1 ? "Countries" : "Country", lands.length > 1 ? String(lands.length) : lands[0].country, lands.length > 1 ? lands.map((p) => p.country).join(", ") : "all the way") : null));
}

function elsewhere(legs, i) {
  const l = legs[i], code = (l.radio || l.number || "").replace(/\s/g, ""); if (!code) return null;
  const link = (name, url) => h("a.link", { href: url, target: "_blank", rel: "noreferrer noopener" }, icon("out"), name);
  return block("eye", "Follow the aircraft live", hint("They have many more receivers, also over India and Saudi Arabia, but do not let other pages show their map. They learn the flight number and nothing else from here."), h("a.radar", { href: `https://www.flightradar24.com/${example ? "" : encodeURIComponent(code)}`, target: "_blank", rel: "noreferrer noopener", "aria-label": `Follow ${l.number || code} on Flightradar24` }, picture("fr24.svg", ""), h("span", `Follow ${l.number || code} live`, icon("out"))), link("FlightAware", `https://www.flightaware.com/live/${example ? "" : "flight/" + encodeURIComponent(code)}`));
}
function foot() {
  const age = h("p"); tick((now) => put(age, `Word from the phone ${now - trip.at < MINUTE ? "just now" : span(now - trip.at) + " ago"}`));
  $("foot").replaceChildren(age, h("p", `The link ends by itself on ${dayOf(trip.ends, mine(trip.ends))}`), h("details.fine", h("summary", "Privacy, sources and thanks"), h("p", "Large times are those of the place itself. In the air a phone is mostly offline, so the page goes on by the schedule."), h("p", "What the phone tells is encrypted: the key stands in your link and goes to nobody. Whoever has the link can see this page, and the words that the family sends. This browser remembers your name, your way to the airport and your hearts until the link ends, and a key for the tickets if you asked to see them. Messages for a closed page go through the service of your browser, of Google, Mozilla, Apple or Microsoft. It can not read them. For the weather the page asks Open-Meteo about the town, and for the clouds NOAA nowCOAST about the whole Earth. adsbdb.com hears of a flight that you track, and routing.openstreetmap.de of your way if you ask for it."), h("p", "Flightradar24 and its logo are trademarks of Flightradar24 AB. FlightAtlas does not belong to them. Positions: adsb.fi, adsb.lol and the OpenSky Network."), h("p", "Earth: NASA Blue Marble and Black Marble. What lies below: Natural Earth. Stars: Yale Bright Star Catalogue. Icons: Lucide."), h("p", "Made by FlightAtlas, a private flight log.")));
}

// ----- things to do
function note(text) { document.querySelectorAll(".note").forEach((n) => n.remove()); if (!text) return; const n = h("p.note", { role: "status" }, text); document.body.append(n); setTimeout(() => n.remove(), 4200); }
let sound = null, awake = null;
function chime(loud = 0.25) {
  try { sound ??= new AudioContext(); sound.resume(); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { const o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime + i * 0.19; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.5); o.connect(g).connect(sound.destination); o.start(t); o.stop(t + 1.6); }); } catch { /* No sound here. */ }
}
/** The journey as one picture, to send on. It is made here, and nothing leaves. */
async function snap(legs) {
  const W = 1200, H = 1500, c = h("canvas", { width: W, height: H }), g = c.getContext("2d"), l = legs[current(legs.map((x) => stand(x, time())), time())];
  await document.fonts.load("800 90px Archivo");
  globe.shoot([W / 2, H / 2], { left: 60, right: W / 2 - 60, top: 300, bottom: 660, horizon: 240 }, (...both) => { for (const x of both) g.drawImage(x, 0, 0); });
  const write = (text, x, y, size, weight, room = W - 120) => { g.font = `${weight} ${size}px Archivo, sans-serif`; const w = g.measureText(text).width; if (w > room) g.font = `${weight} ${size * room / w}px Archivo, sans-serif`; g.fillText(text, x, y); };
  g.fillStyle = "#fff"; write($("who").textContent, 60, 110, 40, 600); write($("state").textContent, 60, 210, 92, 800); if (!$("count").hidden) write($("big").textContent, 60, 360, 150, 800); write($("more").textContent, 60, 430, 32, 500);
  g.fillStyle = "#0a1730cc"; g.fillRect(0, H - 90, W, 90); g.fillStyle = "#fff"; write(`${l.number || "Flight"}  ${l.from.city} to ${l.to.city}`, 60, H - 34, 34, 700, 800); g.textAlign = "right"; write("FlightAtlas", W - 60, H - 34, 30, 600, 260);
  const file = new File([await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.9))], "flight.jpg", { type: "image/jpeg" });
  try { if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) return await navigator.share({ files: [file] }); } catch { return; }
  const u = URL.createObjectURL(file), d = h("a", { href: u, download: "flight.jpg" }); document.body.append(d); d.click(); d.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
async function keepAwake() { try { awake = await navigator.wakeLock?.request("screen"); } catch { /* The battery is low, or it is not possible here. */ } if (ring || ringing()) note("It rings while this page stays open"); }
document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (awake && (ring || ringing() || $("board"))) navigator.wakeLock?.request("screen").then((a) => { awake = a; }).catch(() => {}); if (trip) draw(); } });

function calendar(l) {
  const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ""), safe = (s) => s.replace(/([\\;,])/g, "\\$1"), s = stand(l, time());
  const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FlightAtlas//Follow//EN", "BEGIN:VEVENT", `UID:${stamp(s.eta)}-${l.to.code}@flightatlas`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(s.eta)}`, `DTEND:${stamp(s.eta + 30 * MINUTE)}`, `SUMMARY:${safe(`${trip.who || "Flight"} lands in ${l.to.city}${l.number ? `, ${l.number}` : ""}`)}`, `LOCATION:${safe(l.to.name || l.to.city)}`, "DESCRIPTION:By the schedule. It does not move when the flight is late.", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Landing", "TRIGGER:-PT1H", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  const a = h("a", { href: URL.createObjectURL(new Blob([text], { type: "text/calendar" })), download: "landing.ics" }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/** A board like in the hall of an airport, for a screen across the room. */
function board() {
  const rows = [], letters = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-.", W = innerWidth > innerHeight ? 22 : 13;
  const row = (label, value) => { const cells = Array.from({ length: W }, () => h("i", " ")), line = h("div.flaps", { "aria-hidden": "true" }, cells), hold = h("span.hide"), now = Array(W).fill(" "); rows.push(() => { const text = value().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().slice(0, W).padEnd(W); put(hold, value()); [...text].forEach((c, i) => { if (now[i] === c) return; now[i] = c; if (calm.matches) { cells[i].textContent = c; return; } let left = 3 + Math.floor(Math.random() * 6) + Math.floor(i / 3); const flip = () => { cells[i].textContent = left-- > 0 ? letters[Math.floor(Math.random() * letters.length)] : now[i]; cells[i].classList.remove("flip"); void cells[i].offsetWidth; cells[i].classList.add("flip"); if (left >= 0) setTimeout(flip, 55); }; flip(); }); }); return h("div.row", h("small", label), line, hold); };
  const at = () => { const now = time(), all = trip.legs.map((l) => stand(l, now)), i = current(all, now); return [trip.legs[i], all[i], now]; };
  const box = h("dialog", { id: "board", "aria-label": "Big board" }, h("header", icon("landing"), h("span", "Arrivals"), h("b.hour"), h("button", { type: "button", "aria-label": "Close", onclick: () => box.close() }, icon("close"))),
    row("Flight", () => at()[0].number || "Not stated"), row("From", () => at()[0].from.city), row("To", () => at()[0].to.city), row("Lands, time there", () => { const [l, s] = at(); return s.eta ? clock(s.eta, l.to.clock) : "Not stated"; }), row("Status", () => { const [l, s] = at(); return { ahead: "Not left yet", air: l.off ? "In the air" : "On the way", due: "Due", landed: "Landed" }[s.state]; }), row("To go", () => { const [, s, now] = at(); return s.state === "ahead" ? (s.start ? span(s.start - now) : "Not stated") : s.state === "air" ? (s.eta ? span(s.eta - now) : "Not stated") : s.state === "due" ? "No word yet" : "Welcome"; }));
  document.body.append(box); box.showModal(); const hour = box.querySelector(".hour"), go = () => { if (!trip.legs.length) return box.close(); put(hour, clock(time(), mine(time()))); for (const r of rows) r(); }; go(); const each = setInterval(go, 1000);
  document.documentElement.requestFullscreen?.().catch(() => {}); navigator.wakeLock?.request("screen").then((a) => { awake = a; }).catch(() => {});
  box.addEventListener("close", () => { clearInterval(each); box.remove(); if (document.fullscreenElement) document.exitFullscreen(); if (!ring && !ringing()) awake?.release?.(); });
}

/** A stamp comes down and paper flies, as soon as the phone says that it has landed. */
function arrived(l, quiet) {
  if (ring && !quiet) { chime(); navigator.vibrate?.([200, 90, 200, 90, 400]); }
  const box = $("party"), stamp = h("div.stamp", h("small", "Landed"), h("b", l.to.city), h("em", dayOf(down(l), l.to.clock) + (l.on ? `, ${clock(l.on, l.to.clock)}` : ""))); box.replaceChildren(stamp);
  if (!calm.matches) for (let i = 0; i < 70; i++) { const p = h("i"); p.style.cssText = `left:${Math.random() * 100}%;--d:${(Math.random() * 1.4).toFixed(2)}s;--t:${(2.6 + Math.random() * 2.4).toFixed(2)}s;--x:${Math.round(Math.random() * 240 - 120)}px;--r:${Math.round(Math.random() * 900 - 450)}deg;--c:${["#ffd166", "#ffffff", "#7cc4ff", "#8ee3b5"][i % 4]}`; box.append(p); }
  setTimeout(() => box.classList.add("go"), 4600); setTimeout(() => { box.replaceChildren(); box.classList.remove("go"); }, 6200);
}

// ----- the clouds of this hour, from the weather offices
async function clouds() {
  if (!globe?.gl || navigator.connection?.saveData) return;
  try {
    const { cloudHour, openClouds } = await import("./clouds.js?6"), base = "https://nowcoast.noaa.gov/geoserver/satellite/global_longwave_imagery_mosaic/wms?service=WMS&version=1.3.0", hour = cloudHour(await (await fetch(base + "&request=GetCapabilities")).text());
    if (!hour || Date.now() - hour > 12 * HOUR || hour === globe.cloudsAt) return;
    const jpeg = new Uint8Array(await (await fetch(`${base}&request=GetMap&layers=global_longwave_imagery_mosaic&styles=&crs=EPSG:4326&bbox=-90,-180,90,180&width=2048&height=1024&format=image/jpeg&time=${new Date(hour).toISOString()}`)).arrayBuffer());
    const c = await openClouds({ at: hour, jpeg }); globe.clouds(c.cover ?? c, hour);
  } catch { /* The Earth is shown without clouds. */ }
}

function views() {
  const make = (mode, name, text) => { const b = button(name, text, () => { globe.look(mode); mark(); }); b.dataset.mode = mode; return b; }, live = h("button.live", { type: "button", hidden: true, onclick: () => { slid = null; live.hidden = true; draw(); } }, "Back to now"), back = h("button.live", { type: "button", id: "back", hidden: true, onclick: () => { chased = null; back.hidden = true; $("slide").hidden = false; draw(); } });
  const mark = () => { for (const b of $("views").querySelectorAll("[data-mode]")) b.setAttribute("aria-pressed", !globe.free && globe.mode === b.dataset.mode); };
  $("views").append(make("way", "way", "Way"), make("plane", "plane", "Plane"), make("earth", "globe", "Earth"), live, back); mark(); globe.changed = mark;
  $("slide").addEventListener("input", (e) => { const legs = trip.legs, from = legs.find((x) => x.leave).leave, to = stand(legs.at(-1), time()).eta; slid = from + (to - from) * e.target.value / 1000; live.hidden = false; draw(); });
}

async function begin() {
  globe = new Globe($("earth"), $("way"), { still: () => calm.matches });
  new IntersectionObserver(([e]) => { globe.hidden = !e.isIntersecting; if (!globe.hidden) globe.draw(); }).observe($("sky"));
  views(); addEventListener("resize", draw); document.fonts?.ready.then(draw); setInterval(draw, 1000); setTimeout(clouds, 1200); setInterval(clouds, 60 * MINUTE);
  const key = location.hash.slice(1);
  if (key.startsWith("example")) {
    const x = await import("./example.js?6"); example = true; trip = x.example(time(), key.split("-")[1]); waves = x.waves(time()); for (const [at, n] of x.loves(trip)) loves.set(at, new Set(Array.from({ length: n }, (_, i) => i))); searched("EK501", time(), time()); answer(0, x.finds(time())); stage = key; draw(); return note("An invented journey, so that you can look around.");
  }
  let secret = null; try { secret = bytes(key.replace(/-/g, "+").replace(/_/g, "/")); } catch { /* not a key */ }
  if (secret?.length !== 16) { put($("state"), "Follow a flight"); put($("more"), key ? "Open the whole link that you were sent. It ends with a # and letters behind it." : "Open the link that you were sent, and see where the flight is."); $("top").append(h("a.try", { href: "#example-air" }, icon("eye"), "Look at an example")); return draw(); }
  if (!globalThis.DecompressionStream || !crypto.subtle) { put($("state"), "This browser is too old"); put($("more"), "Please open the link in a newer one."); return; }
  const keys = await keysOf(secret); place = keys.trip; recall(); own = await mineOf(place); if (own) own.sent = true; tidy(Date.now()); told = await isOn(place); sweep(Date.now());
  ({ send, get } = listen(keys, {
    answered: (n) => { answered = n; draw(); },
    trip: (x, stamp) => { if (!x.over && !Array.isArray(x.legs)) return; if (inside && !(own && x.doors?.[own.name])) { for (const u of inside.urls.values()) URL.revokeObjectURL(u); inside = null; if (own) own.sent = false; away = true; } if (x.over) forgetMine(place); trip = { ...x, legs: x.legs ?? [], stamp }; draw(); },
    home: (x) => { const first = !home; home = x; if (first) again(); else if (trip) draw(); },
    answer: (x, n) => { answer(n, x); if (trip) draw(); },
    picture: (x, slot) => { if (x.photo) pictures.photos.set(slot, x.photo); else pictures.photos.delete(slot); Object.assign(pictures.marks, x.marks); Object.assign(pictures.flags, x.flags); if (x.town?.code) pictures.towns[x.town.code] = x.town; drawn = drawn === "over" ? drawn : ""; if (trip) draw(); },
    wave: hear,
  }));
}
addEventListener("hashchange", () => location.reload());
begin();
