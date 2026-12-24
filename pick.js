// When to leave home to stand at the door in time. All of it is worked out in
// the browser and stays there. The way to the airport is only asked after a tap.
import { MINUTE, button, clock, dayOf, h, icon, mine, number, put, span } from "./parts.js?5";

let box = null, made = "", bell = false, rung = false;
export const ringing = () => bell;
/** `landing` tells { eta, by } for a moment, `keep` remembers for this link, `ship` sends a word to the one who flies. */
export function pickup({ trip, landing, keep, ship, chime, awake, example }) {
  const l = trip.legs.at(-1); if (!l.land || (l.on && Date.now() - l.on > 180 * MINUTE)) return null;
  const key = [l.to.code, trip.who].join(); if (box && made === key) return box; made = key;
  const abroad = l.from.country !== l.to.country, set = { way: 45, wait: null, bags: true, passport: abroad, ...keep("pick") }, save = () => keep("pick", set), who = trip.who || "Somebody";
  const usual = () => 15 + (set.bags ? 15 : 0) + (set.passport ? 20 : 0);
  const big = h("strong"), more = h("p.soft"), note = h("p.soft", { role: "status" });
  const slider = (label, max, value, change) => { const out = h("b"), i = h("input", { type: "range", min: 5, max, step: 5, "aria-label": label, oninput: () => { change(+i.value); put(out, `${i.value} min`); show(Date.now()); } }), to = (v) => { if (v > i.max) i.max = v; i.value = v; put(out, `${i.value} min`); }; to(value); return [h("label", h("span", label), out, i), to]; };
  const [a, setWay] = slider("Your way to the airport", 180, set.way, (v) => { set.way = v; save(); }), [b, setWait] = slider("From landing to the door", 120, set.wait ?? usual(), (v) => { set.wait = v; save(); });
  const flip = (name, text) => { const e = h("button.flip2", { type: "button", "aria-pressed": String(!!set[name]), onclick: () => { set[name] = !set[name]; set.wait = null; e.setAttribute("aria-pressed", set[name]); setWait(usual()); save(); show(Date.now()); } }, icon("check"), text); return e; };
  const line = h("div.plan", { "aria-hidden": "true" }, h("i.drive", icon("car")), h("i.spare"), h("i.wait", icon("landing"))), marks = ["", "", ""].map(() => h("span", h("b"), h("em"))), strip = h("div.steps", marks);
  const go = (now) => { const { eta, by } = landing(now), door = eta + (set.wait ?? usual()) * MINUTE; return { eta, by, door, leave: door - set.way * MINUTE }; };
  function show(now) {
    const { eta, by, door, leave } = go(now), late = now > leave + 2 * MINUTE;
    put(big, now > door ? `${who} is at the door` : late ? "Leave now" : `Leave at ${clock(leave, mine(leave))}`);
    put(more, `${dayOf(leave, mine(leave)) === dayOf(now, mine(now)) ? "Today" : dayOf(leave, mine(leave))}, your time. ${late ? "" : `In ${span(leave - now)}. `}${{ on: "From the real landing.", place: "The landing is an estimate from the last heard place and speed.", off: "The landing is worked out from the real take-off.", plan: "The landing is the one of the schedule, and this follows as soon as more is known." }[by]}`);
    [[leave, "You leave"], [eta, l.on ? "It landed" : "It lands"], [door, "Both at the door"]].sort((x, y) => x[0] - y[0]).forEach(([t, name], i) => { put(marks[i].firstChild, clock(t, mine(t))); put(marks[i].lastChild, name); });
    // You arrive when the door opens, so the drive ends there. The rest of the line is the way of the traveller.
    const first = Math.min(leave, eta), all = door - first || 1; line.style.setProperty("--a", `${(leave - first) / all * 100}%`); line.style.setProperty("--l", `${(eta - first) / all * 100}%`); line.style.setProperty("--n", `${Math.max(0, Math.min(1, (now - first) / all)) * 100}%`);
    if (bell && !rung && now > leave) { rung = true; chime(); navigator.vibrate?.([200, 90, 200, 90, 400]); document.title = "Leave now"; put(note, "It is time to leave."); }
  }
  const route = button("way", "Work out my way", () => {
    if (!navigator.geolocation) return put(note, "This browser does not know where you are. Please set the time yourself.");
    put(note, "Finding out where you are");
    navigator.geolocation.getCurrentPosition(async ({ coords: c }) => {
      put(note, "Asking for the way");
      try {
        const x = await (await fetch(`https://routing.openstreetmap.de/routed-car/route/v1/driving/${c.longitude.toFixed(3)},${c.latitude.toFixed(3)};${l.to.lon},${l.to.lat}?overview=false`)).json(), r = x.routes?.[0]; if (!(r?.duration > 0) || r.duration > 12 * 3600) throw 0;
        const min = Math.max(5, Math.ceil(r.duration / 300) * 5); set.way = min; save(); setWay(min); show(Date.now()); put(note, `${number(r.distance / 1000)} km by car, ${Math.round(r.duration / 60)} minutes on empty roads. It knows nothing of the traffic, so give yourself more.`);
      } catch { put(note, "No way by car was found. Please set the time yourself."); }
    }, () => put(note, "The browser did not tell where you are. Please set the time yourself."), { timeout: 12000, maximumAge: 300000 });
  });
  const ring = button("bell", "", () => { bell = !bell; rung = false; mark(); if (bell) { chime(0.05); awake(); } }, ".tell"), mark = () => { ring.setAttribute("aria-pressed", bell); put(ring.lastChild, bell ? "It will ring" : "Ring when I must leave"); }; mark();
  const tell = (state, text, sign) => button(sign, text, async (e) => {
    const { leave, door } = go(Date.now()), name = keep("who") || ""; if (!name) { put(note, "Please write your name above first, so that they know who comes."); document.querySelector("#say input")?.focus(); return; }
    if (example) return put(note, "This is only an example, so nothing is sent.");
    const start = state === "left" ? Date.now() : leave, there = state === "left" ? start + set.way * MINUTE : door; e.currentTarget.blur(); put(note, "Sending");
    try { await ship({ text: { will: "I will pick you up", left: "I am leaving now, see you at the door", no: "I can not pick you up after all" }[state], pick: { state, leaves: Math.round(start), there: Math.round(there) } }); set.told = state; save(); told(); put(note, "Sent. The phone shows it once it is online."); } catch { put(note, "That did not go through. Please try again in a moment."); }
  }, ".tell");
  const will = tell("will", "I will pick you up", "check"), left = tell("left", "I am leaving now", "car"), no = tell("no", "I can not come", "close"), told = () => { will.hidden = !!set.told && set.told !== "no"; no.hidden = !set.told || set.told === "no"; }; told();
  box = h("section.pick", h("h2", icon("car"), `Picking ${trip.who || "somebody"} up in ${l.to.city}?`), h("div.leave", big, more), line, strip, a, l.to.lat == null ? null : route, b, h("div.flips", flip("bags", "Bags to collect"), flip("passport", "Passport check")), h("div.tells", will, left, no, ring), note,
    l.to.lat == null ? null : h("a.link", { href: `https://www.openstreetmap.org/?mlat=${l.to.lat}&mlon=${l.to.lon}#map=13/${l.to.lat}/${l.to.lon}`, target: "_blank", rel: "noreferrer noopener" }, icon("pin"), `${l.to.name || l.to.city} on a map`),
    h("p.credit", "The minutes for bags and passport are only a first guess: 15 to walk, 15 for bags and 20 for the passport. Move them as you like. Your place is asked for only after the tap, goes to routing.openstreetmap.de alone, and is kept nowhere. Roads: OpenStreetMap contributors."));
  box.show = show; return box;
}
