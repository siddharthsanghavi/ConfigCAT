/* Siemens SIRIUS and SENTRON switchgear, drawn in mm. Layout measured on the
 * front views in Siemens' data sheets (2026-12-18). Those prints are stretched
 * lengthwise, so each axis is scaled by its own stated dimension: see
 * onDrawing() in kit.js. */
import { onDrawing, sketch } from "./kit.js";
import { BLACK, BLUE, CARRIER, EDGE, HOLE, S00_X, TEAL, breakerS00, contactorS00, overloadS00, s00Face, sirius } from "./gear-sirius-s00.js";

const PALE = "#C4CDD5";
const AUX = { 13: "auxiliary contact (NO), closes with the coil", 21: "auxiliary contact (NC), opens with the coil", 31: "auxiliary contact (NC), opens with the coil", 43: "auxiliary contact (NO), closes with the coil" };
const auxTip = (n) => `${n} — ${AUX[n % 10 === 1 || n % 10 === 3 ? n : n - 1]}`;
/* a rectangle given by its corners on the drawing */
const corners = (K, x, y) => (a, b, c, d, f, o) => K.rect(x(a), y(b), x(c) - x(a), y(d) - y(b), f, o);
/* mains points: supply row and motor row; slots = [first L, first T] */
function mains(K, X, yl, yt, [l, t] = [2, 5], r = undefined) {
  X.forEach((x, i) => {
    K.point(l + i, x, yl, `L${i + 1}`, "ac", `${2 * i + 1}/L${i + 1} — main contact, supply side`, r);
    K.point(t + i, x, yt, `T${i + 1}`, "ac", `${2 * i + 2}/T${i + 1} — main contact, motor side`, r);
  });
}

/* the control block that sizes S0, S2 and S3 share, in a box of bw × bh mm:
 * auxiliary contacts 13/14 and 21/22, the coil terminals and the carrier */
function block(K, x0, y0, bw, bh, r, coil) {
  const X = onDrawing(0, 307, bw, x0), Y = onDrawing(0, 419, bh, y0), R = corners(K, X, Y);
  R(0, 0, 307, 419, BLUE, { rx: 0.5, stroke: "#1E2830", strokeWidth: 0.35 });
  R(0, 36, 192, 64, "#566C82"); R(0, 352, 192, 380, "#566C82");
  R(192, 0, 226, 419, "#34434F"); R(203, 0, 213, 419, HOLE);
  K.plate(X(76), Y(0.5), X(185) - X(76), Y(33) - Y(0), "SIEMENS", TEAL);
  K.text(X(268), Y(184), "SIRIUS", 3.1, { fill: PALE });
  K.path(`M${X(51)} ${Y(134)}H${X(91)}V${Y(237)}H${X(64)}V${Y(172)}H${X(51)}Z`, HOLE);
  R(99, 125, 149, 237, HOLE, { rx: 0.4 });
  K.path(`M${X(159)} ${Y(134)}H${X(185)}V${Y(291)}H${X(177)}V${Y(237)}H${X(159)}Z`, HOLE);
  R(261, 104, 283, 150, HOLE); R(261, 268, 283, 314, HOLE);
  R(19, 246, 156, 300, BLUE, { stroke: "#1E2830", strokeWidth: 0.3 }); R(156, 251, 167, 300, "#3F5163");
  const s = (u, v, t, tu, tv) => { K.screw(X(u), Y(v), r); K.text(X(tu), Y(tv), t, r * 0.62); };
  s(39, 65, "13NO", 88, 88); s(154, 65, "21NC", 108, 58);
  s(39, 352, "14NO", 88, 344); s(154, 352, "22NC", 108, 374);
  s(268, 65, coil[0], 268, 28); s(268, 352, coil[1], 268, 404);
  K.point(0, X(268), Y(65), "A1", null, `${coil[0]} — coil (${coil[2]})`, r);
  K.point(1, X(268), Y(352), "A2", "gnd", `${coil[1]} — coil (0 V)`, r);
  [[13, 39, 65], [14, 39, 352], [21, 154, 65], [22, 154, 352]].forEach(([n, u, v], i) => K.point(8 + i, X(u), Y(v), `${n}`, null, auxTip(n), r));
  return { move: { t: "carrier", x: X(110), y: Y(190), w: X(138) - X(110), h: Y(228) - Y(190), to: bh * 0.03 }, field: [X(87), Y(283), bh * 0.062] };
}

/* SIRIUS 3RT2, size S0: 45 × 85 mm */
function contactorS0() {
  const K = sketch(45, 85), y = onDrawing(0, 889, 85), X = [8.3, 22.7, 37];
  K.rect(0, 0, 45, 85, "#394857", { rx: 0.7, stroke: EDGE, strokeWidth: 0.25 });
  K.rect(0, 0, 45, y(157), BLUE, { rx: 0.7 }); K.rect(0, y(734), 45, 85 - y(734), BLUE, { rx: 0.7 });
  X.forEach((x, i) => {
    K.screw(x, y(118), 3.9); K.screw(x, y(774), 3.9);
    K.text(x, y(68), `${2 * i + 1}/L${i + 1}`, 2.6); K.text(x, y(850), `${2 * i + 2}/T${i + 1}`, 2.6);
  });
  const f = block(K, 0.2, y(161), 44.6, y(730) - y(161), 2.9, ["A1+", "A2−", "24 V DC"]);
  mains(K, X, y(118), y(774), undefined, 3.9);
  return K.done(f);
}

/* SIRIUS 3RT2, size S2: 55 × 114 mm */
function contactorS2() {
  const K = sketch(55, 114), x = onDrawing(39, 413, 55), y = onDrawing(14, 874, 114), X = [x(108), x(226), x(344)];
  [[54, 160], [174, 279], [295, 410]].forEach(([a, b]) => { K.rect(x(a), 0, x(b) - x(a), 5, BLACK); K.rect(x(a), 109, x(b) - x(a), 5, BLACK); });
  K.rect(0, y(36), 55, y(853) - y(36), BLUE, { rx: 0.6, stroke: EDGE, strokeWidth: 0.25 });
  K.rect(0, y(165), 55, y(722) - y(165), "#465A6E"); K.line(0, y(165), 55, y(165)); K.line(0, y(722), 55, y(722));
  X.forEach((v, i) => { K.screw(v, y(110), 4.3); K.screw(v, y(777), 4.3); K.text(v, y(66), `${2 * i + 1}/L${i + 1}`, 2.9); K.text(v, y(836), `${2 * i + 2}/T${i + 1}`, 2.9); });
  K.text(54, y(700), "3RT20", 2.2, { end: true, mid: false });
  const f = block(K, x(106), y(235), x(413) - x(106) - 0.2, y(654) - y(235), 2.9, ["A1", "A2", "20–33 V AC/DC"]);
  mains(K, X, y(110), y(777), undefined, 4.3);
  return K.done(f);
}

/* SIRIUS 3RT2, size S3: 70 × 140 mm */
function contactorS3() {
  const K = sketch(70, 140), x = onDrawing(15, 399, 70), y = onDrawing(24, 875, 140), X = [x(82), x(206), x(330)];
  K.rect(0, 0, 70, 140, BLACK, { rx: 0.6 });
  K.rect(0, y(70), 70, y(824) - y(70), BLUE, { rx: 0.5, stroke: EDGE, strokeWidth: 0.25 });
  K.rect(0, y(172), 70, y(720) - y(172), "#465A6E"); K.line(0, y(172), 70, y(172)); K.line(0, y(720), 70, y(720));
  X.forEach((v, i) => {
    K.rect(v - 6.8, y(46), 13.6, 4, "#3A4147"); K.rect(v - 6.8, y(826), 13.6, 4, "#3A4147");
    K.screw(v, y(133), 4.4); K.screw(v, y(764), 4.4); K.text(v, y(96), `${2 * i + 1}/L${i + 1}`, 2.9); K.text(v, y(813), `${2 * i + 2}/T${i + 1}`, 2.9);
  });
  K.screw(x(268), y(201), 2.8); K.screw(x(144), y(693), 2.8);
  K.rect(x(57), y(275), 9.5, 3.2, HOLE); K.rect(x(57), y(599), 9.5, 3.2, HOLE);
  K.rect(x(45), y(472), 7, 15, "#E6EAED"); for (let i = 0; i < 24; i++) K.rect(x(45) + 0.8 + (i % 4) * 1.5, y(472) + 1 + ((i * 7) % 12) * 1.1, 0.9, 0.9, "#22282D");
  K.text(69, y(672), "3RT20", 2.2, { end: true, mid: false });
  const f = block(K, x(152), y(270), x(398) - x(152), y(622) - y(270), 2.9, ["A1", "A2", "20–33 V AC/DC"]);
  mains(K, X, y(133), y(764), undefined, 4.4);
  return K.done(f);
}

/* SIRIUS 3RT1 with busbar connections, sizes S6 (120 × 172) and S10 (145 × 210).
 * q: x of the lugs, lug width, the cover, the coil unit and the side contacts
 * as read from the drawing */
function contactorBar(W, H, q) {
  const K = sketch(W, H), x = onDrawing(q.x[0], q.x[1], W), y = onDrawing(q.y[0], q.y[1], H), R = corners(K, x, y);
  R(q.x[0], q.back[0], q.x[1], q.back[1], BLACK, { rx: 1 });
  R(q.coil[0], q.y[0], q.coil[1], q.cover[1] + 5, BLUE, { stroke: EDGE, strokeWidth: 0.3 });
  const X = q.lugs.map(x), lw = x(q.lw) - x(0);
  X.forEach((v) => { K.lug(v, y(q.hole[0]), lw, y(q.lug[0]), y(q.cover[1]) + 1, q.r); K.lug(v, y(q.hole[1]), lw, y(q.cover[3]) - 1, y(q.lug[1]), q.r); });
  // side contacts: 21 / 13 / 14 / 22 on the left, 31 / 43 / 44 / 32 on the right
  const SLOT = { 13: 8, 14: 9, 21: 10, 22: 11, 31: 12, 32: 13, 43: 14, 44: 15 }, sr = 3.1;
  [[21, 13, 14, 22], [31, 43, 44, 32]].forEach((col, c) => {
    const cx = x(q.aux[c]), edge = x(c ? q.cover[2] : q.cover[0]);
    K.rect(c ? edge - 1 : 0.2, y(q.auxY[0]) - 6, c ? W - edge + 0.8 : edge + 0.8, y(q.auxY[3]) - y(q.auxY[0]) + 12, "#3B4C5C", { stroke: EDGE, strokeWidth: 0.3 });
    col.forEach((n, i) => {
      const cy = y(q.auxY[i]);
      K.screw(cx, cy, sr); K.text(cx, cy + (i > 1 ? -3.7 : 5.4), `${n}${n % 10 < 3 ? "NC" : "NO"}`, 1.9);
      K.point(SLOT[n], cx, cy, `${n}`, null, auxTip(n), sr);
    });
  });
  const [c0, c1, c2, c3] = q.cover;
  R(c0, c1, c2, c3, BLUE, { rx: 0.6, stroke: EDGE, strokeWidth: 0.35 });
  const cy = y(c1), ch = y(c3) - cy, cx = x((c0 + c2) / 2), cw = x(c2) - x(c0);
  for (const a of [2.6, cw - 2.6]) for (const b of [2.8, ch - 2.8]) K.circle(x(c0) + a, cy + b, 1.5, "#A9AFB4", { stroke: "#222", strokeWidth: 0.3 });
  X.forEach((v, i) => { const tx = Math.max(x(c0) + 11, Math.min(x(c2) - 11, v)); K.text(tx, cy + 6, `${2 * i + 1}/L${i + 1}`, 3.4); K.text(tx, cy + ch - 2.4, `${2 * i + 2}/T${i + 1}`, 3.4); });
  K.plate(cx - 12.5, cy + ch * 0.105, 25, 5.6, "SIEMENS", TEAL); K.text(x(c2) - 13, cy + ch * 0.14, "SIRIUS", 3.4, { fill: PALE });
  const ww = cw * 0.36, wx = cx - ww / 2, wy = cy + ch * 0.365, wh = ch * 0.255, cell = ww / 4;
  for (const s of [-1, 1]) for (const b of [0.285, 0.72]) { K.circle(cx + s * ww * 0.45, cy + ch * b, 4, "#5E758C", { stroke: EDGE, strokeWidth: 0.3 }); K.circle(cx + s * ww * 0.45, cy + ch * b, 2, "#A9AFB4", { stroke: "#333", strokeWidth: 0.3 }); }
  K.rect(wx, wy, ww, wh, HOLE, { rx: 0.5 });
  [0, 1, 2, 3].forEach((i) => { K.rect(wx + (i + 0.22) * cell, wy + wh * 0.08, cell * 0.56, wh * 0.82, "#39434C"); K.text(wx + (i + 0.5) * cell, cy + ch * 0.225, `${5 + i}`, 2.6); });
  K.text(cx, cy + ch * 0.815, "3RT1", 3.6); K.rect(wx, cy + ch * 0.825, ww, ch * 0.06, "#5E758C", { stroke: "#1E2830", strokeWidth: 0.3 });
  q.coilX.forEach((v, i) => { K.screw(x(v), y(q.coilY), 4); K.text(x(v) + (i ? -6.5 : 6.5), y(q.coilY) + 1.2, i ? "A2" : "A1", 3); });
  K.point(0, x(q.coilX[0]), y(q.coilY), "A1", null, "A1 — coil (23–26 V AC/DC)", 4); K.point(1, x(q.coilX[1]), y(q.coilY), "A2", "gnd", "A2 — coil (0 V)", 4);
  mains(K, X, y(q.hole[0]), y(q.hole[1]), undefined, 4.6);
  return K.done({ move: { t: "carrier", n: 4, pitch: cell, x: wx + cell * 0.3, y: wy + wh * 0.4, w: cell * 0.4, h: wh * 0.22, to: wh * 0.13 }, field: [cx, cy + ch * 0.87, ch * 0.05] });
}
const contactorS6 = () => contactorBar(120, 172, { x: [99, 439], y: [64, 609], back: [107, 609], coil: [196, 342], cover: [127, 184, 410, 530], lugs: [163, 269, 373], lw: 48, lug: [108, 606], hole: [136, 577], r: 4.5, aux: [112, 424], auxY: [265, 310, 405, 449], coilX: [216, 321], coilY: 92 });
const contactorS10 = () => contactorBar(145, 210, { x: [28, 531], y: [67, 885], back: [117, 885], coil: [175, 385], cover: [63, 252, 496, 748], lugs: [113, 280, 446], lw: 86, lug: [130, 872], hole: [178, 823], r: 5.5, aux: [46, 514], auxY: [390, 443, 558, 612], coilX: [196, 363], coilY: 101 });

/* 3RA23: two S00 contactors wired for reversing, with interlock */
function reversingS00() {
  const K = sketch(90, 68), oy = 7, X = S00_X, t = 11.2 + oy, b = 46.9 + oy;
  K.rect(0, 0, 30, 10, BLACK); [3, 11, 19].forEach((x) => K.rect(x, 0.5, 5, 8, "#2E3439"));
  K.rect(30.5, 4.4, 58, 6, BLACK, { rx: 0.6 }); K.rect(0, 62, 90, 6, BLACK, { rx: 0.5 });
  [0, 45].forEach((ox) => K.at(ox, oy, () => s00Face(K, ["21NC", "22NC"])));
  K.text(22.5, 67.3, "Q11", 2.4); K.text(67.5, 67.3, "Q12", 2.4);
  K.point(0, 45 + X[3], b, "22/Q12", null, "22 of Q12 — command FORWARD: feeds the coil of Q11 through the interlock");
  K.point(1, 45 + X[4], b, "A2", "gnd", "A2− — both coils, 0 V");
  mains(K, X.slice(0, 3), t, b);
  K.point(8, X[3], b, "22/Q11", null, "22 of Q11 — command REVERSE: feeds the coil of Q12 through the interlock");
  const c = { ...CARRIER, y: CARRIER.y + oy };
  return K.done({ move: [c, { ...c, x: c.x + 45, second: true }], field: [12.6, 38.6 + oy, 3.4], field2: [57.6, 38.6 + oy, 3.4] });
}

/* 3RA24: three S00 contactors and their function modules for star-delta starting */
function starDeltaS00() {
  const K = sketch(135, 68), oy = 6.7, X = S00_X, t = 11.2 + oy, b = 46.9 + oy, Q = ["Q11", "Q13", "Q12"];
  K.rect(0, 0, 69, 9, BLACK); [4, 13, 22, 49, 58].forEach((x) => K.rect(x, 0.6, 5, 7.5, "#2E3439"));
  K.rect(69, 7, 66, 3, BLACK); K.path("M91.5 9V4.5L95 1H112L116 4.5V9Z", "#2E3439"); K.rect(45, 62, 90, 6, BLACK);
  Q.forEach((q, i) => {
    const ox = 45 * i;
    K.at(ox, oy, () => s00Face(K));
    K.rect(ox + 0.2, 21.8, 44.6, 14.8, "#566C82", { rx: 0.5, stroke: EDGE, strokeWidth: 0.3 }); K.rect(ox + 0.2, 36.6, 44.6, 13.2, BLUE, { rx: 0.5, stroke: EDGE, strokeWidth: 0.3 });
    K.rect(ox + 1.6, 23, 20, 6.6, "#5E758C", { stroke: "#1E2830", strokeWidth: 0.3 }); K.rect(ox + 36.4, 23.4, 4.6, 1.6, "#A8DC3A"); K.text(ox + 15, 35.4, "3RA28", 2.4);
    K.plate(ox + 14.6, 37.2, 15.9, 3.8, "SIEMENS", TEAL); sirius(K, ox + 31.2, 40.3);
    K.text(ox + 4, 47.6, [q, `${q} Δ`, `${q} Y`][i], 3, { mid: false });
  });
  K.dial(29.2, 27.6, 3.3); K.dial(38.6, 30.6, 3.3);
  K.point(0, X[4], t, "A1", null, "A1+ — start: coil of Q11 (24 V DC)"); K.point(1, X[4], b, "A2", "gnd", "A2− — coil (0 V)");
  mains(K, X.slice(0, 3), t, b);
  [0, 1, 2].forEach((i) => K.point(8 + i, 45 + X[i], b, `T${i + 1}/Q13`, "ac", `${2 * i + 2}/T${i + 1} of Q13 — second end of a motor winding`));
  Q.forEach((q, c) => [[13, t], [14, b]].forEach(([n, y], i) => K.point(11 + 2 * c + i, 45 * c + X[3], y, c ? `${n}/${q}` : `${n}`, null, `${n} of ${q} — auxiliary contact (NO)`)));
  return K.done({ field: [11.6, 28, 3.6] });
}

/* 3RA6: compact starter, 45 × 170 mm */
function compactStarter() {
  const K = sketch(45, 170), x = onDrawing(2, 187, 45), y = onDrawing(0, 784, 170), R = corners(K, x, y), line = { stroke: EDGE, strokeWidth: 0.25 };
  R(2, 0, 187, 784, "#43566A", { rx: 0.6, ...line }); R(2, 0, 187, 72, BLUE); R(2, 72, 187, 114, "#2F3D4A");
  K.path(`M${x(24)} ${y(108)}L${x(39)} ${y(80)}L${x(54)} ${y(108)}Z`, "#F2C230"); K.text(x(118), y(92), "WARNING", 3.4); K.text(x(118), y(106), "DO NOT UNPLUG UNDER LOAD", 1.9);
  R(2, 116, 187, 236, BLUE, line); R(41, 116, 139, 236, "#465A6E");
  K.plate(x(62), y(118), x(124) - x(62), y(133) - y(118), "SIEMENS", TEAL); K.text(x(93), y(152), "SIRIUS", 3.2, { fill: PALE });
  R(51, 160, 135, 192, BLUE, { stroke: "#1E2830", strokeWidth: 0.3 }); K.text(x(163), y(135), "TRIP", 2); R(157, 140, 171, 170, HOLE); K.text(x(161), y(183), "RESET", 2); K.circle(x(171), y(206), 2.4, "#2F72C4", { stroke: "#173F78", strokeWidth: 0.5 });
  R(2, 238, 187, 484, BLUE, line); K.dial(x(149), y(292), 6.6);
  K.text(x(22), y(264), "ON I>", 2); K.text(x(22), y(298), "A1/A2", 2); R(41, 251, 52, 266, "#B9E27A"); R(41, 285, 52, 300, "#B9E27A");
  K.text(x(69), y(263), "RESET", 1.8); R(84, 252, 103, 264, HOLE); K.text(x(69), y(298), "CLASS", 1.8); R(84, 286, 103, 299, HOLE); K.text(x(94), y(277), "M A", 1.7); K.text(x(94), y(311), "10 20", 1.7);
  K.text(x(72), y(348), "TEST", 1.8); R(88, 336, 100, 350, HOLE); K.path(`M${x(67)} ${y(390)}A11 11 0 0 1 ${x(93)} ${y(355)}`, "none", { stroke: "#E6EAED", strokeWidth: 0.35 }); K.text(x(66), y(374), "TRIPPED", 1.8, { rot: -56 });
  K.text(x(170), y(366), "READY", 1.9); K.text(x(90), y(450), "OFF", 2); K.circle(x(58), y(448), 1.8, "none", { stroke: "#E6EAED", strokeWidth: 0.4 });
  K.text(x(18), y(388), "TEST", 1.8); R(8, 407, 24, 417, HOLE); K.text(x(18), y(456), "RLT0", 1.8); R(9, 463, 24, 472, HOLE);
  K.circle(x(124), y(411), 7.8, "#1B1F22", { stroke: "#0E1113", strokeWidth: 0.3 });
  R(78, 498, 108, 542, "#34434F"); R(8, 498, 16, 558, "#34434F"); R(170, 498, 182, 558, "#34434F");
  R(2, 596, 187, 660, BLUE, line); R(2, 660, 187, 716, "#465A6E", line); R(2, 716, 187, 784, BLUE);
  const X = [34, 94, 154].map(x), A = [20, 50, 80, 110, 139, 169].map(x), r1 = y(624), r2 = y(681), r = 3;
  X.forEach((v, i) => { K.screw(v, y(49), 4); K.screw(v, y(737), 4); K.text(v, y(22), `${2 * i + 1}/L${i + 1}`, 3); K.text(v, y(775), `${2 * i + 2}/T${i + 1}`, 3); });
  ["A1+", "A2−", "", "98", "95", "96"].forEach((s, i) => { K.screw(A[i], r1, r); if (s) K.text(A[i], y(656), s, 2.3); });
  ["77", "78", "13", "14", "21", "22"].forEach((s, i) => { K.screw(A[i], r2, r); K.text(A[i], y(713), s, 2.3); });
  K.point(0, A[0], r1, "A1", null, "A1+ — control (24 V AC/DC)", r); K.point(1, A[1], r1, "A2", "gnd", "A2− — control (0 V)", r);
  mains(K, X, y(49), y(737), undefined, 4);
  [13, 14, 21, 22].forEach((n, k) => K.point(8 + k, A[2 + k], r2, `${n}`, null, auxTip(n), r));
  K.point(12, A[4], r1, "95", null, "95 — overload contact, common", r); K.point(13, A[5], r1, "96", null, "96 — overload contact (NC), opens on a trip", r); K.point(14, A[3], r1, "98", null, "98 — overload contact (NO), closes on a trip", r);
  K.point(15, A[0], r2, "77", null, "77 — short-circuit signal contact (NO)", r); K.point(16, A[1], r2, "78", null, "78 — short-circuit signal contact (NO)", r);
  return K.done({ move: { t: "rotary", x: x(124), y: y(411), len: 0.95, deg: [90, 90], trip: -45 }, field: [x(93), y(182), 3.6] });
}

/* 3RF24: solid-state contactor on its heat sink. The block is 45 mm wide; the
 * heat sink grows with the current and is the taller one on the 50 A part */
const ssr = (W, H) => () => {
  const big = H > 100, K = sketch(W, H), ox = (W - 45) / 2, oy = big ? 24.5 : 0, GREY = "#D3D6D8", INK = "#2B3136";
  const sy = big ? 0 : 11.4, sh = big ? H : 81.4, X = [7.9, 22.4, 36.9];
  K.rect(0, sy, W, sh, "#1C1F22", { rx: 0.4 });
  for (let x = 2; x < W - 1; x += 5.2) K.rect(x, sy, 0.9, sh, "#3A4045");
  if (big) for (const x of [8, W - 8]) for (const y of [9, H - 9]) K.circle(x, y, 2.6, "#E6EAED", { stroke: "#555", strokeWidth: 0.3 });
  K.at(ox, oy, () => {
    K.rect(0, big ? 2.5 : 0, 45, big ? 95 : 100, GREY, { rx: 1, stroke: "#8D9499", strokeWidth: 0.3 });
    if (!big) for (const x of [7.3, 37.3]) for (const y of [4.9, 95.1]) K.circle(x, y, 2.2, "#4A5157");
    for (const x of [14.6, 30]) for (const y of [3.4, 87]) K.rect(x, y, 0.9, 9.4, "#A9AFB4");
    X.forEach((x, i) => { K.screw(x, 15.5); K.screw(x, 84.7); K.text(x, 10.8, `${2 * i + 1}/L${i + 1}`, 2.4, { fill: INK }); K.text(x, 91.4, `${2 * i + 2}/T${i + 1}`, 2.4, { fill: INK }); });
    for (const y of [26.3, 73.9]) { K.circle(22.4, y, 4.4, "#B4BABE", { stroke: "#7C8388", strokeWidth: 0.4 }); K.circle(22.4, y, 2.4, "#EDEFF0", { stroke: "#7C8388", strokeWidth: 0.3 }); }
    K.rect(12.2, 33.4, 20.4, 7, "#3FB3AE"); K.text(5.4, 45.6, "SIEMENS", 3, { mid: false, bold: true, fill: INK }); K.text(27.4, 45.6, "SIRIUS", 2.6, { mid: false, fill: "#5F676D" });
    K.rect(13.8, 47.8, 17, 21, "#C4C9CC", { stroke: "#8D9499", strokeWidth: 0.3 }); K.rect(16.6, 52.4, 11.8, 13, "#E9ECED", { stroke: "#7C8388", strokeWidth: 0.4 });
    K.text(19.4, 56, "A1", 2.5, { fill: INK }); K.text(25.4, 56, "A2", 2.5, { fill: INK }); K.screw(19.4, 60.4, 2.4); K.screw(25.4, 60.4, 2.4);
  });
  K.point(0, ox + 19.4, oy + 60.4, "A1", null, "A1+ — control (4–30 V DC)", 2.6); K.point(1, ox + 25.4, oy + 60.4, "A2", "gnd", "A2− — control (0 V)", 2.6);
  mains(K, X.map((v) => ox + v), oy + 15.5, oy + 84.7);
  return K.done({ led: [ox + 36.9, oy + 58.8, 1.5], field: [ox + 22.4, oy + 38.5, 4.4], dark: true });
};
const ssr20 = ssr(74.5, 100), ssr30 = ssr(89.5, 100), ssr50 = ssr(119.5, 150);

/* 3RW30: soft starter, 45 × 95 (S00) or 45 × 125 mm (S0) */
const soft = (H, q) => () => {
  const K = sketch(45, H), slots = (y, h) => { for (let i = 0; i < 12; i++) K.rect(1.6 + i * 3.6, y, 1.7, h, HOLE); };
  K.rect(0, 0, 45, H, BLACK, { rx: 0.5 }); K.rect(0, 2.4, 45, H - 4.8, BLUE, { stroke: EDGE, strokeWidth: 0.25 });
  K.rect(0, q.vent[0], 45, q.aux + 4.6 - q.vent[0], "#3B4C5C"); slots(q.vent[0] + 0.6, q.aux - 6.4 - q.vent[0]);
  K.rect(0, q.aux + 4.8, 45, 1.4, HOLE); K.line(0, q.plate + 4.6, 45, q.plate + 4.6);
  K.plate(13.6, q.plate, 15.9, 3.8, "SIEMENS", TEAL); sirius(K, 31, q.plate + 3.1);
  K.text(28.6, q.plate + 8.4, "DEVICE", 1.9, { mid: false, end: true }); K.text(28.6, q.plate + 11.4, "STATE/BYPASSED", 1.9, { mid: false, end: true }); K.text(34, q.plate + 11.4, "FAILURE", 1.9, { mid: false });
  K.rect(30.6, q.plate + 6.8, 2, 2, "#A8DC3A");
  K.rect(1.4, q.box, 21, 7.2, BLUE, { stroke: "#1E2830", strokeWidth: 0.3 });
  q.dial.forEach((y, i) => { K.dial(31, y, 4); K.text(39.4, y + 0.8, i ? "U %" : "t s", 2.2); });
  K.text(1.6, q.vent[1] - 1.2, "3RW30", 2, { mid: false }); slots(q.vent[1], q.slot);
  const X = [7.6, 22.1, 36.4], A = [0, 1, 2, 3, 4, 5].map((i) => 3.9 + i * 7.44);
  X.forEach((x, i) => { K.screw(x, q.l, 3.8); K.screw(x, q.t, 3.8); K.text(x, q.l - 4.8, `${2 * i + 1}/L${i + 1}`, 2.8); K.text(x, q.t + 6.8, `${2 * i + 2}/T${i + 1}`, 2.8); });
  A.forEach((x, i) => { K.screw(x, q.aux, 3.1); K.text(x, q.aux - 3.6, ["A2", "A1", "1", "13", "14", ""][i], 2.1); });
  K.point(0, A[1], q.aux, "A1", null, "A1 — supply of the electronics (24 V AC/DC)", 3.1); K.point(1, A[0], q.aux, "A2", "gnd", "A2 — 0 V", 3.1);
  mains(K, X, q.l, q.t, undefined, 3.8);
  K.point(8, A[3], q.aux, "13", null, "13 — output ON: closes while the starter runs", 3.1); K.point(9, A[4], q.aux, "14", null, "14 — output ON", 3.1);
  K.point(10, A[2], q.aux, "1", "di", "1 (IN) — start: 24 V runs the motor up, 0 V stops it", 3.1);
  return K.done({ led: [31.6, q.plate + 10.8, 1], field: [11.8, q.box + 5, 4] });
};
const softS00 = soft(95, { l: 11.4, t: 81.8, vent: [16, 73.6], slot: 3.4, aux: 28, plate: 35, box: 52.4, dial: [55.2, 64.5] });
const softS0 = soft(125, { l: 11.4, t: 111.5, vent: [17.6, 97.6], slot: 8.4, aux: 31.4, plate: 39, box: 61, dial: [64, 74] });

/* 3RW55: soft starter with display, 170 × 275 mm */
const S55 = [["T2", 183], ["T1", 206], ["DI4", 229], ["DI3", 252], ["DI2", 275], ["DI1", 298], ["M", 326], ["L+", 350], ["AQ U+", 373], ["AQ I+", 396], ["AQ−", 419], ["", 442], ["", 470], ["44", 494], ["43", 517], ["98", 540], ["96", 563], ["95", 586], ["24", 615], ["23", 638], ["14", 661], ["13", 684], ["A2", 707], ["A1", 730]];
const S55_TIP = { T1: "T1 — motor thermistor", T2: "T2 — motor thermistor", DI1: "DI1 — start (24 V from L+ runs the motor up)", DI2: "DI2 — digital input", DI3: "DI3 — digital input", DI4: "DI4 — digital input", M: "M — 0 V of the inputs", "L+": "L+ — 24 V DC for the inputs, made by the starter", "AQ U+": "AQ U+ — analog output, voltage", "AQ I+": "AQ I+ — analog output, current", "AQ−": "AQ− — analog output, reference", 95: "95 — fault contact, common", 96: "96 — fault contact (NC), opens on a fault", 98: "98 — fault contact (NO), closes on a fault", A1: "A1 — supply, 110–250 V AC (L)", A2: "A2 — supply, 110–250 V AC (N)" };
const S55_SLOT = ["13", "14", "23", "24", "43", "44", "95", "96", "98", "DI1", "DI2", "DI3", "DI4", "L+", "M", "AQ I+", "AQ U+", "AQ−", "T1", "T2"];
function soft55() {
  const K = sketch(170, 275), x = onDrawing(11, 499, 170), y = onDrawing(24, 887, 275), R = corners(K, x, y), line = { stroke: EDGE, strokeWidth: 0.4 };
  K.rect(0, 0, 170, 275, BLACK, { rx: 1 });
  for (const v of [39, 470]) { K.circle(x(v), y(56), 3.5, "#E6EAED"); K.rect(x(v) - 3.5, y(846), 7, 12, "#E6EAED", { rx: 3 }); }
  R(11, 98, 499, 814, "#43566A", line); R(166, 124, 497, 789, BLUE, { rx: 1, ...line });
  R(190, 30, 319, 100, BLUE, line); R(190, 814, 319, 886, BLUE, line);
  R(187, 372, 497, 558, "#465A6E", line);
  R(243, 150, 480, 339, "#34434F", { rx: 1 }); R(289, 185, 400, 281, "#10151A", { rx: 0.6, stroke: "#6B7F92", strokeWidth: 0.4 }); K.plate(x(289), y(160), 17, 4, "SIEMENS", TEAL);
  K.rect(x(352), y(162), 2.6, 2.6, "#A8DC3A"); K.rect(x(369), y(162), 2.6, 2.6, "#26313B"); K.rect(x(386), y(162), 2.6, 2.6, "#26313B");
  [[426, 158, 456, 192, "▲"], [410, 198, 441, 233, "◀"], [443, 198, 474, 233, "▶"], [426, 238, 456, 272, "▼"], [252, 291, 283, 325, "↩"], [309, 291, 338, 325, "OK"], [352, 291, 382, 325, "R/L"], [410, 291, 441, 325, "■"], [443, 291, 474, 325, "I"]].forEach(([a, b, c, d, t], i) => {
    R(a, b, c, d, "#5E758C", { rx: 0.5, stroke: i === 8 ? "#4CC07A" : i === 7 ? "#E05A4E" : EDGE, strokeWidth: 0.5 }); K.text(x((a + c) / 2), y((b + d) / 2) + 1.2, t, 3.6);
  });
  R(262, 412, 391, 516, "#43566A", { stroke: "#1E2830", strokeWidth: 0.5 }); R(432, 410, 452, 519, "#34434F");
  K.plate(x(290), y(582), 25, 6.8, "SIEMENS", TEAL); K.text(x(474), y(680), "SIRIUS", 17, { rot: -90, fill: "#5B7188" }); R(297, 743, 356, 765, "#5E758C", { stroke: "#1E2830", strokeWidth: 0.3 }); K.text(x(102), y(134), "3RW5516-1HA14", 3);
  const X = [213, 254, 296].map(x);
  X.forEach((v, i) => { K.screw(v, y(60), 4.4); K.screw(v, y(852), 4.4); K.text(v, y(118), `${2 * i + 1}/L${i + 1}`, 4); K.text(v, y(808), `${2 * i + 2}/T${i + 1}`, 4); });
  R(68, 168, 108, 746, "#2B353E");
  S55.forEach(([t, v]) => {
    K.screw(x(88), y(v), 2.9); if (!t) return;
    K.text(x(113), y(v) + 1.1, t, 3.2, { mid: false });
    const ptc = /^T[12]$/.test(t), slot = t === "A1" ? 0 : t === "A2" ? 1 : 8 + S55_SLOT.indexOf(t);
    K.point(slot, x(88), y(v), ptc ? `${t} PTC` : t, /^A[12]$/.test(t) ? "ac" : t === "M" || t === "AQ−" ? "gnd" : /^DI/.test(t) ? "di" : null, S55_TIP[t] || `${t} — output contact (NO)`, 3.2);
  });
  mains(K, X, y(60), y(852), undefined, 4.4);
  return K.done({ field: [x(344), y(243), 8] });
}

/* 3RM1: hybrid motor starter, 22.5 × 100 mm; its terminals sit on the sloping
 * ends, so the plugs are folded out above and below the front */
function starter3RM1() {
  const TOP = 25, BOT = 17.5, K = sketch(22.5, 100 + TOP + BOT), y = onDrawing(0, 773, 100, TOP), x = onDrawing(0, 160, 22.5), slit = { stroke: "#1E2830", strokeWidth: 0.6 };
  K.rect(0, 0, 22.5, TOP, "#3B4C5C", { stroke: EDGE, strokeWidth: 0.25 }); K.rect(0, TOP + 100, 22.5, BOT, "#3B4C5C", { stroke: EDGE, strokeWidth: 0.25 });
  K.rect(0, TOP, 22.5, 100, BLUE, { rx: 0.6, stroke: EDGE, strokeWidth: 0.25 });
  K.plate(2.6, TOP + 0.6, 17, 3.4, "SIEMENS", TEAL); K.text(11.4, TOP + 9.4, "SIRIUS", 3.4, { fill: PALE });
  K.rect(1.4, y(82), 19.6, 4.4, "none", slit); K.rect(1.4, y(128), 19.6, 4.4, "#34434F");
  ["DEVICE", "FAILURE", "STATE", "RESET MODE"].forEach((t, i) => { K.rect(1.8, y(202 + i * 27), 2.2, 2.2, i === 0 ? "#A8DC3A" : "#26313B", { stroke: PALE, strokeWidth: 0.2 }); K.text(4.8, y(217 + i * 27), t, 2.1, { mid: false }); });
  K.dial(x(77), y(402), 4.4); K.circle(x(66), y(512), 1.6, "#2F72C4", { stroke: PALE, strokeWidth: 0.3 }); K.text(11, y(508), "TEST/RESET", 1.8, { mid: false }); K.text(11, y(532), "RESET MODE", 1.8, { mid: false }); K.text(11.4, y(576), "3RM1007-1AA04", 2.4);
  K.rect(1.4, y(588), 19.6, 4.4, "#34434F"); K.rect(3, y(645), 16.5, 6.6, "#E6EAED"); for (let i = 0; i < 60; i++) K.rect(3.6 + ((i * 7) % 20) * 0.77, y(645) + 0.6 + ((i * 5) % 6) * 0.95, 0.7, 0.7, "#22282D");
  K.rect(0.8, y(700), 20.9, 6.6, "#5E758C", { stroke: "#1E2830", strokeWidth: 0.3 });
  const X = [4, 11.25, 18.5], p = (slot, c, v, t, role, tip) => { K.screw(X[c], v, 2.6); K.text(X[c], v - 3, t, 2.2); K.point(slot, X[c], v, t.replace(/^\d\//, ""), role, tip, 2.9); };
  p(0, 0, 5.2, "A1", null, "A1 — supply (24 V DC)"); p(1, 1, 5.2, "A2", "gnd", "A2 — 0 V"); p(13, 2, 5.2, "OUT", "do", "OUT — 24 V while the motor runs");
  p(8, 0, 13.2, "IN1", "di", "IN1 — start (24 V)"); K.screw(X[1], 13.2, 2.6); p(9, 2, 13.2, "IN3", "di", "IN3 — reset after a fault");
  p(10, 0, 21.2, "95", null, "95 — fault contact, common"); p(11, 1, 21.2, "96", null, "96 — fault contact (NC), opens on a fault"); p(12, 2, 21.2, "98", null, "98 — fault contact (NO), closes on a fault");
  [0, 1, 2].forEach((i) => { p(5 + i, i, TOP + 105.2, `${2 * i + 2}/T${i + 1}`, "ac", `${2 * i + 2}/T${i + 1} — to the motor`); p(2 + i, i, TOP + 113.4, `${2 * i + 1}/L${i + 1}`, "ac", `${2 * i + 1}/L${i + 1} — supply`); });
  return K.done({ led: [2.9, y(264), 0.9], field: [11.25, y(735), 4] });
}

/* SIRIUS 3RV2, size S2: 55 × 140 mm */
function breakerS2() {
  const K = sketch(55, 140), x = onDrawing(0, 286, 55), y = onDrawing(77, 885, 140), R = corners(K, x, y), line = { stroke: EDGE, strokeWidth: 0.3 };
  R(0, 77, 286, 123, BLACK); [[9, 94], [101, 182], [192, 276]].forEach(([a, b]) => { R(a, 107, b, 123, "#2E3439"); R(a, 838, b, 885, BLACK); });
  R(0, 123, 286, 840, "#43566A", line); R(0, 123, 286, 236, BLUE); R(0, 236, 286, 350, "#3B4C5C"); R(25, 236, 260, 293, BLUE, { rx: 0.5, ...line });
  R(0, 350, 286, 609, BLUE, line); R(0, 609, 286, 724, "#3B4C5C"); R(0, 724, 286, 838, BLUE);
  K.plate(x(102), y(353), x(184) - x(102), y(376) - y(353), "SIEMENS", TEAL); K.text(x(234), y(372), "SIRIUS", 3.6, { fill: PALE });
  R(30, 383, 112, 474, "#34434F", { stroke: "#1E2830", strokeWidth: 0.3 }); K.dial(x(66), y(425), 5);
  K.text(x(148), y(414), "TRIPPED", 2.4, { rot: -35 }); K.line(x(214), y(404), x(214), y(431), "#E6EAED", 0.6); K.text(x(236), y(424), "ON", 2.9);
  K.circle(x(117), y(512), 1.8, "none", { stroke: "#E6EAED", strokeWidth: 0.5 }); K.text(x(138), y(533), "OFF", 2.5); R(18, 518, 46, 534, HOLE); K.text(x(66), y(532), "TEST", 2.6);
  K.circle(x(183), y(480), 8.4, "#1B1F22", { stroke: "#0E1113", strokeWidth: 0.3 });
  R(85, 549, 202, 590, BLUE, { stroke: "#1E2830", strokeWidth: 0.3 }); K.text(x(193), y(605), "3RV2", 2.2);
  [51, 143, 234].forEach((v, i) => {
    const n = i + 1; K.screw(x(v), y(206), 4.3); K.screw(x(v), y(785), 4.3); K.text(x(v), y(172), `${2 * n - 1}/L${n}`, 3.3); K.text(x(v), y(831), `${2 * n}/T${n}`, 3.3);
    K.point(2 * i, x(v), y(206), `L${n}`, "ac", `${2 * n - 1}/L${n} — supply in`, 4.3); K.point(2 * i + 1, x(v), y(785), `T${n}`, "ac", `${2 * n}/T${n} — protected, to the contactor or motor`, 4.3);
  });
  return K.done({ move: { t: "rotary", x: x(183), y: y(480), len: 1.05 } });
}

/* SENTRON miniature circuit breakers: 18 mm a pole, 90 mm high. caps = 5SY */
const mcb = (poles, type, caps) => () => {
  const W = 18 * poles, K = sketch(W, 90), G = "#D9DBDC", L = "#9BA1A5", Q = "#51657A", ink = "#2B3136", line = { stroke: L, strokeWidth: 0.35 };
  K.rect(0, 0, W, 90, G, { rx: 0.6, ...line });
  if (caps) { K.rect(0, 0, W, 2.6, Q); K.rect(0, 87.4, W, 2.6, Q); } else K.rect(W / 2 - 5, 86.8, 10, 3.2, Q, { rx: 0.4 });
  K.rect(0.2, 22.4, W - 0.4, 46.4, "#E4E6E7", line);
  K.text(1.6, 26.8, "SIEMENS", 3, { mid: false, bold: true, fill: "#0B7F78" }); K.text(1.6, 30.8, type, 2.6, { mid: false, fill: ink }); K.text(1.6, 35.6, "C16", 4.2, { mid: false, bold: true, fill: ink });
  K.rect(1.6, 37.8, 7, 3.2, "none", { stroke: ink, strokeWidth: 0.25 }); K.text(5.1, 40.3, "6000", 2.4, { fill: ink });
  for (let i = 0; i < poles; i++) {
    const c = 18 * i + 8.9, s = poles > 1 ? i + 1 : "";
    if (i) K.line(18 * i, 0, 18 * i, 90, L, 0.4);
    K.screw(c, 8.6, 3.9); K.screw(c, 81.6, 3.9); K.text(c - 5.4, 15.6, `${2 * i + 1}`, 3.6, { fill: ink }); K.text(c - 5.4, 77.4, `${2 * i + 2}`, 3.6, { fill: ink });
    K.rect(c + 0.2, 17, 8.6, 3, "#C2C7CA"); K.rect(c + 0.2, 70.6, 8.6, 3, "#C2C7CA");
    K.rect(c - 5, 47.4, 10, 19, "#B9BEC1", { rx: 0.5, ...line });
    K.point(2 * i, c, 8.6, `L${s}`, "ac", `${2 * i + 1} — supply in`, 3.9); K.point(2 * i + 1, c, 81.6, `T${s}`, "ac", `${2 * i + 2} — protected`, 3.9);
  }
  return K.done({ move: { t: "toggle", x: 3.9, n: poles, pitch: 18, w: 10, y: 48, h: 8.4, to: 9, fill: Q } });
};
const sl1 = mcb(1, "5SL61", false), sl2 = mcb(2, "5SL62", false), sl3 = mcb(3, "5SL63", false), sy1 = mcb(1, "5SY61", true);

/* SENTRON 3VA1, 160 A frame: 76.2 × 130 mm */
function breaker3VA() {
  const K = sketch(76.2, 130), GREY = "#62798C", x = onDrawing(535, 974, 76.2), y = onDrawing(56, 887, 130), R = corners(K, x, y), line = { stroke: EDGE, strokeWidth: 0.35 };
  K.rect(0, 0, 76.2, 130, BLACK, { rx: 0.6 });
  const X = [607, 754, 900].map(x);
  X.forEach((v) => { K.rect(v - 10.6, 1, 21.2, 17, GREY, line); K.rect(v - 10.6, 112, 21.2, 17, GREY, line); });
  for (const v of [681, 827]) for (const w of [105, 837]) { K.circle(x(v), y(w), 3, "#3B4C5C"); K.circle(x(v), y(w), 1.8, HOLE); }
  R(535, 165, 974, 775, GREY, line);
  for (const v of [692, 815]) { K.circle(x(v), y(200), 3.2, "#3B4C5C"); K.circle(x(v), y(200), 2, "#A9AFB4"); }
  R(695, 267, 821, 313, GREY, { stroke: "#1E2830", strokeWidth: 0.3 });
  R(535, 328, 974, 583, "#566C80", line); K.plate(x(553), y(330), 15.6, 4, "SIEMENS", TEAL); K.text(74.4, y(354), "3VA1", 4, { end: true, mid: false });
  ["Ue  415 V", "Icu  36 kA", "IEC 60947-2"].forEach((t, i) => K.text(2.2, 55 + i * 4.4, t, 2.9, { mid: false, fill: "#E6EAED" }));
  R(702, 366, 807, 576, "#8FA0AE", { rx: 1 }); R(712, 372, 796, 570, HOLE, { rx: 0.6 });
  R(535, 586, 974, 775, "#566C80", line); R(552, 641, 902, 768, "#4B6072", { stroke: "#3B4C5C", strokeWidth: 0.3 }); K.circle(x(611), y(723), 3.2, "#7FC9C2", { stroke: "#2C5F5A", strokeWidth: 0.4 }); K.path(`M${x(602)} ${y(730)}L${x(620)} ${y(716)}`, "none", { stroke: "#2C5F5A", strokeWidth: 0.8 });
  K.text(x(735), y(730), "TM220", 3.6); R(915, 615, 963, 768, "#3B4C5C", { rx: 0.5 });
  X.forEach((v, i) => {
    const n = i + 1; K.screw(v, y(127), 4.2); K.screw(v, y(816), 4.2); K.text(v - 4, 5.6, `${2 * i + 1}`, 3.6); K.text(v - 4, 127.2, `${2 * i + 2}`, 3.6);
    K.point(2 * i, v, y(127), `L${n}`, "ac", `${2 * i + 1} — supply in`, 4.2); K.point(2 * i + 1, v, y(816), `T${n}`, "ac", `${2 * i + 2} — protected`, 4.2);
  });
  return K.done({ move: { t: "toggle", x: x(714), n: 1, pitch: 0, w: x(794) - x(714), y: 50, h: 12, to: 18.4, fill: "#3A4147" } });
}

/* SENTRON 3KD, size 2: 121 mm wide, 130 mm from lug to lug */
function switch3KD() {
  const K = sketch(121, 130), x = onDrawing(75, 773, 121), y = onDrawing(14, 847, 130), R = corners(K, x, y), X = [349, 505, 661].map(x), dark = { stroke: "#14181B", strokeWidth: 0.4 };
  X.forEach((v) => { K.lug(v, y(88), 20, 0, y(180), 4.6); K.lug(v, y(774), 20, y(670), 130, 4.6); });
  R(75, 162, 773, 700, "#24292D", { rx: 0.6 }); R(75, 162, 108, 700, BLUE); R(738, 162, 773, 700, BLUE);
  [186, 271, 427, 583].forEach((v) => K.line(x(v), y(162), x(v), y(700), "#4A5157", 0.5));
  R(108, 287, 271, 575, BLUE, { rx: 0.6, stroke: EDGE, strokeWidth: 0.4 }); K.plate(x(144), y(309), 16, 4.6, "SIEMENS", TEAL);
  [271, 427, 583].forEach((a, i) => {
    R(a, 287, a + 156, 575, "#3A4147", { rx: 0.6, ...dark }); R(a + 38, 351, a + 118, 511, "#6D757B", dark); R(a + 58, 310, a + 98, 337, HOLE); R(a + 58, 524, a + 98, 551, HOLE);
    K.text(X[i], y(236), `${2 * i + 1}/L${i + 1}`, 4); K.text(X[i], y(648), `${2 * i + 2}/T${i + 1}`, 4);
  });
  K.circle(x(190), y(431), 13.6, "#34434F", { stroke: "#1E2830", strokeWidth: 0.5 });
  mains(K, X, y(88), y(774), [0, 3], 5);
  return K.done({ move: { t: "rotary", x: x(190), y: y(431), deg: [0, 90], d: "M-11 -8.6L54 -7.6Q57 0 54 7.6L-11 8.6Q-15 0 -11 -8.6Z", fill: "#5A7087", mark: "M-1.6 -2.4h55v4.8h-55z" }, field: [X[2], y(438), 5.4] });
}

/* SENTRON 3LD2: front-mounted switch, plate 66 × 66 mm. The motor terminals sit
 * behind the plate: their row is folded out below it */
const switch3LD = (PLATE, GRIP, BAR) => () => {
  const FOLD = 12, K = sketch(66, 77 + FOLD), X = [18.5, 32.8, 47];
  for (const [y0, l, o] of [[0, "L", 1], [77, "T", 2]]) {
    K.rect(10.6, y0, 44.4, 12, "#C9CDD0", { stroke: "#7C8388", strokeWidth: 0.3 });
    X.forEach((x, i) => { K.rect(x - 6.6, y0 + 0.5, 13.2, 11, "#A5D0CC"); K.screw(x - 2.2, y0 + 5.4, 3.6); K.text(x + 4, y0 + 6.4, `${l}${i + 1}`, 2.9, { fill: "#1B2226" }); K.text(x + 4, y0 + 3.4, `${2 * i + o}`, 2.4, { fill: "#1B2226" }); });
  }
  K.rect(0, 10.9, 66, 66.1, PLATE, { rx: 1.4, stroke: "#0E1113", strokeWidth: 0.4 });
  // grip ring with eight hollows
  let d = "";
  for (let i = 0; i < 120; i++) { const a = (i / 120) * 2 * Math.PI, r = 29.4 - 3.4 * Math.pow(Math.abs(Math.cos(4 * a + Math.PI / 2)), 4); d += `${i ? "L" : "M"}${(33 + r * Math.cos(a)).toFixed(2)} ${(43.9 + r * Math.sin(a)).toFixed(2)}`; }
  K.path(`${d}Z`, GRIP[0], { stroke: GRIP[2], strokeWidth: 0.5 }); K.circle(33, 43.9, 22, GRIP[1], { stroke: GRIP[2], strokeWidth: 0.4 });
  K.text(3, 75, "SIEMENS", 3.6, { mid: false, bold: true, fill: PLATE === "#262A2D" ? "#E6EAED" : "#22282D" });
  mains(K, X.map((x) => x - 2.2), 5.4, 82.4, [0, 3], 3.8);
  return K.done({ move: { t: "rotary", x: 33, y: 43.9, deg: [-90, 0], d: "M-9 -6.2Q-10.4 0 -9 6.2L32 6.2V-6.2Z", fill: BAR, mark: "M8 0a2.4 2.4 0 1 0 2.4 -2.4a2.4 2.4 0 0 0 -2.4 2.4z", sign: [-15.5, 1.8, 0, 17.6, 5.4] } });
};
const main3LD = switch3LD("#262A2D", ["#3A4045", "#1E2225", "#0E1113"], "#2B3034"), stop3LD = switch3LD("#F2C230", ["#C9252C", "#A81C22", "#7A1216"], "#C9252C");

/* SENTRON 3NP1, size NH000: 88.8 × 141.7 mm, with the cable terminals at both
 * ends folded out: the fuses sit behind the lid */
function fuse3NP1() {
  const F = 12, K = sketch(88.8, 141.7 + 2 * F), X = [18.6, 43.6, 68.6], G = "#7E97AA", line = { stroke: BLUE, strokeWidth: 0.4 };
  for (const [y0, l, o] of [[0, "L", 1], [F + 141.7, "T", 2]]) { K.rect(4, y0, 80.8, F, "#2A2F33", { stroke: "#111", strokeWidth: 0.3 }); X.forEach((x, i) => { K.screw(x, y0 + 6, 4); K.text(x + 5.4, y0 + 7.2, `${2 * i + o}/${l}${i + 1}`, 3.2, { mid: false }); }); }
  K.at(0, F, () => {
    K.rect(0, 0, 88.8, 141.7, G, { rx: 1, ...line }); K.rect(4.2, 0, 80.4, 10.7, "#93A9BA", { rx: 1, ...line });
    K.rect(9.2, 22.9, 70.4, 16, "#8DA4B5", line); K.rect(58.6, 30, 11.7, 6.9, "#2A333B"); K.rect(60, 32, 4, 3, "#B7C5D0");
    K.rect(9.2, 39, 70.4, 89, "#3A444C", line);
    X.forEach((x) => { K.rect(x - 9.6, 62, 19.2, 8, "#59646D"); K.rect(x - 7.6, 68, 15.2, 40, "#B9BEC0", { rx: 1 }); K.rect(x - 7.6, 82, 15.2, 11, "#E2E4E5"); K.rect(x - 9.6, 106, 19.2, 14, "#59646D"); });
    [31.1, 56.1].forEach((x) => K.rect(x - 0.9, 39, 1.8, 89, "#59646D"));
    K.plate(35, 46, 17, 4.4, "SIEMENS", TEAL); K.text(43.5, 55, "SENTRON", 3); K.rect(0, 129, 13, 12.7, "#2A2F33"); K.rect(75.8, 129, 13, 12.7, "#2A2F33");
  });
  mains(K, X, 6, F + 141.7 + 6, [0, 3], 4.2);
  return K.done({ field: [43.6, F + 89.6, 6], dark: true });
}

const maker = "Siemens", K2 = ["Auxiliary contacts", "1 NO + 1 NC"], K4 = ["Auxiliary contacts", "2 NO + 2 NC"], NO3 = ["Main contacts", "3 NO"], SC = ["Terminals", "Screw"];
const S2 = { draw: contactorS2, mm: [55, 114, 130], rows: [["Coil", "20–33 V AC/DC, 1 W"], NO3, K2, SC] };
const FOLDED = "The cable terminals are folded out: on the real part they face up and down, or sit behind the plate.";
const HANDLE = "the handle's position when switched on";
export const SIEMENS_GEAR = {
  "SIEMENS-3RT2015": { draw: contactorS00, maker, mm: [45, 58, 73], rows: [["Coil", "24 V DC, 4 W"], NO3, ["Auxiliary contacts", "1 NO"], SC] },
  "SIEMENS-3RT2025": { draw: contactorS0, maker, mm: [45, 85, 107], rows: [["Coil", "24 V DC, 5.9 W"], NO3, K2, SC] },
  "SIEMENS-3RT2035": { ...S2, maker },
  "SIEMENS-3RT2045": { draw: contactorS3, maker, mm: [70, 140, 152], rows: [["Coil", "20–33 V AC/DC, 1.8 W"], NO3, K2, SC], by: { "65A": S2 } },
  "SIEMENS-3RT1065": { draw: contactorS10, maker, mm: [145, 210, 202], rows: [["Coil", "23–26 V AC/DC, 7.4 W"], ["Main contacts", "3 NO, busbar"], K4], inferred: ["which coil terminal is A1"],
    by: { "150A": { draw: contactorS6, mm: [120, 172, 170], rows: [["Coil", "23–26 V AC/DC, 5.2 W"], ["Main contacts", "3 NO, busbar"], K4] } } },
  "SIEMENS-3RA23": { draw: reversingS00, maker, mm: [90, 68, 73], rows: [["Coils", "2 × 24 V DC"], ["Interlock", "Electrical and mechanical"], SC],
    sim: { start: "22/Q12", coil2: "22/Q11", paths: [["L1", "T3", "coil2"], ["L2", "T2", "coil2"], ["L3", "T1", "coil2"]] } },
  "SIEMENS-3RA24": { draw: starDeltaS00, maker, mm: [135, 68, 145], rows: [["Coils", "24 V DC, switched by function modules"], ["Auxiliary contacts", "3 NO"], SC],
    notes: ["Simulate goes straight to delta: the star step and its timer are not simulated."], inferred: ["which phase feeds which winding end in delta"],
    sim: { paths: [["L1", "T3/Q13", "coil"], ["L2", "T1/Q13", "coil"], ["L3", "T2/Q13", "coil"], ["13/Q13", "14/Q13", "coil"]] } },
  "SIEMENS-3RA6": { draw: compactStarter, maker, mm: [45, 170, 165], trip: true, rows: [["Control", "24 V AC/DC"], ["Trip class", "10 or 20, adjustable"], K2, SC, ["Status", "Phase-out type; Siemens names 3RA2 or 3RA81 instead"]] },
  "SIEMENS-3RF2": { draw: ssr20, maker, mm: [74.5, 100, 119.5], rows: [["Control", "4–30 V DC"], SC, ["Status", "Phase-out type"]], by: { 30: { draw: ssr30, mm: [89.5, 100, 128] }, 50: { draw: ssr50, mm: [119.5, 150, 130] } } },
  "SIEMENS-3RW30": { draw: softS00, maker, mm: [45, 95, 150], rows: [["Control", "24 V AC/DC"], ["Auxiliary contacts", "1 NO (ON)"], SC], sim: { start: "1", supply: ["A1", "A2"] },
    by: { "25A": { draw: softS0, mm: [45, 125, 150] }, "38A": { draw: softS0, mm: [45, 125, 150] } } },
  "SIEMENS-3RW55": { draw: soft55, maker, mm: [170, 275, 152], trip: true, rows: [["Supply", "110–250 V AC"], ["Inputs", "4 digital, 24 V from L+"], ["Outputs", "3 NO, 1 changeover, 1 analog"], SC],
    inferred: ["what each input and output does: that is set in the device"], sim: { start: "DI1", ref: "M", own: { "L+": "p24", M: "gnd" }, supply: ["A1", "A2"], ac: true } },
  "SIEMENS-3RM1": { draw: starter3RM1, maker, mm: [22.5, 100, 141.6], trip: true, rows: [["Supply", "24 V DC"], ["Auxiliary contacts", "1 changeover (fault)"], SC], notes: [FOLDED], inferred: ["the order of the folded-out terminals"],
    sim: { start: "IN1", supply: ["A1", "A2"], paths: [["A1", "OUT", "coil"]] } },
  "SIEMENS-3RV2011": { draw: breakerS00, maker, mm: [45, 97, 97], rows: [["Trip class", "10"], ["Auxiliary contacts", "None"], SC], inferred: [HANDLE] },
  "SIEMENS-3RV2031": { draw: breakerS2, maker, mm: [55, 140, 149], rows: [["Trip class", "10"], ["Auxiliary contacts", "None"], SC], inferred: [HANDLE] },
  "SIEMENS-3RU21": { draw: overloadS00, maker, mm: [45, 76, 70], rows: [["Trip class", "10"], ["Auxiliary contacts", "1 NC + 1 NO"], ["Mounting", "Under a 3RT2 contactor of size S00"], SC], inferred: ["which pin is which: read from the contactor terminals they go into"] },
  "SIEMENS-3VA": { draw: breaker3VA, maker, mm: [76.2, 130, 70], rows: [["Breaking capacity", "36 kA at 415 V"], ["Trip unit", "TM220, thermal-magnetic"], ["Terminals", "Box terminals"]] },
  "SIEMENS-5SL6": { draw: sl1, maker, mm: [18, 90, 76], rows: [["Characteristic", "C, 16 A"], ["Breaking capacity", "6 kA"], SC], by: { 2: { draw: sl2, mm: [36, 90, 76], poles: 2 }, 3: { draw: sl3, mm: [54, 90, 76], poles: 3 } } },
  "SIEMENS-5SY6": { draw: sy1, maker, mm: [18, 90, 76], rows: [["Characteristic", "C, 16 A"], ["Breaking capacity", "6 kA"], SC] },
  "SIEMENS-3LD": { by: { EST: { draw: stop3LD } }, draw: main3LD, maker, mm: [67, 84, 93], rows: [["Current", "25 A"], ["Motor", "9.5 kW at 400 V"], ["Mounting", "In the door or front panel"]], notes: [FOLDED], inferred: [HANDLE] },
  "SIEMENS-3KD": { draw: switch3KD, maker, mm: [121, 168, 97], rows: [["Current", "80 A"], ["Terminals", "Flat"]], notes: ["Drawn without the phase barriers, which are part of the stated height."], inferred: [HANDLE] },
  "SIEMENS-3NP1": { draw: fuse3NP1, maker, mm: [88.8, 141.7, 74.1], rows: [["Current", "160 A"], ["Fuses", "3 × NH000, ordered separately"], ["Terminals", "Box terminals"]], notes: [FOLDED] },
};
