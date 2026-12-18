/* Schneider Electric switchgear, drawn in mm. Sizes, contacts and order
 * numbers: se.com product pages, 2026-12-18. The layout follows the pictures
 * and dimension drawings there. */
import { GEAR_PX_PER_MM, sketch } from "./kit.js";

const DARK = "#3A444C", DEEP = "#2B333A", RIM = "#1A2026", HOLE = "#12161A", GREEN = "#0E8A45", WHITE = "#F1F3F2", PALE = "#DADEDE", EDGE = "#9AA0A3", INK = "#3A4147";
const rim = { stroke: RIM, strokeWidth: 0.35 }, line = { stroke: EDGE, strokeWidth: 0.3 };
const start = (w, h, ink = "#E6EAED") => sketch(w, h, GEAR_PX_PER_MM, ink);
const name = (K, x, y, s, o = {}) => { K.text(x, y, "Schneider", s, { mid: false, bold: true, ...o }); K.text(x + s * 2.1, y + s * 0.8, "Electric", s * 0.78, { mid: false, ...o }); };
/* the square code, as a texture only */
const code = (K, x, y, s) => {
  const u = s / 12; K.rect(x, y, s, s, WHITE); let d = "";
  for (let i = 0; i < 100; i++) { const a = i % 10, b = Math.floor(i / 10); if (!a || b === 9 || ((i * 2654435761) >>> 0) % 97 < 46) d += `M${(x + u * (a + 1)).toFixed(2)} ${(y + u * (b + 1)).toFixed(2)}h${u.toFixed(2)}v${u.toFixed(2)}h-${u.toFixed(2)}z`; }
  K.path(d, HOLE);
};
/* numbers as printed: 1 L1 above, 2 T1 below */
const legends = (K, X, yl, yt, s) => X.forEach((x, i) => { for (const [n, t, y] of [[2 * i + 1, `L${i + 1}`, yl], [2 * i + 2, `T${i + 1}`, yt]]) { K.text(x - s * 0.5, y, `${n}`, s); K.text(x + s * 0.5, y - s * 0.12, t, s * 0.68); } });
function mains(K, X, yl, yt, r = 3.7) {
  X.forEach((x, i) => {
    K.point(2 + i, x, yl, `L${i + 1}`, "ac", `${2 * i + 1}/L${i + 1} — main contact, supply side`, r);
    K.point(5 + i, x, yt, `T${i + 1}`, "ac", `${2 * i + 2}/T${i + 1} — main contact, motor side`, r);
  });
}
const coil = (K, x, y1, y2, r) => { K.point(0, x, y1, "A1", null, "A1 (+) — coil (24 V DC)", r); K.point(1, x, y2, "A2", "gnd", "A2 (−) — coil (0 V)", r); };
function poles3(K, X, yl, yt, r) {
  X.forEach((x, i) => { const n = i + 1; K.point(2 * i, x, yl, `L${n}`, "ac", `${2 * n - 1}/L${n} — supply in`, r); K.point(2 * i + 1, x, yt, `T${n}`, "ac", `${2 * n}/T${n} — protected, to the contactor or motor`, r); });
}

/* TeSys D, LC1D09BD: 45 × 77 mm */
function lc1d() {
  const K = start(45, 77), X = [8.4, 22.5, 36.5], Y = [17.6, 28.2, 38.8];
  K.rect(3, 0, 41.4, 77, DEEP, { rx: 2, ...rim }); K.circle(40.4, 2.6, 1.2, "#EEF0F1"); K.circle(4.6, 74.4, 1.2, "#EEF0F1");
  K.rect(1.6, 2.4, 41.8, 72.2, DARK, { rx: 0.6, ...rim }); K.rect(0, 13.2, 45, 50.6, "#414C55", { rx: 0.6, ...rim });
  legends(K, X, 5.4, 73.9, 3); X.forEach((x) => { K.screw(x, 9, 3.1); K.screw(x, 68, 3.1); });
  ["LC1 D09", "BD", "24V DC"].forEach((t, i) => K.text(1.2, 16.8 + 2.7 * i, t, 2.1, { mid: false }));
  [["13 NO", "14 NO"], ["21 NC", "22 NC"], ["A1 +", "A2 −"]].forEach(([a, b], i) => { K.text(Y[i], 15.6, a, 2); K.screw(Y[i], 19.6, 2.9); K.screw(Y[i], 57.2, 2.9); K.text(Y[i], 62.7, b, 2); });
  code(K, 1.4, 54.2, 8.4);
  K.rect(0.4, 23.6, 44.2, 29.6, "#20262B", { rx: 2.2, ...rim }); K.path("M2.6 23.8H42.4Q44.4 23.8 44.4 26V30H0.6V26Q0.6 23.8 2.6 23.8Z", GREEN);
  K.text(3, 28.5, "TeSys", 3.2, { mid: false, fill: "#FFFFFF" }); name(K, 26.4, 26.8, 2.7, { fill: "#FFFFFF" }); K.text(3, 33.6, "Control", 2.1, { mid: false });
  K.rect(15, 35.4, 15, 13, "#2C343A", { stroke: "#0E1113", strokeWidth: 0.3 });
  coil(K, Y[2], 19.6, 57.2, 3); mains(K, X, 9, 68);
  [["13", 0, 19.6, "NO", "closes"], ["14", 0, 57.2, "NO", "closes"], ["21", 1, 19.6, "NC", "opens"], ["22", 1, 57.2, "NC", "opens"]].forEach(([n, c, y, k, v], i) => K.point(8 + i, Y[c], y, n, null, `${n} — auxiliary contact (${k}), ${v} with the coil`, 3));
  return K.done({ move: { t: "carrier", x: 17, y: 37, w: 11, h: 7, to: 2.8 }, field: [37, 43.6, 4] });
}

/* TeSys K, LP1K0910BD: 45 × 58 mm */
function lp1k() {
  const K = start(45, 58), X = [5.6, 14, 22.4, 30.8, 39.6], box = (x, y, w, h) => K.rect(x, y, w, h, HOLE);
  K.rect(0, 0, 45, 58, DARK, { rx: 0.6, ...rim }); for (let i = 0; i < 4; i++) { K.rect(X[i] + 3.6, 0, 1.2, 1.8, DEEP); K.rect(X[i] + 3.6, 56.2, 1.2, 1.8, DEEP); }
  ["1 L1", "3 L2", "5 L3", "13 NO", "+A1"].forEach((t, i) => { K.text(X[i], 4.2, t, 2.6); K.screw(X[i], 8.6, 3); });
  ["2 T1", "4 T2", "6 T3", "14 NO", "−A2"].forEach((t, i) => { K.screw(X[i], 47.6, 3); K.text(X[i], 54.6, t, 2.6); });
  name(K, 4.6, 16, 3.2); box(5, 18, 3.6, 3); box(21.4, 18, 4, 3.4); box(30, 17.6, 3.4, 2.8); box(41, 14.6, 2, 2.6); box(40.6, 20, 3.4, 1.8);
  K.rect(3, 23.4, 16, 7.6, "#2E373E", rim); box(25, 23, 9, 6.4); K.text(26.4, 34, "I", 2.6); K.text(33.4, 34, "O", 2.6);
  K.text(2.4, 36, "LP1K09", 2.8, { mid: false }); K.text(2.4, 39, "10BD", 2.8, { mid: false }); K.text(2.4, 42.2, "24V", 2, { mid: false });
  box(14, 35.4, 3, 3.6); box(20.4, 35, 3.6, 2.4); box(30.4, 35, 2.8, 3.4); box(40, 30.6, 4, 1.8); box(41, 36, 2, 2.6); K.path("M12 41.4h6M12 42.4h1.4m0.9 0h1.4m0.9 0h1.4", "none", { stroke: "#E6EAED", strokeWidth: 0.3 }); K.text(38, 40.6, "TeSys Control", 1.8, { rot: -90, mid: false });
  coil(K, X[4], 8.6, 47.6, 3.1); mains(K, X.slice(0, 3), 8.6, 47.6, 3.1);
  ["13", "14"].forEach((n, i) => K.point(8 + i, X[3], i ? 47.6 : 8.6, n, null, `${n} — auxiliary contact (NO), closes with the coil`, 3.1));
  return K.done({ move: [{ t: "blue", x: 31, y: 23.8, w: 2, h: 4.8, to: -4.6, fill: "#2F5E9E" }], field: [11, 28.6, 4] });
}

/* TeSys F, LC1F115 … 225. a, b: overall; q: first pole; p: pitch; m: between
 * the bolt rows; g: housing width; s: bar width */
const lc1f = (type, { a, b, q, p, m, g, s }) => () => {
  const K = start(a, b, INK), X = [q, q + p, q + 2 * p], y0 = (b - m) / 2, c0 = (b - 137) / 2, gx = 13.5, rx = gx + g;
  K.rect(0, c0 + 6, gx, 125, DARK, { rx: 1, ...rim }); K.circle(6.6, c0 + 22, 3.2, HOLE); K.circle(6.6, c0 + 22, 1.8, "#A9AFB4"); K.circle(6.6, c0 + 44, 3.6, HOLE); K.circle(6.6, c0 + 44, 2, "#A9AFB4"); K.rect(5, c0 + 64, 6, 4.6, "#24578F");
  K.rect(rx, c0 + 3, a - rx, 131, DARK, { rx: 1, ...rim }); K.rect(rx + 8, c0 + 30, a - rx - 13, 12, DEEP, rim); K.rect(rx + 8, c0 + 95, a - rx - 13, 12, DEEP, rim); K.rect(rx + 10, c0 + 32, 12, 7, "#24578F"); K.rect(rx + 10, c0 + 97, 12, 7, "#24578F"); K.rect(rx + 8, c0 + 60, a - rx - 13, 16, DEEP, rim);
  X.forEach((x) => { K.lug(x, y0, s, 0, c0 + 4, s * 0.21); K.lug(x, b - y0, s, b - c0 - 4, b, s * 0.21); });
  K.rect(gx, c0, g, 137, WHITE, { rx: 1.4, ...line });
  const w = gx + 8;
  X.forEach((x, i) => { const cx = Math.min(Math.max(x, gx + 14), rx - 14); K.text(cx, c0 + 14, `${2 * i + 1} L${i + 1}`, 5, { bold: true }); K.text(cx, c0 + 131, `${2 * i + 2} T${i + 1}`, 5, { bold: true }); });
  K.screw(gx + g * 0.34, c0 + 20, 3.8); K.screw(gx + g * 0.66, c0 + 118, 3.8);
  name(K, w, c0 + 34, 6, { fill: GREEN }); K.rect(w + 32, c0 + 29.4, g - 54, 3, GREEN); K.text(w + 4, c0 + 47, type, 5.4, { mid: false, bold: true });
  K.rect(rx - 20, c0 + 36, 15, 5.4, "#FFFFFF", line); K.text(rx - 10, c0 + 62, "TeSys", 4, { rot: -90 });
  for (const [x, y, t] of [[a - 10, c0 + 18, "A1"], [a - 10, c0 + 119, "A2"]]) { K.screw(x, y, 4); K.text(x - 9, y + 1.6, t, 4.4, { fill: "#E6EAED" }); }
  coil(K, a - 10, c0 + 18, c0 + 119, 4.2); mains(K, X, y0, b - y0, 5);
  return K.done({ field: [gx + g / 2, c0 + 86, 13], dark: true });
};
const f115 = lc1f("LC1F115", { a: 163.5, b: 162, q: 29.5, p: 37, m: 147, g: 106, s: 20 });
const f150 = lc1f("LC1F150", { a: 163.5, b: 170, q: 26, p: 40, m: 150, g: 106, s: 20 });
const f225 = lc1f("LC1F225", { a: 168.5, b: 197, q: 21, p: 48, m: 172, g: 111, s: 25 });

/* Altistart 01, ATS01N222QN: 45 × 154 mm */
function ats01() {
  const K = start(45, 154, INK), X = [10, 22.5, 35], C = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => 5 + i * 5);
  for (const y of [0, 139.5]) K.rect(0.6, y, 43.8, 14.5, DEEP, { rx: 0.6, ...rim });
  X.forEach((x, i) => { K.screw(x, 8.8, 3.6); K.screw(x, 149.4, 3.6); K.text(x, 3.8, `${2 * i + 1} L${i + 1}`, 2.5, { fill: "#E6EAED" }); K.text(x, 144.2, `${2 * i + 2} T${i + 1}`, 2.5, { fill: "#E6EAED" }); });
  K.rect(0, 14.5, 45, 125, WHITE, { rx: 0.6, ...line });
  name(K, 2.6, 21, 3.4, { fill: GREEN }); K.rect(21.4, 18.6, 20.6, 2, GREEN); K.rect(23.4, 26, 19, 8, "#FFFFFF", line);
  K.circle(7, 43, 1.6, "#1E6B4C", { stroke: "#26313B", strokeWidth: 0.3 }); K.text(11, 44, "Power ON", 2.6, { mid: false }); K.text(3, 49.6, "Altistart 01", 2.6, { mid: false, bold: true });
  K.circle(7, 54.4, 1.6, "#8A7A35", { stroke: "#26313B", strokeWidth: 0.3 }); K.text(11, 55.4, "Full Voltage", 2.6, { mid: false });
  ["Start Time", "Initial Voltage", "Stop Time"].forEach((t, j) => {
    const y = 68 + 16.5 * j; K.circle(13, y, 4.6, "none", { stroke: INK, strokeWidth: 0.4 }); K.circle(13, y, 3.3, "#1B1E21"); K.line(13, y, 15.4, y - 1.4, "#F1F3F2", 0.5);
    ["A", "B", "C", "D", "E"].forEach((c, i) => { const a = ((125 + i * 62) * Math.PI) / 180; K.text(13 + 6.8 * Math.cos(a), y + 0.8 + 6.8 * Math.sin(a), c, 2.1); }); K.text(22.6, y + 0.8, t, 2.7, { mid: false });
  });
  K.rect(1.4, 112.4, 42.2, 8, "#F2C83A", { stroke: "#B8950B", strokeWidth: 0.3 }); K.path("M3.4 119.2L7 113.6L10.6 119.2Z", "none", { stroke: "#1B1E21", strokeWidth: 0.6 }); K.text(7, 118.6, "!", 3, { bold: true, fill: "#1B1E21" }); K.rect(13, 114, 13, 4.8, "#FFFFFF", { stroke: "#1B1E21", strokeWidth: 0.3 }); K.text(19.5, 117.4, "24V IN", 2.5); K.path("M13 114L26 118.8M13 118.8L26 114", "none", { stroke: "#1B1E21", strokeWidth: 0.4 }); K.text(35, 117.4, "ATS01N222", 2.5);
  K.rect(1.4, 123, 42.2, 15.4, "#1E7A58", { stroke: "#0E3B2A", strokeWidth: 0.4 });
  const T = [["R1A", 8, null, "R1A — relay contact"], ["R1C", 9, null, "R1C — relay contact"], ["COM", 1, "gnd", "COM — 0 V of the inputs"], ["LI1", 10, "di", "LI1 — stop input"], ["LI2", 0, "di", "LI2 — run input (24 V runs the motor)"], ["LI+", 11, "p24", "LI+ — 24 V output for the inputs"], ["BOOST", 12, "di", "BOOST — extra voltage at the start"], ["LO1", 13, null, "LO1 — end of starting (open collector)"]];
  T.forEach(([t, slot, role, tip], i) => { K.text(C[i], 126.4, t, t.length > 3 ? 1.5 : 2, { fill: "#FFFFFF" }); K.rect(C[i] - 2.1, 127.6, 4.2, 9.4, "#145A40"); K.screw(C[i], 132.4, 1.9); K.point(slot, C[i], 132.4, t, role, tip, 2.4); });
  mains(K, X, 8.8, 149.4);
  return K.done({ led: [7, 54.4, 1.3], field: [33, 31.8, 5], dark: true });
}

/* GV2ME: rocker buttons, 45 × 89 mm */
function gv2() {
  const K = start(45, 89), X = [8.8, 22, 35.2];
  K.rect(1, 0, 43, 89, DARK, { rx: 0.6, ...rim }); legends(K, X, 4.4, 86.8, 3.2);
  K.rect(1, 13.6, 43, 7.6, DEEP, rim); K.rect(13, 13.4, 4, 1, HOLE); K.rect(28, 13.4, 4, 1, HOLE);
  X.forEach((x) => { K.screw(x, 8.8, 3.1); K.screw(x, 79.4, 3.4); });
  K.rect(0, 21.2, 45, 49, "#414C55", { rx: 0.6, ...rim }); K.rect(0.8, 25.4, 13, 28, "#5B666F", { rx: 0.4, stroke: "#8D979E", strokeWidth: 0.3 });
  K.dial(7.4, 33, 4, "#4A555D"); K.text(6.6, 28.2, "10", 2.2); K.text(11, 39.8, "6", 2.2); K.text(7.3, 44, "6 - 10A", 2.4); K.rect(5.2, 46, 4, 1.4, HOLE); K.text(7.3, 51.4, "TEST", 2.2);
  K.rect(14.8, 25.4, 13, 24.6, DEEP, rim); K.rect(29.8, 25.4, 13.4, 24.6, DEEP, rim); K.text(21.3, 24.6, "OFF", 2.4); K.text(21.3, 52.8, "STOP", 2.4); K.text(36.5, 52.8, "START", 2.4);
  code(K, 1, 55, 9.6);
  K.text(12, 57.6, "GV2ME14", 2.4, { mid: false }); K.text(12, 63.6, "Power", 2.1, { mid: false }); K.rect(1, 65.2, 22, 4.2, GREEN); K.text(1.8, 68.4, "TeSys", 2.4, { mid: false, fill: "#FFFFFF" }); name(K, 12.6, 67, 2, { fill: "#FFFFFF" }); K.rect(24, 60, 20.2, 9.4, DEEP, rim);
  poles3(K, X, 8.8, 79.4, 3.7);
  return K.done({ move: [{ t: "press", x: 15.6, y: 26.2, w: 11.4, h: 23, fill: "#E5342B", edge: "#7A1611", off: true, mark: "O" }, { t: "press", x: 30.6, y: 26.2, w: 11.8, h: 23, fill: "#1B1E21", edge: "#12A04E", mark: "I" }], field: [34.1, 66, 4] });
}

/* GV3P65: 55 × 132 mm */
function gv3() {
  const K = start(55, 132), X = [10, 27.5, 45];
  K.rect(0, 0, 55, 132, DARK, { rx: 0.8, ...rim }); K.rect(0, 17.6, 55, 1, RIM); legends(K, X, 23.6, 115, 3.2);
  for (const x of X) for (const y of [9.6, 122.4]) { K.circle(x, y, 4, "#15181B"); K.circle(x, y, 3.2, "#B9BEC2", { stroke: "#5B6166", strokeWidth: 0.3 }); K.path(`M${x - 1.7} ${y}L${x - 0.85} ${y - 1.5}H${x + 0.85}L${x + 1.7} ${y}L${x + 0.85} ${y + 1.5}H${x - 0.85}Z`, "#33383C"); }
  K.rect(0, 28.6, 55, 80.6, "#414C55", { rx: 0.8, ...rim }); for (let i = 0; i < 16; i++) K.rect(6.6 + (i % 8) * 5.4, 31 + Math.floor(i / 8) * 3, 3.6, 1.2, HOLE);
  K.rect(0.6, 40, 53.8, 44, DEEP, { rx: 1.8, ...rim }); K.path("M2.4 40.2H52.6Q54.2 40.2 54.2 42V48H0.8V42Q0.8 40.2 2.4 40.2Z", GREEN); K.text(3.4, 45.6, "TeSys", 3.2, { mid: false, fill: "#FFFFFF" }); name(K, 33, 43.6, 3, { fill: "#FFFFFF" });
  K.text(30, 51.4, "ON", 2.4); K.text(12.8, 67.8, "OFF", 2.4); K.text(15.6, 57.4, "TRIP", 2.1, { rot: -45 }); K.circle(30, 67, 14, "#1B1E21", { stroke: "#0E1113", strokeWidth: 0.4 });
  K.rect(2, 69.6, 12.6, 13.4, "#5B666F", { rx: 0.4, stroke: "#8D979E", strokeWidth: 0.3 }); K.dial(9.4, 76.4, 2.8, "#4A555D"); K.text(12.4, 73, "65", 1.8); K.text(9.4, 82, "48", 1.8); K.text(20, 83, "TEST", 2.1); K.circle(25.2, 82.2, 1.3, "#E0862E");
  K.text(1.6, 90, "48-65A", 2.5, { mid: false }); code(K, 1.6, 92.4, 11); K.text(14.4, 95.4, "GV3P65", 2.4, { mid: false }); K.text(14.4, 103, "Power", 2.2, { mid: false }); K.rect(18, 86.4, 18, 4, "#333D45", rim);
  poles3(K, X, 9.6, 122.4, 4.2);
  return K.done({ move: { t: "rotary", x: 30, y: 67, trip: 45, d: "M-13.6 -2.6Q-14.4 0 -13.6 2.6L-9 3.4H13.4V-3.4H-9Z", fill: "#16191C", mark: "M-13.4 0L-8.4 -2.6V-0.9H12.8V0.9H-8.4V2.6Z", markFill: "#17A050" }, field: [42, 99.6, 5] });
}

/* iC60N: 18 mm a pole, 85 mm high */
const ic60 = (poles) => () => {
  const W = 18 * poles, K = start(W, 85, INK);
  K.rect(0, 0, W, 85, WHITE, { rx: 0.5, ...line }); K.rect(0, 21.5, W, 46.5, "#F8FAF9", line); K.rect(0, 44, W, 24, "#E9ECEB", line);
  for (let i = 0; i < poles; i++) {
    const o = 18 * i, s = poles > 1 ? i + 1 : "";
    for (const y of [9.6, 76.6]) { K.circle(o + 9, y, 5, "#FFFFFF", line); K.screw(o + 9, y, 3.9); } K.rect(o + 4, 69, 10, 1.2, HOLE);
    K.path(`M${o + 3} 66.4V51Q${o + 3} 45.4 ${o + 9} 45.4Q${o + 15} 45.4 ${o + 15} 51V66.4Z`, PALE, line); K.rect(o + 4.6, 47.8, 8.8, 18, "#FFFFFF", line); K.rect(o + 4.6, 47.8, 8.8, 3.2, GREEN);
    if (i) K.line(o, 0, o, 85, EDGE, 0.4);
    K.point(2 * i, o + 9, 9.6, `L${s}`, "ac", `${2 * i + 1} — supply in`, 4.2); K.point(2 * i + 1, o + 9, 76.6, `T${s}`, "ac", `${2 * i + 2} — protected`, 4.2);
  }
  name(K, 1.6, 27, poles > 1 ? 3 : 2.8, { fill: GREEN }); if (poles > 1) K.rect(18, 24.8, W - 19.6, 1.8, GREEN); K.text(1.6, 33.4, "iC60N", 2.5, { mid: false, bold: true }); K.text(1.6, 38, "C16", 3.4, { mid: false, bold: true }); K.text(1.6, 41.6, `A9F44${poles}16`, 2.1, { mid: false });
  return K.done({ move: { t: "toggle", x: 1, n: poles, pitch: 18, w: 16, y: 47, h: 5.4, to: 13.2, fill: "#50525E" } });
};

/* ComPact NSX: 100 and 250 share a housing; 630 is the next size */
const nsx = (W, H, pitch, q) => () => {
  const K = start(W, H), u = W / 105, X = [-1, 0, 1].map((i) => W / 2 + i * pitch), B = "#343C45", cap = q.cap, yb = H - cap;
  K.rect(0, 0, W, H, B, { rx: 1, ...rim });
  X.forEach((x, i) => { for (const y of [0, yb + 4 * u]) { K.rect(x - pitch * 0.32, y + 0.6, pitch * 0.64, cap - 5 * u, HOLE, { rx: 0.8 }); K.rect(x - pitch * 0.2, y + 1, pitch * 0.4, cap - 6 * u, "#B9BEC2", { stroke: "#6B7176", strokeWidth: 0.3 }); K.circle(x, y + cap * 0.38, 3.6 * u, "#4A5055", { stroke: "#22272B", strokeWidth: 0.4 }); } K.text(x + pitch * 0.4, cap - 2.4 * u, `${2 * i + 1}`, 3.6 * u, { fill: "#B9A77A" }); K.text(x + pitch * 0.4, H - 1.6 * u, `${2 * i + 2}`, 3.6 * u, { fill: "#B9A77A" }); });
  K.rect(0, cap, W, yb - cap + 2 * u, "#3D4650", { rx: 1, ...rim }); const f0 = q.face[0], f1 = q.face[1], fh = f1 - f0; K.rect(5 * u, f0, W - 10 * u, fh, "#454F59", { rx: 1, ...rim });
  const lx = 7 * u, lw = 33 * u; K.path(`M${lx} ${f0 + 2 * u}H${lx + lw}Q${lx + lw - 4 * u} ${f0 + fh / 2} ${lx + lw} ${f1 - 2 * u}H${lx}Z`, "#262D34");
  name(K, lx + 1.6 * u, f0 + 7.6 * u, 4.8 * u); K.text(lx + 1.6 * u, f0 + 16.4 * u, "ComPact", 3 * u, { mid: false }); K.text(lx + 1.6 * u, f0 + 20.8 * u, q.name, 4 * u, { mid: false, bold: true });
  [["Ue (V)", "Icu (kA)"], ...q.kA].forEach(([a, b], i) => { K.text(lx + 1.6 * u, f0 + (25.4 + 3.5 * i) * u, a, 2.5 * u, { mid: false }); K.text(lx + 15 * u, f0 + (25.4 + 3.5 * i) * u, b, 2.5 * u, { mid: false }); });
  K.rect(lx + 1.6 * u, f1 - 11 * u, 25 * u, 3.4 * u, "#D63A2C"); K.text(lx + 1.6 * u, f1 - 4 * u, "IEC / EN 60947-2", 2.6 * u, { mid: false });
  const tx = 46 * u, tw = 18 * u, ty = f0 + fh * 0.14, th = fh * 0.66; K.rect(tx, ty, tw, th, "#14181C", rim); K.text(tx + tw + 5 * u, ty + 5 * u, "I", 5 * u); K.text(tx + tw + 5 * u, ty + th, "O", 5 * u); K.circle(41 * u, f1 - 5 * u, 2.6 * u, "#C8202A", { stroke: "#5E0E12", strokeWidth: 0.3 }); K.rect(52 * u, f1 - 7.4 * u, 14 * u, 4.6 * u, "#D9DDE0", { rx: 2.3 * u }); K.text(59 * u, f1 - 4 * u, q.range, 2.6 * u, { fill: "#22272B" });
  const [t0, t1] = q.trip, py = (t0 + t1) / 2; K.rect(2 * u, t0, W - 4 * u, t1 - t0, "#DADDD8", { rx: 0.8, stroke: "#8D9395", strokeWidth: 0.4 });
  q.dials.forEach(([x, t]) => { K.circle(x * u, py, 3.2 * u, "#3D82C4", { stroke: "#1D4A77", strokeWidth: 0.4 }); K.line((x - 1.8) * u, py + 1.2 * u, (x + 1.8) * u, py - 1.2 * u, "#12263A", 0.8 * u); K.text((x - 7) * u, py - 1.6 * u, t, 3 * u, { fill: INK }); });
  K.text(W - 36 * u, py - 0.6 * u, q.unit, 3.6 * u, { mid: false, bold: true, fill: INK }); K.text(W - 36 * u, py + 4 * u, q.amps, 3 * u, { mid: false, fill: INK });
  if (q.leds) ["#3FA34D", "#D8484E", "#D8484E"].forEach((c, i) => K.circle((34 + 4 * i) * u, t0 + 3 * u, 1 * u, c));
  poles3(K, X, cap * 0.38 + 0.2, yb + 4 * u + cap * 0.38, 4.6 * Math.min(u, 1.2));
  return K.done({ move: { t: "toggle", x: tx + 1, n: 1, pitch: 0, w: tw - 2, y: ty + 1, h: th * 0.36, to: th * 0.64 - 2, fill: "#33383C" } });
};
const small = { cap: 20, face: [33, 114], trip: [117, 138] };
const nsx100 = nsx(105, 161, 35, { ...small, name: "NSX 100F", range: "70/100A", kA: [["415", "36"]], dials: [[26, "Ir"]], unit: "TM 100 D", amps: "100 A / 40 °C" });
const nsx250 = nsx(105, 161, 35, { ...small, name: "NSX 250F", range: "175/250A", kA: [["415", "36"]], dials: [[22, "Ir"], [42, "Im"]], unit: "TM 250 D", amps: "250 A / 40 °C" });
const nsx630 = nsx(140, 255, 45, { cap: 42, face: [58, 176], trip: [180, 212], name: "NSX 630N", range: "250/630A", kA: [["415", "50"]], dials: [[26, "Io"], [40, "Ir"], [54, "Isd"]], unit: "MicroLogic 2.3", amps: "In = 630 A", leds: true });

/* TeSys Vario VCF2: 60 × 60 mm plate; the terminals sit behind the door and
 * are folded out above and below it */
function vario() {
  const F = 11, K = start(60, 60 + 2 * F), c = 30, cy = F + 30, X = [14, 30, 46], RED = "#CF2A33";
  for (const y of [0, F + 60]) K.rect(6, y, 48, F, "#C9CFD4", { rx: 0.5, ...line });
  X.forEach((x, i) => { K.screw(x - 2.4, 5.5, 3.4); K.screw(x - 2.4, F + 65.5, 3.4); K.text(x + 3.8, 6.6, `${2 * i + 1}`, 3.2, { fill: INK }); K.text(x + 3.8, F + 66.6, `${2 * i + 2}`, 3.2, { fill: INK }); });
  K.rect(0, F, 60, 60, "#1B1E21", { rx: 2 }); K.rect(1.6, F + 1.6, 56.8, 56.8, "#F1DF3C", { rx: 0.8 });
  const T = { fill: "#22272B" }; K.text(27.6, F + 7.6, "I", 4.4, { ...T, bold: true }); K.text(33, F + 7.6, "On", 3.2, T); K.text(5.6, cy - 2.4, "Off", 3, T); K.circle(5.6, cy + 1.6, 1.6, "none", { stroke: "#22272B", strokeWidth: 0.5 });
  name(K, 3.4, F + 52, 3.2, T); K.circle(c, cy, 20.4, RED, { stroke: "#7E1219", strokeWidth: 0.5 });
  X.forEach((x, i) => { K.point(i, x - 2.4, 5.5, `L${i + 1}`, "ac", `${2 * i + 1}/L${i + 1} — main contact, supply side`, 3.7); K.point(3 + i, x - 2.4, F + 65.5, `T${i + 1}`, "ac", `${2 * i + 2}/T${i + 1} — main contact, load side`, 3.7); });
  return K.done({ move: { t: "rotary", x: c, y: cy, d: "M-12 -5.6H17Q20 -5.6 20 -2.6V2.6Q20 5.6 17 5.6H-12Z", fill: "#DA3139", mark: "M-11 0L-6 -4.4H-2.4V-1.6H17Q18.4 0 17 1.6H-2.4V4.4H-6Z", markFill: "#E9ECEE" } });
}

const maker = "Schneider Electric", NO3 = ["Main contacts", "3 NO"], SC = ["Terminals", "Screw"], BAR = ["Terminals", "Bars"];
const F = (w) => [["Coil", `24 V DC, ${w} W`], NO3, ["Auxiliary contacts", "None; add-on blocks"], BAR];
export const SCHNEIDER_GEAR = {
  "SCHNEIDER-LC1D": { maker, draw: lc1d, mm: [45, 77, 95], rows: [["Coil", "24 V DC, 5.4 W"], NO3, ["Auxiliary contacts", "1 NO, 1 NC"], SC] },
  "SCHNEIDER-LC1K": { maker, draw: lp1k, mm: [45, 58, 57], rows: [["Coil", "24 V DC"], NO3, ["Auxiliary contacts", "1 NO"], SC], notes: ["LP1K is the DC-coil version of the LC1K contactor."] },
  "SCHNEIDER-LC1F": { maker, draw: f115, mm: [163.5, 162, 171], rows: F(560), inferred: ["where the coil terminals A1 and A2 sit"], by: { 150: { draw: f150, mm: [163.5, 170, 171], rows: F(560) }, 225: { draw: f225, mm: [168.5, 197, 181], rows: F(800) } } },
  "SCHNEIDER-ATS": { maker, draw: ats01, mm: [45, 154, 131], rows: [["Inputs", "LI1 stop, LI2 run, BOOST"], ["Outputs", "1 relay (NO), 1 open collector"], ["Ramps", "Start time, initial voltage and stop time by dial"], SC], notes: ["In Simulate, LI2 runs the motor; LI1, BOOST, R1 and LO1 have no effect there."], inferred: ["the bottom terminal row, which the pictures hide"], sim: { start: "LI2", ref: "COM", own: { "LI+": "p24", COM: "gnd" } } },
  "SCHNEIDER-GV2": { maker, draw: gv2, mm: [45, 89, 78.5], rows: [["Setting range", "6–10 A"], ["Breaking capacity", "100 kA at 400/415 V"], ["Auxiliary contacts", "None"], SC] },
  "SCHNEIDER-GV3": { maker, draw: gv3, mm: [55, 132, 136], rows: [["Setting range", "48–65 A"], ["Breaking capacity", "50 kA at 400/415 V"], ["Auxiliary contacts", "None"], ["Terminals", "EverLink"]] },
  "SCHNEIDER-NSX": { maker, draw: nsx100, mm: [105, 161, 86], rows: [["Breaking capacity", "36 kA at 380/415 V"], ["Trip unit", "TM100D, 70–100 A"]], by: { 250: { draw: nsx250, mm: [105, 161, 86], rows: [["Breaking capacity", "36 kA at 380/415 V"], ["Trip unit", "TM250D, 175–250 A"]] }, 630: { draw: nsx630, mm: [140, 255, 110], rows: [["Breaking capacity", "50 kA at 380/415 V"], ["Trip unit", "MicroLogic 2.3, 630 A"]] } } },
  "SCHNEIDER-C60": { maker, draw: ic60(1), mm: [18, 85, 78.5], rows: [["Characteristic", "C, 16 A"], ["Breaking capacity", "10 kA (IEC 60947-2)"], SC], by: Object.fromEntries([2, 3, 4].map((n) => [n, { draw: ic60(n), mm: [18 * n, 85, 78.5], poles: n }])) },
  "SCHNEIDER-VCF": { maker, draw: vario, mm: [60, 60, 74], rows: [["Current", "40 A"], ["Motor", "15 kW at 400 V (AC-23A)"], ["Mounting", "On the door"]], notes: ["The terminals are folded out: on the real part they sit behind the door."], inferred: ["where each terminal sits behind the plate"] },
};
