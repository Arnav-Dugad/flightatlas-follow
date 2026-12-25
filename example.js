// An invented journey, to look at the page without a link. Nobody flies it.
const H = 3600000;
export function example(now, state) {
  const legs = [
    { number: "ZZ 101", line: "An invented airline", far: 1926, plane: "Boeing 777-300ER", from: { code: "BOM", city: "Mumbai", name: "Chhatrapati Shivaji Maharaj International Airport", country: "India", lat: 19.09, lon: 72.87, clock: 330 }, to: { code: "DXB", city: "Dubai", name: "Dubai International Airport", country: "United Arab Emirates", lat: 25.25, lon: 55.36, clock: 240 }, long: 3.2 * H, over: [], terminal: "2", gate: "71A", below: [[0.02, "Arabian Sea", "Sea", "Sea"], [0.45, "Gulf of Oman", "Gulf", "Sea"], [0.8, "Muscat", "Oman, 1.6 million people", "Town"], [0.88, "Al Hajar Mountains", "Mountains", "Mountains"]] },
    { number: "ZZ 7", line: "An invented airline", far: 5478, plane: "Airbus A380-800", from: { code: "DXB", city: "Dubai", name: "Dubai International Airport", country: "United Arab Emirates", lat: 25.25, lon: 55.36, clock: 240 }, to: { code: "LHR", city: "London", name: "London Heathrow Airport", country: "United Kingdom", lat: 51.47, lon: -0.45, clock: 0, about: "London is the capital and largest city of England and the United Kingdom. It stands on the River Thames, about 80 km upstream from the North Sea." }, long: 7.6 * H, over: [{ n: "Shiraz", t: 0.13, lat: 29.54, lon: 52.59 }, { n: "Tabriz", t: 0.33, lat: 38.13, lon: 46.23 }, { n: "Bucharest", t: 0.66, lat: 44.57, lon: 26.08 }, { n: "Vienna", t: 0.8, lat: 48.11, lon: 16.57 }, { n: "Cologne", t: 0.93, lat: 50.87, lon: 7.14 }], terminal: "3", gate: "", below: [[0.03, "Persian Gulf", "Gulf", "Sea"], [0.13, "Shiraz", "Iran, 1.6 million people", "Town"], [0.17, "Zagros Mountains", "Mountains", "Mountains"], [0.33, "Tabriz", "Iran, 1.6 million people", "Town"], [0.36, "Lake Urmia", "Lake", "Lake"], [0.4, "Mount Ararat", "Peak, 5,137 m", "Peak"], [0.53, "Black Sea", "Sea", "Sea"], [0.64, "Danube", "River", "River"], [0.66, "Bucharest", "Romania, 1.7 million people", "Town"], [0.71, "Carpathian Mountains", "Mountains", "Mountains"], [0.8, "Vienna", "Austria, 2 million people", "Town"], [0.93, "Cologne", "Germany, 1.1 million people", "Town"], [0.97, "North Sea", "Sea", "Sea"]] },
  ];
  // How long ago the first one left.
  const ago = { ahead: -20 * H, first: 1.4 * H, stop: 4 * H, air: 3.2 * H + 3 * H + 4.6 * H, due: 3.2 * H + 3 * H + 8.4 * H, landed: 14.4 * H, down: 14.4 * H }[state] ?? 10.8 * H;
  const start = Math.round((now - ago) / 300000) * 300000;
  legs[0].leave = start; legs[0].land = start + legs[0].long; legs[1].leave = legs[0].land + 3 * H; legs[1].land = legs[1].leave + legs[1].long;
  if (ago > 0) legs[0].off = start + 11 * 60000;
  if (ago > legs[0].long) legs[0].on = legs[0].land - 4 * 60000;
  if (ago > 6.2 * H) legs[1].off = legs[1].leave + 14 * 60000;
  if (state === "down") legs[1].down = legs[1].land - 6 * 60000;
  if (state === "landed") legs[1].on = legs[1].land - 12 * 60000;
  if (state === "air" || !state) legs[1].seen = { lat: 45.6, lon: 24.2, at: now - 4 * 60000, high: 11280, speed: 902 }, legs[1].track = [[43.1, 40.2], [39.9, 41.4], [36.2, 42.7], [31.8, 44], [27.9, 45], [24.2, 45.6]];
  const words = ago > 0 ? [{ at: start - 50 * 60000, text: "Through security, looking for coffee" }] : [];
  if (ago > 6 * H) words.unshift({ at: legs[1].leave - 15 * 60000, text: "On board, window seat!" });
  if (state === "landed") words.unshift({ at: legs[1].on + 2 * 60000, text: "Landed! Waiting for the bags" });
  return { v: 1, at: now - 9 * 60000, ends: legs[1].land + 12 * H, who: "Sam", legs, words, stamp: 1, loved: ["a"] };
}
export const waves = (now) => [{ id: "a", at: now - 40 * 60000, who: "Mum", text: "Have a good flight" }, { id: "b", at: now - 25 * 60000, who: "Grandpa", text: "Bring some tea, please" }, { id: "c", at: now - 12 * 60000, who: "Dad", text: "I will pick you up", pick: { state: "will" } }];
export const loves = (trip) => trip.words.map((w, i) => [w.at, 3 - i]);
/** A flight that somebody of the family looks up. */
export const finds = (now) => ({ finds: { UAE501: { at: now, by: "adsb.fi", seen: { name: "UAE501", registration: "A6-EXA", type: "B77W", at: now - 30000, lon: 63.4, lat: 22.6, high: 11280, speed: 868, climb: 0, way: 292, ground: false }, from: { code: "BOM", city: "Mumbai", lat: 19.09, lon: 72.87 }, to: { code: "DXB", city: "Dubai", lat: 25.25, lon: 55.36 }, track: [[72.4, 19.3], [70.1, 20.2], [67.4, 21.3], [65.2, 22], [63.4, 22.6]] } } });
