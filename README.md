# Follow a flight

The page that opens a follow link of FlightAtlas, a private flight log.

It is empty until a link opens it. The key stands behind the `#` of the link, and browsers never send that part to a server. The journey itself lies encrypted on free public Nostr relays, and a new link can end the old one at any time.

- **Tickets and boarding passes** are never in the link. The reader asks for them, both sides compare six figures, and the owner says yes on the phone. Then they are encrypted once more, for that one device only.
- **Nothing is counted.** No analytics, no cookies, no account. The page asks for weather at the airports (Open-Meteo) and for one picture of the clouds (NOAA), and tells both nothing else.
- **No code from elsewhere.** Every file of the page lies here, and its security policy allows no other script.

To see it without a link, add `#example`.

Font: Archivo (SIL Open Font License). Icons: Lucide (ISC). Signatures: noble-curves (MIT). Coastlines and relief: Natural Earth, public domain. Pictures of the Earth by day and night: NASA. Stars: Yale Bright Star Catalogue. Weather: Open-Meteo (CC BY 4.0). Aircraft are heard by the volunteers of adsb.fi, adsb.lol (ODbL) and the OpenSky Network.

Flightradar24 and its logo are trademarks of Flightradar24 AB. The logo marks a link to their website. They have nothing to do with this page.
