/* Eaton (Moeller series) switchgear, drawn in mm. Sizes, contacts and article
 * numbers: eaton.com product pages, 2026-12-18. The layout follows the front
 * pictures and dimension drawings there. */
import { GEAR_PX_PER_MM, onDrawing, sketch } from "./kit.js";

const WHITE = "#EDEFEE", SHADE = "#D5D8D8", EDGE = "#9AA0A3", BLACK = "#24272A", HOLE = "#1B1E21", GREY = "#555C62", BRAND = "#0B5EA8", SLOT = "#8D9395";
const line = { stroke: EDGE, strokeWidth: 0.3 };
const start = (w, h) => sketch(w, h, GEAR_PX_PER_MM, GREY);
const eaton = (K, x, y, size, o = {}) => K.text(x, y, "EATON", size, { mid: false, bold: true, ...o });
/* the square code printed beside the windows */
function code(K, x, y, s) { for (let i = 0; i < 25; i++) if ((i * 7) % 5 < 3) K.rect(x + (i % 5) * s, y + Math.floor(i / 5) * s, s, s, "#7B8286"); }
function mains(K, X, yl, yt, [l, t] = [2, 5], r = 3.6) {
  X.forEach((x, i) => {
    K.point(l + i, x, yl, `L${i + 1}`, "ac", `${2 * i + 1}/L${i + 1} — main contact, supply side`, r);
    K.point(t + i, x, yt, `T${i + 1}`, "ac", `${2 * i + 2}/T${i + 1} — main contact, motor side`, r);
  });
}
const legends = (K, X, yl, yt, size) => X.forEach((x, i) => { K.text(x, yl, `${2 * i + 1} L${i + 1}`, size); K.text(x, yt, `${2 * i + 2} T${i + 1}`, size); });
const coil = (K, x, y1, y2, r, v) => { K.point(0, x[0], y1, "A1", null, `A1 — coil (${v})`, r); K.point(1, x[1], y2, "A2", "gnd", "A2 — coil (0 V)", r); };
const aux13 = (K, x, y1, y2, r) => [[13, y1], [14, y2]].forEach(([n, y], i) => K.point(8 + i, x, y, `${n}`, null, `${n} — auxiliary contact (NO), closes with the coil`, r));
/* the slots for add-on contacts and the window with the contact carrier */
function windows(K, x, w, y) {
  K.rect(x, y[0], w, y[1] - y[0], SLOT); K.rect(x, y[2], w, y[3] - y[2], SLOT); K.rect(x, y[4], w, y[5] - y[4], SLOT);
  K.rect(x, y[0] + 1, w * 0.5, y[1] - y[0] - 1, WHITE); K.rect(x, y[4], w * 0.5, y[5] - y[4] - 1, WHITE);
  return { t: "carrier", x: x + 0.8, y: y[2] + 0.8, w: w * 0.46, h: (y[3] - y[2]) * 0.64, to: (y[3] - y[2]) * 0.17 };
}

/* DILM7 … DILM15, frame 1: 45 × 68 mm */
const dilm1 = (type, xt) => () => {
  const K = start(45, 68), X = [5.1, 13.8, 22.5, 31.2, 39.9];
  K.rect(0, 0, 45, 68, BLACK, { rx: 0.6 });
  for (let i = 0; i < 5; i++) { K.rect(X[i] - 3.7, 0.8, 7.4, 3.4, "#B9BEBF"); K.rect(X[i] - 3.7, 63.8, 7.4, 3.4, "#B9BEBF"); }
  K.rect(0, 4, 45, 60, WHITE, { rx: 0.5, ...line });
  K.rect(0.8, 20.6, 43.4, 28.8, "#E4E7E6", line);
  X.forEach((x) => { K.rect(x - 3.9, 20.6, 7.8, 2.1, "#B9BEBF", line); K.rect(x - 3.9, 47.1, 7.8, 2.1, "#B9BEBF", line); });
  ["1 L1", "3 L2", "5 L3", "13 NO", "A1"].forEach((t, i) => { K.screw(X[i], 12.4, 3.2); K.text(X[i], 8.2, t, 2.5); });
  ["2 T1", "4 T2", "6 T3", "14 NO", "A2"].forEach((t, i) => { K.screw(X[i], 56.8, 3.2); K.text(X[i], 62.8, t, 2.5); });
  K.text(1.4, 52.6, type, 2, { mid: false }); K.text(43.6, 52.6, xt, 2, { end: true, mid: false });
  K.rect(6.2, 26, 7.6, 16.4, "#F4F6F5", line); eaton(K, 5, 42.2, 3.4, { rot: -90, mid: false });
  K.rect(1.6, 43.6, 12, 1.3, HOLE);
  const move = windows(K, 14.6, 14.4, [24.8, 28.4, 31.3, 38.9, 41.8, 45]);
  code(K, 30.8, 25, 0.8);
  K.rect(38.2, 24.6, 3.4, 1.2, HOLE); K.rect(37.2, 28, 5.6, 1, HOLE); K.rect(38.2, 39.2, 3.4, 1, HOLE); K.circle(40, 42.6, 1.2, HOLE);
  K.rect(38.9, 31, 2.2, 6, "none", { stroke: GREY, strokeWidth: 0.3 }); K.path("M37.6 37.6L38.6 37.6L42 30.6", "none", { stroke: GREY, strokeWidth: 0.3 });
  coil(K, [X[4], X[4]], 12.4, 56.8, 3.2, "24 V DC"); mains(K, X.slice(0, 3), 12.4, 56.8, undefined, 3.2); aux13(K, X[3], 12.4, 56.8, 3.2);
  return K.done({ move, field: [10, 35.4, 3.2], dark: true });
};

/* DILM17 … DILM38, frame 2: 45 × 85 mm */
const dilm2 = (type, xt) => () => {
  const K = start(45, 85), x = onDrawing(135, 491, 45), y = onDrawing(168, 797, 79.5, 2.7), X = [6.4, 18.1, 29.8];
  K.rect(0, 0, 45, 85, BLACK, { rx: 0.6 }); K.rect(0, 2.7, 36.2, 79.5, WHITE, { rx: 0.5, ...line });
  K.rect(36.2, 0.6, 8.4, 15.6, "#E1E4E3", line); K.rect(36.2, 69.6, 8.4, 14.8, "#E1E4E3", line); K.rect(36.2, 18, 8.8, 49.6, WHITE, { rx: 0.4, ...line });
  X.forEach((v) => { K.screw(v, 15.5, 3.6); K.screw(v, 72.3, 3.6); }); legends(K, X, 8.2, 80.2, 3.1);
  eaton(K, 1.2, 23.8, 4); for (const [a, b] of [[24, 24.6], [13.6, 65.4]]) { K.circle(a, b, 3, "#F6F8F7", { stroke: "#33383C", strokeWidth: 0.4 }); K.path(`M${a - 1.9} ${b}h3.8`, "none", { stroke: "#6B7276", strokeWidth: 0.9 }); }
  K.text(35.6, 30, "24-27VDC", 2, { end: true, mid: false }); code(K, x(381), y(405), 0.82);
  const move = windows(K, x(250), x(368) - x(250), [417, 451, 469, 527, 547, 580].map(y));
  K.rect(x(150), y(565), x(241) - x(150), 1.6, HOLE); K.rect(x(156), y(417), 2.6, 4.8, SHADE, line); K.rect(x(392), y(542), 1.8, 4.8, SHADE, line);
  K.text(1.7, 58.3, type, 2.4, { mid: false }); K.text(1.7, 61, xt, 2.4, { mid: false });
  K.rect(x(278), y(624), x(412) - x(278), y(679) - y(624), "#F6F8F7", line);
  K.text(40.4, 3.4, "13 NO", 1.9); K.screw(40.4, 8.2, 2.9); K.text(40.4, 83.6, "14 NO", 1.9); K.screw(40.4, 77.6, 2.9);
  K.text(40.6, 21.6, "A1 +", 2.2); K.screw(40.4, 26, 3); K.screw(40.4, 60, 3); K.text(40.6, 66.4, "A2 −", 2.2);
  K.circle(40.4, 36.6, 1.2, HOLE); K.rect(38, 39, 4.8, 1.1, HOLE); K.rect(38, 48.6, 4.8, 1.1, HOLE); K.rect(38.4, 51.2, 3.4, 1.4, HOLE);
  K.rect(38.6, 42, 2.4, 3.6, "none", { stroke: GREY, strokeWidth: 0.3 }); K.path("M39.8 40.8V42M39.8 45.6V47H42.4V40.8H39.8M41.6 44.4L42.4 43L43.2 44.4Z", "none", { stroke: GREY, strokeWidth: 0.3 });
  coil(K, [40.4, 40.4], 26, 60, 3, "24–27 V DC"); mains(K, X, 15.5, 72.3); aux13(K, 40.4, 8.2, 77.6, 2.9);
  return K.done({ move, field: [26.6, 65.8, 4.2], dark: true });
};

/* the coil module of frames 3 and 4, on the right of the housing */
function coilModule(K, x, w, y0, y1, a1, a2, r) {
  K.rect(x - 0.8, y0 - 1.2, w + 0.8, y1 - y0 + 2.4, HOLE); K.rect(x, y0, w, y1 - y0, WHITE, { rx: 0.4, ...line });
  const c = x + w / 2, m = (a1 + a2) / 2;
  K.screw(c, a1, r); K.screw(c, a2, r); K.text(c, a1 - r - 1.4, "A1 +", 2.4); K.text(c, a2 + r + 3, "A2 −", 2.4);
  K.rect(c - 2, m - 12, 4, 1.3, HOLE); K.rect(c - 1.6, m - 9.6, 3, 1.3, HOLE); K.circle(c, m + 8, 1.2, HOLE); K.rect(c - 2, m + 10.6, 4, 1.1, HOLE);
  K.rect(c - 2.2, m - 3.4, 2.6, 4.4, "none", { stroke: GREY, strokeWidth: 0.35 }); K.path(`M${c - 0.9} ${m - 5}V${m - 3.4}M${c - 0.9} ${m + 1}V${m + 3}H${c + 2.2}V${m - 5}H${c - 0.9}`, "none", { stroke: GREY, strokeWidth: 0.35 });
  coil(K, [c, c], a1, a2, r, "24–27 V DC");
}
/* the recess above the carrier, the black carrier bar and the two guides */
function bar(K, d, [x0, x1, y0, y1], guides, yg, mid) {
  K.path(d, SHADE, line); K.rect(0, (y0 + y1) / 2, x1, 0.3, SLOT);
  guides.forEach((g) => K.rect(g, y1, (y1 - y0) * 0.27, yg - y1, "#A5ABAD"));
  K.rect(x0, y0, x1 - x0, y1 - y0, "#1B1E21"); const b = (x1 - x0) * 0.185;
  for (const x of [x0 + 0.8, x1 - b - 0.8]) K.rect(x, y0 + 0.7, b, y1 - y0 - 1.4, "#35393D");
  const w = (x1 - x0) * 0.25;
  return { t: "carrier", x: mid - w / 2, y: y0 + 0.4, w, h: (y1 - y0) * 0.72, to: (y1 - y0) * 0.2 };
}

/* DILM40 … DILM72, frame 3: 55 × 115 mm */
const dilm3 = (type, xt) => () => {
  const K = start(55, 115), x = onDrawing(786, 1155, 55), y = onDrawing(162, 811, 104, 5.5), X = [10.3, 27.5, 44.7];
  K.rect(5, 0, 45, 115, BLACK, { rx: 0.6 }); for (const a of [8, 47]) for (const b of [2.8, 112.2]) K.circle(a, b, 1.6, "#EEF0F1");
  K.rect(0, 5.5, 55, 104, WHITE, { rx: 0.8, ...line });
  const move = bar(K, `M${x(848)} ${y(162)}C${x(858)} ${y(240)} ${x(858)} ${y(262)} ${x(864)} ${y(280)}Q${x(883)} ${y(290)} ${x(883)} ${y(305)}V${y(470)}H${x(995)}V${y(305)}Q${x(995)} ${y(290)} ${x(1012)} ${y(280)}C${x(1020)} ${y(262)} ${x(1020)} ${y(240)} ${x(1028)} ${y(162)}Z`, [x(804), x(1071), y(475), y(540)], [x(883), x(974)], y(616), x(938));
  X.forEach((v) => { K.screw(v, 14.3, 3.4); K.screw(v, 100.7, 3.4); }); legends(K, X, 9.4, 107.8, 3);
  K.rect(x(931), y(374), 2.2, 2.4, WHITE, line); eaton(K, 1.4, y(402), 3.6); code(K, x(1040), y(351), 0.85);
  K.text(x(814), y(672), type, 2.6, { mid: false }); K.text(x(814), y(701), xt, 2.6, { mid: false }); K.rect(x(960), y(656), x(1068) - x(960), 8, "#F6F8F7", line);
  coilModule(K, 46, 9, 25.5, 89.5, 34.5, 80.5, 3.1); mains(K, X, 14.3, 100.7);
  return K.done({ move, field: [x(1014), y(656) + 5.8, 5], dark: true });
};

/* DILM80 … DILM170, frame 4: 90 × 170 mm */
const dilm4 = (type, xt) => () => {
  const K = start(90, 170), x = onDrawing(247, 607, 90), y = onDrawing(192, 756, 150, 10), X = [14.9, 45, 75.1];
  K.rect(7.5, 0, 75, 170, BLACK, { rx: 0.8 }); for (const a of [15, 75]) for (const b of [4.8, 165.2]) K.circle(a, b, 2.6, "#EEF0F1");
  K.rect(0, 10, 90, 150, WHITE, { rx: 1, ...line });
  const move = bar(K, `M${x(380)} ${y(246)}Q${x(380)} ${y(235)} ${x(392)} ${y(235)}H${x(461)}Q${x(473)} ${y(235)} ${x(473)} ${y(246)}V${y(376)}Q${x(473)} ${y(384)} ${x(460)} ${y(386)}V${y(472)}H${x(393)}V${y(386)}Q${x(380)} ${y(384)} ${x(380)} ${y(376)}Z`, [x(347), x(506), y(472), y(508)], [x(394), x(449)], y(554), x(427));
  X.forEach((v) => { K.screw(v, y(245), 3.8); K.screw(v, y(713), 3.8); }); legends(K, X, y(221), y(747), 4);
  eaton(K, x(264), y(446), 7.6); code(K, x(536), y(388), 1.05);
  K.text(x(271), y(641), type, 4, { mid: false }); K.text(x(271), y(664), xt, 4, { mid: false }); K.rect(x(492), y(635), x(560) - x(492), 8, "#F6F8F7", line);
  coilModule(K, 79, 11, 61, 124, 72.5, 112.5, 3.4); mains(K, X, y(245), y(713), undefined, 4.2);
  return K.done({ move, field: [x(526), y(635) + 6, 5.4], dark: true });
};

/* handle of the PKZ and PKE: lies flat when off, stands up when on */
const knob = (K, x, y) => { K.circle(x, y, 11, "#1B1E21", { stroke: "#0E1113", strokeWidth: 0.4 }); K.circle(x, y, 9.4, "#2A2E31"); return { t: "rotary", x, y, d: "M-13.8 -2.6Q-14.6 0 -13.8 2.8L-8 3.6H8L16.4 3V-3L8 -3.6H-8Z", fill: "#303438" }; };
const arc = (K, x, y) => { K.path(`M${x - 13.2} ${y + 2.4}A13.4 13.4 0 0 1 ${x + 2} ${y - 13.3}`, "none", { stroke: "#8D9395", strokeWidth: 1.1 }); K.line(x + 5.6, y - 14.6, x + 5.6, y - 11.4, GREY, 0.6); K.circle(x - 12.3, y + 8.2, 1.4, "none", { stroke: GREY, strokeWidth: 0.5 }); };
function breakerPoints(K, X, yl, yt, r) {
  X.forEach((x, i) => { const n = i + 1; K.screw(x, yl, r); K.screw(x, yt, r); K.point(2 * i, x, yl, `L${n}`, "ac", `${2 * n - 1}/L${n} — supply in`, 3.7); K.point(2 * i + 1, x, yt, `T${n}`, "ac", `${2 * n}/T${n} — protected, to the contactor or motor`, 3.7); });
}

/* PKZM0: 45 × 93 mm */
function pkzm0() {
  const K = start(45, 93), x = onDrawing(160, 483, 45), y = onDrawing(125, 720, 93), X = [8.7, 22.5, 36.3];
  K.rect(0.6, 0, 43.8, 93, WHITE, { rx: 0.6, ...line }); for (const a of [2, 19, 33]) K.rect(a, 0, 9.4, 1.2, BLACK);
  X.forEach((v, i) => { K.text(v - 3.8, 4.8, `${2 * i + 1}`, 2.6); K.text(v + 3.8, 4.8, `L${i + 1}`, 2.6); K.text(v - 4.6, 91.6, `${2 * i + 2}`, 2.6); K.rect(v - 2.4, 89.6, 4.6, 2.6, HOLE); K.text(v + 4.8, 91.6, `T${i + 1}`, 2.6); });
  K.rect(0, y(295), 45, y(628) - y(295), "#F1F3F2", { rx: 0.5, ...line }); K.rect(0, y(295), 45, 3.6, SHADE);
  eaton(K, 2.2, y(376), 5); K.text(2.4, y(397), "PKZM0-", 2.6, { mid: false }); K.text(2.4, y(414), "XTPR    BC1", 2.4, { mid: false }); K.rect(x(348), y(347), x(466) - x(348), 7.4, "#F8FAF9", line);
  K.text(2.4, y(432), "In=", 2.2, { mid: false }); arc(K, 25, y(508)); K.circle(x(402), y(442), 1.2, HOLE);
  K.circle(x(206), y(489), 4.7, "#E2A92B", { stroke: "#7C5A10", strokeWidth: 0.4 }); K.path(`M${x(206) - 2} ${y(489)}h4M${x(206)} ${y(489) - 2}v4`, "none", { stroke: "#5E430A", strokeWidth: 0.8 });
  K.path(`M${x(197)} ${y(545)}L${x(210)} ${y(525)}L${x(223)} ${y(545)}Z`, "#7B8286"); K.text(x(187), y(602), "TEST", 2.1); K.rect(x(207), y(585), 2.2, 4, HOLE);
  K.rect(x(381), y(577), x(462) - x(381), 4.8, "none", { stroke: GREY, strokeWidth: 0.3 }); K.text(x(421), y(604), "+AK-PKZ0", 1.9); K.rect(x(295), y(628), 7.2, 1.5, HOLE);
  breakerPoints(K, X, y(198), y(668), 3.4);
  return K.done({ move: knob(K, 25, y(508)), field: [x(407), y(386), 5], dark: true });
}

/* PKE12 with trip block PKE-XTU-12: 45 × 101 mm */
function pke() {
  const K = start(45, 101), x = onDrawing(147, 495, 45), y = onDrawing(44, 810, 101), X = [7.9, 22, 36.1];
  K.rect(0, 0, 45, 101, WHITE, { rx: 0.6, ...line });
  X.forEach((v, i) => { K.text(v - 3.2, 3.2, `${2 * i + 1}`, 2.6); K.text(v + 4, 3.2, `L${i + 1}`, 2.6); K.text(v - 4.2, 99.8, `${2 * i + 2}`, 2.6); K.rect(v - 2.4, 97, 4.8, 3, HOLE); K.text(v + 4.4, 99.8, `T${i + 1}`, 2.6); });
  K.rect(0, 12.6, 45, y(650) - 12.6, "#F1F3F2", { rx: 0.5, ...line }); K.rect(0, 12.6, 45, 3.6, SHADE); K.rect(1, 17.2, 43, 20.4, "#DDE1E1", { rx: 1, stroke: "#B4BABC", strokeWidth: 0.4 });
  const scale = (cx, t, from, to) => { K.circle(cx, 26.8, 4.8, "#E2A92B", { stroke: "#7C5A10", strokeWidth: 0.4 }); K.path(`M${cx - 2.6} 26.8h5.2M${cx} 24.2v5.2`, "none", { stroke: "#7C5A10", strokeWidth: 0.9 }); t.forEach((s, i) => { const a = ((from + (i * (to - from)) / (t.length - 1)) * Math.PI) / 180; K.text(cx + 7 * Math.cos(a), 27.6 + 7 * Math.sin(a), s, 2); }); };
  scale(12, ["12", "3", "4", "5", "7", "9"], 160, 450); scale(32, ["5", "10", "15", "20"], 180, 290); K.text(40.2, 23.4, "TEST", 1.8); K.text(40.2, 25.4, "TRIP", 1.8); K.text(38.6, 34.6, "CLASS", 2.4);
  eaton(K, 0.8, 42.2, 5); K.rect(x(387), y(335), 12.8, 3.6, SHADE); K.text(x(437), y(335) + 2.6, "PKE-XTU-12", 2.1);
  K.rect(0.4, 46.4, 7.6, 7.6, "#DDE1E1", line); K.rect(1.2, 50, 5.4, 2.6, WHITE, line); code(K, x(452), y(425), 1);
  arc(K, 25, 60.8); K.circle(x(412), y(429), 1.2, HOLE);
  K.text(0.8, 65.6, "PKE12", 2.6, { mid: false }); K.text(0.8, 68.6, "XTPE012B", 2.2, { mid: false }); K.rect(1, 71.2, 12, 5.8, "#F8FAF9", line); K.text(17.4, 75.4, "reset", 2.6);
  K.rect(x(291), y(650), 7.8, 6, HOLE);
  breakerPoints(K, X, 8.2, 92, 3.1);
  return K.done({ move: knob(K, 25, 60.8), field: [7, 75.7, 4], dark: true });
}

/* FAZ miniature circuit breakers: 17.5 mm a pole, 80 mm high */
const faz = (poles) => () => {
  const W = 17.5 * poles, K = start(W, 80);
  K.rect(0, 0, W, 80, WHITE, { rx: 0.5, ...line });
  for (let i = 0; i < poles; i++) {
    const o = 17.5 * i, s = poles > 1 ? i + 1 : "";
    K.rect(o + 0.15, 21.3, 17.2, 47.9, "#F5F7F6", line);
    K.rect(o + 0.8, 33, 15.9, 19.4, SHADE, line); K.rect(o + 5.2, 34, 7.2, 17.4, "#2A2E31");
    K.path(`M${o + 0.3} 56.4L${o + 13.6} 59.4V60.4L${o + 0.3} 63.4Z`, "#DFE2E2", line); K.path(`M${o + 6.4} 58.6L${o + 11.6} 59.9L${o + 6.4} 61.2Z`, "#C8323A");
    K.screw(o + 9.1, 10.6, 4); K.screw(o + 9.1, 74, 3.9); K.text(o + 15.4, 8.6, `${2 * i + 1}`, 3.2); K.text(o + 15.4, 78.6, `${2 * i + 2}`, 3.2);
    if (i) K.line(o, 0, o, 80, "#6B7276", 0.4);
    K.point(2 * i, o + 9.1, 10.6, `L${s}`, "ac", `${2 * i + 1} — supply in`, 4); K.point(2 * i + 1, o + 9.1, 74, `T${s}`, "ac", `${2 * i + 2} — protected`, 4);
  }
  eaton(K, 2.4, 29.6, 3.6, { fill: BRAND }); K.text(1.4, 55.2, "~415V", 1.7, { mid: false }); K.text(16.8, 55.2, "In=16A", 1.8, { end: true, mid: false });
  K.text(1.8, 65.8, "xEffect", 2, { mid: false, fill: BRAND }); K.text(1.8, 68.6, `FAZ-C16/${poles}`, 2.6, { mid: false });
  return K.done({ move: { t: "toggle", x: 0.4, n: poles, pitch: 17.5, w: 16.7, y: 33.2, h: 6.4, to: 12.4, fill: "#24272A" } });
};
const faz1 = faz(1), faz2 = faz(2), faz3 = faz(3);

/* NZM moulded-case breakers, sizes 1 … 3 */
const nzm = (W, H, pitch, q) => () => {
  const K = start(W, H), X = [-1, 0, 1].map((i) => W / 2 + i * pitch), u = W / 90, GAP = "#3A3F43";
  K.rect(0, 0, W, H, GAP, { rx: 1 });
  X.forEach((x) => { for (const y of [0, H - q.cap]) K.rect(x - pitch / 2 + 1.4 * u, y + 0.6, pitch - 2.8 * u, q.cap - 1.2, WHITE, { rx: 0.8, ...line }); });
  for (const i of [-0.5, 0.5]) for (const y of [q.cap * 0.5, H - q.cap * 0.5]) K.circle(W / 2 + i * pitch, y, 2.2 * u, "#A9AFB4", { stroke: "#5B6166", strokeWidth: 0.3 });
  K.rect(0, q.cap, W, H - 2 * q.cap, WHITE, { rx: 0.8, ...line }); if (q.split) K.line(0, q.split, W, q.split, EDGE, 0.5);
  q.screws.forEach(([a, b]) => { K.circle(a, b, 2.6 * u, "#A9AFB4", { stroke: "#5B6166", strokeWidth: 0.3 }); K.path(`M${a - 1.4 * u} ${b}h${2.8 * u}M${a} ${b - 1.4 * u}v${2.8 * u}`, "none", { stroke: "#4A5055", strokeWidth: 0.7 }); });
  const [tx0, tx1, ty0, ty1] = q.win, th = ty1 - ty0;
  K.rect(tx0 - 2.4, ty0 - 2, tx1 - tx0 + 4.8, th + 4, SHADE, { rx: 1, ...line }); K.rect(tx0, ty0, tx1 - tx0, th, "#C3C8CA", line);
  K.text(tx1 + 4, ty0 + 5.5 * u, "ON", 5 * u, { mid: false }); K.text(tx1 + 4, ty0 + th * 0.56, "TRIP", 2.4 * u, { mid: false }); K.text(tx1 + 4, ty1, "OFF", 5 * u, { mid: false });
  K.rect(tx0 - 7 * u, ty0 + 1, 1 * u, 4.4 * u, GREY); K.circle(tx0 - 6.5 * u, ty1 - 2 * u, 1.8 * u, "none", { stroke: GREY, strokeWidth: 0.6 });
  eaton(K, 2.6 * u, ty0 + 4 * u, 5.4 * u, { fill: BRAND });
  ["Ue = 690 V AC", "Ui = 690 V", "IEC/EN 60947"].forEach((t, i) => K.text(2.6 * u, ty0 + (10 + 4.4 * i) * u, t, 2.7 * u, { mid: false }));
  K.text(2.6 * u, ty1 - 5.6 * u, "xEffect", 2.8 * u, { mid: false, fill: BRAND }); K.text(2.6 * u, ty1, q.name, 5.2 * u, { mid: false });
  const [p0, p1] = q.trip, ph = p1 - p0, py = p0 + ph * 0.5; K.rect(2.6 * u, p0, W - 5.2 * u, ph, "#DDE2E2", { rx: 1, stroke: "#A9B0B3", strokeWidth: 0.5 });
  for (const [a, f] of [[0.17, "#E2A92B"], [0.83, "#D8484E"]]) { K.circle(W * a, py, 3.6 * u, f, { stroke: "#5E430A", strokeWidth: 0.4 }); K.path(`M${W * a - 2 * u} ${py}h${4 * u}`, "none", { stroke: "#3A2A08", strokeWidth: 0.9 * u }); }
  K.text(W / 2, py + 1.4 * u, q.type, 3.6 * u);
  X.forEach((x, i) => { const n = i + 1, r = 4 * Math.min(u, 1.25); for (const y of [q.hole, H - q.hole]) K.circle(x, y, r * 0.8, HOLE, { stroke: "#8D9395", strokeWidth: 0.5 }); K.point(2 * i, x, q.hole, `L${n}`, "ac", `Pole ${n}, top — supply in`, r); K.point(2 * i + 1, x, H - q.hole, `T${n}`, "ac", `Pole ${n}, bottom — protected`, r); });
  return K.done({ move: { t: "toggle", x: tx0 + 1, n: 1, pitch: 0, w: tx1 - tx0 - 2, y: ty0 + 1, h: th * 0.4, to: th * 0.6 - 2, fill: "#2A2624" } });
};
const nzm1 = nzm(90, 145, 30, { name: "NZM 1", type: "NZM N1-A100", cap: 16.5, hole: 9, split: 60, screws: [[30, 46], [60, 46]], win: [34, 56, 64, 98], trip: [106, 126] });
const nzm2 = nzm(105, 184, 35, { name: "NZM 2", type: "NZM N2-A250", cap: 27, hole: 13, screws: [[35, 33], [70, 33]], win: [39, 66, 44, 104], trip: [128, 154] });
const nzm3 = nzm(140, 275, 45, { name: "NZM 3", type: "NZM N3-AE630", cap: 29.5, hole: 15, split: 152, screws: [[46, 46], [94, 46], [36, 170], [104, 170]], win: [51, 89, 68, 142], trip: [194, 242] });

/* P and T0 main switches for the front panel: plate p × p mm. The terminals
 * sit behind the plate; their rows are folded out above and below it */
const panelSwitch = (p, rear, pitch) => () => {
  const F = 11, u = p / 65, K = start(p + 3 * u, p + 2 * F), c = (p + 3 * u) / 2, cy = F + p / 2, RED = "#D5282F", DEEP = "#BC1F26", YEL = "#F6CF1B", X = [c - pitch, c, c + pitch];
  for (const y of [0, F + p]) K.rect(c - rear / 2, y, rear, F, BLACK, { rx: 0.5 });
  X.forEach((x, i) => { K.screw(x - 2.6, 5.5, 3.3); K.text(x + 3.2, 6.6, `${2 * i + 1}`, 3.2, { fill: "#E6EAED" }); K.screw(x - 2.6, F + p + 5.5, 3.3); K.text(x + 3.2, F + p + 6.6, `${2 * i + 2}`, 3.2, { fill: "#E6EAED" }); });
  K.rect(c - p / 2, F, p, p, YEL, { rx: 1, stroke: "#B8950B", strokeWidth: 0.4 });
  K.circle(c, cy, 33.6 * u, RED, { stroke: "#8E1219", strokeWidth: 0.5 }); K.circle(c, cy, 26.4 * u, DEEP, { stroke: "#8E1219", strokeWidth: 0.3 });
  const T = (x, y, t, s, o) => K.text(c + x * u, cy + y * u, t, s * u, o), arrow = { stroke: "#E8787C", strokeWidth: 0.8 * u };
  T(-3.4, -17.2, "I", 4.4, { fill: "#FFFFFF", bold: true }); T(2.8, -17.2, "ON", 4.4, { fill: "#FFFFFF" }); T(-3.2, 21.2, "O", 3.2, { fill: "#FFFFFF", bold: true }); T(1.8, 21.2, "OFF", 3, { fill: "#FFFFFF" });
  K.path(`M${c - 19 * u} ${cy - 7.6 * u}Q${c - 17 * u} ${cy - 15 * u} ${c - 9.4 * u} ${cy - 17.4 * u}M${c - 19 * u} ${cy + 7.6 * u}Q${c - 17 * u} ${cy + 15 * u} ${c - 9.4 * u} ${cy + 17.4 * u}`, "none", arrow);
  K.rect(c - 24 * u, cy - 4.8 * u, 7.6 * u, 9.6 * u, YEL, { rx: 2.4 * u }); T(-20.2, -0.2, "O", 4.4, { fill: "#2A2412", bold: true }); T(-20.2, 3.6, "OFF", 3, { fill: "#2A2412", bold: true });
  K.text(c + p / 2 - 1.2, F + p - 1.6, "EATON", 3.6 * u, { mid: false, end: true, bold: true, fill: "#2A2412" });
  mains(K, X.map((x) => x - 2.6), 5.5, F + p + 5.5, [0, 3], 3.6);
  return K.done({ move: { t: "rotary", x: c, y: cy, len: u, d: "M-14.8 0L-7.5 -6.8Q12 -5.2 32.4 -6.6Q33.8 0 32.4 6.6Q12 5.2 -7.5 7.4Z", fill: "#DE363C", mark: "M2.4 0a2.4 2.4 0 1 0 -4.8 0a2.4 2.4 0 1 0 4.8 0z" } });
};
const p1 = panelSwitch(65, 49, 15.6), p3 = panelSwitch(87, 72, 22), t0 = panelSwitch(65, 49, 15.6);

/* EMS2 electronic motor starter: 22.5 × 99 mm; its push-in terminals sit on the
 * sloping ends and are folded out above and below the front */
function ems2() {
  const TOP = 27, BOT = 18.6, K = start(22.5, 99 + TOP + BOT), y = (v) => TOP + v, ORANGE = "#E8762B";
  K.rect(0, 0, 22.5, TOP, "#DDE0DF", line); K.rect(0, TOP + 99, 22.5, BOT, "#DDE0DF", line);
  K.rect(0, TOP, 22.5, 99, "#E4E6E4", { rx: 0.6, ...line }); K.rect(1.2, y(10.6), 20.1, 81, "#C9CCC9", line); K.rect(2.4, y(5.6), 17.6, 2.6, SHADE, line); K.rect(2.4, y(93.4), 17.6, 2.6, SHADE, line);
  const table = (rows, y0) => { rows.forEach((r, j) => { K.line(1.2, y(y0 + 2.5 * j), 21.3, y(y0 + 2.5 * j), "#7B8286", 0.2); r.forEach((t, i) => K.text(4 + i * 5.2, y(y0 + 2 + 2.5 * j), t, 1.9, { fill: "#2B3136" })); }); };
  table([["A1", "A2", "ON"], ["MAN", "RES", "AUT"], ["98", "95", "96"]], 10.8);
  K.dial(12, y(25.4), 4, "#4A5157"); for (let i = 0; i < 9; i++) { const a = ((140 + i * 32.5) * Math.PI) / 180; K.line(12 + 4.4 * Math.cos(a), y(25.4) + 4.4 * Math.sin(a), 12 + 5.4 * Math.cos(a), y(25.4) + 5.4 * Math.sin(a), "#2B3136", 0.3); }
  K.rect(1.9, y(34.4), 18.6, 9.4, "#D6D9D6", { rx: 0.8, stroke: "#2B3136", strokeWidth: 0.4 });
  const dark = { mid: false, fill: "#2B3136" };
  [["PWR", 47.4], ["ERR", 55], ["", 58.8], ["ON", 62.6]].forEach(([t, v], i) => { K.rect(5.6, y(v) - 1.1, 2.4, 2.2, i ? "#26313B" : "#4CC07A", { stroke: "#2B3136", strokeWidth: 0.2 }); K.text(9, y(v) + 0.9, t, 2.4, dark); });
  K.circle(9, y(68.6), 2.4, "#15181B"); K.text(12.2, y(69.4), "RESET", 2.1, dark); K.text(20.4, y(66), "EMS2-DO-T-", 1.9, { rot: -90, mid: false, fill: "#2B3136" }); eaton(K, 2.8, y(76.2), 4.2, { fill: "#2B3136" }); K.rect(1.6, y(78.2), 19.4, 6, "#E9EBEA");
  table([["2 T1", "4 T2", "6 T3"], ["1 L1", "3 L2", "5 L3"]], 86.2);
  const X = [4.2, 11.25, 18.3];
  const p = (slot, c, v, t, label, role, tip) => { K.rect(X[c] - 2.2, v - 2.6, 4.4, 1.8, ORANGE, { rx: 0.3, stroke: "#9C4A12", strokeWidth: 0.2 }); K.circle(X[c], v + 1, 1.5, "#15181B", { stroke: "#7B8286", strokeWidth: 0.3 }); K.text(X[c], v - 3.4, t, 2.1, { fill: "#2B3136" }); K.point(slot, X[c], v, label, role, tip, 2.8); };
  p(0, 0, 6.2, "A1", "A1", null, "A1 — supply (24 V DC)"); p(1, 1, 6.2, "A2", "A2", "gnd", "A2 — 0 V"); p(8, 2, 6.2, "ON", "ON", "di", "ON — start (24 V runs the motor)");
  p(9, 0, 14.8, "MAN", "MAN", null, "MAN — reset by hand after a trip"); p(10, 1, 14.8, "RES", "RES", null, "RES — reset"); p(11, 2, 14.8, "AUT", "AUT", null, "AUT — automatic reset after a trip");
  p(14, 0, 23.4, "98", "98", null, "98 — fault contact (NO), closes on a fault"); p(12, 1, 23.4, "95", "95", null, "95 — fault contact, common"); p(13, 2, 23.4, "96", "96", null, "96 — fault contact (NC), opens on a fault");
  [0, 1, 2].forEach((i) => { p(5 + i, i, y(99) + 6.2, `${2 * i + 2} T${i + 1}`, `T${i + 1}`, "ac", `${2 * i + 2}/T${i + 1} — to the motor`); p(2 + i, i, y(99) + 14.8, `${2 * i + 1} L${i + 1}`, `L${i + 1}`, "ac", `${2 * i + 1}/L${i + 1} — supply`); });
  return K.done({ led: [6.8, y(62.6), 0.9], err: [6.8, y(55), 0.9], field: [11.2, y(40.8), 4], dark: true });
}

const maker = "Eaton", NO3 = ["Main contacts", "3 NO"], NO1 = ["Auxiliary contacts", "1 NO"], SC = ["Terminals", "Screw"];
const FOLDED = "The terminals are folded out: on the real part they face up and down, or sit behind the plate.";
const f1 = (type, xt, w) => ({ draw: dilm1(type, xt), mm: [45, 68, 75], rows: [["Coil", `24 V DC, ${w} W`], NO3, NO1, SC] });
const f2 = (type, xt) => ({ draw: dilm2(type, xt), mm: [45, 85, 97], rows: [["Coil", "24–27 V DC, 12 W pick-up, 0.9 W hold"], NO3, NO1, SC] });
const f4 = (type, xt, w) => ({ draw: dilm4(type, xt), mm: [90, 170, 160], rows: [["Coil", `24–27 V DC, ${w}`], NO3, ["Auxiliary contacts", "None; add-on blocks"], SC] });
const M9 = f1("DIL M9-10", "XTCE009B10", 4.5), M18 = f2("DIL M17-10", "XTCE018C10"), M32 = f2("DIL M32-10", "XTCE032C10");
const PANEL = { maker, notes: [FOLDED], inferred: ["where each terminal sits behind the plate"] };
export const EATON_GEAR = {
  "EATON-DILM": { maker, ...M9, by: { 7: f1("DIL M7-10", "XTCE007B10", 3), 12: f1("DIL M12-10", "XTCE012B10", 4.5), 25: f2("DIL M25-10", "XTCE025C10"), 38: f2("DIL M38-10", "XTCE038C10") } },
  "EATON-XTCE": { maker, ...M9, by: { "0018": M18, "0032": M32 }, notes: ["XTCE is the North American number of the DILM contactor; both are printed on the part."] },
  "EATON-DILM-BIG": { maker, draw: dilm3("DIL M65", "XTCE065D"), mm: [55, 115, 132.1], rows: [["Coil", "24–27 V DC, 24 W pick-up, 1 W hold"], NO3, ["Auxiliary contacts", "None; add-on blocks"], SC],
    by: { 95: f4("DIL M95", "XTCE095F", "90 W pick-up, 1.5 W hold"), 150: f4("DIL M150", "XTCE150G", "149 W pick-up, 1.9 W hold") } },
  "EATON-EMS": { maker, draw: ems2, mm: [22.5, 99, 114.5], trip: true, rows: [["Supply", "24 V DC"], ["Trip class", "10"], ["Auxiliary contacts", "1 changeover (fault)"], ["Terminals", "Push-in"]], notes: [FOLDED], inferred: ["the order of the folded-out terminals, and how MAN, RES and AUT are used"], sim: { start: "ON", supply: ["A1", "A2"] } },
  "EATON-PKZ": { maker, draw: pkzm0, mm: [45, 93, 76], rows: [["Setting range", "6.3–10 A"], ["Trip class", "10 A"], ["Auxiliary contacts", "None"], SC] },
  "EATON-PKE": { maker, draw: pke, mm: [45, 101, 102.5], rows: [["Setting range", "3–12 A"], ["Trip class", "5, 10, 15 or 20"], ["Auxiliary contacts", "None"], SC] },
  "EATON-FAZ": { maker, draw: faz1, mm: [17.5, 80, 75.5], rows: [["Characteristic", "C, 16 A"], ["Breaking capacity", "10 kA (IEC 60898), 15 kA (IEC 60947-2)"], SC], by: { 2: { draw: faz2, mm: [35, 80, 75.5], poles: 2 }, 3: { draw: faz3, mm: [52.5, 80, 75.5], poles: 3 } } },
  "EATON-NZM": { maker, draw: nzm1, mm: [90, 145, 88], rows: [["Breaking capacity", "50 kA at 400/415 V"], ["Overload setting", "80–100 A"], ["Terminals", "Box terminals"]],
    by: { 2: { draw: nzm2, mm: [105, 184, 149], rows: [["Breaking capacity", "50 kA at 400/415 V"], ["Overload setting", "200–250 A"], SC] }, 3: { draw: nzm3, mm: [140, 275, 166], rows: [["Breaking capacity", "50 kA at 400/415 V"], ["Overload setting", "315–630 A, electronic"], SC] } } },
  "EATON-P1": { ...PANEL, draw: p1, mm: [65, 70, 120], rows: [["Current", "32 A"], ["Motor", "15 kW at 400 V"], ["Mounting", "In the door or front panel"]] },
  "EATON-P3": { ...PANEL, draw: p3, mm: [90, 90, 130], rows: [["Current", "100 A"], ["Motor", "55 kW at 400 V"], ["Mounting", "In the door or front panel"]] },
  "EATON-T0-DISC": { ...PANEL, draw: t0, mm: [65, 74, 111], rows: [["Current", "20 A"], ["Motor", "5.5 kW at 400 V"], ["Mounting", "In the door or front panel"]] },
};
