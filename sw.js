// Shows a message of the phone while the page is closed. The browser has opened
// it already. Each flight has one card, and its newest news takes the place of the last. Nothing else happens here: no page and no request goes through.
const name = /\/bell\/([0-9a-f]+)\/$/.exec(new URL(registration.scope).pathname)?.[1];
const link = () => new Promise((yes) => {
  const open = indexedDB.open("bells", 1); open.onupgradeneeded = () => open.result.createObjectStore("bells"); open.onerror = () => yes(null);
  open.onsuccess = () => { const db = open.result, r = db.transaction("bells").objectStore("bells").get(name); r.onsuccess = () => { db.close(); yes(r.result?.url ?? null); }; r.onerror = () => { db.close(); yes(null); }; };
});
addEventListener("install", () => skipWaiting());
addEventListener("push", (e) => {
  let x = {}; try { x = e.data.json(); } catch { /* It says only that there is news. */ }
  const words = (s, most) => String(s ?? "").slice(0, most);
  e.waitUntil(registration.showNotification(words(x.t, 80) || "News of the flight", { body: words(x.b, 240), tag: words(x.k || x.m, 40) || "news", renotify: true, icon: "icon-192.png", badge: "badge.png", timestamp: Number.isFinite(x.at) ? x.at : Date.now(), vibrate: [200, 90, 200] }));
});
addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const url = await link(); if (!url) return;
    for (const c of await clients.matchAll({ type: "window", includeUncontrolled: true })) if (c.url === url) return c.focus();
    return clients.openWindow(url);
  })());
});
