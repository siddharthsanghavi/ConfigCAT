/* Switchgear of other makers, drawn to scale. Sizes, contacts and order
 * numbers: the maker's product pages (Siemens SiePortal, 2026-12-18); the
 * layout is measured on the front-view drawings there.
 *
 * Saved projects point at connection points by index: never reorder the
 * slots, add new ones at the end. */
import { sketch } from "./kit.js";

const BLUE = "#4D6277", EDGE = "#2C3A47", BLACK = "#202427", TEAL = "#12857E", HOLE = "#171B1F";
const sirius = (K, x, y) => K.text(x, y, "SIRIUS", 3.2, { mid: false, fill: "#C4CDD5" });

/* SIRIUS 3RT2, size S00: 45 × 58 mm */
function contactorS00() {
  const K = sketch(45, 57.8);
  K.rect(0, 0, 45, 57.8, BLACK, { rx: 0.8 });
  K.rect(0, 1.7, 45, 54.5, BLUE, { stroke: EDGE, strokeWidth: 0.25 });
  K.line(0, 6, 45, 6);
  K.plate(14.6, 1.9, 15.9, 3.8, "SIEMENS", TEAL);
  sirius(K, 31.2, 5);
  // the three slots over the contact carrier, and the grips for add-on blocks
  K.rect(9.3, 18.6, 4.1, 14.2, HOLE, { rx: 0.5 });
  K.rect(14.3, 17.8, 7.7, 15, HOLE, { rx: 0.5 });
  K.path("M23.1 19.1a.5 .5 0 0 1 .5 -.5h3.2a.5 .5 0 0 1 .5 .5v20.2a.8 .8 0 0 1 -1.7 0v-6.5h-2a.5 .5 0 0 1 -.5 -.5z", HOLE);
  K.path("M37.3 16.2h4.9v1.9h-.6v3.1h-3.6v-3.1h-.7z", HOLE);
  K.rect(38, 22.7, 4.9, 2.7, HOLE); K.rect(38, 32.2, 4.9, 2.6, HOLE); K.rect(38, 36.6, 3.6, 4.9, HOLE);
  K.rect(2.5, 33.4, 20.2, 7.5, BLUE, { stroke: "#1E2830", strokeWidth: 0.3 });
  K.rect(22.7, 34.5, 1.5, 6.4, "#3F5163");
  const X = [5.3, 13.85, 22.5, 31.2, 39.7], top = ["1/L1", "3/L2", "5/L3", "13NO", "A1+"], bot = ["2/T1", "4/T2", "6/T3", "14NO", "A2−"];
  X.forEach((x, i) => {
    K.screw(x, 11.2); K.screw(x, 46.9);
    K.text(Math.min(x + 3.9, 42.6), 7.9, top[i], 1.7); K.text(Math.min(x + 3.9, 42.6), 52.6, bot[i], 1.7);
    if (i < 4) K.text(x - 3.2, 43.1, `${i + 2}.`, 1.5);
  });
  K.text(2.7, 55.6, "3RT20", 2.6, { mid: false });
  K.point(0, X[4], 11.2, "A1", null, "A1+ — coil + (24 V DC)");
  K.point(1, X[4], 46.9, "A2", "gnd", "A2− — coil − (0 V)");
  [1, 2, 3].forEach((n, i) => {
    K.point(2 + i, X[i], 11.2, `L${n}`, "ac", `${2 * n - 1}/L${n} — main contact, supply side`);
    K.point(5 + i, X[i], 46.9, `T${n}`, "ac", `${2 * n}/T${n} — main contact, motor side`);
  });
  K.point(8, X[3], 11.2, "13", null, "13 — auxiliary contact (NO), closes with the coil");
  K.point(9, X[3], 46.9, "14", null, "14 — auxiliary contact (NO)");
  return K.done({ move: { t: "carrier", x: 15.1, y: 24.6, w: 6.1, h: 5.2, to: 2 }, field: [12.6, 38.6, 3.4] });
}

/* SIRIUS 3RV2, size S00: 45 × 97 mm */
function breakerS00() {
  const K = sketch(45, 97);
  for (const [x, w] of [[0, 1.9], [14.2, 2], [28.6, 2], [43.1, 1.9]]) { K.rect(x, 0, w, 4.2, BLACK); K.rect(x, 92.8, w, 4.2, BLACK); }
  K.rect(0, 3.9, 45, 89, "#43566A", { stroke: EDGE, strokeWidth: 0.25 });
  K.rect(0, 3.9, 45, 10.3, BLUE); K.rect(0, 14.2, 45, 2.4, "#2F3D4A");
  K.rect(0, 18.5, 45, 7, BLUE, { rx: 0.6, stroke: EDGE, strokeWidth: 0.25 });
  K.rect(0, 26, 45, 44.7, BLUE, { stroke: EDGE, strokeWidth: 0.25 });
  K.rect(0, 71, 45, 21.9, BLUE, { stroke: EDGE, strokeWidth: 0.25 });
  K.plate(14.6, 26.4, 15.7, 3.9, "SIEMENS", TEAL);
  sirius(K, 31.4, 29.6);
  K.rect(1.4, 31.2, 3.1, 1.2, HOLE); K.rect(12.6, 31.2, 3.1, 1.2, HOLE);
  K.dial(8.5, 36.4, 3.8);
  K.rect(5.1, 43.4, 4.7, 1.7, HOLE); K.rect(7.9, 53.9, 7.1, 3.1, HOLE);
  K.text(4.4, 56.2, "TEST", 1.7);
  K.path("M15.9 43.6A13 13 0 0 1 22.8 35.9", "none", { stroke: "#E6EAED", strokeWidth: 0.35 });
  K.text(17.6, 38.2, "TRIPPED", 1.8, { rot: -48 });
  K.line(37.9, 37, 37.9, 40.6, "#E6EAED", 0.5); K.text(41, 39.6, "ON", 2.1);
  K.circle(17.8, 54.5, 1.6, "none", { stroke: "#E6EAED", strokeWidth: 0.45 }); K.text(22.4, 58.2, "OFF", 2.1);
  K.circle(30.3, 48.4, 8, "#1B1F22", { stroke: "#0E1113", strokeWidth: 0.3 });
  K.rect(12.4, 62.6, 20.3, 6.6, BLUE, { stroke: "#1E2830", strokeWidth: 0.3 });
  K.text(39.4, 69.4, "3RV2", 2.1);
  [8.1, 22.4, 37].forEach((x, i) => {
    const n = i + 1;
    K.screw(x, 10.6, 3.3); K.screw(x, 86, 3.6);
    K.text(x, 6.6, `${2 * n - 1}/L${n}`, 2); K.text(x, 91.9, `${2 * n}/T${n}`, 2);
    K.point(2 * i, x, 10.6, `L${n}`, "ac", `${2 * n - 1}/L${n} — supply in`);
    K.point(2 * i + 1, x, 86, `T${n}`, "ac", `${2 * n}/T${n} — protected, to the contactor or motor`);
  });
  return K.done({ move: { t: "rotary", x: 30.3, y: 48.4 } });
}

/* SIRIUS 3RU2, size S00: 45 × 76 mm with the pins that go into the contactor */
function overloadS00() {
  const K = sketch(45, 76);
  K.rect(12.5, 10.6, 2.3, 4, BLACK); K.rect(29.5, 10.6, 2.4, 4, BLACK);
  const pins = [7.65, 16.2, 24.9, 33.5, 42];
  pins.forEach((x) => { K.rect(x - 0.7, 0, 1.4, 10, "#C98A6B", { stroke: "#8A5A42", strokeWidth: 0.2 }); K.rect(x - 1.4, 9.7, 2.8, 4.8, BLACK); });
  K.rect(9.9, 74.5, 25.2, 1.5, BLACK);
  K.rect(0, 14.3, 45, 46.2, BLUE, { rx: 0.5, stroke: EDGE, strokeWidth: 0.25 });
  K.rect(0.3, 60.5, 44.4, 14.5, "#465A6E", { rx: 0.5, stroke: EDGE, strokeWidth: 0.25 });
  K.line(0, 18.9, 45, 18.9);
  K.plate(14.7, 14.5, 15.6, 3.9, "SIEMENS", TEAL);
  sirius(K, 31.2, 17.7);
  K.rect(26.2, 18.9, 3.6, 2.5, "none", { stroke: "#1E2830", strokeWidth: 0.3 });
  K.rect(2.5, 22.3, 20.2, 7.4, BLUE, { stroke: "#1E2830", strokeWidth: 0.3 }); K.rect(22.7, 23.4, 1.5, 6.3, "#3F5163");
  K.text(38, 25.7, "TEST", 1.8);
  K.rect(35.5, 26.4, 4.9, 3, HOLE, { rx: 0.4 });
  K.rect(29.7, 30.8, 3.1, 1.1, HOLE); K.rect(40.8, 30.8, 3.2, 1.1, HOLE);
  K.circle(4, 37.9, 3.2, "#8E1219"); K.circle(4, 37.6, 2.8, "#E0232C");
  K.circle(15.4, 37.9, 3.3, "#173F78"); K.circle(15.4, 37.6, 2.9, "#2F72C4");
  K.path("M13.9 36.1l3 3M16.9 36.1l-3 3", "none", { stroke: "#173F78", strokeWidth: 0.8 });
  K.dial(38.5, 37.6, 4.1);
  K.text(4.2, 43.3, "STOP", 1.8); K.text(15.6, 43.3, "RESET", 1.8); K.text(26.8, 43.3, "CLASS 10", 1.8);
  K.rect(32.6, 43.3, 6.1, 2.1, HOLE, { rx: 0.4 });
  const A = [5.3, 14, 22.6, 31.1, 39.8], B = [5.7, 18, 30, 39.7];
  A.forEach((x) => K.screw(x, 50.4)); B.forEach((x) => K.screw(x, 64.9, 3.6));
  [["95", 4], ["NC", 9.4], ["96", 14.6], ["97", 22.1], ["NO", 27], ["98", 32], ["A2", 40.6]].forEach(([t, x]) => K.text(x, 57, t, 2.3));
  K.text(30.3, 59.9, "3RU21", 1.6);
  [["2/T1", 5.9], ["4/T2", 18.2], ["6/T3", 30.2]].forEach(([t, x]) => K.text(x, 72.6, t, 3.1));
  K.text(39.9, 71.2, "14/22", 1.9); K.text(39.9, 73.4, "NO/NC", 1.6);
  K.point(0, A[0], 50.4, "95", null, "95 — NC contact: put it in series with the contactor coil");
  K.point(1, A[1], 50.4, "96", null, "96 — NC contact, opens on a trip");
  K.point(2, A[2], 50.4, "97", null, "97 — NO contact, for a “tripped” message");
  K.point(3, A[3], 50.4, "98", null, "98 — NO contact, closes on a trip");
  [0, 1, 2].forEach((i) => K.point(4 + i, B[i], 64.9, `T${i + 1}`, "ac", `${2 * i + 2}/T${i + 1} — to the motor`));
  K.point(7, A[4], 50.4, "A2", "gnd", "A2 — joined to the A2 pin: coil − (0 V) of the contactor");
  K.point(8, B[3], 64.9, "14/22", null, "14/22 — joined to the 14/22 pin: the contactor's auxiliary contact");
  [0, 1, 2].forEach((i) => K.point(9 + i, pins[i], 4.4, `L${i + 1}`, "ac", `Pin ${i + 1} — goes into ${2 * i + 2}/T${i + 1} of the contactor`));
  K.point(12, pins[3], 4.4, "14/22 pin", null, "Pin — goes into 14 (or 22) of the contactor");
  K.point(13, pins[4], 4.4, "A2 pin", "gnd", "Pin — goes into A2 of the contactor");
  return K.done({ move: { t: "slide", x: 36, y: 26.9, w: 2.3, h: 2, to: 1.6 }, field: [12.6, 27.2, 3] });
}

const SIE = "Siemens";
export const GEAR = {
  "SIEMENS-3RT2015": { draw: contactorS00, maker: SIE, mm: [45, 58, 73], rows: [["Coil", "24 V DC, 4 W"], ["Main contacts", "3 NO"], ["Auxiliary contacts", "1 NO"], ["Terminals", "Screw"]] },
  "SIEMENS-3RV2011": { draw: breakerS00, maker: SIE, mm: [45, 97, 97], rows: [["Trip class", "10"], ["Auxiliary contacts", "None"], ["Terminals", "Screw"]],
    inferred: ["the handle's position when switched on"] },
  "SIEMENS-3RU21": { draw: overloadS00, maker: SIE, mm: [45, 76, 70], rows: [["Trip class", "10"], ["Auxiliary contacts", "1 NC + 1 NO"], ["Mounting", "Under a 3RT2 contactor of size S00"], ["Terminals", "Screw"]],
    inferred: ["which pin is which: read from the contactor terminals they go into"] },
};
export const isGear = (d) => !!d && !!GEAR[d.id];

const CACHE = new Map();
export function gearFace(d) {
  if (!CACHE.has(d.id)) CACHE.set(d.id, GEAR[d.id].draw());
  return CACHE.get(d.id);
}
export function gearLayout(d) {
  const F = gearFace(d);
  return { W: F.W, H: F.H, pts: F.pts.map((p) => ({ ...p })) };
}
/* contacts joined inside the part, whatever its state */
export const gearJoined = (d) => (d.kind === "overload" ? [["L1", "T1"], ["L2", "T2"], ["L3", "T3"], ["A2 pin", "A2"], ["14/22 pin", "14/22"]] : []);
