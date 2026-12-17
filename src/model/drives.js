/* Beckhoff servo drives AX1000, AX5000 and AX8000, seen from the front.
 *
 * Sources
 *  - ratings and outer sizes: the product page of each drive (beckhoff.com);
 *  - contacts and their names: the operating instructions of the three series
 *    (Infosys: ax5000_system_doku_hw2, ax8000_ba, ax8820_ba, ax1000_ba);
 *  - places on the front: measured on the product pictures, good to about 1 mm.
 * The motor and supply plugs of the AX5000 and AX8000 sit on the underside. A
 * front view would hide them, so the underside is drawn folded down below.
 *
 * Everything is in mm from the housing's top left corner; `k` turns it into
 * pixels. The ORDER of the points is fixed: saved wires refer to it by number,
 * and the first eleven of AX5103, AX5203, AX8108 and AX8206 date from v0.1. */

/* id: [housing, axes, rated A, peak A, supply]. Peak as on the product page. */
const V1 = "1 × 110…240 V AC", V3 = "3 × 208…480 V AC", V5 = "100…480 V AC", V56 = "3 × 400…480 V AC";
export const AX_DRIVES = {
  "AX1101-1101-0000": ["e1", 1, 1.65, 5.8, V1], "AX1103-1101-0000": ["e1", 1, 3.4, 12, V1], "AX1106-1101-0000": ["e1", 1, 6.9, 24, V1],
  "AX1201-1101-0000": ["e1", 2, 1.65, 5.8, V1], "AX1203-1101-0000": ["e1", 2, 3.4, 12, V1],
  "AX1103-3101-0000": ["e3", 1, 3.4, 7.5, V3], "AX1106-3101-0000": ["e3", 1, 6.9, 15, V3], "AX1112-3101-0000": ["e3", 1, 12, null, V3],
  "AX1203-3101-0000": ["e3", 2, 3, 7.5, V3], "AX1206-3101-0000": ["e3", 2, 6, 15, V3],
  AX5101: ["c", 1, 1.5, 4.5, V5], AX5103: ["c", 1, 3, 7.5, V5], AX5106: ["c", 1, 6, 13, V5], AX5112: ["c", 1, 12, 26, V5],
  AX5201: ["c", 2, 1.5, 5, V5], AX5203: ["c", 2, 3, 10, V5], AX5206: ["c", 2, 6, 13, V5],
  AX5118: ["cw", 1, 18, 36, V5], AX5125: ["cw", 1, 25, 50, V5], AX5140: ["cw", 1, 40, 80, V5],
  AX5160: ["cs", 1, 60, 120, V56], AX5172: ["cs", 1, 72, 144, V56],
  AX5190: ["cl", 1, 90, 180, V56], AX5191: ["cl", 1, 110, 180, V56], AX5192: ["cl", 1, 143, 215, V56], AX5193: ["cl", 1, 170, 221, V56],
  AX8600: ["m", 0, 50, null, "24…680 V DC"], AX8620: ["m", 0, 20, null, "1 × 100…240 / 3 × 200…480 V AC"], AX8640: ["mw", 0, 40, null, "3 × 200…480 V AC"],
  AX8108: ["m", 1, 8, 20], AX8118: ["mw", 1, 18, 40], AX8128: ["mw", 1, 28, 50], AX8206: ["m", 2, 6, 20],
  AX8525: ["mc", 1, 25, 50, "3 × 200…480 V AC"], AX8540: ["mc", 1, 40, 80, "3 × 200…480 V AC"],
  AX8810: ["m", 0], AX8820: ["mr", 0, null, null, "400…480 V AC"], AX8831: ["m", 0, 20], AX8832: ["m", 0, 20],
};
/* housing: drawn size in mm, pixels per mm (large ones are drawn smaller) and
 * the size W × H × D the product page gives (some heights there leave out the
 * mounting plate, which the drawing has) */
export const AX_HOUSE = {
  e1: { w: 50, h: 185, k: 2.3, size: [50, 185, 185] },
  e3: { w: 60, h: 225, k: 2.1, size: [60, 225, 185] },
  c: { w: 92, h: 317.7, k: 1.6, size: [92, 317.7, 232] },
  cw: { w: 185, h: 317.7, k: 1.5, size: [185, 274, 232] },
  cs: { w: 190, h: 388, k: 1.35, size: [190, 345, 259] },
  cl: { w: 280, h: 597, k: 1.15, size: [280, 540, 253] },
  m: { w: 60, h: 230, k: 2, size: [60, 230, 192] },
  mw: { w: 90, h: 230, k: 2, size: [90, 230, 192] },
  mc: { w: 360, h: 230, k: 1.6, size: [360, 230, 192] },
  mr: { w: 90, h: 233, k: 2, size: [90, 230, 186.5] },
};
const SIZE = { AX5201: [92, 274, 232], AX5203: [92, 274, 232], AX5206: [92, 274, 232], AX5192: [280, 540, 332], AX5193: [280, 540, 332] };
export const isAx = (d) => !!d && !!AX_DRIVES[d.id];
export const axSeries = (id) => id.slice(0, 3); // AX1, AX5, AX8
const INFERRED = {
  cs: ["the order of the contacts on the X01 block and on the lower strip"],
  cl: ["the order of the contacts on the lower strip"],
  mc: ["the fourth contact of X02"],
  AX8831: ["the type of the output socket (B23, as on the AMP8000)"],
  AX8832: ["the type of the output sockets (B23, as on the AMP8000)"],
};
export const axInferred = (d) => INFERRED[d.id] || INFERRED[AX_DRIVES[d.id][0]] || [];

const n2 = (v) => Math.round(v * 100) / 100;
const BLK = "#1B1D1F", INK = "#33383C";

const CACHE = new Map();
/* the drawing: `s` shapes and texts that never change; `lamps`, `lcd`, `disp`
 * and `words` follow the simulation; `pts` are the connection points */
export function axFace(d) {
  if (CACHE.has(d.id)) return CACHE.get(d.id);
  const id = d.id, [house, axes, rated, , volt] = AX_DRIVES[id], { w, h, k } = AX_HOUSE[house];
  const s = [], lamps = [], P = [];
  const F = { w, h, k, s, lamps, depth: 0, over: 0, joined: [] };
  const R = (x, y, rw, rh, fill, o) => s.push({ el: "rect", x: n2(x), y: n2(y), width: n2(rw), height: n2(rh), fill, ...o });
  const C = (x, y, r, fill, o) => s.push({ el: "circle", cx: n2(x), cy: n2(y), r: n2(r), fill, ...o });
  const D = (dd, fill, o) => s.push({ el: "path", d: dd, fill, ...o });
  const L = (x1, y1, x2, y2, stroke = "#9DA3A8", strokeWidth = 0.35) => D(`M${n2(x1)} ${n2(y1)}L${n2(x2)} ${n2(y2)}`, "none", { stroke, strokeWidth });
  const T = (x, y, text, size, o = {}) => s.push({ text, x: n2(x), y: n2(y), size, fill: INK, ...o });
  // a connection point drawn on the face; r: hit radius in mm. Numbered slots
  // come first, the others follow in the order they are drawn
  let next = 100;
  const pt = (slot, x, y, r, label, tip, o) => P.push({ slot: slot ?? next++, x, y, r, label, tip, ...o });

  const screw = (x, y, r = 2.6) => {
    C(x, y, r, "#C9CDD0", { stroke: "#7C8287", strokeWidth: 0.3 });
    D(`M${n2(x - r * 0.55)} ${y}H${n2(x + r * 0.55)}M${x} ${n2(y - r * 0.55)}V${n2(y + r * 0.55)}`, "none", { stroke: "#6A7075", strokeWidth: 0.5 });
  };
  const keyhole = (x, y, r = 4.6) => {
    C(x, y + r * 0.45, r * 0.45, "#FFFFFF", { stroke: "#6F767B", strokeWidth: 0.35 }); C(x, y + r * 1.75, r, "#FFFFFF", { stroke: "#6F767B", strokeWidth: 0.35 });
    R(x - r * 0.42, y + r * 0.45, r * 0.84, r * 0.8, "#FFFFFF");
  };
  const slot = (x, r) => D(`M${x - r} ${h}V${h - r * 2.2}A${r} ${r} 0 0 1 ${x + r} ${h - r * 2.2}V${h}Z`, "#FFFFFF", { stroke: "#6F767B", strokeWidth: 0.35 });
  const bolt = (x, y, z) => { // high-voltage triangle
    D(`M${x} ${y}L${n2(x + z * 0.56)} ${y + z}H${n2(x - z * 0.56)}Z`, "none", { stroke: INK, strokeWidth: n2(z * 0.07), strokeLinejoin: "round" });
    D(`M${n2(x + z * 0.06)} ${n2(y + z * 0.3)}L${n2(x - z * 0.12)} ${n2(y + z * 0.62)}H${n2(x + z * 0.1)}L${n2(x - z * 0.03)} ${n2(y + z * 0.9)}`, "none", { stroke: INK, strokeWidth: n2(z * 0.08) });
  };
  const brand = (x, y, size) => T(x, y, "BECKHOFF", size, { fill: "#FFFFFF", rot: -90, bold: true });
  const jack = (x, y, jw, jh, q) => { // RJ45 socket lying on its side, its tongue to the left (-1) or right (1)
    R(x - jw / 2, y - jh / 2, jw, jh, "url:steel", { stroke: "#6B7176", strokeWidth: 0.3, rx: 0.5 });
    const a = jw - 2.2, b = jh - 2.2;
    R(q > 0 ? x - a / 2 : x - a * 0.24, y - b / 2, a * 0.74, b, "#101214"); R(q > 0 ? x + a * 0.2 : x - a / 2, y - b * 0.24, a * 0.3, b * 0.48, "#101214");
    for (let i = 0; i < 8; i++) R(q > 0 ? x - a / 2 : x + a * 0.28, y - b * 0.36 + i * b * 0.1, a * 0.22, b * 0.05, "#C39A3C");
  };
  const dsub = (x, y, name, male) => { // 15-pin D-sub, upright
    T(x, y - 20.6, name, 3, { mid: true });
    R(x - 4.6, y - 19, 9.2, 38, "#D6D9DB", { rx: 3.4, stroke: "#868C91", strokeWidth: 0.3 });
    D(`M${n2(x - 3.3)} ${n2(y - 12.4)}Q${n2(x - 3.3)} ${n2(y - 14)} ${n2(x - 1.6)} ${n2(y - 13.8)}L${n2(x + 2)} ${n2(y - 13)}Q${n2(x + 3.4)} ${n2(y - 12.7)} ${n2(x + 3.4)} ${n2(y - 11.4)}V${n2(y + 11.4)}Q${n2(x + 3.4)} ${n2(y + 12.7)} ${n2(x + 2)} ${n2(y + 13)}L${n2(x - 1.6)} ${n2(y + 13.8)}Q${n2(x - 3.3)} ${n2(y + 14)} ${n2(x - 3.3)} ${n2(y + 12.4)}Z`,
      male ? "#2A2D30" : "#4A4E52", { stroke: "#7A8085", strokeWidth: 0.4 });
    for (let i = 0; i < 8; i++) C(x - 1.2, y - 9.6 + i * 2.75, 0.55, male ? "#E2C765" : "#0B0C0D");
    for (let i = 0; i < 7; i++) C(x + 1.4, y - 8.2 + i * 2.75, 0.55, male ? "#E2C765" : "#0B0C0D");
    for (const v of [-16.4, 16.4]) { C(x, y + v, 1.7, "#F2F3F4", { stroke: "#7A8085", strokeWidth: 0.3 }); C(x, y + v, 0.8, "#202326"); }
  };

  /* ---- the underside, folded down ------------------------------------- */
  const fold = (depth) => {
    const y = h + 5;
    D(`M3 ${h + 0.6}V${y}M${w - 3} ${h + 0.6}V${y}`, "none", { stroke: "#8B9298", strokeWidth: 0.4, strokeDasharray: "1.2 1" });
    R(0, y, w, depth, "#C3C7CA", { stroke: "#7C8287", strokeWidth: 0.4, rx: 1 });
    T(w / 2, y + 4, "UNDERSIDE", 2.8, { mid: true, fill: "#4A5056" });
    F.depth = depth + 5;
    return y;
  };
  // a pluggable connector on the underside, its contacts side by side.
  // list: [label, print, slot, role, what it is, extras]
  const plug = (x, y, name, list, pitch) => {
    R(x, y, list.length * pitch + 2, 11.5, BLK, { rx: 0.8, stroke: "#000", strokeWidth: 0.2 });
    T(x, y + 14.6, name, 2.8, { bold: true });
    list.forEach(([lb, print, sl, role, tip, o], i) => {
      const cx = x + 1 + pitch * (i + 0.5);
      T(cx, y + 3.4, print, Math.min(2.7, (pitch * 1.7) / Math.max(3, print.length)), { mid: true, fill: "#FFFFFF" });
      R(cx - pitch * 0.34, y + 4.6, pitch * 0.68, 5.6, "#3A3E42", { rx: 0.4 }); R(cx - pitch * 0.2, y + 5.6, pitch * 0.4, 3.6, "#050606");
      pt(sl, cx, y + 7.4, Math.min(3.4, pitch / 2 - 0.1), lb, `${name} ${print} — ${tip}`, { role, ...o });
    });
  };
  // where a One Cable Technology motor cable lands
  const oct = (x, y, n, socks) => {
    C(x, y, 4, "#E98A2B", { stroke: "#9A5410", strokeWidth: 0.6 }); C(x, y, 1.6, "#26282B");
    T(x, y + 7.4, "OCT", 2.6, { mid: true, bold: true });
    pt(n === 1 ? 6 : undefined, x, y, 4.4, n === 1 ? "OCT" : `OCT${n}`, `Motor cable, axis ${n} — power and feedback in one cable, plugs into ${socks}`, { port: "oct" });
  };
  // motor leads: axis 1 keeps the plain names and the numbers of v0.1
  const mot = (n, lb) => (n === 1 ? lb : `X${n}3 ${lb}`);
  const phase = (n, lb) => [mot(n, lb), lb, n === 1 ? { U: 7, V: 8, W: 9 }[lb] : undefined, "ac", `motor phase ${lb}, axis ${n}`];
  const earthOf = (n) => [mot(n, "⏚"), "PE", n === 1 ? 10 : undefined, "pe", `protective earth of the motor, axis ${n}`];
  const sig = (n, con, earth, withOct = true) => [
    [`${con} T−`, "T−", undefined, null, withOct ? "OCT − or temperature −" : "temperature −"], [`${con} T+`, "T+", undefined, null, withOct ? "OCT + or temperature +" : "temperature +"],
    ...(earth ? [[`${con} ⏚`, "PE", undefined, "pe", "inner shields"]] : []),
    [`${con} B−`, "B−", undefined, null, "holding brake, GND"], [`${con} B+`, "B+", undefined, null, "holding brake +"]];
  const ac = (lb, print = lb, sl) => [lb, print, sl, "ac", print === "L3/N" ? "mains phase L3, or N with one phase" : `mains phase ${lb}`];
  const PE = ["PE", "PE", undefined, "pe", "protective earth"];
  const MAINS3 = [ac("L1"), ac("L2"), ac("L3"), PE];
  const DC24 = [["24V", "24V", 4, "p24", "24 V DC system and peripheral supply", { sup: "+" }], ["0V", "GND", 5, "gnd", "0 V of the 24 V supply", { sup: "-" }]];
  const bus = (x, y0, y1, r, x2 = x) => {
    pt(0, x, y0, r, "X04", "X04 IN — EtherCAT from the master (RJ45)", { port: "rj45" });
    pt(1, x2, y1, r, "X05", "X05 OUT — EtherCAT to the next device (RJ45)", { port: "rj45" });
  };

  /* ---- AX5000: one 92 mm front, the larger ones extend it to the left --- */
  const compact = (x0, y0, big) => {
    const X = (v) => x0 + v, Y = (v) => y0 + v;
    R(x0, Y(0), 92, 264.5, "url:house", { stroke: "#8D9398", strokeWidth: 0.4, rx: 1 });
    R(X(9), Y(2.5), 74, 69, "#F1F2F2", { stroke: "#C2C6C9", strokeWidth: 0.4 });
    [10.5, 33.5, 56.5].forEach((v) => R(X(8.6), Y(v), 2.4, 6, "#17191B"));
    dsub(X(19.4), Y(26.3), "X11"); dsub(X(35.4), Y(26.3), "X12", true);
    if (axes > 1) { dsub(X(55.8), Y(26.3), "X21"); dsub(X(71.3), Y(26.3), "X22", true); }
    screw(X(45.6), Y(50.3), 4);
    // display, navigation rocker
    R(X(9.5), Y(75), 39, 14.5, "#FBFBFB", { stroke: "#C2C6C9", strokeWidth: 0.4 });
    F.lcd = { x: X(11.5), y: Y(77), w: 35, h: 10.6 };
    C(X(74.6), Y(82), 7.2, "#E4E6E7", { stroke: "#868C91", strokeWidth: 0.5 }); C(X(74.6), Y(82), 4.2, "#F6F7F7", { stroke: "#A4A9AD", strokeWidth: 0.4 });
    [45, 135, 225, 315].forEach((a) => { const r = (a * Math.PI) / 180, c = Math.cos(r), q = Math.sin(r); L(X(74.6) + 4.2 * c, Y(82) + 4.2 * q, X(74.6) + 7 * c, Y(82) + 7 * q, "#868C91", 0.4); });
    // EtherCAT
    R(X(27.6), Y(93.5), 36, 17, "#FDFDFD", { stroke: "#8D9398", strokeWidth: 0.4 });
    jack(X(36.4), Y(102), 15.6, 14.6, -1); jack(X(54.8), Y(102), 15.6, 14.6, 1);
    T(X(36.4), Y(114.4), "X04", 3, { mid: true }); T(X(54.8), Y(114.4), "X05", 3, { mid: true });
    bus(X(36.4), Y(102), Y(102), 8, X(54.8));
    lamps.push({ x: X(22.8), y: Y(95.5), r: 1.6, on: "link" }, { x: X(68.3), y: Y(95.5), r: 1.6, on: "link2" });
    R(X(8), Y(99), 13.5, 8, "#FFFFFF", { stroke: "#A4A9AD", strokeWidth: 0.35 }); R(X(70), Y(99), 13, 8, "#FFFFFF", { stroke: "#A4A9AD", strokeWidth: 0.35 });
    R(X(8.5), Y(111.5), 7, 3.6, "#17191B"); R(X(76), Y(111.5), 7, 3.6, "#17191B");
    // lower part with the red stripe
    R(X(8.5), Y(118.5), 74.5, 144, "#ECEEEE", { stroke: "#B4B9BC", strokeWidth: 0.4 });
    R(X(37.5), Y(118.5), 27.2, 144, "#F6F7F7", { stroke: "#C2C6C9", strokeWidth: 0.35 });
    R(X(64.7), Y(118.5), 18.3, 144, "url:red");
    brand(X(75.5), Y(257), 7.2); T(X(80.8), Y(257), id, 3.2, { rot: -90, fill: "#4A0A0E" });
    if (big) { screw(X(51), Y(164), 2.8); screw(X(51), Y(221), 2.8); }
    else {
      bolt(X(30.5), Y(121.5), 8);
      ["Warning!", "High voltage DC-bus", "Dangerous voltages for", "5 Minutes after switching", "power off"].forEach((t, i) => T(X(10.8), Y(132.6 + i * 2.9), t, 2.2));
    }
    // a black plug between two red latches; names beside the contacts
    const front = (cx, y, rows, side, name, up) => {
      const bh = rows.length * 7.2 + 1.6, bx = cx - 5.6, lx = side < 0 ? bx - 10.6 : bx + 11.5;
      R(bx, y - 7, 11.5, bh + 14, "#2A0D0F", { rx: 0.6 });
      [y - 6.4, y + bh + 0.2].forEach((ly) => { R(side < 0 ? bx - 2.4 : bx - 0.6, ly, 14.5, 6.2, "#E0232C", { rx: 0.8, stroke: "#8E0F15", strokeWidth: 0.3 }); C(cx, ly + 3.1, 1.7, "#1B0708"); });
      R(lx, y, 10.6, bh, "#33373A", { rx: 0.5 }); R(bx, y, 11.5, bh, BLK, { rx: 0.5 });
      rows.forEach(([lb, print, sl, role, tip, o], i) => {
        const py = y + 0.8 + 7.2 * (i + 0.5);
        R(cx - 4, py - 2.9, 8, 5.8, "#050606", { stroke: "#4B5054", strokeWidth: 0.3 }); R(cx - 2.6, py - 0.35, 5.2, 0.7, "#A9AFB3");
        T(lx + 5.3, py + 1.1, print, 3, { mid: true, fill: "#FFFFFF" });
        pt(sl, cx, py, 3.5, lb, `${name} ${print} — ${tip}`, { role, ...o });
      });
      T(cx, up ? y - 9 : y + bh + 10.5, name, 2.8, { mid: true });
    };
    front(X(76), Y(132.9), [["Up", "Up", undefined, "p24", "24 V DC for brakes and digital outputs"], ["24V", "Us", 4, "p24", "24 V DC system supply", { sup: "+" }], ["0V", "GND", 5, "gnd", "0 V of the 24 V supply", { sup: "-" }]], -1, "X03");
    if (!big) {
      front(X(17.4), Y(157), [["DC+", "DC+", 2, null, id === "AX5140" ? "DC link +" : "DC link +, or external brake resistor"], ["DC−", "DC−", 3, null, "DC link −"]], 1, "X02");
      front(X(17.4), Y(215), [ac("L1"), ac("L2"), ac("L3", "L3/N"), PE], 1, "X01", true);
    }
    // X06: eight inputs, the last one usable as an output
    R(X(24.6), Y(56.5), 42, 14.2, BLK, { rx: 0.6 }); C(X(26.6), Y(63.5), 1.1, "#7A8085"); C(X(64.9), Y(63.5), 1.1, "#7A8085"); T(X(69), Y(65), "X06", 3);
    ["24", "0", "1", "2", "3", "4", "5", "6", "7", "0V"].forEach((print, i) => {
      const cx = X(29.8 + i * 3.52), end = i === 0 || i === 9;
      T(cx, Y(60.6), print, 2.5, { mid: true, fill: "#FFFFFF" }); R(cx - 1.3, Y(62.6), 2.6, 6, "#DADDDF", { rx: 0.3 }); R(cx - 0.75, Y(65.2), 1.5, 2.2, "#0B0C0D");
      pt(undefined, cx, Y(65.6), 1.75, `X06 ${print}`, `X06 ${print} — ${i === 0 ? "24 V DC for sensors, from Up, max. 1 A" : i === 9 ? "GND" : i === 8 ? "digital input 7, or an output (max. 0.5 A)" : `digital input ${print}`}`,
        { role: i === 0 ? "p24" : i === 9 ? "gnd" : i === 8 ? null : "di" });
      if (end) F.joined.push([`X06 ${print}`, i ? "0V" : "Up"]);
    });
  };
  const ribs = (x, y, rh) => { R(x, y, 10, rh, "#DADDDF"); for (let v = y + 2; v < y + rh - 10; v += 13) R(x + 1, v, 8, 10.6, "#2B2F32"); };
  const plate5 = (bodyTop, bodyEnd, label) => {
    R(5.5, 0, w - 11, bodyTop + 4, "url:steel", { rx: 1.5, stroke: "#868C91", strokeWidth: 0.4 });
    R(5.5, bodyEnd - 4, w - 11, h - bodyEnd + 4, "url:steel", { rx: 1.5, stroke: "#868C91", strokeWidth: 0.4 });
    [15.6, w - 16].forEach((x) => { if (bodyTop > 20) keyhole(x, 8, 5); slot(x, 3.4); });
    if (label == null) return;
    const lh = Math.min(29, bodyTop - 1.5);
    R(label, 1, 40, lh, "#F2F2F0", { stroke: "#A4A9AD", strokeWidth: 0.3 });
    T(label + 1.5, 5.6, "BECKHOFF", 4.2, { bold: true });
    [`Cat. No.: ${id}`, "Input rated voltage", volt, "Output rated current", `${axes} × ${rated} A`].forEach((t, i) => { const v = 10.5 + i * 4.2; if (v < lh) { L(label + 1, v - 3, label + 39, v - 3, "#8D9398", 0.25); T(label + 1.5, v, t, 2.3); } });
  };
  const under5 = () => { // X13 / X14, and X23 / X24 of the second axis
    const y = fold(axes > 1 ? 43 : 25), x = w > 100 ? w - 92 : 0;
    for (let i = 0; i < axes; i++) {
      const n = i + 1, yy = y + 6 + i * 18;
      plug(x + 3, yy, `X${n}3`, [phase(n, "U"), phase(n, "V"), phase(n, "W"), earthOf(n)], 8);
      oct(x + 44.5, yy + 4.5, n, `X${n}3 and X${n}4`);
      plug(x + 54, yy, `X${n}4`, sig(n, `X${n}4`, true), 6.8);
    }
    if (id === "AX5140") plug(4, y + 6, "X07", [["X07 ⏚", "PE", undefined, "pe", "protective earth"], ["+RB", "+RB", undefined, null, "external brake resistor +"], ["+RBint", "RBint", undefined, null, "internal brake resistor +, bridged to +RB as delivered"], ["−RB", "−RB", undefined, null, "brake resistor −"]], 8);
  };
  // large power terminals; o.block: height of the terminal body in mm
  const studs = (x, y, pitch, r, list, o) => list.forEach(([lb, print, sl, role, tip], i) => {
    const cx = x + i * pitch, g = role === "pe", b = o.block;
    if (b) {
      const bw = pitch * (o.wide || 0.96); R(cx - bw / 2, y - b / 2, bw, b, g ? "#E3D21F" : "#E6E8E9", { stroke: "#868C91", strokeWidth: 0.4, rx: 0.8 });
      if (g) R(cx - bw / 2, y - b / 2, 4, b, "#5DB436");
      const ty = o.top ? y + 8 : y - b / 2 + 2;
      R(cx - pitch * 0.32, ty, pitch * 0.64, 8, "#F4F5F5", { stroke: "#868C91", strokeWidth: 0.3 }); T(cx, ty + 5.4, print, Math.min(4, pitch * 0.22), { mid: true, bold: true });
    } else T(cx, y - r - 1.4, print, 3.2, { mid: true, bold: true });
    C(cx, y, r, "#8D9398", { stroke: "#4B5054", strokeWidth: 0.6 }); C(cx, y, r * 0.55, BLK);
    pt(sl, cx, y, r + 1, lb, `${o.name} ${print} — ${tip}`, { role });
  });
  const LINK = [["DC+", "DC+", 2, null, "DC link +"], ["DC−", "DC−", 3, null, "DC link −"], ["RB+", "RB+", undefined, null, "external brake resistor +"], ["RB−", "RB−", undefined, null, "external brake resistor −"]];
  const MOTOR = [phase(1, "U"), phase(1, "V"), phase(1, "W"), earthOf(1)];
  const under5big = () => { const y = fold(25); plug(w - 46, y + 6, "X14", sig(1, "X14", true, false), 7.4); }; // no OCT at this size

  /* ---- AX8000: modules in a row, joined by the AX bridge --------------- */
  const topPlate = (x, tw) => D(`M${x + 1} 14V3Q${x + 1} 0 ${x + 4} 0H${x + tw - 4}Q${x + tw - 1} 0 ${x + tw - 1} 3V14Z`, "url:steel", { stroke: "#868C91", strokeWidth: 0.4 });
  const modular = (x0, mw, o) => {
    const X = (v) => x0 + v, rx = X(mw - 60); // what sits on the right moves with the width
    if (!o.inner) {
      topPlate(x0, mw); keyhole(X(15), 2, 3.2); keyhole(X(mw - 15), 2, 3.2);
      R(x0, 211, mw, 19, "#7F8589", { rx: 1.4, stroke: "#4B5054", strokeWidth: 0.4 }); slot(X(mw / 2), 2.8);
      [7.5, mw - 7.5].forEach((v) => C(X(v), 224, 2, "#E4E6E7", { stroke: "#4B5054", strokeWidth: 0.4 }));
    }
    R(x0, 13, mw, 4, "#EDEFF0", { stroke: "#B4B9BC", strokeWidth: 0.3 });
    R(x0, 16.6, mw, 16.6, "#1E2021"); R(x0, 33.2, mw, 2, "#F4F5F5", { stroke: "#B4B9BC", strokeWidth: 0.2 });
    F.disp = o.marks.map((m) => ({ ...m, x: n2(rx + m.x), y: n2(25 + (m.y || 0)) }));
    R(x0, 35.2, mw, 87, "url:house", { stroke: "#9DA3A8", strokeWidth: 0.4 });
    R(x0, 122.2, mw, 91, "url:house", { stroke: "#9DA3A8", strokeWidth: 0.4 });
    L(x0, 122.4, X(mw), 122.4, "#6F767B", 0.6); R(X(mw / 2) - 2.4, 121.6, 4.8, 1.1, BLK);
    L(rx + 29.4, 122.4, rx + 29.4, 213, "#9DA3A8", 0.4);
    if (o.split) L(X(29.5), 35.2, X(29.5), 122, "#9DA3A8", 0.4);
    if (o.stripe !== undefined) { const sx = X(o.stripe); R(sx, 35.4, 10.8, 86.4, "url:red"); brand(sx + 5.6, 118, 5.4); T(sx + 9.6, 118, o.name || id, 3, { rot: -90, fill: "#4A0A0E" }); }
    if (o.net) {
      R(x0, 35.4, 30, 86.6, "url:pocket");
      jack(X(13.2), 45.5, 14, 16.4, -1); jack(X(13.2), 63, 14, 16.4, -1);
      T(X(21.4), 47, "IN", 2.2); T(X(21.4), 50.6, "X04", 3); T(X(21.4), 64.5, "OUT", 2.2); T(X(21.4), 68.1, "X05", 3);
    }
    if (o.contacts) [["+24V DC", 131], ["GND", 142], ["+DC", 153], ["−DC", 164]].forEach(([t, y]) => {
      R(X(5.8), y - 3.5, 6.6, 7, "#DADDDF", { stroke: "#8D9398", strokeWidth: 0.3 }); R(X(8.2), y - 3.2, 2.2, 6.4, "#6E5A22"); T(X(14.6), y + 1.2, t, 3);
    });
    const cx = X(5);
    T(cx, 177, "CAUTION!", 3.4, { bold: true }); T(cx, 180.4, "Risk of", 2.3); T(cx, 183.2, "electric shock", 2.3); bolt(cx + 20.4, 174, 6.6);
    ["High voltage DC-bus", "Dangerous voltages for", `${o.wait || 5} Minutes after switching`, "power off !"].forEach((t, i) => T(cx, 188 + i * 2.7, t, 2.1));
    T(cx, 203.6, "BECKHOFF", 4.2, { bold: true }); T(cx, 207.4, `${id}-0${o.safe ? 1 : 0}00`, 2.5);
    // AX bridge: quick connection to the next module on the right …
    R(rx + 29.8, 151, 24.4, 16, "#E6E8E9", { stroke: "#9DA3A8", strokeWidth: 0.4 }); R(rx + 57.4, 152, 2, 14.6, "#26282B");
    const Z = o.keep ? { 24: 4, 0: 5, "dc+": 2, "dc-": 3, out: 1 } : { "dc+": 2, "dc-": 3, out: o.net ? 6 : undefined };
    [["24", 131.6, "24V", "24 V DC", "p24"], ["0", 142, "0V", "GND", "gnd"], ["pe", 176, "⏚", "protective earth", "pe"], ["dc+", 189, "DC+", "DC link +", null], ["dc-", 202, "DC−", "DC link −", null]].forEach(([br, y, lb, t, role]) => {
      R(rx + 35.4, y - 4.2, 24.6, 8.4, "#1D1F21", { rx: 0.8 }); R(rx + 35.4, y - 4.2, 12, 8.4, "#2C2F32", { rx: 0.8 });
      L(rx + 37, y - 1.2, rx + 46, y - 1.2, "#565C61", 0.5); L(rx + 37, y + 1.4, rx + 46, y + 1.4, "#565C61", 0.5);
      const sup = o.keep ? { 24: "+", 0: "-" }[br] : undefined;
      pt(Z[br], rx + 41.4, y, 4.2, br !== "pe" && Z[br] !== undefined ? lb : `BR ${lb}`, `AX bridge — ${t}, passed on to the next module`, { role, br, ...(sup ? { sup } : {}) });
    });
    pt(Z.out, rx + 58.4, 159.3, 6, "AX-Bridge OUT", "AX bridge to the next module on the right — 24 V, DC link and EtherCAT", { port: "axb" });
    if (o.left) { // … and the plugs that reach into the module on the left
      F.over = 21;
      [131.6, 142, 176, 189, 202].forEach((y) => { R(X(-20), y - 1.5, 11, 3, "#C9CDD0", { stroke: "#868C91", strokeWidth: 0.25 }); R(X(-10), y - 2.8, 10, 5.6, "#26292B", { rx: 0.6 }); });
      R(X(-13), 153.6, 7.4, 11, "#E6E1C4", { stroke: "#A39C74", strokeWidth: 0.3 }); for (let i = 0; i < 6; i++) L(X(-13), 155 + i * 1.65, X(-6), 155 + i * 1.65, "#A39C74", 0.3);
      R(X(-6), 151, rx - x0 + 35, 16.2, "#232527"); R(X(-6), 150, 10, 18.2, "#1A1C1D", { rx: 0.8, stroke: "#3A3E42", strokeWidth: 0.4 });
      pt(0, X(-1), 159.1, 7, "AX-Bridge IN", "AX bridge from the module on the left — 24 V, DC link and EtherCAT", { port: "axb" });
    }
  };
  const axis = (x) => [{ t: "A", x, st: "axis" }, { t: "S", x: x + 7, st: "safe" }];
  const eth = (x) => ({ t: "E", ring: true, x, y: -3, st: "bus" }), tc = (x) => ({ t: "TC", ring: true, x, y: 3.4, st: "bus" }), pwr = (x) => ({ t: "P", x, st: "pwr" });

  if (house === "c") {
    plate5(31.5, 296, 26); compact(0, 31.5); under5();
  } else if (house === "cw") {
    plate5(31.5, 296, 28);
    R(0, 31.5, 93, 264.5, "url:house", { stroke: "#8D9398", strokeWidth: 0.4, rx: 1 }); L(8, 32, 8, 295.6, "#B4B9BC");
    ribs(83, 31.5, 264.5); compact(93, 31.5); under5();
  } else if (house === "cs") {
    plate5(30, 362, 28); R(0, 30, w, 314, "url:brush", { stroke: "#7C8287", strokeWidth: 0.5, rx: 1 });
    R(14, 32, 66, 25, "#C9CDD0", { stroke: "#7C8287", strokeWidth: 0.5 }); studs(23.5, 47, 15.5, 5, MAINS3, { name: "X01" }); T(47, 61.5, "X01", 3.4, { mid: true });
    ribs(86, 31.5, 268); compact(96, 31.5, true);
    R(8, 342, 175, 25, "#C9CDD0", { stroke: "#5F656A", strokeWidth: 0.5 });
    studs(21, 357.5, 15.4, 4.8, [...LINK, ...MOTOR], { name: "Lower strip" });
    under5big();
  } else if (house === "cl") {
    R(5.5, 18, w - 11, 33, "url:steel", { rx: 1.5, stroke: "#868C91", strokeWidth: 0.4 }); R(5.5, 538, w - 11, 59, "url:steel", { rx: 1.5, stroke: "#868C91", strokeWidth: 0.4 });
    keyhole(w - 18, 24, 5.4); slot(15.6, 3.6); slot(w - 16, 3.6);
    R(0, 47, w, 495, "url:brush", { stroke: "#7C8287", strokeWidth: 0.5, rx: 1 });
    studs(44, 24, 34, 6, [PE, ac("L1"), ac("L2"), ac("L3")], { name: "X01", block: 46, top: true, wide: 0.74 });
    ribs(177, 49, 260); compact(187, 47, true);
    studs(42, 568, 30, 6, [MOTOR[3], ...MOTOR.slice(0, 3)], { name: "X13", block: 44 });
    const late = id === "AX5192" || id === "AX5193";
    studs(late ? 160 : 162, 568, late ? 18 : 21, late ? 4.6 : 5.4, LINK, { name: late ? "X02 / X07" : "X02", block: late ? 36 : 40 });
    under5big();
  } else if (["AX8620", "AX8640", "AX8600"].includes(id)) {
    const wide = house === "mw", dc = id === "AX8600";
    modular(0, w, { marks: wide ? [eth(15), pwr(21.6)] : [eth(29.4), pwr(36)], stripe: wide ? 62 : 35, name: dc ? "AX8600" : "AX8000", net: true, contacts: true, wait: dc ? 30 : 5 });
    bus(13.2, 45.5, 63, 7.4);
    const y = fold(24), minus = ["RB−", "RB−", undefined, null, "external brake resistor −"], int = ["RBint+", "RBint", undefined, null, "internal brake resistor +, bridged to RB− as delivered"], plus = ["RB+", "RB+", undefined, null, "external brake resistor +"];
    if (id === "AX8620") plug(1, y + 6, "X01", [...DC24, PE, ac("L3", "L3/N", 9), ac("L2", "L2", 8), ac("L1", "L1", 7), minus, int, ["X01 n.c.", "n.c.", undefined, null, "not connected"], plus], 5.6);
    else if (wide) { plug(2, y + 6, "X01", [ac("L3", "L3", 9), ac("L2", "L2", 8), ac("L1", "L1", 7), PE], 8.6); plug(41.5, y + 6, "X02", [...DC24, ["X02 ⏚", "PE", undefined, "pe", "protective earth"], minus, int, plus], 7.6); }
    else plug(1.5, y + 6, "X01", [...DC24, PE, ["X01 DC−", "DC−", undefined, null, "DC supply −, 24…680 V"], ["X01 DC+", "DC+", undefined, null, "DC supply +, 24…680 V"], plus, minus], 7.8);
    F.joined.push(["24V", "BR 24V"], ["0V", "BR 0V"], ["PE", "BR ⏚"], ...(dc ? [["X01 DC+", "DC+"], ["X01 DC−", "DC−"]] : []));
  } else if (house === "m" || house === "mw") {
    const outs = { AX8831: 1, AX8832: 2 }[id] || 0, wide = house === "mw";
    const marks = axes === 2 ? [...axis(6.6), eth(29.4), tc(29.4), ...axis(36)] : axes ? [eth(wide ? 28 : 29.4), tc(wide ? 28 : 29.4), ...axis(36)] : outs === 2 ? [pwr(8), eth(29.4), pwr(36)] : [eth(29.4), pwr(36)];
    modular(0, w, { marks, left: true, keep: true, split: axes === 2 || outs === 2, safe: id === "AX8128", wait: id === "AX8128" || outs ? 30 : 5 });
    if (id === "AX8128") {
      const y = fold(25); plug(3, y + 6, "X13", [earthOf(1), phase(1, "W"), phase(1, "V"), phase(1, "U")], 7.8); oct(44, y + 10.5, 1, "X13 and X14"); plug(53, y + 6, "X14", sig(1, "X14", true), 6.6);
    } else if (axes) {
      const y = fold(axes === 2 ? 43 : 25);
      for (let n = 1; n <= axes; n++) { const yy = y + 6 + (n - 1) * 18; plug(1.5, yy, `X${n}3`, [earthOf(n), phase(n, "U"), phase(n, "V"), phase(n, "W"), ...sig(n, `X${n}3`)], 5.6); oct(54, yy + 4.5, n, `X${n}3`); }
    } else if (outs) {
      const y = fold(29);
      for (let i = 0; i < outs; i++) {
        const x = outs === 1 ? 30 : 17 + i * 26, name = outs === 1 ? "OUT" : `OUT${i + 1}`;
        C(x, y + 15, 9.5, "url:steel", { stroke: "#5F656A", strokeWidth: 0.5 }); C(x, y + 15, 7.4, "#26292B"); C(x, y + 15, 6, "#4B5054");
        for (let a = 0; a < 6; a++) C(x + 4 * Math.cos((a * Math.PI) / 3), y + 15 + 4 * Math.sin((a * Math.PI) / 3), 0.9, "#E3C567");
        C(x, y + 15, 1.6, "#1C7046"); T(x, y + 27.6, name, 2.6, { mid: true });
        pt(undefined, x, y + 15, 8, name, `${name} — hybrid cable to an AMP8000 drive or distribution module: DC link, 24 V and EtherCAT`, { port: "b23" });
      }
    }
  } else if (house === "mc") {
    topPlate(0, w); [40, 133, 227, 320].forEach((x) => keyhole(x, 2, 3.2));
    R(0, 211, w, 19, "#7F8589", { rx: 1.4, stroke: "#4B5054", strokeWidth: 0.4 });
    R(0, 13, 270, 200, "url:house", { stroke: "#9DA3A8", strokeWidth: 0.4 }); L(0, 34, 270, 34); L(134, 34, 134, 213); L(0, 122.4, 270, 122.4);
    jack(12, 45.5, 14, 16.4, -1); jack(12, 63, 14, 16.4, -1); T(20.5, 44, "IN", 2.4); T(20.5, 47.6, "X04", 3); T(20.5, 61.5, "OUT", 2.4); T(20.5, 65.1, "X05", 3);
    modular(270, 90, { inner: true, marks: [eth(28), tc(28), ...axis(36)], stripe: 4.5, safe: true, wait: 30, name: "AX8000" });
    L(297, 35.4, 297, 122); bus(12, 45.5, 63, 7.4);
    R(5, 182, 122, 27, "#A9AFB3", { stroke: "#5F656A", strokeWidth: 0.5 }); T(66, 180, "X01", 3.4, { mid: true });
    studs(17, 199, 19.5, 5.5, MAINS3, { name: "X01" }); [95, 114.5].forEach((x) => { C(x, 199, 5.5, "#B4B9BC", { stroke: "#868C91", strokeWidth: 0.5 }); C(x, 199, 2.6, "#868C91"); });
    const y = fold(25);
    plug(135, y + 6, "X02", [["RB−", "RB−", undefined, null, "external brake resistor −"], ["RB+", "RB+", undefined, null, "external brake resistor +"], ["RBint+", "RBint", undefined, null, "internal brake resistor +, bridged to RB+ as delivered"], ["X02 4", "4", undefined, null, "see the manual"]], 8);
    plug(184, y + 6, "X13", [earthOf(1), phase(1, "W"), phase(1, "V"), phase(1, "U")], 8); oct(226, y + 10.5, 1, "X13 and X14");
    plug(236, y + 6, "X14", sig(1, "X14", true), 6.8); plug(290, y + 6, "X03", [DC24[1], DC24[0]], 9);
    F.joined.push(["24V", "BR 24V"], ["0V", "BR 0V"], ["PE", "BR ⏚"]);
  } else if (house === "mr") {
    topPlate(1, 88); screw(14, 7, 4); screw(76, 7, 4);
    R(0, 213, w, 20, "#7F8589", { rx: 1.4, stroke: "#4B5054", strokeWidth: 0.4 }); screw(8, 224, 2.4); screw(30, 224, 3.4); screw(60, 224, 3.4); screw(82, 224, 2.4);
    R(0, 13, w, 110, "url:house", { stroke: "#9DA3A8", strokeWidth: 0.4 }); R(0, 123, w, 91, "url:house", { stroke: "#9DA3A8", strokeWidth: 0.4 });
    R(0.4, 35.4, 30, 87.4, "url:pocket"); L(0, 35, w, 35); L(60, 35, 60, 213); R(66.5, 35.4, 10.8, 87, "url:red"); brand(72.2, 119.5, 5.4); T(76.2, 119.5, id, 3, { rot: -90, fill: "#4A0A0E" });
    jack(13.5, 46, 14, 16.4, -1); jack(13.5, 64, 14, 16.4, -1);
    T(22, 41, "L/A", 2.4); T(22, 49.5, "IN", 2.4); T(22, 53, "X04", 2.6); T(22, 59, "L/A", 2.4); T(22, 67.5, "OUT", 2.4); T(22, 71, "X05", 2.6);
    lamps.push({ x: 10, y: 81.5, rect: [6, 2], on: "run" }, { x: 10, y: 87.5, rect: [6, 2], on: "run" }); T(22, 82.5, "RUN", 2.4); T(22, 88.5, "ST", 2.4);
    bolt(9, 157, 9); T(4, 170, "WARNING", 3, { bold: true });
    ["Risk of Electric Shock", "High voltage DC-bus", "Dangerous voltages for", "30 Minutes after", "switching power off"].forEach((t, i) => T(4, 173.6 + i * 2.8, t, 2.2));
    T(4, 200, "BECKHOFF", 4.2, { bold: true }); T(4, 204, `${id}-0070`, 2.6);
    bus(13.5, 46, 64, 7.4);
    const y = fold(24);
    plug(4, y + 6, "X01", [["PE", "PE", 10, "pe", "protective earth"], ac("L3", "L3", 9), ac("L2", "L2", 8), ac("L1", "L1", 7), LINK[1], LINK[0], ["FE", "FE", undefined, "pe", "functional earth"], DC24[0], DC24[1]], 8.8);
  } else {
    /* ---- AX1000: everything on the front, supplied from the mains ------- */
    const three = house === "e3", two = axes > 1, yb = three ? 214.5 : 174;
    D(`M0 12V1.5Q0 0 1.5 0H${w - 1.5}Q${w} 0 ${w} 1.5V12Z`, "url:steel", { stroke: "#868C91", strokeWidth: 0.35 });
    const nx = three ? 28.5 : 24.7; D(`M${nx - 4} 11V8.5L${nx - 2.5} 7V4.6A2.5 2.5 0 0 1 ${nx + 2.5} 4.6V7L${nx + 4} 8.5V11Z`, "#FFFFFF", { stroke: "#868C91", strokeWidth: 0.35 });
    R(0, yb - 1, w, h - yb + 1, "url:steel", { stroke: "#868C91", strokeWidth: 0.35, rx: 0.8 }); slot(10.3, 2.2);
    [22.5, 34.5].forEach((x) => C(x, h - 5, 1.5, "#FFFFFF", { stroke: "#868C91", strokeWidth: 0.3 }));
    C(w - 5, h - 5.5, 2.4, "none", { stroke: "#4B5054", strokeWidth: 0.3 }); D(`M${w - 5} ${h - 7.5}V${h - 5.4}M${w - 6.5} ${h - 5.4}H${w - 3.5}M${w - 6} ${h - 4.6}H${w - 4}`, "none", { stroke: "#4B5054", strokeWidth: 0.35 });
    if (three) R(50, 11, 10, yb - 11, "url:steel", { stroke: "#868C91", strokeWidth: 0.35 });
    R(0, 11, 50, yb - 11, "url:house", { stroke: "#8D9398", strokeWidth: 0.35 });
    R(0, 11, 50, 17.2, "#1B1D1E"); T(21.2, 17.4, "AX1000", 5, { mid: true, fill: "#E8EAEB" });
    D("M36 14.5V13H37.5M47.5 14.5V13H46M36 17V18.5H37.5M47.5 17V18.5H46", "none", { stroke: "#9AA0A4", strokeWidth: 0.3 });
    R(42.2, 20, 6.6, 6.6, "#F4F5F5"); for (let i = 0; i < 25; i++) if ((i * 7 + (i >> 2) * 3) % 5 < 3) R(42.6 + (i % 5) * 1.18, 20.4 + Math.floor(i / 5) * 1.18, 1.1, 1.1, "#1B1D1E");
    F.words = [["Ch1", 3.2, 22, "axis"], ["PWR", 18.6, 22, "pwr"], ["Ch2", 35.6, 22, two && "axis"], ["S1", 3.2, 26.4, "safe"], ["L/A", 10.6, 26.4, "link"], ["RUN", 18.6, 26.4, "bus"], ["L/A", 28, 26.4, "link2"], ["S2", 36.4, 26.4, two && "safe"]].map(([t, x, y, st]) => ({ t, x, y, st }));
    // EtherCAT
    R(9, 28.6, 26, 17, "url:steel", { stroke: "#6B7176", strokeWidth: 0.35 });
    jack(15.4, 37.1, 12.4, 15.6, -1); jack(28.6, 37.1, 12.4, 15.6, 1);
    T(1.6, 32, "IN", 1.9); T(1.6, 35, "X04", 1.9); T(36, 32, "OUT", 1.9); T(36, 35, "X05", 1.9);
    bus(15.4, 37.1, 37.1, 6.4, 28.6);
    R(41.4, 28.6, 6, 48.6, "url:red"); brand(46, 75.6, 5);
    // motor plugs X13 / X23 and the ix Industrial sockets X11 / X21 for the feedback
    const y13 = 107.5, p13 = three ? 7.4 : 5.35;
    const ix = (cx, cy) => { R(cx - 5, cy - 2.9, 10, 5.8, "url:steel", { rx: 1.2, stroke: "#5F656A", strokeWidth: 0.35 }); R(cx - 3.4, cy - 1.5, 6.8, 3, "#1B1D1E", { rx: 0.8 }); R(cx - 2.4, cy - 0.3, 4.8, 0.6, "#8D9398"); };
    for (let n = 1; n <= axes; n++) {
      const x = n === 1 ? 10 : 29, c = x + 4.5, bh = 5 * p13 + (three ? 8 : 7);
      T(n === 1 ? 2 : 41.6, y13 - 5.4, `X${n}3`, 2); R(x, y13 - 4, 9, bh, BLK, { rx: 0.5 }); R(x + 9, y13 - 2, 2.2, 3.4, BLK); R(x + 9, y13 + bh - 10.5, 2.2, 3.4, BLK);
      ["B+", "B−", "⏚", "U", "V", "W"].forEach((lb, j) => {
        const y = y13 + j * p13, lead = "UVW⏚".includes(lb);
        if (three) { C(c, y, 3.1, "#0B0C0D", { stroke: "#3F4448", strokeWidth: 0.4 }); C(c, y, 0.9, "#C9CDD0"); } else { R(c - 2.6, y - 2.3, 5.2, 4.6, "#0B0C0D", { stroke: "#3A3E42", strokeWidth: 0.25 }); C(c, y, 0.6, "#E4E6E7"); }
        T(n === 1 ? 5.4 : 43.4, y + 0.8, lb === "⏚" ? "PE" : lb, 2, { mid: true });
        pt(lead && n === 1 ? { U: 7, V: 8, W: 9, "⏚": 10 }[lb] : undefined, c, y, p13 / 2, lead ? mot(n, lb) : `X${n}3 ${lb}`,
          `X${n}3 ${lb} — ${{ "B+": "holding brake +", "B−": "holding brake, GND", "⏚": "protective earth of the motor" }[lb] || `motor phase ${lb}`}, axis ${n}`, { role: lb === "⏚" ? "pe" : lead ? "ac" : null });
      });
      const fy = 84.4 + (n - 1) * (three ? 12.2 : 11.2);
      ix(14, fy); T(2, fy - 1, `X${n}1`, 2); if (two) { ix(33, fy); T(40, fy - 1, `X${n}2`, 2); }
      pt(n === 1 ? 6 : undefined, 14, fy, 4.6, n === 1 ? "OCT" : "OCT2", `X${n}1 — OCT feedback, axis ${n} (ix Industrial). The motor cable plugs in here and into X${n}3`, { port: "oct" });
    }
    // mains and brake resistor
    const y01 = three ? 169.8 : 142.2, p01 = three ? 7.5 : 5;
    T(2, y01 - (three ? 5.4 : 4.2), "X01", 2); R(10, y01 - (three ? 4.4 : 3.4), 13.2, 5 * p01 + (three ? 8.4 : 6.6), BLK, { rx: 0.4 });
    const rest = [["RB+", "brake resistor +"], ["RB−", "brake resistor −"]];
    (three ? [["L1", "mains phase L1"], ["L2", "mains phase L2"], ["L3", "mains phase L3"], ["PE", "protective earth"], ...rest]
      : [["L", "mains phase L"], ["N", "mains neutral N"], ["PE", "protective earth"], ...rest, ["RBint", "internal brake resistor, where the device has one"]]).forEach(([lb, tip], j) => {
      const y = y01 + j * p01;
      T(2, y + 0.8, lb, 1.9); R(11, y - p01 * 0.36, 5.6, p01 * 0.72, "#000", { stroke: "#3A3E42", strokeWidth: 0.25 }); R(17.4, y - p01 * 0.3, 3.4, p01 * 0.6, "#F1F2F2"); R(20.4, y - p01 * 0.18, 1.6, p01 * 0.36, "#F1F2F2");
      pt(j < 4 ? 2 + j : undefined, 13.8, y, p01 / 2, lb, `X01 ${lb} — ${tip}`, { role: /^[LN]/.test(lb) ? "ac" : lb === "PE" ? "pe" : null });
    });
    // digital inputs and output
    const io = two ? ["IN1", "IN2", "IN3", "IN4", "G1", "GND1", "IN5", "IN6", "IN7", "IN8", "G2", "GND2", "OUT", "Vout", "GND4", "GND5"] : ["IN1", "IN2", "G1", "GND1", "IN5", "IN6", "G2", "GND2", "OUT", "Vout", "GND4", "GND5"];
    const xio = two ? "X07" : "X06";
    T(1.6, 47.4, xio, 2); R(9, 48, 25, (io.length / 2) * 3.5 + 1, BLK, { rx: 0.4 });
    io.forEach((lb, j) => {
      const y = 50.2 + (j >> 1) * 3.5, l = j % 2 === 0, group = lb === "G1" ? (two ? "1 to 4" : "1 and 2") : two ? "5 to 8" : "5 and 6";
      T(l ? 1.6 : 34.6, y + 0.6, lb, 1.7); R(l ? 10 : 22.4, y - 1.3, 5, 2.6, "#000", { rx: 1, stroke: "#3A3E42", strokeWidth: 0.2 }); R(l ? 15.8 : 28.2, y - 1.4, 2.4, 2.8, "#F1F2F2");
      const tip = /^IN/.test(lb) ? `digital input ${lb.slice(2)}` : lb === "OUT" ? "digital output" : lb === "Vout" ? "24 V DC output, max. 0.5 A" : /^GND/.test(lb) ? "reference of the 24 V DC output" : `reference for the inputs ${group}`;
      const own = lb === "Vout" ? "p24" : /^GND/.test(lb) ? "gnd" : undefined;
      pt(undefined, l ? 12.6 : 25, y, 1.75, `${xio} ${lb}`, `${xio} ${lb} — ${tip}`, { role: /^IN/.test(lb) ? "di" : own || null, ...(own ? { own } : {}) });
    });
    bolt(34, three ? 203.4 : 163.4, 6); bolt(41.5, three ? 203.4 : 163.4, 6);
    T(46.5, yb - 14, id.slice(0, 11), 2, { end: true });
  }

  P.sort((a, b) => a.slot - b.slot);
  F.W = n2(w * k); F.H = n2((h + F.depth) * k); F.over = n2(F.over * k);
  F.pts = P.map(({ slot: _, x, y, r, ...p }) => ({ x: n2(x * k), y: n2(y * k), size: 5, ...p, face: true, hit: { c: [n2(x * k), n2(y * k)], r: n2(r * k) } }));
  CACHE.set(id, F);
  return F;
}

/* geometry for freeGeom (copies: callers may annotate the points) */
export function axLayout(d) {
  const F = axFace(d);
  return { W: F.W, H: F.H, over: F.over, pts: F.pts.map((p) => ({ ...p })) };
}
/* contacts that are joined inside the drive, as pairs of labels */
export const axJoined = (d) => axFace(d).joined;

const SPECIAL = {
  AX8600: ["Supply module 50 A, DC input", "supply module for a DC link of 24…680 V DC, up to 50 A DC"],
  AX8620: ["Supply module 20 A", "supply module, 20 A DC. Feeds the DC link, 24 V and EtherCAT of the modules beside it"],
  AX8640: ["Supply module 40 A", "supply module, 40 A DC. Feeds the DC link, 24 V and EtherCAT of the modules beside it"],
  AX8810: ["Capacitor module 1755 µF", "capacitor module, stores braking energy in the DC link"],
  AX8820: ["Regenerative unit 7 kW", "universal regenerative unit, also for the AX5000: returns braking energy to the mains"],
  AX8831: ["Coupling module, 1 output", "coupling module for AMP8000 distributed servo drives: one output, 20 A DC and 12 A at 24 V DC"],
  AX8832: ["Coupling module, 2 outputs", "coupling module for AMP8000 distributed servo drives: two outputs, each 20 A DC and 12 A at 24 V DC"],
};
const num = (v) => String(v);
export const axCatalog = () => Object.entries(AX_DRIVES).map(([id, [house, axes, rated, peak, volt]]) => {
  const F = axFace({ id }), n = axes > 1 ? `${axes} × ` : "", ser = axSeries(id);
  const what = house === "mc" ? "combined supply and axis module" : ser === "AX8" ? "axis module" : "servo drive";
  const feedback = ser === "AX1" ? "OCT feedback, STO/SS1 over FSoE, makes its own 24 V"
    : ser === "AX5" ? `feedback: ${house[0] === "c" && house !== "cs" && house !== "cl" ? "OCT, " : ""}resolver, EnDat 2.1, HIPERFACE, BiSS B, SinCos` : "OCT feedback";
  return {
    id, name: SPECIAL[id]?.[0] || `${house === "mc" ? "Supply + axis module" : ser === "AX8" ? "Axis module" : "Servo drive"} ${n}${num(rated)} A`,
    fn: "drv", free: true, kind: "drive", fw: F.W, fh: F.H, motion: true, io: null, ch: axes, w: 0, ebus: 0,
    axMm: SIZE[id] || AX_HOUSE[house].size, axV: volt, axA: rated, axPeak: peak, ...(id === "AX8810" ? { passive: true } : {}),
    desc: `${ser}000 ${SPECIAL[id]?.[1] || `${what}, ${axes} ax${axes === 1 ? "is" : "es"}, ${n}${num(rated)} A${peak ? ` (peak ${num(peak)} A)` : ""}${volt ? `, ${volt}` : ", supplied over the AX bridge"}; ${feedback}`}`,
  };
});
