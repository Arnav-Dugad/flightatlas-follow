// Any flight on the page. No service that hears aircraft lets a page ask it, so
// the page asks the phone or the PC of the owner, over the same encrypted way as
// a word, and one of them looks and answers. Only the plan of the way, which is
// open to every page, comes from adsbdb.com.
import { DAY, HOUR, MINUTE, clock, h, icon, mine, number, put, span } from "./parts.js?5";
import { RADIUS, between, gap } from "./earth.js?5";

const LONG = 20 * MINUTE;
/** What the family looks for: { ask, at, route }. The newest three are looked for. */
let asked = []; const plans = new Map(), finds = [{}, {}];
const plain = (s) => String(s ?? "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 10), tail = (s) => /\d+[A-Z]{0,2}$/.exec(s)?.[0].replace(/^0+/, "");
const fine = (s) => s && [s.lat, s.lon, s.at].every(Number.isFinite) && Math.abs(s.lat) <= 90 && Math.abs(s.lon) <= 180;

/** A search that arrived from somebody of the family, this person too. */
export function searched(find, at, now) {
  const ask = plain(find); if (ask.length < 3 || now - at > 2 * HOUR) return false;
  const old = asked.find((x) => x.ask === ask); if (old && old.at >= at) return false;
  asked = [{ ask, at }, ...asked.filter((x) => x.ask !== ask)].sort((a, b) => b.at - a.at).slice(0, 3); plan(ask); return true;
}
export const answer = (n, x) => { finds[n] = x?.finds && typeof x.finds === "object" ? x.finds : {}; };
async function plan(ask) {
  if (plans.has(ask)) return; plans.set(ask, null); if (ask.length < 4) return;
  try {
    const x = (await (await fetch(`https://api.adsbdb.com/v0/callsign/${encodeURIComponent(ask.replace(/-/g, ""))}`)).json())?.response?.flightroute, p = (a) => a && Number.isFinite(a.latitude) && Number.isFinite(a.longitude) ? { code: String(a.iata_code ?? "").slice(0, 4), city: String(a.municipality || a.name || "").slice(0, 40), lat: a.latitude, lon: a.longitude } : null;
    if (x) plans.set(ask, { radio: plain(x.callsign_icao), number: String(x.callsign_iata ?? "").replace(/^([A-Z0-9]{2})(?=\d)/, "$1 ").slice(0, 10), line: String(x.airline?.name ?? "").slice(0, 40), from: p(x.origin), to: p(x.destination) });
  } catch { /* The plan is only an extra. */ }
}
/** The newest answer about one flight. The devices name it as on the radio. */
function found(ask) {
  const radio = plans.get(ask)?.radio, all = finds.flatMap((f) => Object.entries(f)), own = all.filter(([k]) => plain(k) === ask || plain(k) === radio), near = own.length || radio ? own : all.filter(([k]) => /^[A-Z]{3}\d/.test(k) && /^[A-Z0-9]{2}\d/.test(ask) && tail(k) === tail(ask.slice(2)));
  const [key, f] = near.sort((a, b) => (b[1]?.seen?.at ?? 0) - (a[1]?.seen?.at ?? 0) || (b[1]?.at ?? 0) - (a[1]?.at ?? 0))[0] ?? []; return f ? { ...f, key, seen: fine(f.seen) ? f.seen : null } : null;
}
/** All that is known of one of them now, for the card and for the globe. Once it is heard, only a way that fits its place counts, and the device has checked that. */
export function craftOf(ask, now) {
  const f = found(ask), way = plans.get(ask), s = f?.seen, from = f?.from?.lat != null ? f.from : !s ? way?.from : null, to = f?.to?.lat != null ? f.to : !s ? way?.to : null;
  const age = s ? Math.max(0, now - s.at) : 0, rest = s && to ? gap(s, to) * RADIUS : null, moved = s && to && !s.ground && s.speed && age < 30 * MINUTE ? Math.min(0.995, s.speed * age / HOUR / Math.max(1, rest)) : 0;
  return { ask, name: way?.number || ask.replace(/^([A-Z0-9]{2})(?=\d+[A-Z]?$)/, "$1 "), line: way?.line ?? "", f, seen: s, age, from, to, here: s ? { ...s, ...(moved ? between(s, to, moved) : {}) } : null, rest: rest == null ? null : rest * (1 - moved), track: (f?.track ?? []).filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map(([lon, lat]) => ({ lon, lat })) };
}
export const count = () => asked.length;

let box = null;
/** The block. It is made once, so that nothing typed is lost when news arrive. `ship` sends a search. */
export function any({ who, ship, chase, example }) {
  if (box) return box;
  const word = h("input", { maxlength: 10, placeholder: "For example EK 501", "aria-label": "Flight number", autocapitalize: "characters", autocomplete: "off", spellcheck: "false" }), note = h("p.soft", { role: "status" }), list = h("div.crafts");
  const go = async (text) => {
    const ask = plain(text); if (!/\d/.test(ask) || ask.length < 3) { put(note, "A flight number has letters and figures, such as EK 501."); return word.focus(); }
    put(note, "Asking"); const at = Date.now();
    if (example) { searched(ask, at, at); put(note, "This is only an example, so nobody is asked for the aircraft. The plan of the way is a real one."); return tell(at); }
    try { await ship(ask, at); searched(ask, at, at); word.value = ""; put(note, ""); tell(at); } catch { put(note, "That did not go through. Please try again in a moment."); }
  };
  box = h("section.any", h("h2", icon("radar"), "Track any flight"), h("p.soft", "Yours, a friend's, or the one above your head. Type the number that stands on the ticket."), h("form.own", { onsubmit: (e) => { e.preventDefault(); go(word.value); } }, word, h("button.ask", { type: "submit" }, "Track it")), note, list,
    h("p.credit", `Pages may not ask the receivers on the ground by themselves, so FlightAtlas on the phone or the PC of ${who} looks for you, for 20 minutes each time. Heard by adsb.fi, adsb.lol and the OpenSky Network. The two airports come from the list of adsbdb.com, which learns the flight number and can be out of date. Not every aircraft is heard, above all over the sea.`));
  const cards = new Map(), tell = (now) => {
    for (const [ask, c] of cards) if (!asked.some((x) => x.ask === ask)) { c.box.remove(); cards.delete(ask); }
    asked.forEach((x, i) => { let c = cards.get(x.ask); if (!c) cards.set(x.ask, c = card(x.ask, () => go(x.ask), chase)); if (list.children[i] !== c.box) list.insertBefore(c.box, list.children[i] ?? null); c.tell(x, now, who); });
  };
  box.tell = tell; return box;
}
function card(ask, again, chase) {
  const title = h("strong"), line = h("small"), badge = h("span.badge"), a = h("b"), b = h("b"), bar = h("i"), plane = h("span.dot", icon("plane", true)), way = h("div.route", a, h("div.rail", bar, plane), b), ends = h("div.ends", h("span"), h("span")), facts = h("div.tiles.three"), more = h("p.soft"), globe = h("button.plain", { type: "button", onclick: () => chase(ask) }, "Show it on the globe"), look = h("button.plain", { type: "button", onclick: again }, "Look again"), fr = h("a.link", { target: "_blank", rel: "noreferrer noopener" }, icon("out"), "On Flightradar24");
  const cells = ["Height", "Speed", "Still to fly"].map((n) => { const v = h("b"), m = h("em"); facts.append(h("div.tile", h("small", n), v, m)); return [v, m]; }), set = (i, v, m) => { put(cells[i][0], v); put(cells[i][1], m); };
  return {
    box: h("article.craft", h("header", h("span.num", title, line), badge), way, ends, facts, more, h("div.does", globe, look, fr)),
    tell(x, now, who) {
      const c = craftOf(ask, now), s = c.seen, over = now - x.at > LONG, total = c.from && c.to ? gap(c.from, c.to) * RADIUS : 0, share = total && c.rest != null ? Math.max(0, Math.min(1, 1 - c.rest / total)) : 0;
      put(title, c.name); put(line, [c.line, s?.type, s?.registration].filter(Boolean).join(", "));
      const fresh = s && c.age < 10 * MINUTE; put(badge, !s ? (c.f ? "Not heard" : over ? "No answer" : "Looking") : s.ground ? "On the ground" : fresh ? "In the air" : "Heard before"); badge.classList.toggle("air", !!fresh && !s.ground);
      way.hidden = ends.hidden = !total; if (total) { put(a, c.from.code); put(b, c.to.code); put(ends.firstChild, c.from.city); put(ends.lastChild, c.to.city); bar.style.width = plane.style.left = `${share * 100}%`; plane.hidden = !s; }
      facts.hidden = globe.hidden = !s; look.hidden = !over; fr.href = `https://www.flightradar24.com/${encodeURIComponent(plans.get(ask)?.radio || c.f?.key?.replace(/-/g, "") || ask)}`;
      if (s) { const climb = s.climb > 150 ? "climbing" : s.climb < -150 ? "going down" : "level"; set(0, s.ground ? "Ground" : s.high != null ? `${number(s.high)} m` : "Not stated", s.ground ? "" : s.climb == null ? "" : climb); set(1, s.speed != null ? `${number(s.speed)} km/h` : "Not stated", "over the ground"); const left = !s.ground && s.speed > 250 && c.rest > 60 ? c.rest / s.speed * HOUR + 12 * MINUTE : null; set(2, c.rest != null ? `${number(c.rest)} km` : "Not stated", left ? `down in about ${span(left)}, an estimate` : c.to ? "in a straight line" : "its way is not known"); }
      put(more, s ? `Heard ${c.age < 2 * MINUTE ? "just now" : `${span(c.age)} ago, at ${clock(s.at, mine(s.at))} for you`}. ${over ? "Nobody looks for it any more. Ask again to go on." : "The place is renewed about once a minute."}`
        : c.f ? "Nobody hears it now. It can be on the ground, over the sea, or over land without receivers. This number may also not fly today." : over ? `No device of ${who} has answered. They have to be online with the newest FlightAtlas open.` : now - x.at > MINUTE ? `Still waiting. FlightAtlas has to be open on the phone or the PC of ${who} for this.` : "Asked. An answer often takes half a minute.");
    },
  };
}
