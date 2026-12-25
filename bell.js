// Messages for a page that is closed. The browser gives this device an address
// of its own at Google, Mozilla, Apple or Microsoft, and the page hands it to
// the phone, encrypted like every word. The phone writes there by itself, and
// only this device can open what it says. sw.js shows it.
import { bytes } from "./link.js?6";

export const possible = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && Notification.permission !== "denied";
/** Safari there allows messages only to pages on the home screen. */
export const apple = () => (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) && !navigator.standalone;
const raw = (s) => bytes(s.replace(/-/g, "+").replace(/_/g, "/")), same = (a, b) => a && new Uint8Array(a).join() === b.join();

// The address of the page lies on this device, so that a tap on a message can open it.
const store = (mode, act) => new Promise((yes, no) => {
  const open = indexedDB.open("bells", 1); open.onupgradeneeded = () => open.result.createObjectStore("bells"); open.onerror = () => no(open.error);
  open.onsuccess = () => { const db = open.result, t = db.transaction("bells", mode), r = act(t.objectStore("bells")); t.oncomplete = () => { db.close(); yes(r?.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; };
});
// Each link has a place of its own, and with it an address of its own.
const nameOf = (r) => /\/bell\/([0-9a-f]+)\/$/.exec(new URL(r.scope).pathname)?.[1];
const mine = async (name) => (await navigator.serviceWorker.getRegistrations()).find((r) => nameOf(r) === name);
const ready = (r) => new Promise((yes) => { const w = r.active ?? r.waiting ?? r.installing; if (w.state === "activated") yes(); else { w.addEventListener("statechange", () => { if (w.state === "activated") yes(); }); setTimeout(yes, 8000); } });

export async function isOn(name) { try { return possible() && Notification.permission === "granted" && !!(await (await mine(name))?.pushManager.getSubscription()); } catch { return false; } }
/** `ship` sends the address to the phone. False when the person or the browser said no. */
export async function turnOn(name, key, ends, ship) {
  if (await Notification.requestPermission() !== "granted") return false;
  const r = await navigator.serviceWorker.register("sw.js", { scope: `./bell/${name}/` }), own = raw(key); await ready(r);
  let s = await r.pushManager.getSubscription(); if (s && !same(s.options.applicationServerKey, own)) { await s.unsubscribe(); s = null; }
  s ??= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: own });
  await store("readwrite", (x) => x.put({ url: location.href, ends }, name));
  const { endpoint, keys } = s.toJSON();
  try { await ship({ ear: { u: endpoint, k: keys.p256dh, a: keys.auth } }); } catch (e) { await turnOff(name); throw e; }
  return true;
}
/** The phone learns it by itself: the address is dead from now on. */
export async function turnOff(name) {
  try { const r = await mine(name); await (await r?.pushManager.getSubscription())?.unsubscribe(); await r?.unregister(); await store("readwrite", (x) => x.delete(name)); } catch { /* It was not on. */ }
}
/** Takes away what belongs to links that are over. */
export async function sweep(now) {
  if (!possible()) return;
  try { for (const r of await navigator.serviceWorker.getRegistrations()) { const name = nameOf(r); if (name && !((await store("readonly", (x) => x.get(name)))?.ends > now)) await turnOff(name); } } catch { /* another day */ }
}
