// The sky over an airport with its real weather, on a flat canvas. The same as
// sky-paint.ts of the Windows app and SkyBox.kt of the phone.
import { h } from "./parts.js?9";
import { sunAt } from "./earth.js?9";

/** How the weather looks, from 0 to 1 each, from the code of the forecast. */
export function moodOf(code, wind = 12) {
  const of = (table) => table.find(([, codes]) => codes.includes(code))?.[0] ?? 0;
  return {
    cloud: { 0: 0, 1: 0.2, 2: 0.5, 3: 0.95, 45: 0.6, 48: 0.6 }[code] ?? 1, storm: code >= 95, fog: code === 45 || code === 48 ? 0.9 : 0, dust: 0, wind: Math.min(1, Math.max(0.05, wind / 60)),
    rain: of([[0.2, [51, 56]], [0.3, [53]], [0.4, [55, 57, 61, 66, 80]], [0.65, [63, 81]], [0.7, [95]], [1, [65, 67, 82, 96, 99]]]), snow: of([[0.35, [71, 77, 85]], [0.65, [73]], [1, [75, 86]]]),
  };
}
const colours = [
  [-18, [5, 8, 20], [12, 20, 44]],
  [-10, [10, 18, 44], [38, 52, 100]],
  [-4, [28, 44, 92], [196, 108, 98]],
  [0, [52, 84, 146], [246, 162, 92]],
  [6, [70, 128, 196], [250, 208, 150]],
  [15, [66, 138, 214], [176, 214, 240]],
  [40, [48, 122, 208], [150, 202, 240]]
];
const mix = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t
];
const css = (c, a = 1) => `rgb(${c.map(Math.round).join(" ")} / ${Math.max(0, a).toFixed(3)})`;
function skyAt(high) {
  const i = colours.findIndex(([at]) => high < at);
  if (!i) return [colours[0][1], colours[0][2]];
  if (i < 0) return [colours.at(-1)[1], colours.at(-1)[2]];
  const [a, b] = [colours[i - 1], colours[i]], t = (high - a[0]) / (b[0] - a[0]);
  return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
}
const chance = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const sheets = /* @__PURE__ */ new Map();
function sheet(cloud) {
  const key = Math.round(cloud * 10);
  const old = sheets.get(key);
  if (old) return old;
  const w = 512, h = 160;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d"), data = g.createImageData(w, h);
  const noise = (x, y, cells) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const s = (t) => t * t * (3 - 2 * t);
    const u = s(x - xi), v = s(y - yi);
    const at = (i, j) => chance(((xi + i) % cells + cells) % cells + (yi + j) * 57 + cells);
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
  };
  const from = 0.72 - 0.56 * cloud;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let n = 0, size = 0.5;
      for (let o = 0; o < 5; o++) {
        const cells = 4 * 2 ** o;
        n += size * noise(x / w * cells, y / h * cells * 0.7, cells);
        size /= 2;
      }
      const t = Math.min(1, Math.max(0, (n - from) / 0.26));
      const i = (y * w + x) * 4;
      const light = 255 - 60 * t * (y / h);
      data.data[i] = data.data[i + 1] = data.data[i + 2] = light;
      data.data[i + 3] = 255 * t * t * (3 - 2 * t);
    }
  g.putImageData(data, 0, 0);
  sheets.set(key, c);
  return c;
}
export function painter(m) {
  const clouds = m.cloud > 0.05 ? sheet(m.cloud) : void 0;
  return (g, w, h, t, high, rising) => {
    let [top, low] = skyAt(high);
    const day = Math.min(1, Math.max(0, (high + 8) / 16));
    const grey = mix([20, 25, 36], [150, 162, 176], day);
    const dull = Math.max(0, m.cloud - 0.35) * 1.1 * (m.storm ? 1.15 : 1);
    const dark = m.storm ? mix(grey, [40, 46, 60], 0.6) : grey;
    top = mix(top, dark, Math.min(0.9, dull));
    low = mix(low, dark, Math.min(0.72, dull * 0.8));
    const sand = mix([44, 34, 26], [206, 168, 112], day);
    top = mix(top, sand, m.dust * 0.7);
    low = mix(low, sand, m.dust * 0.85);
    const back = g.createLinearGradient(0, 0, 0, h);
    back.addColorStop(0, css(top));
    back.addColorStop(1, css(low));
    g.fillStyle = back;
    g.fillRect(0, 0, w, h);
    const clear = (1 - m.cloud * 0.92) * (1 - m.fog) * (1 - m.dust);
    if (high < -5 && clear > 0.05) {
      g.fillStyle = "#fff";
      for (let i = 0; i < 70; i++) {
        g.globalAlpha = clear * Math.min(1, (-high - 5) / 8) * (0.35 + 0.4 * chance(i + 400) + 0.25 * Math.sin(t * (1 + chance(i)) + i));
        g.beginPath();
        g.arc(
          chance(i + 1) * w,
          chance(i + 90) ** 1.4 * h,
          0.5 + chance(i + 200) * 0.9,
          0,
          7
        );
        g.fill();
      }
      g.globalAlpha = 1;
    }
    if (high > -6 && clear > 0.02) {
      const x = w * (rising ? 0.24 + 0.4 * (high / 90) : 0.76 - 0.4 * (high / 90)), y = h * (0.86 - 0.7 * Math.sin(Math.max(0, high) * Math.PI / 180));
      const shine = g.createRadialGradient(x, y, 2, x, y, h * 1.1);
      shine.addColorStop(0, `rgb(255 246 214 / ${0.95 * clear})`);
      shine.addColorStop(0.09, `rgb(255 232 170 / ${0.6 * clear})`);
      shine.addColorStop(1, "rgb(255 210 130 / 0)");
      g.fillStyle = shine;
      g.fillRect(0, 0, w, h);
    }
    if (clouds) {
      const lit = 0.3 + 0.7 * day;
      for (const [size, speed, part, y] of [
        [1.1, 5, 0.62, -0.14],
        [1.7, 11, 0.95, -0.08]
      ]) {
        const wide = Math.max(w, 420) * size, tall = h * 1.15;
        const x = -(t * speed * (0.3 + m.wind * 2.2) % wide);
        g.globalAlpha = part * (0.5 + 0.5 * m.cloud) * (0.45 + 0.55 * lit);
        g.filter = `brightness(${(m.storm ? 0.55 : 1) * (0.35 + 0.65 * lit)})`;
        for (let i = x; i < w; i += wide)
          g.drawImage(clouds, i, h * y, wide + 1, tall);
        g.filter = "none";
      }
      g.globalAlpha = 1;
    }
    if (m.fog) {
      const veil = mix([44, 52, 64], [214, 220, 226], day);
      const f = g.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, css(veil, m.fog * 0.45));
      f.addColorStop(1, css(veil, m.fog * 0.95));
      g.fillStyle = f;
      g.fillRect(0, 0, w, h);
    }
    if (m.rain) {
      const lean = 0.12 + m.wind * 0.5;
      g.strokeStyle = "rgb(214 230 246 / 0.5)";
      g.lineCap = "round";
      for (let i = 0; i < 40 + m.rain * 130; i++) {
        const near = 0.4 + 0.6 * chance(i + 7), long = (9 + 15 * m.rain) * near;
        const y = (chance(i) + t * (1.1 + near)) % 1.2 * h * 1.15 - long;
        const x = (chance(i + 50) * 1.3 + 1.3 - y / h * lean * h / w * 1) % 1.3 * w - 0.1 * w;
        g.globalAlpha = 0.25 + 0.5 * near;
        g.lineWidth = 0.6 + near;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - long * lean, y + long);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (m.snow) {
      g.fillStyle = "#fff";
      for (let i = 0; i < 40 + m.snow * 110; i++) {
        const near = 0.4 + 0.6 * chance(i + 7);
        const y = (chance(i) + t * 0.09 * (0.6 + near)) % 1.1 * h;
        const x = (chance(i + 50) + t * m.wind * 0.05 + 0.02 * Math.sin(t + i)) % 1 * w;
        g.globalAlpha = 0.5 + 0.5 * near;
        g.beginPath();
        g.arc(x, y, 0.8 + 1.7 * near, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    if (m.storm) {
      const s = t % 9.3;
      const flash = Math.max(
        0,
        1 - Math.abs(s - 6) / 0.09,
        0.6 - Math.abs(s - 6.25) / 0.16
      );
      if (flash > 0) {
        g.fillStyle = `rgb(226 232 255 / ${flash * 0.5})`;
        g.fillRect(0, 0, w, h);
      }
    }
  };
}
/** A moving sky. It stops by itself when it is out of sight or taken off the page. */
export function pane(place, mood, still) {
  const c = h("canvas.pane", { "aria-hidden": "true" }), paint = painter(mood); let seen = false, frame = 0, last = 0;
  const draw = (t) => {
    const w = c.clientWidth, high = c.clientHeight, ratio = Math.min(2, devicePixelRatio); if (!w) return;
    if (c.width !== Math.round(w * ratio) || c.height !== Math.round(high * ratio)) { c.width = Math.round(w * ratio); c.height = Math.round(high * ratio); }
    const g = c.getContext("2d"), now = Date.now(), sun = sunAt(place, now); g.setTransform(ratio, 0, 0, ratio, 0, 0); paint(g, w, high, t / 1000, sun, sunAt(place, now + 6e5) > sun);
  };
  // About thirty pictures a second, which is enough for clouds and rain.
  const loop = (t) => { frame = 0; if (!seen || document.hidden || !c.isConnected) return; if (t - last > 30) { last = t; draw(t); } if (!still()) frame = requestAnimationFrame(loop); };
  const go = () => { if (!frame) frame = requestAnimationFrame(loop); };
  const watch = new IntersectionObserver(([e]) => { if (!c.isConnected) return watch.disconnect(); seen = e.isIntersecting; if (seen) go(); }); watch.observe(c);
  const wake = () => { if (!c.isConnected) return document.removeEventListener("visibilitychange", wake); if (!document.hidden && seen) go(); }; document.addEventListener("visibilitychange", wake);
  return c;
}
