// Small things that the page is made of: words, pictures and elements.
export const HOUR = 3600000, MINUTE = 60000, DAY = 86400000;
export const $ = (id) => document.getElementById(id);
/** An element: h("p.soft", "words"), h("button", { onclick }, icon, "words"). Text is always set as text. */
export function h(what, ...rest) {
  const [tag, ...names] = what.split("."), e = document.createElement(tag); if (names.length) e.className = names.join(" ");
  if (rest[0]?.constructor === Object) for (const [k, v] of Object.entries(rest.shift())) if (v !== undefined && v !== false) k.startsWith("on") ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v === true ? "" : v);
  e.append(...rest.flat().filter((x) => x !== null && x !== undefined && x !== false && x !== "")); return e;
}
export const button = (name, text, onclick, cls = "") => h("button" + cls, { type: "button", onclick }, icon(name), h("span", text));
export const put = (e, x) => { if (e && e.textContent !== x) e.textContent = x; };

/** The time of landing, or the moment since when it is known to be on the ground. */
export const down = (l) => l.on ?? l.down ?? null;
/** What not everybody needs, behind a small i in the corner of its block. */
export const hint = (...words) => h("details.hint", h("summary", { "aria-label": "More about this" }, icon("info")), h("p", ...words));

// ----- words
export const two = (n) => String(n).padStart(2, "0");
export const clock = (ms, off) => { const d = new Date(ms + off * MINUTE); return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`; };
const day = (o) => (ms, off) => new Date(ms + off * MINUTE).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
export const dayOf = day({ weekday: "short", day: "numeric", month: "short" }), weekday = day({ weekday: "short" });
export const span = (ms) => { const m = Math.max(0, Math.floor(ms / MINUTE)); return m < 60 ? `${m} min` : m < 2880 ? `${Math.floor(m / 60)} h ${two(m % 60)}` : `${Math.floor(m / 1440)} days`; };
export const mine = (ms) => -new Date(ms).getTimezoneOffset();
export const number = (n) => Math.round(n).toLocaleString("en-US");

// ----- icons: Lucide, ISC licence, the same as in the app
const icons = {
  info: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M12 16v-4M12 8h.01",
  ticket: "M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2ZM13 5v2M13 17v2M13 11v2", lock: "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2M7 11V7a5 5 0 0 1 10 0v4", camera: "M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3zM9 13a3 3 0 1 0 6 0a3 3 0 1 0 -6 0", radar: "M19.07 4.93A10 10 0 0 0 6.99 3.34M4 6h.01M2.29 9.62A10 10 0 1 0 21.31 8.35M16.24 7.76A6 6 0 1 0 8.23 16.67M12 18h.01M17.99 11.66A6 6 0 0 1 15.77 16.67M10 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M13.41 10.59l5.66-5.66", save: "M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5",
  plane: "M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2",
  takeoff: "M2 22h20M6.36 17.4 4 17l-2-4 1.1-.55a2 2 0 0 1 1.8 0l.17.1a2 2 0 0 0 1.8 0L8 12 5 6l.9-.45a2 2 0 0 1 2.09.2l4.02 3a2 2 0 0 0 2.1.2l4.19-2.06a2.4 2.4 0 0 1 1.73-.17L21 7a1.4 1.4 0 0 1 .87 1.99l-.38.76c-.23.46-.6.84-1.07 1.08L7.58 17.2a2 2 0 0 1-1.22.18Z",
  landing: "M2 22h20M3.77 10.77 2 9l2-4.5 1.1.55c.55.28.9.84.9 1.45s.35 1.17.9 1.45L8 8.5l3-6 1.05.53a2 2 0 0 1 1.09 1.52l.72 5.4a2 2 0 0 0 1.09 1.52l4.4 2.2c.42.22.78.55 1.01.96l.6 1.03c.49.88-.06 1.98-1.06 2.1l-1.18.15c-.47.06-.95-.02-1.37-.24L4.29 11.15a2 2 0 0 1-.52-.38",
  clock: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M12 6v6l4 2", car: "M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2M5 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M9 17h6M15 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
  calendar: "M8 2v3M16 2v3M3 3h18v18h-18zM3 9h18", share: "M15 5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M3 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M15 19a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M8.59 13.51L15.42 17.49M15.41 6.51L8.59 10.49",
  bell: "M10.268 21a2 2 0 0 0 3.464 0M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326", heart: "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5",
  globe: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20", way: "M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15M15 19a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M3 5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0",
  pin: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0M9 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0", sun: "M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M12 2v2M12 20v2M4.93 4.93 l1.41 1.41M17.66 17.66 l1.41 1.41M2 12h2M20 12h2M6.34 17.66 l-1.41 1.41M19.07 4.93 l-1.41 1.41",
  phone: "M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2",
  speed: "M12 14 l4-4M3.34 19a10 10 0 1 1 17.32 0", board: "M2 3h20v14H2zM8 21h8M12 17v4", send: "M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z", close: "M18 6 6 18M6 6 l12 12", eye: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0", check: "M20 6 9 17l-5-5",
  town: "M4 21V9l6-4v16M10 21V8h10v13M2 21h20M14 12h2M14 16h2M7 11v0M7 15v0", wave: "M2 7c2 0 2 2 5 2s3-2 5-2 3 2 5 2 3-2 5-2M2 13c2 0 2 2 5 2s3-2 5-2 3 2 5 2 3-2 5-2M2 19c2 0 2 2 5 2s3-2 5-2 3 2 5 2 3-2 5-2", peak: "m8 3 4 8 5-5 5 15H2L8 3z", cloud: "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z",
  chat: "M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z", numbers: "M3 3v18h18M8 17v-5M13 17V8M18 17v-8", out: "M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",
};
const SVG = "http://www.w3.org/2000/svg";
export function svg(tag, props, ...kids) { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v); e.append(...kids); return e; }
export const icon = (name, solid) => svg("svg", { viewBox: "0 0 24 24", class: solid ? "icon solid" : "icon", "aria-hidden": "true" }, svg("path", { d: icons[name] }));

// ----- weather, drawn as in the app
export function castOf(c) {
  if (c === 0) return ["clear", "Clear"]; if (c <= 2) return ["part", "Some cloud"]; if (c === 3) return ["cloud", "Cloudy"]; if (c === 45 || c === 48) return ["fog", "Fog"]; if (c >= 95) return ["storm", "Thunderstorm"];
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ["snow", "Snow"]; if (c >= 80) return ["rain", "Showers"]; if (c >= 61) return ["rain", "Rain"]; return ["rain", c >= 51 ? "Light rain" : "Cloudy"];
}
export function weather(kind, light) {
  const sun = (x, y, r) => light ? [svg("circle", { cx: x, cy: y, r, class: "gold" }), svg("path", { class: "rays", d: Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `M${x + Math.cos(a) * (r + 1.7)} ${y + Math.sin(a) * (r + 1.7)}L${x + Math.cos(a) * (r + 3.6)} ${y + Math.sin(a) * (r + 3.6)}`; }).join("") })] : [svg("path", { class: "gold", d: `M${x - r - 1} ${y}a${r + 1} ${r + 1} 0 1 0 ${1.6 * r + 1} ${-r}a${r} ${r} 0 1 1 ${-1.6 * r - 1} ${r}z` })];
  const cloud = (y) => svg("path", { class: "cloud", d: `M7.5 ${y + 5.7}a4.1 4.1 0 0 1 .6-8.2a5.4 5.4 0 0 1 10.4 .9a3.6 3.6 0 0 1 .3 7.3z` });
  const drops = svg("path", { class: "drops", d: "M8 18.6l-1.2 3.4M12.4 18.6l-1.2 3.4M16.8 18.6l-1.2 3.4" });
  const kids = { clear: () => sun(12, 12, 5), part: () => [...sun(9, 8.4, 3.7), cloud(12.4)], cloud: () => [cloud(10.5)], fog: () => [cloud(7.4), svg("path", { class: "mist", d: "M5 16h14M5 18.8h10M5 21.6h12" })], rain: () => [cloud(9), drops], snow: () => [cloud(9), ...[0, 1, 2].map((i) => svg("circle", { class: "water", r: 1.25, cx: 7.6 + i * 4.6, cy: 19 + (i % 2) * 2.2 }))], storm: () => [cloud(8.6), svg("path", { class: "gold", d: "M13.6 14 9.6 19h2.8L11 23.4l5-5.8h-3z" })] }[kind]();
  return svg("svg", { viewBox: "0 0 24 24", class: "weather", "aria-hidden": "true" }, ...kids);
}
