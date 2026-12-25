// Tickets open only on devices that the owner allows. There is no password: this
// device makes a pair of keys, sends the public half, and keeps the other one in
// a way that no script can read out, not even this one. The phone of the owner
// answers with the key of the tickets, locked for this device alone. Follow.kt
// of the app has the other side.
import { base64, bytes, hex, keysOf, text } from "./link.js?9";

const hash = async (...parts) => new Uint8Array(await crypto.subtle.digest("SHA-256", await new Blob(parts).arrayBuffer()));
const WORD = text.encode("FlightAtlas door");

// ----- where the browser keeps the pair, for this link only
const store = (mode, act) => new Promise((yes, no) => {
  const open = indexedDB.open("doors", 1); open.onupgradeneeded = () => open.result.createObjectStore("doors"); open.onerror = () => no(open.error);
  open.onsuccess = () => { const db = open.result, t = db.transaction("doors", mode), r = act(t.objectStore("doors")); t.oncomplete = () => { db.close(); yes(r?.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; };
});
export async function mineOf(place) { try { const d = await store("readonly", (s) => s.get(place)); return d ? await named(d) : null; } catch { return null; } }
/** Throws away the pairs of links that are over. */
export async function tidy(now) { try { await store("readwrite", (s) => { const r = s.openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return; if (!(c.value.ends > now)) c.delete(); c.continue(); }; return r; }); } catch { /* This browser keeps nothing. */ } }
export async function forgetMine(place) { try { await store("readwrite", (s) => s.delete(place)); } catch { /* nothing there */ } }
async function named(d) {
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", d.pair.publicKey));
  return { ...d, ask: base64(raw), name: hex((await hash(raw)).slice(0, 8)), code: String(new DataView((await hash(WORD, raw)).buffer).getUint32(0) % 1000000).padStart(6, "0").replace(/(\d{3})/, "$1 ") };
}
export async function make(place, who, ends) {
  const d = { pair: await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]), who, ends, at: Date.now() };
  try { await store("readwrite", (s) => s.put(d, place)); } catch { /* A private window keeps it until it is closed. */ }
  return named(d);
}

/** The key of the tickets, or an error when the lock is for another device. */
export async function enter(mine, door) {
  const other = await crypto.subtle.importKey("raw", bytes(door.key), { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = await crypto.subtle.deriveBits({ name: "ECDH", public: other }, mine.pair.privateKey, 256), key = await crypto.subtle.importKey("raw", await hash(WORD, shared), "AES-GCM", false, ["decrypt"]), box = bytes(door.box);
  return keysOf(new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: box.slice(0, 12) }, key, box.slice(12))));
}
export async function listOf(get, keys) { const slot = await keys.slot(0, 0, "tickets"), x = (await get(keys, [slot])).get(slot); return Array.isArray(x?.tickets) ? x.tickets : null; }
const kinds = ["image/webp", "image/png", "image/jpeg"];
/** One page of a ticket, put together from its parts. */
export async function leafOf(get, keys, leaf) {
  if (!kinds.includes(leaf.type) || !(leaf.parts > 0 && leaf.parts <= 40)) return null;
  const slots = await Promise.all(Array.from({ length: leaf.parts }, (_, i) => keys.slot(1, leaf.from + i, "tickets"))), all = new Map();
  for (let round = 0; round < 3 && all.size < slots.length; round++) for (let i = 0; i < slots.length; i += 4) { const miss = slots.slice(i, i + 4).filter((s) => !all.has(s)); if (miss.length) for (const [s, x] of await get(keys, miss)) all.set(s, x); }
  return all.size === slots.length ? URL.createObjectURL(new Blob(slots.map((s) => bytes(all.get(s))), { type: leaf.type })) : null;
}
