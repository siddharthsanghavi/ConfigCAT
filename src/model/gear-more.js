/* Switchgear of AutomationDirect, Phoenix Contact, Omron and WAGO, drawn in mm.
 * Sizes, contacts and order numbers: the makers' product pages and data
 * sheets, 2026-12-18. The layout follows the pictures and drawings there. */
import { GEAR_PX_PER_MM, sketch } from "./kit.js";

const DARK = "#34383C", DEEP = "#22262A", RIM = "#15181B", HOLE = "#101315", WHITE = "#EEEFEC", EDGE = "#9AA0A3", INK = "#2B3136", STEEL = "#C9CFD4";
const rim = { stroke: RIM, strokeWidth: 0.35 }, line = { stroke: EDGE, strokeWidth: 0.3 };
const start = (w, h, ink = INK) => sketch(w, h, GEAR_PX_PER_MM, ink);
function mains(K, X, yl, yt, r) {
  X.forEach((x, i) => {
    K.point(2 + i, x, yl, `L${i + 1}`, "ac", `${2 * i + 1}/L${i + 1} — main contact, supply side`, r);
    K.point(5 + i, x, yt, `T${i + 1}`, "ac", `${2 * i + 2}/T${i + 1} — main contact, motor side`, r);
  });
}
const coil = (K, x1, x2, y, r) => { K.point(0, x1, y, "A1", null, "A1 — coil (24 V DC)", r); K.point(1, x2, y, "A2", "gnd", "A2 — coil (0 V)", r); };

/* Fuji Duo SC-E: coil terminals on a step above the white front */
const fuji = (type, { w, h, y1, y2, p, cx, cy, f0, kw }) => () => {
  const K = start(w, h), m = w / 2, X = [m - p, m, m + p], f1 = h - 1.6, b0 = y1 + 5.4, b1 = y2 - 5.4, bh = b1 - b0;
  K.rect(0.6, 0, w - 1.2, h, DARK, { rx: 0.8, ...rim }); K.rect(cx[0] - 5, 1.4, cx[1] - cx[0] + 10, cy + 3.4, WHITE, { rx: 0.6, ...line }); K.text(m, cy + 0.8, w > 50 ? "24V" : "", 2.2);
  cx.forEach((x, i) => { K.screw(x, cy, 2.7); K.text(i ? x - 4.6 : x + 4.6, cy + 0.8, `A${i + 1}`, 2.2); });
  K.rect(0, f0, w, f1 - f0, WHITE, { rx: 0.6, ...line }); K.line(0, b0, w, b0, EDGE, 0.35); K.line(0, b1, w, b1, EDGE, 0.35);
  X.forEach((x, i) => { K.screw(x, y1, 3.5); K.screw(x, y2, 3.5); K.text(x, b0 + 3, `${2 * i + 1} L${i + 1}`, 2.3); K.text(x, b1 - 1.2, `${2 * i + 2} T${i + 1}`, 2.3); });
  K.text(1.8, b0 + 7.4, "Fuji", 2.9, { mid: false, bold: true, fill: "#2566C8" }); K.text(1.8, b0 + 10.2, "Electric", 2, { mid: false, fill: "#2566C8" }); K.text(w - 1.6, b0 + 6.6, type, 2.5, { end: true, mid: false, bold: true });
  const table = (x, y, rows) => { K.rect(x, y - 2.8, 9.6, 0.5, "#2566C8"); rows.forEach(([a, b], i) => { K.text(x + 2.6, y + 2.3 * i, a, 1.9); K.text(x + 7.4, y + 2.3 * i, b, 1.9); }); };
  table(1, b0 + 17.4, [["V~", "kW"], ...kw[0]]); table(w - 10.6, b0 + 17.4, [["V~", "kW"], ...kw[1]]);
  K.rect(m - 8, b0 + 8, 16, bh - 13, "#1B1F22", { rx: 0.8, ...rim }); for (const x of [m - 8.6, m + 4.6]) for (const y of [b0 + 8.4, b1 - 11.4]) K.rect(x, y, 4, 6, "#2E3337", { rx: 0.5, ...rim }); K.rect(m - 4, b0 + 8.4, 8, 4, WHITE); K.rect(m - 4, b1 - 9.4, 8, 4, WHITE);
  coil(K, cx[0], cx[1], cy, 3); mains(K, X, y1, y2, 3.7);
  return K.done({ move: { t: "carrier", x: m - 4.6, y: b0 + 13.4, w: 9.2, h: 6, to: 2.2 }, field: [m, b1 - 6.2, 3.4], dark: true });
};
const e02 = { w: 43, h: 80, y1: 20, y2: 69, p: 13, cx: [13.4, 29.6], cy: 6, f0: 13 };
const fuji09 = fuji("SC-E02P/G", { ...e02, kw: [[["240", "2.2"], ["440", "2.7"], ["550", "2.7"]], [["240", "2.2"], ["440", "4"], ["550", "4"]]] });
const fuji18 = fuji("SC-E04P/G", { ...e02, kw: [[["240", "3.7"], ["440", "5.5"]], [["240", "4"], ["440", "7.5"], ["550", "7.5"]]] });
const fuji32 = fuji("SC-E1/G", { w: 54, h: 90, y1: 18.5, y2: 75.5, p: 16.5, cx: [11, 43], cy: 6, f0: 12, kw: [[["240", "5.5"], ["440", "11"], ["550", "11"]], [["240", "7.5"], ["440", "15"]]] });

/* Gladiator GMCBU: 18 mm a pole, 105 mm high, with barriers at the ends */
const gmcbu = (poles) => () => {
  const W = 18 * poles, K = start(W, 105), BODY = "#DEDFDA", BLUE = "#2C86D0";
  K.rect(0, 8, W, 89, "#CFD1CB", line);
  for (let i = 0; i < poles; i++) {
    const o = 18 * i; K.rect(o, 0, 1.8, 105, BODY, line); K.rect(o + 16.2, 0, 1.8, 105, BODY, line);
    for (const y of [20.7, 84.3]) { K.rect(o + 2.4, y - 9, 13.2, 18, BODY, line); K.circle(o + 9, y, 4.9, "#2A2E31"); K.screw(o + 9, y, 4.2); }
  }
  K.rect(0, 30.2, W, 44.9, "#E6E7E2", { rx: 0.6, ...line });
  for (let i = 0; i < poles; i++) {
    const o = 18 * i, s = poles > 1 ? i + 1 : ""; if (i) K.line(o, 30.2, o, 75, EDGE, 0.3);
    K.rect(o + 3.4, 53.4, 11.2, 19.6, "#F2F3EF", { rx: 1.4, ...line }); K.rect(o + 4.8, 54.6, 8.4, 17.4, "#2E3337"); K.rect(o + 7, 36.2 + (i ? 0 : 3.6), 4, 1.2, "#1D5A3C");
    K.point(2 * i, o + 9, 20.7, `L${s}`, "ac", `${2 * i + 1} — supply in`, 4.4); K.point(2 * i + 1, o + 9, 84.3, `T${s}`, "ac", `${2 * i + 2} — protected`, 4.4);
  }
  K.text(1.6, 34, "Gladiator", 3, { mid: false, bold: true, fill: BLUE }); K.text(1.6, 38, "GMCBU", 2.6, { mid: false, bold: true, fill: BLUE });
  ["16A", "Type C", poles > 1 ? "480Y/277V~" : "277V~", "10kA"].forEach((t, i) => K.text(1.6, 43 + 2.7 * i, t, 2.2, { mid: false, bold: !i }));
  return K.done({ move: { t: "toggle", x: 0.8, n: poles, pitch: 18, w: 16.4, y: 54.8, h: 6, to: 10.6, fill: "#5A5F63" } });
};

/* Merz ML1 on the door: 69 mm plate; the terminals sit behind it and are
 * folded out above and below */
function merz() {
  const F = 12, S = 69.1, c = S / 2, cy = F + c, K = start(S, S + 2 * F), X = [c - 16, c, c + 16], RED = "#B5282F", YEL = "#F3B61F";
  for (const y of [0, F + S]) K.rect(c - 22.3, y, 44.6, F, "#23272A", { rx: 0.5, ...rim });
  X.forEach((x, i) => { for (const [y, n] of [[6, 2 * i + 1], [F + S + 6, 2 * i + 2]]) { K.screw(x - 2.2, y, 3.5); K.text(x + 4, y + 1.2, `${n}`, 3.2, { fill: "#E6EAED" }); } });
  K.rect(0, F, S, S, YEL, { rx: 5, stroke: "#B98508", strokeWidth: 0.4 }); K.circle(c, cy, 33, RED, { stroke: "#6E1318", strokeWidth: 0.5 }); K.circle(c, cy, 28.4, "#A8232A", { stroke: "#7C161C", strokeWidth: 0.5 });
  for (const a of [0, 90, 180, 270]) for (const d of [-4, 0, 4]) { const r = ((a + 45 + d) * Math.PI) / 180; K.line(c + 29.4 * Math.cos(r), cy + 29.4 * Math.sin(r), c + 32.4 * Math.cos(r), cy + 32.4 * Math.sin(r), "#7C161C", 0.6); }
  K.rect(c - 8, cy - 26, 16, 8, YEL, { rx: 0.6 }); K.text(c, cy - 20, "I ON", 5, { bold: true, fill: "#1B1E21" }); K.rect(c - 27, cy - 5, 9, 10, YEL, { rx: 0.6 }); K.text(c - 22.5, cy - 0.6, "O", 4, { bold: true, fill: "#1B1E21" }); K.text(c - 22.5, cy + 3.6, "OFF", 3.4, { bold: true, fill: "#1B1E21" });
  K.circle(c, cy, 13, "#B5282F", { stroke: "#7C161C", strokeWidth: 0.4 });
  X.forEach((x, i) => { K.point(i, x - 2.2, 6, `L${i + 1}`, "ac", `${2 * i + 1}/L${i + 1} — main contact, supply side`, 3.9); K.point(3 + i, x - 2.2, F + S + 6, `T${i + 1}`, "ac", `${2 * i + 2}/T${i + 1} — main contact, load side`, 3.9); });
  return K.done({ move: { t: "rotary", x: c, y: cy, d: "M-16.5 0L-13.5 -4.4L30 -5.6V5.6L-13.5 4.4Z", fill: "#C4303A", mark: "M-13 0H-7" } });
}

/* Socomec SIRCO M, 22003003: 45 × 68 mm, front shaft without a handle */
function sirco() {
  const K = start(45, 68), X = [7.5, 22.5, 37.5], G = "#E4E6E8", c = 22.5, cy = 34.6;
  for (const y of [0, 55]) { K.rect(0, y, 45, 13, G, { rx: 0.6, ...line }); X.forEach((x) => { K.rect(x - 6.6, y + 0.8, 13.2, 11.4, "#EEF0F1", line); K.circle(x, y ? 61.5 : 6.5, 4.4, "#3A3F43"); K.screw(x, y ? 61.5 : 6.5, 3.6); }); }
  X.forEach((x, i) => { K.text(x - 5.2, 11.4, `${2 * i + 1}`, 2.2); K.text(x - 5.2, 58.4, `${2 * i + 2}`, 2.2); });
  K.rect(0, 13, 45, 42, "#3B4249", { rx: 0.8, ...rim }); const T = { fill: "#E6EAED" };
  K.text(1.6, 17.4, "socomec", 3.4, { ...T, mid: false, bold: true }); K.text(c, 17.2, "I ON", 2.5, { ...T, bold: true }); K.text(43.6, 17.2, "SIRCO M 32", 2.3, { ...T, end: true, mid: false });
  K.circle(c, cy, 15, "#333A41", { stroke: "#555E66", strokeWidth: 0.5 }); K.circle(c, cy, 11.4, "#2B3137", rim); K.text(3.6, cy + 0.4, "O", 4, { ...T, bold: true }); K.text(3.8, cy + 4.4, "OFF", 2.3, { ...T, bold: true });
  K.circle(c + 8, cy - 10.4, 1.1, HOLE); K.circle(c - 8, cy + 10.4, 1.1, HOLE); K.rect(c - 4.4, 52.4, 8.8, 2.4, "#EEF0F1", { rx: 0.4 });
  X.forEach((x, i) => { K.point(i, x, 6.5, `L${i + 1}`, "ac", `${2 * i + 1}/L${i + 1} — main contact, supply side`, 4.2); K.point(3 + i, x, 61.5, `T${i + 1}`, "ac", `${2 * i + 2}/T${i + 1} — main contact, load side`, 4.2); });
  return K.done({ move: { t: "rotary", x: c, y: cy, d: "M-9.6 -1L-6 -2.4V-5.2H6V5.2H-6V2.4L-9.6 1Z", fill: "#A9B0B5", mark: "M-9 0H-5" } });
}

/* Phoenix Contact CONTACTRON ELR H5 (reversing) and H3 (direct): 22.5 × 107 mm */
const elr = (type, no, inputs) => () => {
  const K = start(22.5, 107), G = "#BFC1BC", X = [3.7, 8.7, 13.8, 18.8], Z = [4.2, 11.25, 18.3], Y = [4.8, 12.2, 19.6], rev = inputs.length === 2;
  K.rect(0, 0, 22.5, 107, G, { rx: 0.8, stroke: "#85887F", strokeWidth: 0.35 });
  const names = [["Us", "⊥", ...inputs], ["MAN", "RES", "AUT", "⊥E"], ["97", "96", "95"]];
  const tips = { Us: "Us — 24 V DC supply", "⊥": "⊥ — 0 V of the supply", R: "R — run forward (24 V)", L: "L — run in reverse (24 V)", ON: "ON — run the motor (24 V)", MAN: "MAN — acknowledge by button", RES: "RES — acknowledge input", AUT: "AUT — acknowledge by itself", "⊥E": "⊥E — 0 V of the run inputs; opening it stops the motor (emergency stop)", 95: "95 — fault contact", 96: "96 — fault contact", 97: "97 — fault contact" };
  let slot = 8;
  names.forEach((row, r) => {
    K.line(0.6, Y[r] + 3.5, 21.9, Y[r] + 3.5, "#85887F", 0.3); X.forEach((x) => K.circle(x, Y[r], 2.1, "#8E918B", { stroke: "#5B5E58", strokeWidth: 0.25 })); X.forEach((x) => K.line(x - 1.4, Y[r] + 0.7, x + 1.4, Y[r] - 0.7, "#F1F2EF", 0.7));
    row.forEach((t, i) => { const s = t === inputs[0] ? 0 : t === "⊥" ? 1 : slot++; K.point(s, X[i], Y[r], t, t === "Us" ? "p24" : t === "⊥" || t === "⊥E" ? "gnd" : t === "R" || t === "L" || t === "ON" ? "di" : null, tips[t], 2.5); });
  });
  K.rect(1.2, 24.6, 20.1, 3, "#A9ACA5", line); K.rect(1.2, 28, 20.1, 58, "#F4F5F3", line);
  names.forEach((row, r) => { for (let i = 0; i < 4; i++) { K.rect(1.6 + 4.85 * i, 28.6 + 2.5 * r, 4.85, 2.5, "none", { stroke: INK, strokeWidth: 0.15 }); if (row[i]) K.text(4 + 4.85 * i, 30.5 + 2.5 * r, row[i], 1.7); } });
  K.text(3, 75.4, `Ord.No. ${no}  ${type}`, 1.5, { mid: false, rot: -90 }); K.path("M9.4 46.6A4.6 4.6 0 1 1 16.4 46.6", "none", { stroke: INK, strokeWidth: 0.5 }); K.circle(12.9, 43.6, 3.5, "#A9272D", { stroke: "#5E1014", strokeWidth: 0.3 }); K.line(11.6, 44.9, 14.2, 42.3, "#F0C8C8", 0.5);
  [["1.5", 7.6, 48.6], ["4.0", 6.6, 40.4], ["6.5", 17.2, 39.2], ["9.0", 19.2, 44.4]].forEach(([t, x, y]) => K.text(x, y, t, 1.6)); K.text(12.4, 53, "max. 9 A", 2.4, { bold: true });
  const led = (y, t) => { K.rect(5.4, y - 1, 2, 2, "#3A3F43"); K.text(9, y + 0.7, t, 1.9, { mid: false }); };
  led(58, "PWR"); led(62, "ERR"); if (rev) { led(64.6, "L"); led(67.2, "R"); } else led(64.6, "ON");
  K.circle(6.4, 71, 1.5, "#22262A"); K.text(9.4, 70.8, "RESET/", 1.7, { mid: false }); K.text(9.4, 72.8, "SET", 1.7, { mid: false }); K.rect(3.8, 74.4, 16.8, 4, "#F5E01E", { stroke: "#A89A10", strokeWidth: 0.2 });
  [0, 1, 2].forEach((i) => { K.text(4.4 + 6.8 * i, 82.2, `${2 * i + 2}/T${i + 1}`, 1.8); K.text(4.4 + 6.8 * i, 84.9, `${2 * i + 1}/L${i + 1}`, 1.8); }); K.line(1.6, 83, 20.9, 83, INK, 0.15);
  K.rect(1.2, 86.4, 20.1, 2.4, "#A9ACA5", line); Z.forEach((x) => { K.screw(x, 93, 2.6); K.screw(x, 101.4, 2.6); });
  mains(K, Z, 101.4, 93, 3);
  return K.done({ led: [6.4, rev ? 67.2 : 64.6, 1, "#F2C21A"], err: [6.4, 62, 1], ...(rev && { led2: [6.4, 64.6, 1, "#F2C21A"] }) });
};

/* Phoenix Contact CB TM1 on its base element, seen from above: 12.3 × 90 mm */
function cbTm1() {
  const K = start(12.3, 90), G = "#9EA1A0", OR = "#E9821E";
  K.rect(0, 0, 12.3, 90, G, { rx: 0.5, stroke: "#6A6E6D", strokeWidth: 0.35 }); K.line(0, 15.4, 12.3, 15.4, "#6A6E6D", 0.4); K.line(0, 74.2, 12.3, 74.2, "#6A6E6D", 0.4); K.line(0, 82, 12.3, 82, "#6A6E6D", 0.3);
  const hole = (x, y, r, ox, oy, t, ty) => { K.rect(ox - 1.6, oy - 1.1, 3.2, 2.2, OR, { rx: 0.3 }); K.circle(x, y, r, "#4A4E4D", { stroke: "#2E3231", strokeWidth: 0.25 }); K.text(x, ty, t, 1.9, { fill: "#FFFFFF" }); };
  hole(6.15, 5.6, 2.6, 6.15, 10.8, "1", 14.6); hole(3.4, 70.6, 1.7, 3.4, 73, "12", 68.2); hole(8.9, 70.6, 1.7, 8.9, 73, "14", 68.2); hole(3, 86.4, 1.7, 3, 83.4, "11", 81); hole(8.8, 86.2, 2.4, 8.8, 83, "2", 81);
  K.rect(0.5, 18, 11.3, 46.6, "#A9ACAB", { rx: 1.2, stroke: "#6A6E6D", strokeWidth: 0.35 }); K.rect(1.8, 19.4, 8.7, 6, "#F4F5F3", line); K.text(6.15, 31, "CB TM1", 2.2, { bold: true, fill: "#FFFFFF" }); K.text(6.15, 35.4, "10A", 3.2, { bold: true, fill: "#FFFFFF" }); K.text(6.15, 39, "SFB", 2.4, { fill: "#FFFFFF" });
  K.rect(2.4, 42, 7.5, 19, "#4A4E4D", { rx: 0.8, ...rim });
  K.point(0, 6.15, 5.6, "L", null, "1 — supply in", 3); K.point(1, 8.8, 86.2, "T", null, "2 — protected", 2.8);
  K.point(2, 3, 86.4, "11", null, "11 — signal contact, common", 2.4); K.point(3, 3.4, 70.6, "12", null, "12 — signal contact, closed while off", 2.5); K.point(4, 8.9, 70.6, "14", null, "14 — signal contact, closed while on", 2.5);
  return K.done({ move: { t: "toggle", x: 2.9, n: 1, pitch: 0, w: 6.5, y: 42.6, h: 8, to: 9.6, fill: "#1F6FC0" } });
}

/* Omron J7KN. The 10 to 22 A size has a fourth contact, the 32 to 40 A none */
const omron = (type, big) => () => {
  const H = big ? 78 : 67, K = start(45, H), G = "#DCDEDA", X = big ? [6.4, 22.5, 38.6] : [6.4, 17.1, 28, 38.9], Q = big ? [12.6, 19.4, 31.6, 54.6, 67, 75.8] : [14.8, 20, 27.8, 50, 57, 64.8], f0 = big ? 9.4 : 10.8, cx = big ? [5.4, 39.6] : [11.4, 33.6], cy = big ? 4.8 : 5.2, [l1, s1, b0, b1, s2, l2] = Q;
  K.rect(0, 0, 45, H, "#33363A", { rx: 0.8, ...rim }); if (big) K.rect(10, 1, 25, 7.4, "#4A4F54", rim); else { K.rect(6, 1, 15, 9, G, { rx: 0.4, ...line }); K.rect(24, 1, 15, 9, G, { rx: 0.4, ...line }); }
  cx.forEach((x, i) => { K.screw(x, cy, 2.8); K.text(i ? x - 5 : x + 5, cy + 1, `A${i + 1}`, 2.6, big ? { fill: "#E6EAED" } : { bold: true }); });
  K.rect(1, f0, 43, b0 - f0, G, line); K.rect(1, b1, 43, H - 0.8 - b1, G, line); K.rect(0, b0, 45, b1 - b0, "#2B2E31", rim);
  X.forEach((x, i) => {
    const t = i < 3 ? [`${2 * i + 1} L${i + 1}`, `${2 * i + 2} T${i + 1}`] : ["13", "14"], w = 9.4;
    if (!big) { K.rect(x - w / 2 + 0.4, s1 - 4, w - 0.8, b0 - s1 + 3.4, "#E8EAE6", line); K.rect(x - w / 2 + 0.4, b1 + 0.6, w - 0.8, s2 - b1 + 3.6, "#E8EAE6", line); } K.screw(x, s1, 3.3); K.screw(x, s2, 3.3); K.text(x, l1, t[0], 2.8, { bold: true }); K.text(x, l2, t[1], 2.8, { bold: true });
  });
  if (big) for (let i = 0; i < 4; i++) for (const y of [b0 - 8.2, b1 + 0.8]) K.rect(2.2 + 10.7 * i, y, 8.4, 7.4, "#C6C9C4", { rx: 0.4, ...line });
  K.text(1.8, b0 + 4.6, "OMRON", 4.2, { mid: false, bold: true, fill: "#FFFFFF" }); K.text(1.8, b1 - 1.6, type, 3.2, { mid: false, bold: true, fill: "#FFFFFF" });
  const n = big ? 3 : 4, pitch = (big ? 42 : 43) / n; for (let i = 0; i < n; i++) K.rect(1.6 + pitch * i, b0 + 6.4, pitch - 1.6, b1 - b0 - 12.2, "#121517", rim);
  coil(K, cx[0], cx[1], cy, 3); mains(K, X.slice(0, 3), s1, s2, 3.6);
  if (!big) ["13", "14"].forEach((t, i) => K.point(8 + i, X[3], i ? s2 : s1, t, null, `${t} — auxiliary contact (NO), closes with the coil`, 3.6));
  return K.done({ move: { t: "carrier", n, pitch, x: 3.4 + (big ? 1 : 0), w: pitch - (big ? 7 : 5.2), y: b0 + 7.2, h: 5.6, to: 3.2 }, field: [38, b0 + 4.8, 3.4] });
};
const j10 = omron("J7KN-10D-10", false), j22 = omron("J7KN-22D-10", false), j32 = omron("J7KN-32", true), j40 = omron("J7KN-40", true);

/* WAGO 787-2861: 6 × 94 mm, four levels of terminals at each end */
function wago787() {
  const K = start(6, 94), G = "#E2E4E2", Y = [12.6, 9, 5.4, 1.8];
  K.rect(0, 0, 6, 94, G, { rx: 0.3, stroke: "#9AA0A3", strokeWidth: 0.25 });
  const N = [["S2", 2, null, "1 (S2) — signal output, 24 V while on"], ["L", 0, "p24", "2 (Vin+) — 24 V in"], ["Vin+ 3", 3, "p24", "3 (Vin+) — 24 V in, joined to 2"], ["GND 4", 4, "gnd", "4 (GND) — 0 V"]], M = [["S1", 5, null, "5 (S1) — remote input: on, off and reset"], ["T", 1, "p24", "6 (Vout+) — protected 24 V out"], ["Vout+ 7", 6, "p24", "7 (Vout+) — protected 24 V out, joined to 6"], ["GND 8", 7, "gnd", "8 (GND) — 0 V"]];
  for (let i = 0; i < 4; i++) for (const [row, y] of [[N[i], Y[i]], [M[i], 94 - Y[i]]]) { const [t, slot, role, tip] = row; K.rect(0.5, y - 1.6, 5, 3.2, i % 2 ? "#D3D6D4" : "#DADDDB", { stroke: "#A7ADAB", strokeWidth: 0.15 }); K.circle(3, y, 1.25, "#5B6166", { stroke: "#3A3F43", strokeWidth: 0.2 }); K.point(slot, 3, y, t, role, tip, 1.7); }
  K.rect(1.4, 16, 3.2, 2.2, "#C76A1C"); K.rect(1.4, 75.8, 3.2, 2.2, "#C76A1C"); K.text(3, 22.6, "S2 Vin GND", 1.1); K.text(3, 74, "S1 Vout GND", 1.1);
  K.rect(0.3, 27, 5.4, 41, "#6F767B", { rx: 0.5, stroke: "#4A5055", strokeWidth: 0.25 }); K.rect(0.8, 29, 4.4, 16, "#8D959A", { rx: 0.4 }); K.rect(0.8, 46, 4.4, 2, "#F0A51E"); K.rect(0.8, 48, 4.4, 18.4, "#F4F5F3");
  K.text(3.6, 65, "WAGO", 2.8, { mid: false, bold: true, rot: -90, fill: "#3F8F1C" }); K.text(4.9, 65.6, "787-2861/400-000", 1.2, { mid: false, rot: -90 });
  return K.done({ move: { t: "press", x: 1.2, y: 30, w: 3.6, h: 8.4, fill: "#7C858B", edge: "#B9C0C4", mark: "" }, led: [3, 42, 1] });
}

const SC = ["Terminals", "Screw"], NO3 = ["Main contacts", "3 NO"], AD = "AutomationDirect", PH = "Phoenix Contact";
const CB = (v) => [["Characteristic", "C, 16 A"], ["Breaking capacity", v], SC];
const ELR = [["Supply", "24 V DC"], ["Setting range", "1.5–9 A"], ["Emergency stop", "SIL 3 / PL e, by opening ⊥E"], ["Fault contact", "1 changeover"], SC];
const elrNotes = ["⊥E must be wired to 0 V, or the starter does not run.", "In Simulate, MAN, RES and AUT have no effect."];
const J = (p) => [["Coil", "24 V DC"], NO3, ["Auxiliary contacts", p], SC];
export const MORE_GEAR = {
  "ADC-FUJI-SC": { maker: AD, draw: fuji09, mm: [43, 80, 108], rows: [["Coil", "24 V DC"], NO3, ["Auxiliary contacts", "None; add-on blocks"], SC], inferred: ["that the PG version has the size drawn for the G version"], by: { 18: { draw: fuji18, mm: [43, 80, 108] }, 32: { draw: fuji32, mm: [54, 90, 121.5] } } },
  "ADC-MCB": { maker: AD, draw: gmcbu(1), mm: [18, 105, 77], rows: CB("10 kA at 277 V AC (UL 489)"), by: Object.fromEntries([2, 3].map((n) => [n, { draw: gmcbu(n), mm: [18 * n, 105, 79.2], rows: CB("10 kA at 480Y/277 V AC (UL 489)"), poles: n }])) },
  "ADC-MERCURY-DISC": { maker: AD, draw: merz, mm: [69.1, 69.1, 86.1], rows: [["Current", "32 A"], ["Voltage", "600 V AC"], ["Short-circuit rating", "5 kA"], ["Mounting", "On the door"]], notes: ["The terminals are folded out: on the real part they sit behind the door."], inferred: ["where each terminal sits behind the plate"] },
  "ADC-DISC": { maker: AD, draw: sirco, mm: [45, 68, 64], rows: [["Current", "32 A"], ["Voltage", "600 V AC"], ["Short-circuit rating", "65 kA"], ["Mounting", "DIN rail or panel"]], notes: ["The handle and its shaft are ordered separately."] },
  "PHOENIX-CONTACTRON": { maker: PH, draw: elr("ELR H5-IES-SC-24DC/500AC-9", "2900421", ["R", "L"]), mm: [22.5, 107, 114], trip: true, rows: ELR, notes: elrNotes, inferred: ["how 95, 96 and 97 switch on a fault", "which two phases swap in reverse"],
    sim: { start: "R", ref: "⊥E", coil2: "L", supply: ["Us", "⊥"], paths: [["L1", "T3", "coil2"], ["L2", "T2", "coil2"], ["L3", "T1", "coil2"]] } },
  "PHOENIX-ELR": { maker: PH, draw: elr("ELR H3-IES-SC-24DC/500AC-9", "2900569", ["ON"]), mm: [22.5, 107, 114], trip: true, rows: ELR, notes: elrNotes, inferred: ["how 95, 96 and 97 switch on a fault", "the lower half of the label"], sim: { start: "ON", ref: "⊥E", supply: ["Us", "⊥"] } },
  "PHOENIX-CB-TM1": { maker: PH, draw: cbTm1, mm: [12.3, 90, 77.3], rows: [["Characteristic", "SFB, 10 A"], ["Signal contact", "1 changeover"], ["Terminals", "Push-in, on the base element"]], notes: ["Shown on its base element, which is ordered separately."], inferred: ["where 1, 2, 11, 12 and 14 sit on the base element", "that 11–14 is closed while on"] },
  "OMRON-J7KN": { maker: "Omron", draw: j10, mm: [45, 67, 82.5], rows: J("1 NO"), by: { 22: { draw: j22, mm: [45, 67, 82.5] }, 32: { draw: j32, mm: [45, 78, 104.5], rows: J("None") }, 40: { draw: j40, mm: [45, 78, 104.5], rows: J("None") } } },
  "WAGO-787-CB": { maker: "WAGO", draw: wago787, mm: [6, 94, 97.8], rows: [["Input", "18–30 V DC"], ["Output", "4 A, fixed"], ["Signals", "S1 remote input, S2 output"], ["Terminals", "Push-in CAGE CLAMP"]], notes: ["In Simulate, S1 has no effect; click the part to switch it."], inferred: ["that S1 is the remote input and S2 the signal output"], joined: [["L", "Vin+ 3"], ["T", "Vout+ 7"], ["GND 4", "GND 8"]], signal: ["L", "S2"] },
};
