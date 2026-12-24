// The Earth on the page: where the sun stands, the shortest way between two
// places, and the globe itself. The same rules and the same picture as in the
// app (Geo.kt, Sky.kt, Orbit.kt and earth_fragment.glsl).
export const RAD = Math.PI / 180, RADIUS = 6371;
const clamp = (a, x, b) => Math.max(a, Math.min(b, x)), wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const sidereal = (ms) => 280.46062 + 360.98564737 * (ms / 86400000 - 10957.5);

/** The place that has the sun straight above it. */
export function overhead(ms) {
  const d = ms / 86400000 - 10957.5, g = (357.528 + 0.9856003 * d) * RAD, l = (280.46 + 0.9856474 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = (23.439 - 4e-7 * d) * RAD;
  return { lon: wrap(Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / RAD - sidereal(ms)), lat: Math.asin(Math.sin(e) * Math.sin(l)) / RAD };
}
/** Height of the sun above the horizon, in degrees. */
export function sunAt(p, ms) {
  const s = overhead(ms);
  return Math.asin(clamp(-1, Math.sin(p.lat * RAD) * Math.sin(s.lat * RAD) + Math.cos(p.lat * RAD) * Math.cos(s.lat * RAD) * Math.cos((p.lon - s.lon) * RAD), 1)) / RAD;
}
const low = [[-14, 13, 19, 46], [-6, 34, 54, 104], [-2, 140, 58, 70], [1, 186, 66, 42], [6, 176, 86, 22], [12, 82, 104, 130], [20, 24, 98, 164]];
const top = [[-14, 4, 7, 20], [-6, 14, 20, 54], [0, 34, 46, 98], [6, 28, 66, 124], [20, 10, 58, 122]];
/** What one sees out of a window with the sun at that height. */
const window_ = [[-12, 32, 44, 92], [-5, 92, 78, 150], [0, 240, 138, 84], [7, 247, 194, 112], [18, 104, 178, 232]];
function shade(h, scale) {
  const n = scale.findIndex((s) => h < s[0]), b = n < 0 ? scale.at(-1) : scale[n], a = n > 0 ? scale[n - 1] : b, t = b[0] > a[0] ? clamp(0, (h - a[0]) / (b[0] - a[0]), 1) : 0;
  return [1, 2, 3].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));
}
export const skyTop = (h) => shade(h, top), skyLow = (h) => shade(h, low), outside = (h) => shade(h, window_);
export const css = (c) => `rgb(${c.join(" ")})`;

const vec = (p) => [Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lon * RAD), Math.sin(p.lat * RAD)];
const spot = (v) => ({ lon: Math.atan2(v[1], v[0]) / RAD, lat: Math.atan2(v[2], Math.hypot(v[0], v[1])) / RAD });
/** The angle between two places, seen from the middle of the Earth. */
export function gap(a, b) { const x = vec(a), y = vec(b); return Math.acos(clamp(-1, x[0] * y[0] + x[1] * y[1] + x[2] * y[2], 1)); }
/** The point at a share of the shortest way. */
export function between(a, b, t) {
  const x = vec(a), y = vec(b), w = gap(a, b); if (w < 1e-6) return a;
  return spot(x.map((_, i) => (Math.sin((1 - t) * w) * x[i] + Math.sin(t * w) * y[i]) / Math.sin(w)));
}

// ----- the camera
const climb = (a, b) => { const g = gap(a, b); return Math.min(g * 0.3, 0.012 + 0.11 * Math.min(1, g / 2.4)); };
function project(c, p, lift = 0) {
  const l = (p.lon + c.lon) * RAD, f = p.lat * RAD, t = c.lat * RAD, x = Math.cos(l) * Math.cos(f), y = Math.sin(l) * Math.cos(f), z = Math.sin(f), k = c.r * (1 + lift);
  return { x: c.x + y * k, y: c.y - (z * Math.cos(t) + x * Math.sin(t)) * k, depth: x * Math.cos(t) - z * Math.sin(t) };
}
const pathOf = (a, b, steps) => { const high = climb(a, b); return Array.from({ length: steps + 1 }, (_, i) => ({ at: between(a, b, i / steps), lift: high * Math.sin(Math.PI * i / steps) })); };
const chain = (list) => list.slice(1).flatMap((b, i) => { const n = Math.max(1, Math.min(36, Math.ceil(gap(list[i], b) * 40))), p = pathOf(list[i], b, n); return i ? p.slice(1) : p; });
function centre(list) { const m = list.map(vec).reduce((a, v) => a.map((x, i) => x + v[i]), [0, 0, 0]); return Math.hypot(...m) < 1e-9 ? list[0] : spot(m); }
/** From low orbit: the way fills the frame, and the horizon curves above it. */
function frameWay(stops, f) {
  const middle = stops.length > 2 ? centre(stops) : between(stops[0], stops[1], 0.5), path = stops.slice(1).flatMap((b, i) => pathOf(stops[i], b, 14));
  let best = null, score = 1e9;
  for (let tilt = 0; tilt <= 76; tilt += 2) {
    const cam = { lon: -middle.lon, lat: tilt - middle.lat, x: 0, y: 0, r: 1 };
    if (stops.some((s) => project(cam, s).depth < 0.16)) continue;
    const p = path.map((q) => project(cam, q.at, q.lift)), xs = p.map((q) => q.x), ys = p.map((q) => q.y), left = Math.min(...xs), right = Math.max(...xs), high = Math.min(...ys), deep = Math.max(...ys);
    const r = Math.min(2600, (f.right - f.left) / Math.max(right - left, 1e-6), (f.bottom - f.top) / Math.max(deep - high, 1e-6)), y = (f.top + f.bottom) / 2 - (high + deep) / 2 * r, miss = Math.abs(y - r - f.horizon);
    if (miss < score) { score = miss; best = { ...cam, r, x: (f.left + f.right) / 2 - (left + right) / 2 * r, y }; }
  }
  return best ?? frameAll(middle, f);
}
const frameAll = (p, f) => ({ lon: -p.lon, lat: clamp(-50, 10 - p.lat, 50), x: (f.left + f.right) / 2, y: (f.top + f.bottom) / 2 + 14, r: Math.min(f.right - f.left + 40, f.bottom - f.top + 20) / 2 });
function followIt(p, tilt, r, x, y) { const cam = { lon: -p.lon, lat: tilt - p.lat, x, y, r }, at = project(cam, p); return { ...cam, x: x + (x - at.x), y: y + (y - at.y) }; }

// ----- the picture
const vertex = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const fragment = `#version 300 es
precision highp float;
uniform vec2 size;uniform vec3 globe;uniform vec2 turn;uniform vec3 sun;uniform vec3 beam;uniform float ratio;uniform float loaded;uniform float cover;
uniform vec3 high;uniform vec3 deepSky;
uniform sampler2D coast;uniform sampler2D relief;uniform sampler2D lights;uniform sampler2D marble;uniform sampler2D clouds;
out vec4 color;const float PI=3.14159265;
float grain(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec2 flat_(vec3 at){return vec2(fract(atan(at.y,at.x)/(2.*PI)+.5),.5-asin(clamp(at.z,-1.,1.))/PI);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y*ratio-gl_FragCoord.y)/ratio;
  vec2 q=vec2(p.x-globe.x,globe.y-p.y)/globe.z;
  float reach=length(q);
  vec3 sky=mix(high,deepSky,smoothstep(0.,1.,p.y/size.y*1.25));
  float rim=max(.045,26./globe.z),above=max(0.,reach-1.)/rim;
  vec3 haze=mix(vec3(.30,.52,.96),vec3(.62,.80,1.),smoothstep(-.1,.4,beam.z));
  sky=mix(sky,haze,exp(-above*3.4)*.42);
  float lean=max(0.,dot(q/max(reach,.001),normalize(beam.xy+1e-5)));
  float gold=pow(lean,7.)*(1.-smoothstep(.05,.62,abs(beam.z)));
  vec3 amber=vec3(1.,.56,.27);
  sky=mix(sky,amber,gold*exp(-above*1.6)*.6);
  float edge=1./globe.z;
  if(reach>1.+edge){color=vec4(sky+(grain(gl_FragCoord.xy)-.5)/255.,1.);return;}
  float depth=sqrt(max(0.,1.-reach*reach)),c=cos(turn.y),s=sin(turn.y);
  vec3 at=vec3(depth*c+q.y*s,q.x,q.y*c-depth*s);
  float lat=asin(clamp(at.z,-1.,1.)),lon=atan(at.y,at.x)-turn.x;
  vec2 uv=vec2(fract(lon/(2.*PI)+.5),.5-lat/PI);
  vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=round(dx.x);dy.x-=round(dy.x);
  vec3 up=vec3(cos(lat)*cos(lon),cos(lat)*sin(lon),at.z);
  float shore=textureGrad(coast,uv,dx,dy).r,wide=clamp(length(dx)*8192.*.5,.06,.5),land=smoothstep(.5-wide,.5+wide,shore);
  float shallow=textureLod(coast,uv,4.6).r,rise=textureGrad(relief,uv,dx,dy).r-.806,lamp=textureGrad(lights,uv,dx,dy).r,glow=textureLod(lights,uv,2.6).r;
  float height=dot(up,sun);
  vec3 deep=mix(vec3(.024,.042,.078),vec3(.040,.082,.132),smoothstep(.04,.8,shallow)),rock=vec3(.082,.110,.152)+rise*vec3(.34,.40,.50);
  vec3 photo=pow(textureGrad(marble,uv,dx,dy).rgb,vec3(.80));
  float near=smoothstep(700.,2400.,globe.z);
  photo*=1.+rise*1.6*near*land;photo=mix(photo,photo*mix(vec3(.80,.92,1.06),vec3(1.05),land),near*.6);
  float bright=smoothstep(-.06,.45,height),dusk=smoothstep(-.10,.03,height)*(1.-smoothstep(.03,.36,height));
  vec3 warm=mix(vec3(1.),vec3(1.18,.92,.72),dusk*.8),noon=photo*(.26+.80*bright)*warm;
  vec3 half_=normalize(beam+vec3(0.,0.,1.));
  noon+=vec3(1.,.90,.72)*pow(max(0.,dot(vec3(q,depth),half_)),38.)*(1.-land)*smoothstep(0.,.25,height)*.20;
  float sunny=smoothstep(-.10,.14,height);
  vec3 midnight=mix(deep,rock,land)*1.05+(vec3(1.,.78,.46)*lamp*1.25+vec3(1.,.56,.22)*glow*.6);
  vec3 ground=mix(midnight,noon,sunny);
  if(cover>0.){
    vec2 e=q/1.005;float far=sqrt(max(0.,1.-dot(e,e)));vec3 o=vec3(far*c+e.y*s,e.x,e.y*c-far*s);
    o=vec3(o.x*cos(turn.x)+o.y*sin(turn.x),o.y*cos(turn.x)-o.x*sin(turn.x),o.z);
    float fade=cover*mix(1.,.62,smoothstep(1200.,3200.,globe.z)),veil=textureGrad(clouds,flat_(o),dx,dy).r,toward=textureGrad(clouds,flat_(normalize(o+sun*.011)),dx,dy).r;
    ground*=1.-.45*toward*fade*sunny*(1.-dusk*.5);
    vec3 white=vec3(.97,.985,1.)*(.30+.72*bright)*warm*(1.+(veil-toward)*.45),grey=vec3(.080,.100,.148);
    ground=mix(ground,mix(grey,white,sunny),veil*fade*mix(.55,.95,sunny));
  }
  ground=mix(mix(deepSky,vec3(.06,.10,.17),.7),ground,loaded);
  ground=mix(ground,mix(haze,amber,gold*.8),pow(1.-depth,3.2)*.40);
  color=vec4(mix(sky,ground,smoothstep(1.+edge,1.-edge,reach))+(grain(gl_FragCoord.xy)-.5)/255.,1.);
}`;

/**
 * Draws into two canvases: the Earth below, and the way with its names above.
 * Without WebGL 2 the lower one shows the outlines of the land instead.
 */
export class Globe {
  constructor(under, over, { still, changed }) {
    this.under = under; this.over = over; this.still = still; this.changed = changed ?? (() => {});
    this.cam = null; this.aim = null; this.mode = "way"; this.free = null; this.stars = []; this.land = []; this.scene = null; this.loaded = 0; this.cover = 0; this.cloudsAt = 0;
    try { this.gl = under.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" }); if (this.gl) this.prepare(); } catch { this.gl = null; }
    if (!this.gl) fetch("land.txt").then((r) => r.text()).then((t) => { this.land = t.trim().split("\n").map((l) => l.split(" ").map((p) => { const [lon, lat] = p.split(",").map(Number); return { lon, lat }; })); this.draw(); }).catch(() => {});
    fetch("stars.json").then((r) => r.json()).then((s) => { for (let i = 0; i < s.length; i += 3) this.stars.push([s[i], Math.cos(s[i + 1] * RAD), Math.sin(s[i + 1] * RAD), s[i + 2]]); this.draw(); }).catch(() => {});
    under.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.gone = true; });
    under.addEventListener("webglcontextrestored", () => { this.gone = false; this.loaded = 0; this.prepare(); if (this.sky) this.clouds(this.sky, this.cloudsAt); this.draw(); });
    this.hands();
  }
  prepare() {
    const g = this.gl, p = g.createProgram();
    for (const [kind, text] of [[g.VERTEX_SHADER, vertex], [g.FRAGMENT_SHADER, fragment]]) { const s = g.createShader(kind); g.shaderSource(s, text); g.compileShader(s); g.attachShader(p, s); }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p) || "shader");
    g.useProgram(p); g.bindVertexArray(g.createVertexArray());
    const slots = {}; this.at = (n) => (slots[n] ??= g.getUniformLocation(p, n));
    ["coast", "relief", "lights", "marble", "clouds"].forEach((n, i) => { g.uniform1i(this.at(n), i); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGB8, 1, 1, 0, g.RGB, g.UNSIGNED_BYTE, new Uint8Array(3)); });
    // The small pictures come first, and the sharp ones where there is room for them.
    const big = Math.max(screen.width, screen.height) * (devicePixelRatio || 1) > 2200 && !navigator.connection?.saveData && g.getParameter(g.MAX_TEXTURE_SIZE) >= 4096;
    const load = (end) => Promise.all(["coast", "relief", "lights", "marble"].map(async (n, i) => { if (end && n === "relief") return; const r = await fetch(`earth/${n}${end}.webp`); if (!r.ok) throw Error(n); this.picture(i, await createImageBitmap(await r.blob(), { colorSpaceConversion: "none" })); }));
    load("").then(() => { this.shown = performance.now(); this.draw(); if (big) return load("-big").then(() => this.draw()); }).catch(() => {});
  }
  picture(i, image) {
    const g = this.gl; g.activeTexture(g.TEXTURE0 + i); g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    if (image instanceof Uint8Array) g.texImage2D(g.TEXTURE_2D, 0, g.R8, 2048, 1024, 0, g.RED, g.UNSIGNED_BYTE, image); else { g.texImage2D(g.TEXTURE_2D, 0, g.RGB8, g.RGB, g.UNSIGNED_BYTE, image); image.close(); }
    g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    const x = g.getExtension("EXT_texture_filter_anisotropic"); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  /** Cover of the sky, 2048 by 1024, as clouds.js makes it. */
  clouds(cover, at) { if (!this.gl) return; this.sky = cover; this.cloudsAt = at; this.picture(4, cover); this.cloudy = performance.now(); this.draw(); }

  /** What to show: the ways with how much of each is flown, where the aircraft is, the time and the room for it. */
  show(scene) { const first = !this.scene; this.scene = scene; this.settle(); if (first && !this.still()) this.enter(); this.draw(); }
  look(mode) { this.mode = mode; this.free = null; this.settle(); this.draw(); }
  settle() {
    const s = this.scene; if (!s) return;
    if (this.free) { this.aim = this.free; return; }
    const f = s.frame, wide = Math.min(f.right - f.left, f.bottom - f.top);
    if (this.mode === "earth" || s.whole) this.aim = frameAll(s.here ?? centre(s.stops), f);
    else if (this.mode === "plane" && s.here) this.aim = followIt(s.here, 34, clamp(900, wide * 4.4, 2400), (f.left + f.right) / 2, (f.top + f.bottom) / 2 + 10);
    else this.aim = frameWay(s.stops, f);
  }
  /** One still picture of another size. `take` copies the two canvases before the page goes on. */
  shoot(size, frame, take) {
    const { cam, scene, free, mode } = this, still = this.still;
    this.size = size; this.scene = { ...scene, frame }; this.free = null; this.mode = "way"; this.still = () => true; this.settle(); this.frame(performance.now()); take(this.under, this.over);
    this.size = null; this.scene = scene; this.free = free; this.mode = mode; this.still = still; this.settle(); this.cam = cam; this.frame(performance.now());
  }
  enter() { const f = this.scene.frame; this.cam = { ...frameAll(this.scene.stops[0], f), lon: this.aim.lon + 70, r: Math.min(f.right - f.left, f.bottom - f.top) * 0.3 }; }
  draw() { if (this.waiting || !this.scene || this.hidden) return; this.waiting = requestAnimationFrame((t) => { this.waiting = 0; this.frame(t); }); }
  frame(t) {
    const s = this.scene, dt = Math.min(0.05, (t - (this.last || t)) / 1000 || 0.016); this.last = t;
    let moves = false;
    if (!this.cam || this.still()) this.cam = { ...this.aim };
    else {
      // A spring without a bounce. The size changes evenly to the eye, so its logarithm moves.
      const k = 1 - Math.exp(-dt * (this.held ? 30 : 3.6)), c = this.cam, a = this.aim, turn = wrap(a.lon - c.lon);
      c.lon += turn * k; c.lat += (a.lat - c.lat) * k; c.x += (a.x - c.x) * k; c.y += (a.y - c.y) * k; c.r *= Math.exp(Math.log(a.r / c.r) * k);
      moves = Math.abs(turn) * c.r * RAD > 0.3 || Math.abs(a.lat - c.lat) * c.r * RAD > 0.3 || Math.hypot(a.x - c.x, a.y - c.y) > 0.3 || Math.abs(a.r - c.r) > 0.3;
    }
    const fade = (since) => since ? (this.still() ? 1 : clamp(0, (t - since) / 900, 1)) : 0;
    this.loaded = fade(this.shown); this.cover = fade(this.cloudy) * 0.95; if ((this.shown && this.loaded < 1) || (this.cloudy && this.cover < 0.95)) moves = true;
    const W = this.size?.[0] ?? this.under.clientWidth, H = this.size?.[1] ?? this.under.clientHeight, k = this.size ? 2 : Math.min(2, devicePixelRatio || 1); if (!W || !H) return;
    for (const c of [this.under, this.over]) if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
    if (this.gl && !this.gone) this.ball(W, H, k); 
    this.lines(W, H, k, t);
    if (moves) { this.last = t; this.draw(); } else this.last = 0;
  }
  ball(W, H, k) {
    const g = this.gl, c = this.cam, u = this.at, s = this.scene, p = overhead(s.now), v = vec(p), l = (p.lon + c.lon) * RAD, f = p.lat * RAD, t = c.lat * RAD, x = Math.cos(l) * Math.cos(f), y = Math.sin(l) * Math.cos(f), z = Math.sin(f);
    g.viewport(0, 0, this.under.width, this.under.height);
    g.uniform2f(u("size"), W, H); g.uniform3f(u("globe"), c.x, c.y, c.r); g.uniform2f(u("turn"), c.lon * RAD, t); g.uniform3f(u("sun"), ...v); g.uniform3f(u("beam"), y, z * Math.cos(t) + x * Math.sin(t), x * Math.cos(t) - z * Math.sin(t));
    g.uniform1f(u("ratio"), k); g.uniform1f(u("loaded"), this.loaded); g.uniform1f(u("cover"), this.cover);
    g.uniform3f(u("high"), ...s.top.map((n) => n / 255)); g.uniform3f(u("deepSky"), ...s.low.map((n) => n / 255));
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  lines(W, H, k, t) {
    const g = this.over.getContext("2d"), c = this.cam, s = this.scene; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    if (!this.gl) {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, css(s.top)); sky.addColorStop(1, css(s.low)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = "#16304f"; g.beginPath(); g.arc(c.x, c.y, c.r, 0, 7); g.fill(); g.fillStyle = "#3d5a7c";
      for (const ring of this.land) { const p = ring.map((q) => project(c, q)); if (!p.some((q) => q.depth > 0)) continue; g.beginPath(); p.forEach((q, i) => { let { x, y } = q; if (q.depth < 0) { const d = Math.hypot(x - c.x, y - c.y) || 1; x = c.x + (x - c.x) / d * c.r; y = c.y + (y - c.y) / d * c.r; } g[i ? "lineTo" : "moveTo"](x, y); }); g.fill(); }
    }
    if (s.stars > 0) {
      const turned = sidereal(s.now), cc = Math.cos(c.lat * RAD), ss = Math.sin(c.lat * RAD), edge = c.r * 1.012 + 5; g.fillStyle = "#fff";
      for (const [ra, flat, high, m] of this.stars) {
        const a = (ra - turned + c.lon) * RAD, ahead = flat * Math.cos(a), depth = -(ahead * cc - high * ss); if (depth < -0.55) continue;
        const q = 1800 / (1 + depth), x = c.x + q * flat * Math.sin(a), y = c.y - q * (ahead * ss + high * cc);
        if (x < 0 || y < 0 || x > W || y > H || Math.hypot(x - c.x, y - c.y) < edge) continue;
        g.globalAlpha = s.stars * clamp(0.28, 1 - m * 0.16, 1); g.beginPath(); g.arc(x, y, Math.max(0.45, 1.75 - m * 0.3), 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    g.lineCap = "round"; g.lineJoin = "round";
    const line = (pts, colour, width, dash = []) => { g.setLineDash(dash); g.strokeStyle = colour; g.lineWidth = width; let open = false; g.beginPath(); for (const p of pts) { const q = project(c, p.at, p.lift), hidden = q.depth < 0 && Math.hypot(q.x - c.x, q.y - c.y) < c.r; if (hidden) open = false; else { g[open ? "lineTo" : "moveTo"](q.x, q.y); open = true; } } g.stroke(); g.setLineDash([]); };
    for (const w of s.ways) {
      // Where the aircraft was heard, the way bends through that place.
      const all = w.via ? [...chain([w.from, ...(w.track ?? []), w.via]).slice(0, -1), ...pathOf(w.via, w.to, 36)].map((p) => ({ at: p.at, lift: 0.002 })) : pathOf(w.from, w.to, 72), cut = w.via ? all.length - 37 : Math.round(w.done * 72);
      if (cut < all.length - 1) { line(all.slice(cut), "rgb(0 0 0/.35)", 5); line(all.slice(cut), "#ff9cc9", 2.6, [1, 8]); }
      if (cut > 0) { line(all.slice(0, cut + 1), "rgb(0 0 0/.4)", 8); line(all.slice(0, cut + 1), "#ff4f9e", 4.5); }
    }
    g.textAlign = "center"; g.lineJoin = "round";
    const taken = [];
    const name = (x, y, text, size, weight) => {
      g.font = `${weight} ${size}px Archivo, sans-serif`; const w = g.measureText(text).width / 2; if (x > 0 && x < W) x = clamp(w + 8, x, W - w - 8);
      for (const dy of [24, -16, 40, -32]) { const box = [x - w, y + dy - size, x + w, y + dy + 4]; if (taken.some((b) => b[0] < box[2] && box[0] < b[2] && b[1] < box[3] && box[1] < b[3])) continue; taken.push(box); g.lineWidth = 4; g.strokeStyle = "rgb(4 10 24/.75)"; g.strokeText(text, x, y + dy); g.fillStyle = "#fff"; g.fillText(text, x, y + dy); return true; }
      return false;
    };
    const plane = s.here && project(c, s.here, s.lift); if (plane && plane.depth > 0) taken.push([plane.x - 20, plane.y - 20, plane.x + 20, plane.y + 20]);
    for (const p of s.stops.filter((p, i, l) => l.findIndex((q) => q.code === p.code) === i)) { const q = project(c, p); if (q.depth < 0.02) continue; g.fillStyle = "rgb(4 10 24/.6)"; g.beginPath(); g.arc(q.x, q.y, 8, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(q.x, q.y, 5, 0, 7); g.fill(); name(q.x, q.y, p.city, 15, 750); }
    if (this.mode !== "earth") for (const p of s.passes) { const q = project(c, p); if (q.depth < 0.1 || q.x < 20 || q.x > W - 20) continue; g.fillStyle = "rgb(255 255 255/.8)"; g.beginPath(); g.arc(q.x, q.y, 2.5, 0, 7); g.fill(); name(q.x, q.y - 4, p.n, 12.5, 550); }
    if (plane && (plane.depth > 0 || Math.hypot(plane.x - c.x, plane.y - c.y) > c.r)) {
      const ahead = project(c, s.ahead, s.lift), turn = Math.atan2(ahead.y - plane.y, ahead.x - plane.x) + Math.PI / 4;
      g.fillStyle = "rgb(4 10 24/.35)"; g.beginPath(); g.arc(plane.x, plane.y + 3, 18, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(plane.x, plane.y, 17, 0, 7); g.fill();
      g.save(); g.translate(plane.x, plane.y); g.rotate(turn); g.translate(-10.5, -10.5); g.scale(0.875, 0.875); g.fillStyle = "#c4126b"; g.fill(PLANE); g.restore();
    }
  }
  /** One finger turns the Earth, two make it larger. In the page a finger that goes up or down still scrolls. */
  hands() {
    const e = this.over, on = new Map(); let spread = 0;
    const take = () => { this.free = { ...(this.aim ?? this.cam) }; this.aim = this.free; };
    e.addEventListener("pointerdown", (x) => { on.set(x.pointerId, [x.clientX, x.clientY]); if (on.size === 2) { const [a, b] = [...on.values()]; spread = Math.hypot(a[0] - b[0], a[1] - b[1]); } try { e.setPointerCapture(x.pointerId); } catch { /* it is gone already */ } });
    e.addEventListener("pointermove", (x) => {
      const was = on.get(x.pointerId); if (!was || !this.cam) return; on.set(x.pointerId, [x.clientX, x.clientY]); if (!this.free) take(); this.held = true;
      const c = this.free, by = 1 / (c.r * RAD);
      if (on.size === 1) { c.lon = c.lon + clamp(-6, (x.clientX - was[0]) * by, 6); c.lat = clamp(-85, c.lat - clamp(-6, (x.clientY - was[1]) * by, 6), 85); }
      else if (on.size === 2) { const [a, b] = [...on.values()], now = Math.hypot(a[0] - b[0], a[1] - b[1]); this.zoom(now / (spread || now)); spread = now; }
      this.draw(); this.changed();
    });
    e.addEventListener("wheel", (x) => { if (!x.ctrlKey) return; x.preventDefault(); this.zoom(Math.exp(-x.deltaY / 180)); }, { passive: false });
    e.addEventListener("dblclick", () => this.zoom(1.7));
    const end = (x) => { on.delete(x.pointerId); if (!on.size) this.held = false; }; for (const n of ["pointerup", "pointercancel"]) e.addEventListener(n, end);
  }
  zoom(by) { if (!this.free) { this.free = { ...this.aim }; this.aim = this.free; } const c = this.free, f = this.scene.frame, x = (f.left + f.right) / 2, y = (f.top + f.bottom) / 2, r = clamp(90, c.r * by, 3600), k = r / c.r; c.x = x + (c.x - x) * k; c.y = y + (c.y - y) * k; c.r = r; this.draw(); this.changed(); }
}
const PLANE = new Path2D("M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2");
