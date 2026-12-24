// Opens a link and listens. The key stands behind the # and never leaves this
// device. The flight lies encrypted on free public relays, the same ones that
// the app uses. Follow.kt of the app writes what is read here.
export const relays = ["wss://nos.lol", "wss://relay.primal.net", "wss://nostr.mom", "wss://offchain.pub", "wss://nostr.bitcoiner.social", "wss://relay.snort.social"];
export const text = new TextEncoder();
const words = new TextDecoder(), KIND = 30078, MINUTE = 60000;
/** Places for pictures: the first holds logos and flags, and each of the others a town. */
const PICTURES = 8, PHOTOS = 6;

// ----- the lock
export const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
export const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
export const base64 = (b) => { let s = ""; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(s); };
const hmac = async (key, data) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), data));
const named = (name) => new Uint8Array([...text.encode(name), 1]);
export async function keysOf(secret) {
  const root = await hmac(text.encode("FlightAtlas share 1"), secret), name = await hmac(root, named("name"));
  const slot = async (bits, part, kind = "follow") => hex(await hmac(name, text.encode(`${kind}/${bits}/${part}`))).slice(0, 32), row = (n, bits) => Promise.all(Array.from({ length: n }, (_, i) => slot(bits, i)));
  return {
    slot, trip: await slot(0, 0), pictures: [...await row(PICTURES, 1), ...await row(PHOTOS, 3)], waves: await slot(2, 0), home: await slot(4, 0), answers: [await slot(5, 0), await slot(6, 0)],
    lock: await crypto.subtle.importKey("raw", await hmac(root, named("lock")), "AES-GCM", false, ["encrypt", "decrypt"]),
  };
}
const through = async (data, stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
const label = (slot) => text.encode("FlightAtlas share 1 " + slot);
/** Only who has the key can write what opens here, so nothing else is believed. */
export async function unseal(keys, slot, content) {
  const all = bytes(content);
  if (all[0] !== 1) return null;
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(1, 13), additionalData: label(slot) }, keys.lock, all.slice(13)));
  const size = new DataView(plain.buffer).getUint32(0);
  return JSON.parse(words.decode(await through(plain.slice(4, 4 + size), new DecompressionStream("deflate-raw"))));
}
export async function seal(keys, slot, value) {
  const small = await through(text.encode(JSON.stringify(value)), new CompressionStream("deflate-raw"));
  const plain = new Uint8Array(Math.ceil((small.length + 4) / 2048) * 2048); new DataView(plain.buffer).setUint32(0, small.length); plain.set(small, 4);
  const nonce = crypto.getRandomValues(new Uint8Array(12)), shut = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, additionalData: label(slot) }, keys.lock, plain));
  return base64(new Uint8Array([1, ...nonce, ...shut]));
}

// ----- the relays
/**
 * Tells of the trip, of pictures, of words and of what a PC at home hears, each
 * as soon as one relay has it. `answered` is called with how many have said all
 * they know. It gives back `send` for a word and `get` for other places.
 */
export function listen(keys, { trip, picture, wave, home, answer, answered }) {
  const lines = new Set(), newest = new Map(), all = [keys.trip, keys.home, ...keys.answers, ...keys.pictures], asks = new Map(); let told = 0, count = 0;
  const heard = async (e) => {
    const slot = e?.tags?.find((t) => t[0] === "d")?.[1], seen = slot === keys.waves ? e.id : slot;
    if ((!all.includes(slot) && slot !== keys.waves) || typeof e.content !== "string" || (newest.get(seen) ?? 0) >= e.created_at) return;
    try {
      const x = await unseal(keys, slot, e.content);
      // A message can arrive from two relays while the first is being opened.
      if (x?.v !== 1 || (newest.get(seen) ?? 0) >= e.created_at) return;
      newest.set(seen, e.created_at);
      if (slot === keys.trip) trip(x, e.created_at); else if (slot === keys.waves) wave({ ...x, id: e.id }); else if (slot === keys.home) home(x); else if (keys.answers.includes(slot)) answer(x, keys.answers.indexOf(slot)); else picture(x, slot);
    } catch { /* Somebody else has put something in this place. */ }
  };
  const open = (url, failures = 0) => {
    const line = new WebSocket(url); let done = false, quiet; const end = () => { if (!done) { done = true; answered(++told); } };
    // Phones let a line die without a word, so an unanswered question closes it.
    const pulse = setInterval(() => { if (line.readyState !== 1 || document.hidden) return; clearTimeout(quiet); quiet = setTimeout(() => line.close(), 15000); line.send(JSON.stringify(["REQ", "p", { kinds: [KIND], "#d": [keys.trip], limit: 1 }])); }, 90000);
    line.onopen = () => { lines.add(line); line.send(JSON.stringify(["REQ", "f", { kinds: [KIND], "#d": all, limit: 40 }, { kinds: [KIND], "#d": [keys.waves], limit: 120 }])); for (const a of asks.values()) a.ask(line); };
    line.onmessage = (m) => {
      if (typeof m.data !== "string" || m.data.length > 300000) return; clearTimeout(quiet);
      let said; try { said = JSON.parse(m.data); } catch { return; }
      const a = asks.get(said[1]);
      if (said[0] === "EVENT") a ? a.take(said[2]) : heard(said[2]);
      else if (said[0] === "OK") line.got?.(said[1], said[2] === true);
      else if (said[0] === "EOSE") { if (a) a.end(line); else if (said[1] === "p") line.send(JSON.stringify(["CLOSE", "p"])); else { failures = 0; end(); } }
      else if (said[0] === "CLOSED") { if (a) a.end(line); else if (said[1] === "f") { end(); line.close(); } }
    };
    line.onclose = () => { clearInterval(pulse); clearTimeout(quiet); lines.delete(line); for (const a of asks.values()) a.end(line); end(); line.again = setTimeout(() => open(url, failures + 1), Math.min(20 * MINUTE, 4000 * 2 ** Math.min(failures, 8)) * (0.8 + Math.random() * 0.4)); waiting.set(url, { at: line.again, go: () => open(url) }); };
  };
  const waiting = new Map(), wake = () => { for (const [url, w] of waiting) { if ([...lines].some((l) => l.url.startsWith(url))) continue; clearTimeout(w.at); waiting.delete(url); w.go(); } };
  addEventListener("online", wake); document.addEventListener("visibilitychange", () => { if (!document.hidden && !lines.size) wake(); });
  for (const url of relays) open(url);
  /** What lies in some places under another key. Comes back when all is there, or when every relay has said what it has. */
  const get = (other, slots) => new Promise((done) => {
    const id = `g${++count}`, found = new Map(), open = new Map(), ends = new Set();
    const finish = () => { if (!asks.delete(id)) return; clearTimeout(late); for (const l of lines) l.send(JSON.stringify(["CLOSE", id])); done(found); }, late = setTimeout(finish, 25000);
    asks.set(id, {
      ask: (l) => l.send(JSON.stringify(["REQ", id, { kinds: [KIND], "#d": slots, limit: slots.length * 2 }])),
      take: async (e) => { const slot = e?.tags?.find((t) => t[0] === "d")?.[1]; if (!slots.includes(slot) || (open.get(slot) ?? 0) >= e.created_at) return; try { const x = await unseal(other, slot, e.content); if ((open.get(slot) ?? 0) >= e.created_at) return; open.set(slot, e.created_at); found.set(slot, x); if (found.size === slots.length) finish(); } catch { /* It is not from the owner. */ } },
      end: (l) => { ends.add(l.url); if ([...lines].every((x) => ends.has(x.url)) && ends.size > 1) setTimeout(finish, 400); },
    });
    for (const l of lines) asks.get(id).ask(l);
  });
  /** A word from the family to the one who flies. It is signed by a name made for this one message. */
  const send = async (value, ends) => {
    const { schnorr } = await import("./schnorr.js"), secret = crypto.getRandomValues(new Uint8Array(32)), pubkey = hex(schnorr.getPublicKey(secret));
    const at = Math.floor(Date.now() / 1000), tags = [["d", keys.waves], ["expiration", String(Math.floor(ends / 1000))]], content = await seal(keys, keys.waves, value);
    const id = new Uint8Array(await crypto.subtle.digest("SHA-256", text.encode(JSON.stringify([0, pubkey, at, KIND, tags, content]))));
    const e = { id: hex(id), pubkey, created_at: at, kind: KIND, tags, content, sig: hex(schnorr.sign(id, secret)) };
    const takes = [...lines].map((l) => new Promise((yes, no) => { l.got = (i, ok) => { if (i === e.id) (ok ? yes : no)(); }; l.send(JSON.stringify(["EVENT", e])); setTimeout(no, 9000); }));
    await Promise.any(takes); return e.id;
  };
  return { send, get };
}
