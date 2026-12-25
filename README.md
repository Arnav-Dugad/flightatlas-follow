# Follow a flight

The page that opens a follow link of FlightAtlas, a private flight log.

It is empty until a link opens it. The key stands behind the `#` of the link, and browsers never send that part to a server. The journey itself lies encrypted on free public Nostr relays, and a new link can end the old one at any time.

- **Tickets and boarding passes** are never in the link. The reader asks for them, both sides compare six figures, and the owner says yes on the phone. Then they are encrypted once more, for that one device only.
- **Nothing is counted.** No analytics, no cookies, no account. The page asks for weather at the airports (Open-Meteo) and for one picture of the clouds (NOAA), and tells both nothing else. Whoever tracks another flight tells its number to adsbdb.com, and whoever taps on "Work out my way" tells their place to routing.openstreetmap.de. The browser remembers the way to the airport until the link ends.
- **Messages while the page is closed.** Whoever taps on "Tell me when it lands" gets one when the flight is late, gets its gate, is in the air and is on the ground. Each flight has one card, and newer news takes its place. The browser hands out an address at the push service of its maker (Google, Mozilla, Apple or Microsoft), the page gives it to the phone, encrypted, and the phone writes there by itself. The text is encrypted for that one browser (RFC 8291), so the service sees only that something was sent. On an iPhone the page has to be on the home screen first. The page keeps its link on the device, so that a tap on the message can open it, and forgets it when the link ends.
- **Times, gates and belts of today** come from Flightradar24. The phone or the PC of the one who flies asks, and passes them on inside the link.
- **Any flight.** No service that hears aircraft lets a web page ask it. The page asks FlightAtlas on the phone or the PC of the one who flies, encrypted like everything else, and that one looks.
- **No code from elsewhere.** Every file of the page lies here, and its security policy allows no other script.

To see it without a link, add `#example`, `#example-ahead`, `#example-due`, `#example-landed`, `#example-late`, `#example-off` or `#example-down`.

Font: Archivo (SIL Open Font License). Icons: Lucide (ISC). Signatures: noble-curves (MIT). Coastlines and relief: Natural Earth, public domain. Pictures of the Earth by day and night: NASA. Stars: Yale Bright Star Catalogue. Weather: Open-Meteo (CC BY 4.0). Times and positions: Flightradar24. Aircraft are also heard by the volunteers of adsb.fi, adsb.lol (ODbL) and the OpenSky Network.

Flightradar24 and its logo are trademarks of Flightradar24 AB. They have nothing to do with this page.
