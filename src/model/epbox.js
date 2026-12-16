/* Beckhoff EtherCAT Box: to-scale faces and connection points.
 * What each part is (size, sockets, pin tables) is in ./epbox-parts.js.
 *
 * The faces are drawn from (beckhoff.com, read 2026-12-13 … 2026-12-16):
 *  - the dimension drawings for EPxxxx-0001, EPxxxx-x021, EPxxxx-0002,
 *    EP31x2-0002, EP5xx1-0002, EP6224-2022, EP7402-0057, EQxxxx-0022 and
 *    EPP1004-0061 (multimedia.beckhoff.com, "…__web_dimensions")
 *  - each part's product picture, scaled to its published size, for every
 *    front that has no such drawing
 *  - Infosys "EP7402": the M8 socket drawing that gives the 4-pin face (4 top
 *    left, 2 top right, 3 bottom left, 1 bottom right)
 * Round sockets are drawn with their key at the top; on the real housings some
 * sit turned.
 *
 * Everything is in mm with the origin at the housing's top-left corner; the
 * face scales it by EP_PX_PER_MM. Connection points come out in px. */
import { EP_PX_PER_MM, EP_SPEC, PIN } from "./epbox-parts.js";
export { EP_PX_PER_MM, EP_SPEC };

export const isEpSpec = (d) => !!d && !!EP_SPEC[d.id];
export const epSize = (id) => {
  const s = EP_SPEC[id];
  return s ? { fw: Math.round((s.w + 2 * (s.lead || 0)) * EP_PX_PER_MM), fh: Math.round(s.h * EP_PX_PER_MM) } : null;
};

/* ---- pin faces (mm offsets from a socket's centre, front view) -------- */
const at = (r, deg) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
const TL = 225, TR = 315, BL = 135, BR = 45;
const M8F = { 4: TL, 2: TR, 3: BL, 1: BR }; // socket (Infosys EP7402)
const M8M = { 4: TR, 2: TL, 3: BR, 1: BL }; // plug: the mirror image
const M12F = { 2: TL, 3: TR, 1: BL, 4: BR }; // socket (EP2008-0002 legend), 5 in the centre
const pinXY = (map, n, d) => (n === 5 && map === M12F ? [0, 0] : at(d, map[n]));

function M8(x, y, o = {}) {
  const ro = o.ro ?? 4.6, d = o.d ?? 1.2, map = o.male ? M8M : M8F, pr = o.male ? 0.42 : 0.36;
  // 3-pin sockets sit turned on the housing: two pins high and one low
  // corner, mirrored between neighbours, as on the product pictures
  const angs = o.three === "a" ? [TL, TR, BR] : o.three === "b" ? [TL, TR, BL] : null;
  const pins = angs ? angs.map((a) => [...at(d, a), pr]) : [1, 2, 3, 4].map((n) => [...at(d, map[n]), pr]);
  return { x, y, ro, rr: o.rr ?? ro * 0.8, rg: 0, ri: o.ri ?? ro * 0.56, ins: o.ins || "black", male: !!o.male, key: false, hex: 0, pins, title: o.title || "", map, pinD: d };
}
function M12(x, y, o = {}) {
  const ro = o.ro ?? 7.9, ri = o.ri ?? 3.5, rr = o.rr ?? ro * 0.82, d = o.d ?? Math.min(1.75, ri * 0.52);
  let pins;
  if (o.ring) { // n contacts in a ring and one in the centre
    const rp = ri * 0.62;
    pins = [...Array.from({ length: o.ring }, (_, i) => [...at(rp, -90 + (360 * (i + 0.5)) / o.ring), 0.32]), [0, 0, 0.32]];
  } else if (o.dCoded) { // EtherCAT, Ethernet: 4 top, 1 right, 2 bottom, 3 left
    pins = [-90, 0, 90, 180].map((a) => [...at(d, a), 0.42]);
  } else pins = [...[1, 2, 3, 4].map((n) => [...at(d, M12F[n]), 0.4]), [0, 0, 0.4]];
  return { x, y, ro, rr, rg: o.rg ?? (rr + ri) / 2 + 0.2, ri, ins: o.ins || "black", male: !!o.male, key: true, hex: o.hex || 0, pins, title: o.title || "", map: M12F, pinD: d };
}
// 7/8": five contacts below a key
const P78 = [[-2.6, -2.2], [2.6, -2.2], [-3.2, 1.4], [3.2, 1.4], [0, 3.4]];
const B78 = (x, y, male, title, { ro = 12, ins = "black" } = {}) => {
  const f = ro / 10;
  return { x, y, ro, rr: 8.8 * f, rg: 0, ri: 7.4 * f, ins, male, key: true, hex: 0, pins: P78.map(([a, b]) => [a * f, b * f, (male ? 0.6 : 0.75) * f]), title };
};
const led = (x, y, src, col = "g", r = 1) => ({ x, y, r, src, col });
const txt = (x, y, s, t, a = "middle", w = 600, dark = false) => ({ x, y, s, t, a, w, dark });
const fld = (x, y, w, h, c) => (c ? { x, y, w, h, c } : { x, y, w, h });

/* ---- drawn parts that are not sockets: plain SVG shapes ----------------
 * `fill` and `stroke` may name a colour of the housing's palette (txt, body,
 * plate, pocket, line …). */
const rect = (x, y, width, height, fill, o) => ({ el: "rect", x, y, width, height, fill, ...o });
const disc = (cx, cy, r, fill, o) => ({ el: "circle", cx, cy, r, fill, ...o });
const path = (d, o) => ({ el: "path", d, fill: "none", ...o });
const ink = (d, strokeWidth = 0.25, o) => path(d, { stroke: "txt", strokeWidth, strokeLinecap: "round", strokeLinejoin: "round", ...o });
const METAL = { stroke: "#5F666D", strokeWidth: 0.25 };
const hexagon = (x, y, r) => `M${Array.from({ length: 6 }, (_, i) => at(r, 60 * i - 90)).map(([a, b]) => `${(x + a).toFixed(2)} ${(y + b).toFixed(2)}`).join(" L")} Z`;
// a screw head with its slot
const screw = (x, y, r, turn = 0) => {
  const [a, b] = at(r * 0.75, turn);
  return [disc(x, y, r, "#AEB4BA", METAL), path(`M${(x - a).toFixed(2)} ${(y - b).toFixed(2)} L${(x + a).toFixed(2)} ${(y + b).toFixed(2)}`, { stroke: "#3A4046", strokeWidth: r * 0.3 })];
};
// a rotary switch with its digits around it
function rotary(F, x, y, r, digits, size, turn = -90) {
  F.shapes.push(...screw(x, y, r, turn));
  const R = r + size * 0.95, n = digits.length;
  [...digits].forEach((c, i) => { const [a, b] = at(R, -90 + (360 * i) / n); F.texts.push(txt(x + a, y + b + size * 0.36, size, c)); });
}
// three axes of an accelerometer
const axes = (x, y, s) => [
  ink(`M${x} ${y} L${x} ${y - 6 * s} M${x - 0.9 * s} ${y - 4.7 * s} L${x} ${y - 6 * s} L${x + 0.9 * s} ${y - 4.7 * s} M${x} ${y} L${x + 6 * s} ${y} M${x + 4.7 * s} ${y - 0.9 * s} L${x + 6 * s} ${y} L${x + 4.7 * s} ${y + 0.9 * s} M${x} ${y} L${x - 3.2 * s} ${y + 3.2 * s} M${x - 3 * s} ${y + 1.5 * s} L${x - 3.2 * s} ${y + 3.2 * s} L${x - 1.5 * s} ${y + 3 * s}`, 0.4 * s)];

/* ---- EtherCAT and fieldbus sockets ------------------------------------- */
const NETS = {
  m8: { port: "m8net", ins: "green", what: "EtherCAT", pin: PIN.ecat },
  d: { port: "m12net", ins: "green", what: "EtherCAT", pin: PIN.ecatD },
  p: { port: "m8p", ins: "red", what: "EtherCAT P", pin: PIN.ecatP },
  eth: { port: "m12net", ins: "black", what: "Ethernet", pin: "M12 socket, D-coded" },
};
// the two sockets at the top: [kind, label] of IN and OUT
const BUSES = {
  m8: [["m8", "X40"], ["m8", "X41"]], d: [["d", "X40"], ["d", "X41"]], p: [["p", "X50"], ["p", "X51"]],
  "m8>p": [["m8", "X40"], ["p", "X50"]], "p>m8": [["p", "X50"], ["m8", "X41"]],
};
function netSocket(F, kind, label, way, x, y, r, pin) {
  const N = NETS[kind];
  F.bus.push(N.port === "m12net" ? M12(x, y, { ro: r, rr: r * 0.86, rg: 0, ri: r * 0.72, d: r * 0.36, dCoded: true, ins: N.ins }) : M8(x, y, { ro: r, ins: N.ins }));
  F.busPts.push([x, y, label, N.port, `${label} — ${N.what} ${way}${kind === "p" && way === "IN" ? " (EtherCAT with 24 V US / UP)" : ""}, ${pin || N.pin}`, r]);
}
function busPair(F, s, xs, y, r) {
  BUSES[s.bus].forEach(([kind, label], i) => netSocket(F, kind, label, i ? "OUT" : "IN", xs[i], y, r));
}
const busLabels = (s) => BUSES[s.bus].map(([, l]) => l);

/* the supply: a plug for the feed, a socket for the next box */
const feedTitle = (s, out) => { const v = /v|r/.test(s.pwr) ? "" : "24 V "; return out ? `X61 OUT — ${v}supply onward, ${s.pwrPin} (socket)` : `X60 IN — ${v}supply, ${s.pwrPin} (plug)`; };
function feedM8(F, s, xs, y, ro, o = {}) {
  const safe = s.tone === "yellow"; // yellow inserts; the plug of the newer boxes is black
  F.pwr.push(M8(xs[0], y, { ro, male: true, ins: safe && s.safe === 1 ? "yellow" : "black", ...o, title: feedTitle(s, false) }),
    M8(xs[1], y, { ro, ins: safe ? "yellow" : "black", ...o, title: feedTitle(s, true) }));
}
function feedBig(F, s, xs, y, o = {}) {
  if (s.pwr[0] === "L") { // M12 L-coded on a bright metal flange
    xs.forEach((x, i) => {
      F.shapes.push(disc(x, y, 11.7, "#E6E9EC", METAL));
      F.pwr.push({ ...M12(x, y, { ro: 6.7, rr: 5.9, rg: 0, ri: 4.9, d: 2.5, male: !i, ins: "grey", title: feedTitle(s, i) }), pinRing: "#C07A3C" });
    });
  } else {
    const ins = /v|r/.test(s.pwr) ? ["red", "red"] : ["black", "dark"];
    xs.forEach((x, i) => F.pwr.push(B78(x, y, !i, feedTitle(s, i), { ins: ins[i], ...o })));
  }
}

/* ---- multi-contact connectors: D-sub, M16, spring-force plugs ----------- */
// contact rows of a D-sub standing upright: contact 1 top left, the second
// row half a pitch lower
function dsub(F, n, x, y, o) {
  const first = Math.ceil(n / 2), rest = n - first, P = 2.77, g = 2.9, h = (first - 1) * P, w = 9.7, H = h + 7.1, x0 = x - w / 2, y0 = y - H / 2;
  const shell = (i, sk) => `M${x0 + i + 1.6} ${y0 + i} L${x0 + w - i - 1.8} ${y0 + i + sk} Q${x0 + w - i} ${y0 + i + sk + 0.3} ${x0 + w - i} ${y0 + i + sk + 2} L${x0 + w - i} ${y0 + H - i - sk - 2} Q${x0 + w - i} ${y0 + H - i - sk - 0.3} ${x0 + w - i - 1.8} ${y0 + H - i - sk} L${x0 + i + 1.6} ${y0 + H - i} Q${x0 + i} ${y0 + H - i} ${x0 + i} ${y0 + H - i - 1.6} L${x0 + i} ${y0 + i + 1.6} Q${x0 + i} ${y0 + i} ${x0 + i + 1.6} ${y0 + i} Z`;
  for (const sy of [y0 - 3.4, y0 + H + 3.4]) F.shapes.push(path(hexagon(x, sy, 2.9), { fill: "#B4BAC0", ...METAL }), disc(x, sy, 1.5, "#33383D", METAL));
  F.shapes.push(path(shell(-0.6, 1.1), { fill: "#8E959C", ...METAL }), path(shell(0, 1.1), { fill: "#D3D8DC", ...METAL }), path(shell(1.1, 0.9), { fill: "#4A5056", stroke: "#23272B", strokeWidth: 0.25 }));
  const at = {};
  for (let c = 1; c <= n; c++) {
    const l = c <= first, cy = y - h / 2 + (l ? c - 1 : c - first - 0.5) * P, cx = x + (l ? -g / 2 : g / 2);
    at[c] = [cx, cy];
    F.shapes.push(disc(cx, cy, 0.55, "#0B0C0D", { stroke: "#9AA1A8", strokeWidth: 0.14 }));
  }
  F.multi.push({ ...o, at, r: 1.35, box: [x0, y0, w, H] });
  return { at, rest };
}
// the 10-row spring-force plug ZS2001: 24 V, eight signals, 0 V; the second and
// third column only hand on 24 V and 0 V
function plug10(F, y, o) {
  const x0 = 6.2, w = 20.5, rowY = (r) => y + 2.4 + r * 3.39;
  F.shapes.push(rect(13, y - 3.4, 4.6, 42.2, "#B9BEC3", METAL), ...screw(15.2, y - 1.7, 1.35, 90), ...screw(15.2, y + 37.1, 1.35, 90), rect(x0, y, w, 35.4, "#D6DADD", { stroke: "#7D848B", strokeWidth: 0.25, rx: 0.3 }));
  const at = {};
  for (let r = 0; r < 10; r++) {
    const cy = rowY(r);
    F.shapes.push(rect(x0 - 0.1, cy - 1, 1.5, 2, "#2B3035"));
    [10.1, 16, 22].forEach((x, c) => F.shapes.push(
      rect(x - 1, cy - 1, 2, 2, c === 1 || (!c && !r) ? "#D22F27" : c === 2 || r === 9 ? "#3F93D1" : "#8E959C", { stroke: "#4A5056", strokeWidth: 0.12 }),
      rect(x + 1.9, cy - 1.05, 2.1, 2.1, "#23282C")));
    if (r && r < 9) at[r - 1] = [13.05, cy];
  }
  F.multi.push({ ...o, at, r: 1.6, box: [x0, y, w, 35.4] });
}
function m16(F, x, y, o) {
  F.shapes.push(path(hexagon(x, y, 12.2), { fill: "#C9CED2", ...METAL }), disc(x, y, 10.2, "#DADEE2", METAL), disc(x, y, 7.6, "#A9B0B6", METAL), disc(x, y, 7, "#1B1E21"),
    path(`M${x + 2.8} ${y + 4.6} L${x + 5} ${y + 2.6} L${x + 6.3} ${y + 4.2} L${x + 4.2} ${y + 6.2} Z`, { fill: "#A9B0B6" }));
  // 19 contacts, A–U without I and Q: twelve outside, six inside, one centre
  const names = [..."ABCDEFGHJKLMNOPRSTU"], at19 = names.map((_, i) => (i < 12 ? [5.1, -60 + 30 * i] : i < 18 ? [2.7, -60 + 60 * (i - 12)] : [0, 0]));
  const pts = {};
  names.forEach((c, i) => {
    const [a, b] = at(...at19[i]);
    pts[c] = [x + a, y + b];
    F.shapes.push(disc(x + a, y + b, 0.62, "#050606", { stroke: "#A3AAB1", strokeWidth: 0.16 }));
  });
  F.multi.push({ ...o, at: pts, r: 1.2, box: [x - 7, y - 7, 14, 14] });
}

/* ---- 30 mm housings ----------------------------------------------------- */
const two0 = (n) => String(n).padStart(2, "0");
// the numbers printed at a socket: its channels from 0, or the socket itself
const chNums = (so) => (so.sig || []).filter(([r]) => r !== "iol").map(([, , c]) => c - 1);

// the small print at the two LEDs of an M12 socket: [left, middle, right]
function ledPrint(s, so, i) {
  if (s.leg) return s.leg.split("|")[i].split(" ");
  const sg = so.sig || [], [role] = sg[0] || [], first = 2 * i + (s.bus === "p" && role !== "iol" ? 1 : 0);
  if (sg.length === 2 && sg.every(([r]) => r === "ai")) return [2 * i + 1, "", 2 * i + 2];
  if (/^a/.test(role)) return sg.length === 2 ? ["", i + 1, ""] : ["R", i + 1, "E"];
  return role && (sg.length === 2 || role === "iol") ? [first, "", first + 1] : [];
}

function h30(F, s, id) {
  const zinc = s.tone === "zinc", safe = s.tone === "yellow", P = s.bus === "p";
  F.outline = "M0 3.2 Q0 2.2 1 2.2 L6.5 2.2 C8 2.2 8 0 9.5 0 L27.5 0 Q30 0 30 2.5 L30 123.3 Q30 124.3 29 124.3 L24.5 124.3 C23 124.3 23 126.5 21.5 126.5 L2.5 126.5 Q0 126.5 0 124 Z";
  if (zinc) {
    F.plates.push("M0.4 3.2 Q0.4 2.6 1 2.6 L6.5 2.6 C8 2.6 8 0.4 9.5 0.4 L27.5 0.4 Q29.6 0.4 29.6 2.5 L29.6 18.9 L0.4 18.9 Z",
      "M0.4 107.4 L29.6 107.4 L29.6 123.3 Q29.6 123.9 29 123.9 L24.5 123.9 C23 123.9 23 126.1 21.5 126.1 L2.5 126.1 Q0.4 126.1 0.4 124 Z");
    F.pockets.push("M20.4 0.4 C22.4 1 21.8 4.4 24.4 4.4 L29.6 4.4 L29.6 2.5 Q29.6 0.4 27.5 0.4 Z", "M0.4 120 L5.6 120 C8 120 7.2 125.4 10 126.1 L2.5 126.1 Q0.4 126.1 0.4 124 Z");
  } else {
    F.plates.push("M0.5 3.2 Q0.5 2.7 1 2.7 L6.5 2.7 C8 2.7 8 0.5 9.5 0.5 L27.5 0.5 Q29.5 0.5 29.5 2.5 L29.5 16.8 L25.8 16.8 C24.2 16.8 24.2 18.8 22.6 18.8 L7.4 18.8 C5.8 18.8 5.8 16.8 4.2 16.8 L0.5 16.8 Z",
      "M0.5 109.6 L4.2 109.6 C5.8 109.6 5.8 107.6 7.4 107.6 L22.6 107.6 C24.2 107.6 24.2 109.6 25.8 109.6 L29.5 109.6 L29.5 123.3 Q29.5 123.8 29 123.8 L24.5 123.8 C23 123.8 23 126 21.5 126 L2.5 126 Q0.5 126 0.5 124 Z");
    // the safety boxes have black corner pieces round the mounting holes
    if (safe) F.shapes.push(path("M21.6 0 C23.4 0.6 22.8 6 25.4 6 L30 6 L30 2.5 Q30 0 27.5 0 Z M0 120.6 L4.8 120.6 C7.2 120.6 6.6 125.9 9 126.5 L2.5 126.5 Q0 126.5 0 124 Z", { fill: "#1B1D1F" }));
  }
  F.holes.push({ x: 26.5, y: 3.5, r: 1.75, b: safe ? 0 : 2.5 }, { x: 3.5, y: 123, r: 1.75, b: safe ? 0 : 2.5 });
  const zig = s.lay === "m8x8" || s.lay === "air";
  const ey = zig ? 11 : 10.5, ex = zig ? [8.5, 21.5] : [8.3, 21.4], er = zig ? 4.8 : 4.4, [inn, out] = busLabels(s);
  busPair(F, s, ex, ey, er);
  F.leds.push(led(13, 6.3, "live"), led(17.5, 6.3, "live"), led(15.25, 15.4, "live"));
  F.texts.push(txt(15.25, 3.7, 1.5, "L/A"), txt(ex[0], 5.1, 1.8, "IN", "middle", 700), txt(ex[1], 5.1, 1.8, "OUT", "middle", 700),
    txt(15.25, 12.6, 1.3, "Run"), txt(1.4, 17.7, 1.2, inn, "start"), txt(28.6, 17.7, 1.2, out, "end"));
  const usY = s.lay === "plugs" ? null : 104;
  if (s.lay === "plugs") { if (s.ids) F.fields.push(fld(0.8, 102.3, 10.2, 4.4)); } else if (s.lay !== "air") F.fields.push(fld(2, zig ? 99.6 : 100, 10.2, 4.9));
  if (usY) {
    F.leds.push(led(20, usY, "live", "g", 0.9), led(24.4, usY, "live", "g", 0.9));
    F.texts.push(...(s.lay === "air" ? [txt(18.4, usY + 0.5, 1.2, "Us", "end"), txt(26, usY + 0.5, 1.2, "Up", "start")] : [txt(20, usY - 2.1, 1.2, "Us"), txt(24.4, usY - 2.1, 1.2, "Up")]));
  } else {
    F.leds.push(led(4.3, 89.7, "live", "g", 0.9), led(4.3, 94.7, "live", "g", 0.9));
    F.texts.push(txt(3, 88.2, 1.2, "Us"), txt(3, 93.2, 1.2, "Up"));
  }
  if (s.pwr) {
    F.texts.push(txt(15, 108.9, 1.2, "24 V"), txt(0.9, 110.9, 1.1, "X60", "start"), txt(29.1, 110.9, 1.1, "X61", "end"));
    feedM8(F, s, [8.3, 21.5], 114.5, 4.6);
  } else F.texts.push(txt(15, 116.2, 2.5, "EtherCAT P", "middle", 700));
  if (safe) F.shapes.push(...screw(14.4, 121, 3.1, 0)); // functional earth
  else F.texts.push(txt(15, 121.4, 1.5, id), txt(15, 124, 1.8, "BECKHOFF", "middle", 800));

  const lay = H30[s.lay];
  if (lay) lay(F, s, id);
}

const H30 = {
  m8x8(F, s) {
    const socks = s.socks || Array.from({ length: 8 }, (_, n) => ({ pin: s.pin, sig: [[s.role, null, n + 1]] }));
    // EtherCAT P boxes and 4-pin sockets are numbered X01…, the others by channel
    const four = socks[0].sig.length > 1, named = four || s.bus === "p";
    socks.forEach((so, n) => {
      const y = 25.9 + n * 9.8, even = n % 2 === 0, sx = even ? 8.5 : 22, lx = even ? 16.4 : 14.6;
      F.socks.push({ ...M8(sx, y, { ro: 4.6, three: four ? null : even ? "a" : "b", title: so.pin }), name: named ? `X0${n + 1}` : "", sig: so.sig, ledAt: [[lx, y]] });
      F.fields.push(even ? fld(18.6, y - 2.5, 10.4, 5.1) : fld(2, y - 2.5, 10, 5.1));
      F.texts.push(named ? txt(lx + (even ? -0.6 : 0.6), y - 2, 1.25, `X0${n + 1}`) : txt(lx, y - 1.9, 1.6, String(n)));
    });
  },
  m12x4(F, s, id) {
    const safe = s.tone === "yellow", ys = safe ? [28.1, 49.1, 70.2, 90.9] : [29.3, 49.7, 70.1, 90.5];
    const named = s.names || s.bus === "p", ins = safe ? "yellow" : "black";
    s.socks.forEach((so, i) => {
      const y = ys[i], lx = safe ? [3.6, 8.9] : [5.5, 10], name = `X0${i + 1}`;
      F.socks.push({ ...M12(safe ? 21.5 : 20.7, y, { ro: safe ? 6.9 : 7.9, rr: 6.5, rg: 5.2, ri: safe ? 4.4 : 3.5, ins, title: so.pin, ...(so.male ? { male: true, rg: 0, ri: 4.5 } : {}) }), name: named ? name : "", sig: so.sig || [], ledAt: lx.map((x) => [x, y]) });
      F.fields.push(fld(2, y - 7, 10.3, 4.3), fld(2, y + 2.5, 10.3, 4.4));
      if (safe) return;
      // channel numbers: an explicit pair, else from the signals
      const nums = so.nums || (so.off ? ["n.c."] : !s.print && !s.axes && (so.sig || []).length === 2 && so.sig[0][0] === so.sig[1][0] && /^d/.test(so.sig[0][0]) ? chNums(so) : [i + 1]);
      ledPrint(s, so, i).forEach((t, k) => t !== "_" && t !== "" && F.texts.push(txt([3.2, 7.75, 12.3][k], y + (k === 1 ? -1.1 : 1.9), 1.1, String(t))));
      if (named) F.texts.push(txt(14.4, y + 9.4, 1.5, name));
      else if (nums.length === 2) nums.forEach((n, k) => F.texts.push(txt([14.6, 26.8][k], y + 9.6, 1.7, /1518/.test(id) && n % 4 === 0 ? `${n}*` : String(n))));
      else F.texts.push(txt(so.off ? 15.4 : 14.6, y + 9.6, 1.7, String(nums[0])));
      const note = so.note || (s.print || "").split("|")[i];
      if (note) F.texts.push(txt(28.8, y + 9.5, 1.25, note, "end"));
    });
    if (safe) {
      if (id === "EP1908-0002") [[0, 1, 38], [2, 3, 42.6], [4, 5, 78.8], [6, 7, 84.6]].forEach(([a, b, y]) => F.texts.push(txt(15.4, y, 2.3, String(a)), txt(27.4, y, 2.3, String(b))));
      else {
        [["In 1/2", 37.2], ["In 3/4", 41], ["In 5/6", 79.2], ["In 7/8", 82.8]].forEach(([t, y]) => F.texts.push(txt(28.6, y, 1.5, t, "end")));
        [[3.6, 38.6, 1], [8.9, 38.6, 2], [3.6, 80.2, 3], [8.9, 80.2, 4]].forEach(([x, y, n]) => { F.leds.push(led(x, y, null, "g", 0.85)); F.texts.push(txt(x + 2.6, y + 0.5, 1, `Dia${n}`)); });
      }
      F.texts.push(txt(6.8, 60.2, 1.5, id === "EP1908-0002" ? id : "BECKHOFF", "middle", id === "EP1908-0002" ? 600 : 800), txt(21.4, 60.2, 1.8, id === "EP1908-0002" ? "BECKHOFF" : id, "middle", id === "EP1908-0002" ? 800 : 600));
    }
  },
  enc(F, s) {
    F.socks.push({ ...M12(15, 30.5, { ro: 7, rr: 6.5, rg: 6, ri: 3.8, ring: 7, hex: 9.6, title: `X1 encoder — ${s.x1}` }), sig: [], ledAt: [] });
    (s.leds ? s.leds.split(" ") : ["A", "B", "C", "L", "G", "E"]).forEach((t, i) => {
      const y = [41, 46, 51, 56, 61, 67.5][i];
      F.leds.push(led(24.5, y, null)); F.texts.push(txt(26.4, y + 0.6, 1.7, t, "start"));
    });
    F.texts.push(txt(15, 46.4, 2.4, "X1", "middle", 700));
  },
  dsub25(F, s, id) {
    const so = s.socks[0];
    dsub(F, 25, 14.9, 60.4, { title: so.pin, sig: so.sig, name: "X1" });
    const g = /2817/.test(id) ? ["1–12", "13–24"] : ["1–8", "9–16"];
    F.texts.push(txt(24.6, 58, 2.2, "X1", "middle", 700), txt(21.9, 93.4, 1.9, "STATUS"), txt(19.4, 96.1, 1.2, g[0]), txt(24.5, 96.1, 1.2, g[1]));
    F.leds.push(led(19.6, 98.1, "live"), led(24.3, 98.1, "live"));
  },
  dsub15(F, s) {
    dsub(F, 15, 11.6, 52.8, { title: `X1 encoder — ${s.x1}`, sig: [], name: "X1" });
    F.texts.push(txt(15.2, 31, 2.6, "X1", "middle", 700), txt(3.4, 42.3, 1.6, "1"));
    ["A", "B", "C", "L", "G", "E"].forEach((t, i) => {
      const y = [40.4, 45.4, 50.5, 55.2, 60.4, 67.3][i];
      F.leds.push(led(23.5, y, null, "g", 1.2)); F.texts.push(txt(26.1, y + 0.7, 1.9, t, "start"));
    });
  },
  dsub9(F, s) {
    s.socks.forEach((so, i) => {
      const y = [43.4, 81.3][i];
      dsub(F, 9, 9.8, y, { title: so.pin, sig: so.sig, name: `X${i + 1}` });
      F.texts.push(txt(19.8, y - 4, 2.6, `X${i + 1}`, "middle", 700), txt(23.2, y + 4.4, 1.7, "STATUS"), txt(19.6, y + 10.7, 1.5, i ? "9–16" : "1–8"));
      F.leds.push(led(23.4, y + 7.5, "live"), led(23.4, y + 12.7, "live"));
    });
  },
  m16(F, s) {
    [..."ABCDEFGHJKLMNOPRSTU"].forEach((c, i) => {
      const n = "ABCDEFGHJKLNOPRS".indexOf(c), t = n >= 0 ? `Output ${n + 1}` : c === "T" ? "NC" : "GND P";
      F.texts.push(txt(11.4, 22.8 + i * 2.28, 1.45, `${c} – ${t}`, "start"));
    });
    m16(F, 15.2, 77.4, { title: s.socks[0].pin, sig: s.socks[0].sig, name: "X1", word: "contact" });
    F.texts.push(txt(25, 91, 2, "X1", "middle", 700), txt(21.9, 94.2, 1.8, "STATUS"), txt(19.4, 96.6, 1.2, "A–H"), txt(24.5, 96.6, 1.2, "J–S"));
    F.leds.push(led(19.6, 98.6, "live"), led(24.3, 98.6, "live"));
  },
  plugs(F, s) {
    const what = { di: "INPUT", do: "OUTPUT", dio: "DIO" };
    const kinds = s.count.dio ? ["dio", "dio"] : s.socks.map((so) => so.sig[0][0]);
    [24.1, 66.1].forEach((y, i) => {
      const so = s.socks[i];
      plug10(F, y, { title: so.pin, sig: so.sig, name: `X0${i + 1}`, word: "contact" });
      if (s.ids) {
        [...what[kinds[i]]].forEach((c, k) => F.texts.push(txt(3.2, y + 4.2 + k * 3.1, 2.1, c, "middle", 700)));
        F.texts.push(i ? txt(3.2, y + 1.4, 1.5, "X02") : txt(3.2, y + 34.8, 1.5, "X01"));
      }
    });
    F.lines.push("M1 62.8 L10.6 62.8", "M19.8 62.8 L29 62.8");
  },
  m8x2(F, s) {
    ["2 Port", "Acceleration", "Sensor"].forEach((t, i) => F.texts.push(txt(15, 23.6 + 3.7 * i, 2.2, t)));
    s.socks.forEach((so, i) => {
      const y = [45.5, 76.4][i];
      F.socks.push({ ...M8(15.3, y, { title: so.pin }), name: `X0${i + 1}`, sig: so.sig, ledAt: [[23.8, y]] });
      F.texts.push(txt(6.6, y + 0.8, 2, `X0${i + 1}`), txt(23.8, y - 5.6, 1.7, "RUN"), txt(23.8, y + 7.4, 1.7, "ERR"));
    });
  },
  m12x1(F) {
    const so = M12(15.3, 47.7, { ro: 6.6, rr: 5.9, rg: 5.4, ri: 4.4, d: 2.1, dCoded: true, hex: 8.6 });
    F.bus.push(so);
    F.busPts.push([15.3, 47.7, "X01", "m12net", "X01 — Ethernet switch port, 10 / 100 Mbit/s, M12 socket, D-coded", 6.6]);
    F.texts.push(txt(25.1, 43, 1.9, "X01"));
  },
  air(F, s) {
    // two digital channels on each M8 socket, four measuring ports X1–X4 and
    // the reference port X5 for 6 mm hose
    s.socks.forEach((so, n) => {
      const y = [25.3, 35.1, 45.3, 55.1][n], even = n % 2 === 0, lx = even ? 16.2 : 13.2;
      F.socks.push({ ...M8(even ? 7.9 : 21.9, y, { ro: 4.8, title: so.pin }), name: `X0${n + 1}`, sig: so.sig, ledAt: [[lx, y]] });
      F.fields.push(even ? fld(18.5, y - 2.6, 10.3, 5.2) : fld(0.8, y - 2.6, 10, 5.2));
      F.texts.push(txt(lx - 0.6, y - 2.6, 1.9, String(n)));
    });
    F.fields.push(fld(18.5, 62.3, 10.3, 5.2));
    [[7.9, 72.3, 1], [21.9, 79.4, 2], [7.9, 85.1, 3], [21.9, 92.1, 4], [7.9, 98.1, 5]].forEach(([x, y, n]) => F.shapes.push(
      disc(x, y, 6.6, "#1B1E20", { stroke: "#0A0B0C", strokeWidth: 0.3 }), disc(x, y, 5.2, "#C9B45A", { stroke: "#7E6C22", strokeWidth: 0.2 }), disc(x, y, 4.4, "#26292C"),
      disc(x, y, 3, "#060707", { title: n === 5 ? "X5 — reference pressure port, 6 mm hose" : `X${n} — pressure input ${n}, 6 mm hose` })));
    F.texts.push(txt(7.9, 64, 1.5, "X1 - X3 - X5"), txt(21.6, 101, 1.4, "X2 - X4"));
  },
  axes(F) {
    F.shapes.push(ink("M10 64.5 L15 61.5 L20.4 64 L15.4 67.2 Z M10 64.5 L10 66 L15.4 68.8 L20.4 65.5 L20.4 64 M15.4 67.2 L15.4 68.8 M15.2 64.3 L16.3 57.2 M15.6 58.4 L16.3 57.2 L17.1 58.6 M15.2 64.3 L10.4 62.2 M11.8 61.9 L10.4 62.2 L11.2 63.4 M15.2 64.3 L8.6 67.6 M10.1 67.7 L8.6 67.6 L9.4 66.2", 0.28));
    F.texts.push(txt(17.9, 58.4, 1.6, "Z"), txt(8.9, 62.2, 1.6, "X"), txt(7.4, 69, 1.6, "Y"), txt(14.4, 59.6, 1.2, "1"));
  },
  ids(F) {
    F.texts.push(txt(15.3, 24, 2.2, "ID - CODE"));
    [["X 1", 31.5], ["X 10", 52.6], ["X 100", 72.3]].forEach(([t, y]) => {
      F.shapes.push(disc(15.3, y, 4.7, "#DADEE2", METAL));
      F.shapes.push(...screw(15.3, y, 1.7, -90));
      [..."0123456789"].forEach((c, i) => { const [a, b] = at(3.4, -90 + 36 * i); F.texts.push(txt(15.3 + a, y + b + 0.5, 1.35, c, "middle", 600, true)); });
      F.texts.push(txt(22.4, y + 7.2, 2, t));
    });
  },
  junction(F, s) {
    (s.title || "").split("|").filter(Boolean).forEach((t, i) => F.texts.push(txt(15, 23.6 + 4.2 * i, 2.5, t, "middle", i === 1 ? 700 : 600)));
    s.out.forEach((l, i) => {
      const y = [45.5, 76.6][i];
      netSocket(F, s.net, l, "OUT", 15.2, y, 4.6);
      F.leds.push(led(23.8, y, "live", "g", 1.2));
      F.texts.push(txt(23.8, y - 2.8, 1.5, "L/A"), txt(9.4, y + 6.2, 1.4, l));
    });
  },
  nvram(F) {
    F.shapes.push(ink("M7 52.4 H22 V67.4 H7 Z M12 54.8 L18.6 54.8 L18.6 61 L12 61 Z M7 57 L10 57 L10 60 M12 57.6 L10 57.6 M12 61 L9.6 63.4 L13.4 63.4 L14.6 65.4 L18 65.4 M16.6 61 L16.6 63.2 L22 63.2 M18.6 56.4 L22 56.4 M18.6 58.6 L22 58.6 M15.4 52.4 L15.4 54.8", 0.28));
  },
};

// 30 × 155 mm: the 30 mm box under a cap with three rotary switches that set
// the station's ID in hex
function idCap(F) {
  shift(F, 28.5);
  F.outline = "M0 6.4 Q0 5 1.4 5 L6.2 5 C8.6 5 7.6 0 10.4 0 L27.5 0 Q30 0 30 2.5 L30 151.8 Q30 152.8 29 152.8 L24.5 152.8 C23 152.8 23 155 21.5 155 L2.5 155 Q0 155 0 152.5 Z";
  F.plates[0] = "M0.5 31.2 L29.5 31.2 L29.5 45.3 L25.8 45.3 C24.2 45.3 24.2 47.3 22.6 47.3 L7.4 47.3 C5.8 47.3 5.8 45.3 4.2 45.3 L0.5 45.3 Z";
  F.plates.push("M0.4 6.4 Q0.4 5.4 1.4 5.4 L6.4 5.4 C9 5.4 7.8 0.4 10.4 0.4 L27.5 0.4 Q29.6 0.4 29.6 2.5 L29.6 30.2 L25.6 30.2 C23.4 30.2 24 26.6 21.6 26.6 L8.4 26.6 C6 26.6 6.6 30.2 4.4 30.2 L0.4 30.2 Z");
  F.holes[0] = { x: 26.7, y: 3.7, r: 1.75, b: 2.5 };
  for (const [x, y, t, tx, ty] of [[15.2, 8.7, "×10", 21.4, 9.4], [9.3, 20.8, "×100", 1.2, 27.8], [21, 20.8, "×1", 27, 27.2]]) {
    rotary(F, x, y, 2.2, "0123456789ABCDEF", 1.25, -50);
    F.texts.push(txt(tx, ty, 1.5, t, "start"));
  }
}
const movePath = (d, dy) => d.replace(/([MLQCA])([^A-Za-z]*)/g, (_, c, a) => {
  const n = a.trim().split(/[\s,]+/).map(Number);
  return c + n.map((v, i) => ((c === "A" ? i % 7 === 6 : i % 2 === 1) ? +(v + dy).toFixed(2) : v)).join(" ") + " ";
});
function shift(F, dy) {
  for (const k of ["plates", "pockets", "lines"]) F[k] = F[k].map((d) => movePath(d, dy));
  for (const k of ["cells", "holes", "fields", "leds", "texts", "bus", "pwr", "socks"]) for (const o of F[k]) {
    o.y += dy;
    if (o.ledAt) o.ledAt = o.ledAt.map(([x, y]) => [x, y + dy]);
  }
  for (const s of F.shapes) if (s.el === "rect") s.y += dy; else if (s.el === "circle") s.cy += dy; else if (s.el === "path") s.d = movePath(s.d, dy);
  for (const m of F.multi) { for (const c in m.at) m.at[c] = [m.at[c][0], m.at[c][1] + dy]; m.box[1] += dy; }
  for (const p of F.busPts) p[1] += dy;
}

/* ---- 30 × 86 mm ---------------------------------------------------------- */
function h30s(F, s, id) {
  F.outline = "M0 2.8 Q0 1.8 1 1.8 L7 1.8 C8.5 1.8 8.5 0 10 0 L21 0 C22.5 0 22.5 1.8 24 1.8 L24.53 1.8 A3 3 0 0 1 30 3.5 L30 82.5 Q30 83.5 29 83.5 L23 83.5 C21.5 83.5 21.5 85.5 20 85.5 L5.3 85.5 A3.5 3.5 0 0 1 0 82.5 Z";
  F.plates.push("M0.5 2.8 Q0.5 2.3 1 2.3 L7 2.3 C8.5 2.3 8.5 0.5 10 0.5 L21 0.5 C22.5 0.5 22.5 2.3 24 2.3 L24.9 2.3 A2.6 2.6 0 0 1 29.5 3.5 L29.5 17 L25.5 17 C24 17 24 19 22.5 19 L7.5 19 C6 19 6 17 4.5 17 L0.5 17 Z",
    "M0.5 68.2 L4.5 68.2 C6 68.2 6 66.2 7.5 66.2 L22.5 66.2 C24 66.2 24 68.2 25.5 68.2 L29.5 68.2 L29.5 82.8 Q29.5 83 29 83 L23 83 C21.5 83 21.5 85 20 85 L5.5 85 A3 3 0 0 1 0.5 82.5 Z");
  F.holes.push({ x: 27, y: 3.5, r: 1.75, b: 2.6 }, { x: 3.5, y: 82.5, r: 1.75, b: 2.6 });
  busPair(F, s, [8.3, 22.3], 11.6, 4.9);
  const [inn, out] = busLabels(s);
  F.leds.push(led(13.5, 6.2, "live"), led(17.5, 6.2, "live"), led(15.3, 15.8, "live"));
  F.texts.push(txt(15.5, 3.6, 1.3, "L/A"), txt(8.3, 5.5, 1.5, "IN", "middle", 700), txt(21.6, 5.5, 1.5, "OUT", "middle", 700), txt(15.3, 13.1, 1.15, "Run"),
    txt(0.8, 16.4, 1.1, inn, "start"), txt(29.2, 16.4, 1.1, out, "end"));
  F.fields.push(fld(1.5, 59.4, 10, 5));
  F.leds.push(led(19.8, 63.3, "live", "g", 0.9), led(24.2, 63.3, "live", "g", 0.9));
  F.texts.push(txt(19.8, 61.2, 1.1, "Us"), txt(24.2, 61.2, 1.1, "Up"), txt(15.5, 81.8, 1.5, id), txt(15.5, 84.2, 1.7, "BECKHOFF", "middle", 800));
  if (s.pwr === "s") {
    feedM8(F, s, [8, 22], 74.2, 4.6);
    F.texts.push(txt(15, 69.1, 1.1, "24 V"), txt(0.8, 79.4, 1.1, "X60", "start"), txt(29.2, 79.4, 1.1, "X61", "end"));
  } else if (s.pwr) { // one socket: the 24 V output of EPP9001, the measuring socket of EPP9022
    F.pwr.push(M8(22.2, 74, { ro: 4.6, title: s.pwr === "out" ? `24 V supply OUT, ${s.pwrPin} (socket)` : `Measuring socket for US and UP, ${s.pwrPin}` }));
    F.texts.push(txt(9.4, 75, 1.7, "EtherCAT P", "middle", 700));
  } else F.texts.push(txt(15.2, 76, 2.5, "EtherCAT P", "middle", 700));
  H30S[s.lay](F, s, id);
}
const down = (x, y, w, h) => path(`M${x - w / 2} ${y} L${x + w / 2} ${y} L${x + w / 2} ${y + h * 0.6} L${x + w} ${y + h * 0.6} L${x} ${y + h} L${x - w} ${y + h * 0.6} L${x - w / 2} ${y + h * 0.6} Z`, { fill: "txt" });
const H30S = {
  epp(F, s) {
    [[8.3, 25.5, 16.2, 25.9, "a"], [22.3, 35.2, 14.6, 35.7, "b"], [8.3, 44.8, 16.2, 45.3, "a"], [22.3, 54.6, 14.6, 55.1, "b"]].forEach(([x, y, lx, ly, side], n) => {
      const so = s.socks?.[n] || { pin: s.pin, sig: [[s.role, null, n + 1]] };
      F.socks.push({ ...M8(x, y, { ro: 4.9, three: side, title: so.pin }), name: `X0${n + 1}`, sig: so.sig, ledAt: [[lx, ly]] });
      F.fields.push(side === "a" ? fld(19.5, y - 2.5, 9.5, 5.2) : fld(1.5, y - 2.2, 10, 5));
      F.texts.push(txt(lx + (side === "a" ? -0.8 : 0.8), ly - 1.9, 1.25, `X0${n + 1}`));
    });
  },
  acc(F, s, id) {
    [["ACC1", 27.6], ["ACC2", 32.2], ["ACC3", 36.7], ["LED1", 47.8], ["LED2", 52.4], ["LED3", 57]].forEach(([t, y], i) => {
      F.leds.push(led(24.6, y, i ? null : "live", "g", 1.1)); F.texts.push(txt(22.4, y + 0.7, 1.9, t, "end"));
    });
    F.shapes.push(...axes(7.5, 43.5, 1.05));
    if (id === "EP3751-0260") F.shapes.push(ink("M5.6 38.9 A2 0.8 0 1 0 9.2 38.6 M10.6 41.8 A0.8 2 0 1 0 10.9 45.2 M4.2 43.6 A1.5 1.5 0 1 0 7 46.4", 0.28)); // turning: the gyroscope
    F.texts.push(txt(7.4, 36, 1.7, "Y"), txt(15.2, 44.1, 1.7, "X"), txt(3, 49.4, 1.7, "Z"));
  },
  feed(F) {
    F.texts.push(txt(11, 30, 2.3, "EtherCAT", "middle", 700), txt(11, 49, 2.3, "EtherCAT P", "middle", 700));
    F.shapes.push(down(11.1, 33.2, 2.7, 10));
    [25.2, 30.2, 35.2, 44.3, 49.1, 54.2].forEach((y, i) => F.leds.push(led(23.8, y, i < 2 ? "live" : null, i < 2 ? "g" : i === 2 ? "r" : "y", 1.1)));
  },
  out(F) {
    F.texts.push(txt(15, 29.2, 2.3, "EtherCAT P", "middle", 700), txt(15, 57, 2.3, "EtherCAT", "middle", 700));
    F.shapes.push(down(15, 34.3, 5.2, 14.4));
  },
  diag(F) {
    [25.4, 30.4, 35.6, 44.5, 49.5, 54.6].forEach((y, i) => {
      F.leds.push(led(23.6, y, i % 3 ? null : "live", ["g", "y", "r"][i % 3], 1.1));
      F.texts.push(txt(18, y + 0.6, 1.6, `DIAG ${i + 1}`, "end"));
    });
  },
  key(F) { F.texts.push(txt(15, 42.6, 3, "TwinCAT 3", "middle", 700), txt(15, 47.4, 2.2, "License")); },
};
H30S.m8x4 = H30S.epp;

/* ---- 60 mm housings ------------------------------------------------------ */
const TOPS = [19.3, 41.2, 63.1, 85.0];
function h60(F, s, id) {
  const tall = s.h > 130, H = tall ? 150 : 126.5, zinc = s.tone === "zinc" || s.tone === "silver", drive = s.lay === "drive";
  F.outline = `M0 3.5 Q0 2.5 1 2.5 L7.5 2.5 C9 2.5 9 0 10.5 0 L59 0 Q60 0 60 1 L60 ${H - 3} Q60 ${H - 2} 59 ${H - 2} L52.5 ${H - 2} C51 ${H - 2} 51 ${H} 49.5 ${H} L1 ${H} Q0 ${H} 0 ${H - 1} Z`;
  const enp = s.bus === "b17", bot = drive ? 104 : enp ? 107.6 : 108.4; // where the lower plate of the tall boxes starts
  if (tall) {
    F.plates.push("M0.5 3.5 Q0.5 3 1 3 L7.5 3 C9 3 9 0.5 10.5 0.5 L26 0.5 L26 7.3 Q26 9.5 28.2 9.5 L32.8 9.5 Q35 9.5 35 7.3 L35 0.5 L59 0.5 Q59.5 0.5 59.5 1 L59.5 18.5 Q59.5 19.5 58.5 19.5 L1.5 19.5 Q0.5 19.5 0.5 18.5 Z",
      `M0.5 ${bot + 1.5} Q0.5 ${bot} 2 ${bot} L58 ${bot} Q59.5 ${bot} 59.5 ${bot + 1.5} L59.5 147.5 Q59.5 148 59 148 L52.5 148 C51 148 51 149.5 49.5 149.5 L34.5 149.5 L34.5 143 Q34.5 141 32.5 141 L28 141 Q26 141 26 143 L26 149.5 L1 149.5 Q0.5 149.5 0.5 149 Z`);
    F.pockets.push("M26 0 L26 7.3 Q26 9.5 28.2 9.5 L32.8 9.5 Q35 9.5 35 7.3 L35 0 Z", "M26 150 L26 143 Q26 141 28 141 L32.5 141 Q34.5 141 34.5 143 L34.5 150 Z");
    F.holes.push({ x: 30.5, y: 4.5, r: 2.25, b: 3 }, { x: 57, y: 3.5, r: 1.75, b: 2.5 }, { x: 3.5, y: 146.5, r: 1.75, b: 2.5 }, { x: 30.2, y: 146, r: 2.25, b: 3 });
  } else {
    F.plates.push(zinc
      ? "M0.5 3.5 Q0.5 3 1 3 L7.5 3 C9 3 9 0.5 10.5 0.5 L25 0.5 L25 8 Q25 10.2 27.2 10.2 L32.8 10.2 Q35 10.2 35 8 L35 0.5 L59 0.5 Q59.5 0.5 59.5 1 L59.5 18.8 L0.5 18.8 Z"
      : "M0.5 3.5 Q0.5 3 1 3 L7.5 3 C9 3 9 0.5 10.5 0.5 L25 0.5 L25 8 Q25 10.2 27.2 10.2 L32.8 10.2 Q35 10.2 35 8 L35 0.5 L59 0.5 Q59.5 0.5 59.5 1 L59.5 16.5 L57.5 16.5 C55.8 16.5 55.8 18.5 54 18.5 L6 18.5 C4.2 18.5 4.2 16.5 2.5 16.5 L0.5 16.5 Z",
    zinc
      ? "M0.5 107 L59.5 107 L59.5 123.5 Q59.5 124 59 124 L52.5 124 C51 124 51 126 49.5 126 L35 126 L35 118.5 Q35 116.3 32.8 116.3 L27.2 116.3 Q25 116.3 25 118.5 L25 126 L1 126 Q0.5 126 0.5 125.5 Z"
      : "M0.5 109 L2.5 109 C4.2 109 4.2 107 6 107 L54 107 C55.8 107 55.8 109 57.5 109 L59.5 109 L59.5 123.5 Q59.5 124 59 124 L52.5 124 C51 124 51 126 49.5 126 L35 126 L35 118.5 Q35 116.3 32.8 116.3 L27.2 116.3 Q25 116.3 25 118.5 L25 126 L1 126 Q0.5 126 0.5 125.5 Z");
    F.pockets.push("M25 0 L25 8 Q25 10.2 27.2 10.2 L32.8 10.2 Q35 10.2 35 8 L35 0 Z", "M25 126.5 L25 118.5 Q25 116.3 27.2 116.3 L32.8 116.3 Q35 116.3 35 118.5 L35 126.5 Z");
    if (zinc) F.pockets.push("M50.2 0.5 C52.4 1.2 52 6.5 54.6 6.5 L59.5 6.5 L59.5 1 Q59.5 0.5 59 0.5 Z", "M0.5 119.8 L5.6 119.8 C8 119.8 7.2 125.4 10 126 L1 126 Q0.5 126 0.5 125.5 Z");
    F.holes.push({ x: 30, y: 4.5, r: 2.25, b: 3 }, { x: 56.5, y: 4, r: 1.75, b: 2.5 }, { x: 3.5, y: 123, r: 1.75, b: 2.5 }, { x: 30, y: 122.5, r: 2.25, b: 3 });
  }
  top60(F, s, id, tall);
  if (drive) return drive7211(F, s);
  if (tall) bottomTall(F, s, bot); else bottom60(F, s);
  H60[s.lay](F, s, id, tall);
}

// the upper plate: EtherCAT, its LEDs, the part number
function top60(F, s, id, tall) {
  const safe = s.tone === "yellow", big = s.bus === "d", drive = s.lay === "drive";
  if (s.bus === "b17") { // EtherCAT comes in below, with the power
    F.leds.push(led(30.3, 13.5, "live"));
    F.texts.push(s.lay === "enpE" ? txt(17, 17, 1.6, id) : null, s.lay === "enpE" ? txt(44, 17, 2, "BECKHOFF", "middle", 800) : null, txt(30.3, 17, 1.3, "Run"));
    F.texts = F.texts.filter(Boolean);
    return;
  }
  if (s.bus === null) { // passive: no EtherCAT
    F.leds.push(led(30.3, 13.5, null));
    F.texts.push(txt(15.5, 17.6, 1.6, id), txt(44.5, 17.7, 2, "BECKHOFF", "middle", 800));
    return;
  }
  if (s.bus === "pn") { // PROFINET couplers: EtherCAT only goes out
    const ey = s.lay === "pnz" ? 9.8 : 9.3;
    if (s.lay === "pnz") F.shapes.push(...screw(15, ey, 5, 0));
    else F.shapes.push(disc(15, ey, 4.7, "cell", { stroke: "plateEdge", strokeWidth: 0.25 }));
    netSocket(F, "m8", "X101", "OUT", 45, ey, 5);
    F.leds.push(led(6.5, 13.3, "live"), led(30.3, 13.5, "live"), led(54.5, 13.3, "live"));
    F.texts.push(txt(45, 3.4, 2.1, "OUT", "middle", 700), txt(54.5, 8.6, 1.15, "Link"), txt(54.5, 10.2, 1.15, "/Act"), txt(38.6, 14.1, 1.25, "X101", "end"), txt(30.3, 16.9, 1.3, s.lay === "pn" ? "Power" : "Run"),
      txt(15.5, 18, 1.6, id), txt(45, 18.2, 2, "BECKHOFF", "middle", 800));
    return;
  }
  const ex = drive ? [16, 44.5] : tall ? [14.7, 44.8] : [15, 45], ey = drive ? 10.5 : tall ? 8.8 : 10, r = big ? 6.9 : 5;
  const fibre = s.lay === "fibre", hub = s.lay === "hub8";
  const [inn, out] = fibre ? ["X1", "X3"] : hub ? ["X01", "X08"] : busLabels(s);
  if (fibre || hub) { netSocket(F, "m8", inn, hub ? "IN" : "port", ex[0], ey, r); netSocket(F, "m8", out, hub ? "OUT" : "port", ex[1], ey, r); } else busPair(F, s, ex, ey, r);
  F.leds.push(led(tall && !drive ? 5 : 6.5, 13.3, "live"), led(30.3, 13.5, "live"), led(tall && !drive ? 55 : 54.5, 13.3, "live"));
  if (safe) {
    ["Dia1", "Dia2", "", "Dia3", "Dia4"].forEach((t, i) => { const x = 22 + i * 3.85; if (t) F.leds.push(led(x, 13.4, null, "g", 0.8)); F.texts.push(txt(x, 16.4, 0.95, t || "Run")); });
    F.texts.push(txt(13.4, 3.4, 1.9, "EC IN"), txt(44, 3.4, 1.9, "EC OUT"), txt(13.4, 17.6, 2.1, "BECKHOFF", "middle", 800), txt(45, 17.5, 1.9, id.slice(0, 6)));
  } else {
    const side = big ? [22.4, 37.4] : ex;
    if (!fibre && !hub) F.texts.push(txt(side[0], 3.9, tall && !big ? 2.6 : 2.1, "IN", "middle", 700), txt(side[1], 3.9, tall && !big ? 2.6 : 2.1, "OUT", "middle", 700));
    F.texts.push(txt(30.3, 16.9, 1.3, "Run"), txt(ex[0], 18.1, 1.6, id), txt(ex[1], 18.2, 2, "BECKHOFF", "middle", 800));
    const lx = tall && !drive && !big ? 5.6 : 6.4;
    if (hub || fibre) F.texts.push(txt(ex[0] + (fibre ? 6 : -4), 4, 1.5, inn, fibre ? "start" : "end"), txt(ex[1] + (fibre ? -6 : 4), 4, 1.5, out, fibre ? "end" : "start"));
    else F.texts.push(txt(big ? 24 : ex[0] + lx, 14.1, 1.25, inn, "start"), txt(big ? 36.2 : ex[1] - lx, 14.1, 1.25, out, "end"));
  }
  const lk = tall && !drive ? [5, 55] : [6.5, 54.5];
  F.texts.push(...lk.flatMap((x) => [txt(x, 8.6, 1.15, "Link"), txt(x, 10.2, 1.15, "/Act")]));
}

// the lower plate of the 126.5 mm boxes: M8 supply, or the EtherCAT P mark
function bottom60(F, s) {
  F.leds.push(led(22, 111, "live"), led(38, 111, "live"));
  F.fields.push(fld(25, 108.7, 10, 4.8));
  if (!s.pwr) { F.texts.push(txt(20.4, 111.6, 1.35, "24V Us", "end"), txt(39.6, 111.6, 1.35, "24V Up", "start"), txt(47.2, 121.4, 2.5, "EtherCAT P", "middle", 700)); return; }
  if (s.lay === "dist") return; // the supply is in the middle of the front
  F.texts.push(txt(20.4, 111.6, 1.35, "24V Us", "end"), txt(39.6, 111.6, 1.35, "Up 24V", "start"),
    txt(5.2, 117.6, 2, "IN", "middle", 700), txt(5.2, 119.9, 1.2, "X60"), txt(54.8, 117.6, 2, "OUT", "middle", 700), txt(54.8, 119.9, 1.2, "X61"));
  feedM8(F, s, [15, 45], 118.5, 5.3);
}
// the lower plate of the 150 mm boxes: 7/8", M12 L-coded or B17 connectors
function bottomTall(F, s, bot) {
  const y = 126.2, xs = [14.7, 44.8], lb = s.bus === "b17" ? ["X70", "X71"] : ["X60", "X61"];
  F.leds.push(led(21.7, bot + 2.4, "live"), led(38, bot + 2.4, "live"));
  F.fields.push(fld(24.9, bot + 0.6, 10, 4.9));
  F.texts.push(txt(3, bot + 5, 1.6, lb[0], "start"), txt(57, bot + 5, 1.6, lb[1], "end"), txt(xs[0] + 2, 144, 3, "IN", "middle", 700), txt(xs[1], 144, 3, "OUT", "middle", 700));
  if (s.bus === "b17") {
    F.texts.push(txt(19.9, bot + 3, 1.4, "L/A", "end"), txt(39.8, bot + 3, 1.4, "L/A", "start"));
    ["IN", "OUT"].forEach((way, i) => {
      const x = xs[i];
      F.bus.push({ x, y, ro: 12.1, rr: 10.8, rg: 0, ri: 9.5, ins: i ? "dark" : "red", male: false, key: false, hex: 0,
        pins: [[-4.1, 1.4], [0, 1.4], [4.1, 1.4], [-2.2, 5], [2.2, 5]].map(([a, b]) => [a, b, 1.25]), pinRing: i ? "#D8352C" : "#7E6626", title: "", map: M8F, pinD: 0 });
      F.over.push(path(`M${x - 5.2} ${y - 7.2} L${x + 5.2} ${y - 7.2} L${x + 5.2} ${y - 4} L${x + 2.8} ${y - 1.9} L${x - 2.8} ${y - 1.9} L${x - 5.2} ${y - 4} Z`, { fill: i ? "#1B1E21" : "#E3B93A", stroke: i ? "#9AA1A8" : "#7E6626", strokeWidth: 0.35 }),
        ...[[-1.9, -5.6], [1.9, -5.6], [-1.9, -3.4], [1.9, -3.4]].map(([a, b]) => disc(x + a, y + b, 0.5, i ? "#C9CED2" : "#1B1E21")));
      F.busPts.push([x, y, lb[i], "b17", `${lb[i]} — EtherCAT + power ${way}, ${PIN.b17}`, 12.1]);
    });
    return;
  }
  F.texts.push(txt(20, bot + 3, 1.4, "24V Us", "end"), txt(39.7, bot + 3, 1.4, s.up || "Up 24V", "start"), txt(29.8, 139, 1.8, "POWER"));
  feedBig(F, s, xs, y);
  if (s.lay === "pdist") { // EP9208: a feed only
    F.pwr.pop(); F.texts = F.texts.filter((t) => t.t !== "OUT" && t.t !== "X61");
    F.shapes.push(disc(xs[1], y, 11.8, "cell", { stroke: "plateEdge", strokeWidth: 0.3 }));
  }
}

const cell60 = (F, r, b, tops = TOPS, h = 21.2) => F.cells.push({ x: b ? 30.4 : 1, y: tops[r], w: 28.6, h });
const H60 = {
  m8x16(F, s) {
    const socks = s.socks || Array.from({ length: 16 }, (_, c) => ({ pin: s.pin, sig: [[s.role, null, c + 1]] })), named = s.bus === "p";
    for (let b = 0; b < 2; b++) for (let r = 0; r < 4; r++) {
      cell60(F, r, b);
      F.fields.push(fld(b ? 31.2 : 1.8, TOPS[r] + 1.2, 10.2, 4.5), fld(b ? 48 : 18.6, TOPS[r] + 1.2, 10.2, 4.5));
    }
    // channels run down the left block, then down the right: 0/1 top-left … 14/15 bottom-right
    socks.forEach((so, c) => {
      const b = c >> 3, r = (c & 7) >> 1, side = c & 1, xi = b * 2 + side, top = TOPS[r], t = named ? `X${two0(c + 1)}` : String(c);
      const sx = [8.2, 23, 38, 52.8][xi], lx = [5, 25.5, 35, 55.5][xi];
      F.socks.push({ ...M8(sx, top + 15, { ro: 5.8, three: side ? "b" : "a", title: so.pin }), name: named ? t : "", sig: so.sig, ledAt: [[lx, top + 7.7]] });
      F.texts.push(side ? txt(lx - 1.7, top + 8.3, named ? 1.4 : 1.7, t, "end") : txt(lx + 1.7, top + 8.3, named ? 1.4 : 1.7, t, "start"));
    });
  },
  m12x8(F, s, id, tall) {
    const tops = tall ? [20.2, 42.4, 64.6, 86.8] : TOPS, safe = s.tone === "yellow", h = tall ? 21.6 : 21.2;
    const blue = s.series === "EPX" ? "#2F7FB5" : undefined;
    s.socks.forEach((so, k) => {
      const b = k >> 2, r = k & 3, ox = b * 30, top = tops[r], x = 15.1 + ox, y = top + (tall ? 11.8 : 13.4), ly = top + (tall ? 5.9 : 7.9), name = `X0${k + 1}`;
      cell60(F, r, b, tops, h);
      F.fields.push(fld(1.8 + ox, top + 0.6, 10.2, 4.5, blue), fld(18 + ox, top + 0.6, 10.2, 4.5, blue));
      F.socks.push({ ...M12(x, y, { ro: tall ? 7 : 7.6, ri: 3.6, ins: safe ? "yellow" : "black", title: so.pin }), name, sig: so.sig || [], ledAt: [[4.4 + ox, ly], [25.7 + ox, ly]] });
      const n = chNums(so), L = (t, i, sz = 1.7) => F.texts.push(txt((i ? 25.7 : 4.4) + ox, ly + 3.9, sz, t));
      if (so.led) so.led.forEach((t, i) => t && L(t, i, t.length > 4 ? 1.15 : 1.35));
      else if (safe) { const sg = so.sig || []; sg.forEach(([role, , c], i) => L(role === "di" ? `In${c}` : `Out${role === "do" && s.count.di ? c - s.count.di : c}`, sg.length === 1 ? +(b === 1) : i, 1.6)); }
      else if (s.nums !== false && !(so.sig || []).some(([q]) => q === "iol")) {
        if (n.length === 2) { L(String(n[0]), 0); L(String(n[1]), 1); } else if (n.length === 1) L(String(n[0]), 0);
      } else if (s.nums !== false) { L(String(2 * k), 0); L(String(2 * k + 1), 1); }
      if ((so.sig || []).some(([q]) => q === "iol")) F.texts.push(txt(4.4 + ox, top + 14.2, 1.2, "IOL"));
      if (so.note) F.texts.push(txt(b ? 4.6 + ox : 25.6, top + 19.6, 1.25, so.note));
      if (id === "EP6228-0022") F.texts.push(txt(4.4 + ox, ly + 4.4, 2.4, String(k + 1)));
      else if (!safe) F.texts.push(blue ? txt(4.4 + ox, ly + 4, 1.5, name) : txt(b ? 55.8 : 4.4, top + 19.8, 1.5, name));
    });
  },
  // the lower two rows of sockets only
  low4(F, s) {
    const blue = "#2F7FB5";
    F.cells.push({ x: 1, y: TOPS[0], w: 58, h: 43.2 });
    s.socks.forEach((so, k) => {
      const b = k >> 1, r = 2 + (k & 1), ox = b * 30, top = TOPS[r], ly = top + 7.9;
      cell60(F, r, b);
      F.fields.push(fld(1.8 + ox, top + 0.6, 10.2, 4.5, blue), fld(18 + ox, top + 0.6, 10.2, 4.5, s.sc ? undefined : blue));
      F.socks.push({ ...M12(15.1 + ox, top + 13.4, { ro: 7.6, ri: 3.6, title: so.pin }), name: `X0${k + 1}`, sig: so.sig, ledAt: [[4.4 + ox, ly], [25.7 + ox, ly]] });
      F.texts.push(txt(4.4 + ox, ly + 4, 1.5, `X0${k + 1}`));
    });
  },
  iol4(F, s) {
    const cls = (s.socks?.[0].note) || "Class A";
    for (let col = 0; col < 2; col++) for (let r = 0; r < 2; r++) {
      const top = TOPS[2 + r], ox = col * 30, port = col * 2 + r + 1, so = s.socks?.[port - 1];
      F.cells.push({ x: 1 + col * 29.4, y: top, w: 28.6, h: 21.2 });
      F.socks.push({ ...M12(15.5 + ox, top + 13, { ro: 7.6, ri: 3.5, title: so?.pin || PIN.iol }), sig: so?.sig || [["iol", null, port]], ledAt: [[5 + ox, top + 7.5], [25.5 + ox, top + 7.5]] });
      F.fields.push(fld(2 + ox, top + 0.6, 10.5, 4.4), fld(19 + ox, top + 0.6, 10, 4.4));
      F.texts.push(txt(5 + ox, top + 11.2, 1.6, "IOL"), txt(27.8 + ox, top + 19.6, 2.3, String(port), "end"));
    }
    F.texts.push(txt(30, 38.4, 4.6, "IO-Link", "middle", 800), txt(30, 43.8, 1.9, cls));
  },
  // EP3356: one strain-gauge bridge on four sockets in parallel
  bridge(F, s) {
    F.cells.push({ x: 1, y: TOPS[0], w: 28.6, h: 43.2 }, { x: 30.4, y: TOPS[0], w: 28.6, h: 43.2 });
    for (const x of [1.2, 18.6]) for (let i = 0; i < 4; i++) F.fields.push(fld(x, 35.4 + i * 6, 10.2, 5));
    for (const x of [6.4, 23.5]) for (let i = 0; i < 4; i++) F.leds.push(led(x, 24.8 + i * 2.45, i < 2 ? "live" : null, i < 2 ? "g" : "r", 0.7));
    ["1   +Uref", "2   +Ud", "3   −Uref", "4   −Ud", "5   Shield"].forEach((t, i) => F.texts.push(txt(41.4, 22.4 + i * 2.6, 1.5, t, "start")));
    const R = (x, y, a) => path(`M-2.6 -1 L2.6 -1 L2.6 1 L-2.6 1 Z M-3.4 2.2 L3 -2.4 M1.4 -2.2 L3 -2.4 L2.5 -0.9`, { transform: `translate(${x} ${y}) rotate(${a})`, stroke: "txt", strokeWidth: 0.25 });
    F.shapes.push(ink("M33.6 34.6 L46 34.6 L46 36 L41.3 39.3 M37.6 42.2 L35.4 44.2 L46 54.6 L48.5 52.6 M54.4 47.6 L57.6 44.8 L50.8 39.4 M46 36 L48 37.4 M46 34.6 L46 36 M33.6 43.4 L36.4 43.4 M33.6 46.6 L57 46.6 M33.6 56.4 L46 56.4 L46 54.6 M39 48 L41.2 50.2", 0.25),
      R(39.6, 40.8, -42), R(49.4, 38.4, 38), R(43.3, 52, 42), R(51.4, 50, -42));
    [["1", 35.2], ["4", 41.8], ["2", 48.6], ["3", 55.4]].forEach(([t, y]) => F.texts.push(txt(32, y, 1.5, t)));
    F.texts.push(txt(45, 60.6, 1.7, "socket 1-4"));
    s.socks.forEach((so, k) => {
      const b = k >> 1, r = 2 + (k & 1), ox = b * 30, top = TOPS[r];
      cell60(F, r, b);
      F.fields.push(fld(1.8 + ox, top + 0.6, 10.2, 4.5), fld(18 + ox, top + 0.6, 10.2, 4.5));
      F.socks.push({ ...M12(15.1 + ox, top + 13.4, { ro: 7.6, ri: 3.6, title: so.pin }), sig: so.sig || [], ledAt: [[4.4 + ox, top + 7.6], [25.7 + ox, top + 7.6]] });
      F.texts.push(txt(27.6 + ox, top + 19.6, 2.3, String(k + 1), "end"));
    });
  },
  right4(F, s) { // ERP3504: blanks on the left, 8-pin M12 on the right
    s.socks.forEach((so, r) => {
      const top = TOPS[r], y = top + 13.2;
      cell60(F, r, 0); cell60(F, r, 1);
      for (const x of [1.8, 18, 31.8, 48]) F.fields.push(fld(x, top + 0.6, 10.2, 4.5, "#DDE0E3"));
      F.shapes.push(disc(14.9, y, 7.2, "#B4BAC0", METAL), path(`M10.4 ${y - 5.2} L19.6 ${y - 5.2} L12 ${y + 6.4} Q7.8 ${y + 4} 7.9 ${y} Q8 ${y - 3} 10.4 ${y - 5.2} Z`, { fill: "#D3D8DC" }));
      F.leds.push(led(4.4, top + 7.8, null, "g", 0.9), led(25.7, top + 7.8, null, "g", 0.9));
      F.socks.push({ ...M12(45.1, y, { ro: 7.4, ri: 4.4, ring: 7, title: so.pin }), name: `X0${r + 1}`, sig: so.sig, ledAt: [[34.4, top + 7.8]] });
      F.leds.push(led(55.7, top + 7.8, null, "r"));
      F.texts.push(txt(33, top + 12, 1.6, "OK"), txt(55.7, top + 12, 1.6, "Err"), txt(34.2, top + 18.4, 2, `X0${r + 1}`));
    });
  },
  plug6(F, s) { // EPP3504: a wiring sketch and four 6-contact plugs
    F.cells.push({ x: 1, y: TOPS[0], w: 58, h: 86.6 });
    s.socks.forEach((so, i) => {
      const y = 30.6 + i * 22, at = {};
      F.shapes.push(rect(41.4, y - 9.6, 14.4, 19.2, "#D6DADD", { stroke: "#7D848B", strokeWidth: 0.25, rx: 0.4 }));
      for (let c = 1; c <= 6; c++) { // contact 6 at the top
        const cy = y + 7.5 - (c - 1) * 3;
        F.shapes.push(rect(43.4, cy - 0.95, 1.9, 1.9, "#E08A1E", { stroke: "#8A5410", strokeWidth: 0.12 }), rect(49.6, cy - 1.05, 2.1, 2.1, "#23282C"));
        F.texts.push(txt(39.8, cy + 0.5, 1.2, String(c)));
        at[c] = [50.65, cy];
      }
      F.texts.push(txt(30.6, y - 6.6, 1.9, `Channel ${i + 1}`), txt(30.6, y + 0.8, 1.6, `X0${i + 1}`));
      F.leds.push(led(27.6, y + 4.6, "live"), led(33.6, y + 4.6, null, "r"));
      // the four contacts of one bridge are one channel: its point is on IN1+
      F.multi.push({ title: so.pin, sig: so.sig.map(([r, , c]) => [r, 1, c]), name: `X0${i + 1}`, word: "contact", at, r: 1.5, whole: [41.4, y - 9.6, 14.4, 19.2], box: [41.4, y - 9.6, 14.4, 19.2] });
    });
    F.shapes.push(ink("M6 26 L14 26 M6 33 L14 33 M6 40 L14 40 M6 47 L14 47 M14 26 L14 47 M10 29.5 L10 43.5", 0.25));
    ["UV+", "IN1+", "IN1−", "UV−"].forEach((t, i) => F.texts.push(txt(20.6, 26.6 + i * 7, 1.5, t)));
  },
  display(F, s) {
    F.shapes.push(rect(7.6, 34.8, 45, 11.4, "#15181A", { rx: 0.6, stroke: "#0A0B0C", strokeWidth: 0.3 }), rect(8.6, 35.8, 43, 9.4, "#8B8F7C", { rx: 0.3 }),
      disc(30, 81.5, 15, "#24282C", { stroke: "#0F1113", strokeWidth: 0.4 }), disc(30, 81.5, 13.6, "#31363B"), disc(30, 81.5, 6.1, "#2A2E32", { stroke: "#15181A", strokeWidth: 0.35 }),
      ...[0, 90, 180, 270].map((a) => path("M-1.6 -9 L1.6 -9 L0 -11.6 Z", { fill: "#DADEE2", transform: `translate(30 81.5) rotate(${a})` })),
      ...[45, 135, 225, 315].map((a) => { const [x, y] = at(6.1, a), [u, v] = at(13.6, a); return path(`M${(30 + x).toFixed(2)} ${(81.5 + y).toFixed(2)} L${(30 + u).toFixed(2)} ${(81.5 + v).toFixed(2)}`, { stroke: "#1B1E21", strokeWidth: 0.35 }); }));
    F.texts.push({ ...txt(10, 40, 3.3, "BECKHOFF", "start", 600), mono: true, lcd: true }, { ...txt(10, 44.2, 3.3, s.series === "EPP" ? "EPP6090" : "EP6090", "start", 600), mono: true, lcd: true }, txt(30, 82.5, 2.8, "OK"));
  },
  hub8(F, s) {
    const place = { X02: [15, 40.8], X03: [15, 62.8], X04: [15, 84.8], X05: [45, 84.8], X06: [45, 62.8], X07: [45, 40.8] };
    for (const l of s.out) {
      const [x, y] = place[l], right = x > 30;
      netSocket(F, "m8", l, "port", x, y, 4.7);
      F.leds.push(led(right ? 56 : 4, y + 3.7, "live"));
      F.texts.push(txt(right ? 51.4 : 8.6, y + 8, 2, l));
    }
    // how the ports follow one another
    F.shapes.push(ink("M25 25.5 H35 V36 H25 Z M27.2 25.5 L27.2 23.6 M29.6 25.5 L29.6 23.6 M32.6 25.5 L32.6 23.6 M27.2 36 L27.2 37.9 M29.8 36 L29.8 37.9 M32.6 36 L32.6 37.9 M25 28.2 L23 28.2 M25 30.8 L23 30.8 M25 33.4 L23 33.4 M35 28.2 L37 28.2 M35 30.8 L37 30.8 M35 33.4 L37 33.4", 0.25));
    [["X02", 27, 22.8, "middle"], ["X03", 32.8, 22.8, "middle"], ["IN/X01", 22.6, 28.8, "end"], ["X08", 22.6, 34, "end"], ["X04", 37.4, 28.8, "start"], ["X05", 37.4, 34, "start"], ["X07", 27, 39.4, "middle"], ["X06", 32.8, 39.4, "middle"]]
      .forEach(([t, x, y, a]) => F.texts.push(txt(x, y, 1.15, t, a)));
  },
  // EP9214 / EP9224: big supply connectors, four M8 outputs, M8 signalling
  dist(F, s) {
    const l = s.pwr === "L";
    F.cells.push({ x: 1, y: TOPS[0], w: 58, h: 28.6 }, { x: 1, y: 48.6, w: 28.6, h: 32.4 }, { x: 30.4, y: 48.6, w: 28.6, h: 32.4 }, { x: 1, y: 81.6, w: 28.6, h: 25 }, { x: 30.4, y: 81.6, w: 28.6, h: 25 });
    feedBig(F, s, [15, 45.3], l ? 65 : 63.5, { ro: 12.6 });
    F.pwr[0].title = `X1 power IN — ${s.pwrPin} (plug)`; F.pwr[1].title = `X2 power OUT — ${s.pwrPin} (socket)`;
    F.texts.push(txt(16, 45.2, 2, "Power IN"), txt(43, 45.2, 2, "Power OUT"), txt(3.6, 78.8, 2, "X1"), txt(56.4, 78.8, 2, "X2"), txt(15, 90.6, 1.5, "– –  Status  – –"), txt(45.4, 90.6, 1.5, "– –  Status  – –"));
    [1.6, 18.6, 31.4, 48].forEach((x) => F.fields.push(fld(x, 82, 10.4, 5)));
    [7.5, 22.5, 38, 53].forEach((x, i) => {
      F.socks.push({ ...M8(x, 96.4, { ro: 4.7, title: `Output ${i + 1}, 24 V US / UP, ${s.socks[i].pin}` }), sig: [], ledAt: [] });
      F.leds.push(led([4.2, 26, 34.6, 56.4][i], 90, "live"));
      F.texts.push(txt([3.6, 27, 33, 57][i], 105.2, 2, String(i + 1)));
    });
    const sig = "signalling contact, M8, 3-pin: 1 and 3 contact · 4 reset";
    F.pwr.push(M8(15, 118.5, { ro: 4.7, male: true, three: "a", title: `X3 — ${sig}` }), M8(45, 118.5, { ro: 4.7, three: "a", title: `X4 — ${sig}` }));
    F.texts.push(txt(20.4, 111.6, 1.35, "24V Us", "end"), txt(39.6, 111.6, 1.35, "Up 24V", "start"), txt(4.4, 116.6, 2, "X3"), txt(55.6, 116.6, 2, "X4"));
  },
  // EP9300: PROFINET in, EtherCAT out
  pn(F) {
    ["S1", "S2", "S3"].forEach((t, i) => {
      const y = 33.3 + i * 7.6;
      F.shapes.push(disc(8.6, y, 3.3, "#DADEE2", METAL), ...screw(8.6, y, 1.3, 60 * i));
      F.texts.push(txt(13.6, y + 0.9, 2.2, t, "start"));
    });
    F.shapes.push(disc(43.3, 43.3, 12.8, "#B9BEC3", { stroke: "#5F666D", strokeWidth: 0.3, title: "X201 — diagnostic port under the cap" }), disc(43.3, 43.3, 11.9, "#D3D8DC"), path("M34 51.5 L44 31.4 L53.6 37 L43 55 Z", { fill: "#C2C7CC" }));
    F.texts.push(txt(51.2, 30, 1.5, "X201", "start"), txt(11.8, 76, 3, "PROFINET", "middle", 800));
    [["RUN", 61], ["PN", 67], ["DIAG", 73]].forEach(([t, y]) => { F.leds.push(led(45, y, "live", "g", 1.2)); F.texts.push(txt(48.6, y + 0.8, 1.9, t, "start")); });
    profinet(F, 96.5, 88.8);
  },
  // ER9320: the same job in die-cast zinc
  pnz(F) {
    ["S1", "S2", "S3"].forEach((t, i) => { const y = 36.8 + i * 12.2; rotary(F, 15.1, y, 2, "0123456789ABCDEF", 1.25, 60 * i); F.texts.push(txt(6.4, y + 0.8, 2, t)); });
    F.shapes.push(rect(27.7, 23, 29.5, 20.2, "cell", { rx: 1, stroke: "plateEdge", strokeWidth: 0.3 }), rect(29.4, 24.6, 26, 17, "#2B3035", { rx: 0.6 }), ...screw(42.4, 33, 2.4, 20));
    F.texts.push(txt(14, 74, 3, "PROFINET", "middle", 800));
    [["RUN", 61.7], ["PN", 67.7], ["DIAG", 73.8]].forEach(([t, y]) => { F.leds.push(led(45.3, y, "live", "g", 1.1)); F.texts.push(txt(48.4, y + 0.8, 1.9, t, "start")); });
    profinet(F, 97.7, 88.7);
  },
  // EP9521: copper on M8, fibre on the left side
  fibre(F) {
    F.stubs.push({ side: "L", y: 55.4, len: 13, d: 24, cap: "dark", title: "X2 — fibre, LC duplex, multimode glass 50 / 125 µm" });
    F.busPts.push([2.2, 55.4, "X2", "fo", "X2 — fibre port, LC duplex, multimode glass 50 / 125 µm, up to 2000 m (on the left side)", 9]);
    F.shapes.push(disc(9.6, 50.4, 5, "plate", { stroke: "txt", strokeWidth: 0.25, title: "S1 — rotary switch under the cap: sets the direction" }), ink("M1.8 62.8 H11.6 V82.6 H1.8 Z", 0.25),
      ink("M6.7 65 A2.6 2.6 0 1 0 6.71 65 M10.6 67.6 L4.6 67.6 M6 66.7 L4.6 67.6 L6 68.5 M6.7 75 A2.6 2.6 0 1 0 6.71 75 M3 77.6 L9 77.6 M7.6 76.7 L9 77.6 L7.6 78.5", 0.25));
    F.leds.push(led(9.6, 40.8, "live"));
    F.texts.push(txt(9.6, 38.8, 1.5, "Link/Act"), txt(9.6, 60, 1.9, "S1"), txt(15.2, 73.6, 2, "X2"), txt(22.8, 38.2, 1.9, "EtherCAT", "start", 700), txt(22.8, 55.6, 1.9, "Ethernet", "start", 700),
      ...[["S1=0", "X2 → X1 → X3", 41.8], ["S1=2", "X1 → X3 → X2", 45.4], ["S1=5", "X1 → X2 → X3", 49], ["S1=1", "X2 ↔ X1", 59.2], ["S1=6", "X1 ↔ X3", 62.8]].flatMap(([a, b, y]) => [txt(22.8, y, 1.6, a, "start"), txt(33, y, 1.6, b, "start")]));
  },
  // EP7041-4032: encoder above, I/O, brake and motor below
  step(F, s) {
    const enc = s.socks[4], tops = [63, 85.2];
    F.cells.push({ x: 1, y: 20.2, w: 58, h: 41.6 });
    F.socks.push({ ...M12(45.7, 34.5, { ro: 7.4, rr: 6.6, rg: 6, ri: 4.4, ring: 7, hex: 9.8, title: enc.pin }), name: "X05", sig: [], ledAt: [] });
    F.texts.push(txt(33, 29, 2.6, "X05"));
    s.socks.slice(0, 4).forEach((so, k) => {
      const b = k >> 1, r = k & 1, ox = b * 30, top = tops[r];
      cell60(F, r, b, tops, 21.6);
      F.fields.push(fld(1.8 + ox, top + 0.6, 10.2, 4.5), fld(18 + ox, top + 0.6, 10.2, 4.5));
      F.socks.push({ ...M12(15 + ox, top + 13.2, { ro: 7, ri: 3.6, title: so.pin }), name: `X0${k + 1}`, sig: so.sig, ledAt: [[4.4 + ox, top + 7.4], [25.7 + ox, top + 7.4]] });
      F.texts.push(txt(b ? 55.8 : 4.4, top + 19.8, 1.5, `X0${k + 1}`));
      if (b) F.texts.push(txt(55.7, top + 11.2, 1.4, `IN ${r + 1}`));
    });
  },
  pdist(F, s) { // EP9208: eight L-coded outputs
    const tops = [20.2, 42.4, 64.6, 86.8];
    s.socks.forEach((so, k) => {
      const b = k >> 2, r = k & 3, ox = b * 30, top = tops[r], y = top + 11.8;
      cell60(F, r, b, tops, 21.6);
      F.fields.push(fld(1.8 + ox, top + 0.6, 10.2, 4.5), fld(18 + ox, top + 0.6, 10.2, 4.5));
      F.socks.push({ ...M12(15.1 + ox, y, { ro: 7, ri: 4.6, d: 2.4, title: `X0${k + 1} — power output, ${so.pin}` }), sig: [], ledAt: [] });
      F.leds.push(led(4.4 + ox, top + 6.2, null), led(25.7 + ox, top + 6.2, null));
      F.texts.push(txt(4.4 + ox, top + 10.2, 1.4, "Us"), txt(25.7 + ox, top + 10.2, 1.4, "Up"), txt(b ? 55.8 : 4.4, top + 19.8, 1.5, `X0${k + 1}`));
    });
  },
  enpP(F, s, id) { // EP9224-0037: four EtherCAT P ports
    s.out.forEach((l, i) => {
      const y = 29.5 + i * 22.1;
      netSocket(F, "p", l, "OUT", 44.8, y, 4.7);
      F.leds.push(led(34.2, y - 3, "live"), led(56, y - 3, "live"));
      F.texts.push(txt(34.2, y + 1, 1.5, "L/A"), txt(52.8, y + 5.8, 1.5, l));
    });
    F.leds.push(led(12.8, 99.4, "live"), led(18.2, 99.4, "live"));
    F.texts.push(txt(17, 51.6, 3.1, "EtherCAT P", "middle", 700), txt(17, 87.6, 2.2, "BECKHOFF", "middle", 800), txt(17, 91.4, 1.7, id), txt(11.6, 103, 1.6, "Us"), txt(20, 103, 1.6, "Up"));
  },
  enpE(F, s) { // EP9224-2037: four EtherCAT ports, each with a power output
    s.out.forEach((l, i) => {
      const y = 33.9 + i * 21.7;
      netSocket(F, "m8", l, "OUT", 49.5, y, 4.7, PIN.ecatX);
      F.pwr.push(M8(29.6, y, { ro: 4.7, title: `X6${i} — power OUT for the box on ${l}, M8 socket, 4-pin: 1 +24 V US · 2 +24 V UP · 3 GND S · 4 GND P` }));
      F.leds.push(led(34.6, y - 7.4, "live"), led(55.8, y - 7.4, "live"));
      F.texts.push(txt(28, y - 6.6, 1.6, `X6${i}`), txt(50.8, y - 6.6, 1.6, l));
    });
    F.leds.push(led(11, 99.8, "live"), led(17.6, 99.8, "live"));
    F.texts.push(txt(9.4, 103.4, 1.6, "Us"), txt(19.6, 103.4, 1.6, "Up"));
  },
  chopper(F) { // EP9576: the brake resistor's heat sink
    F.shapes.push(rect(4.2, 23.2, 52, 82, "#C4C9CE", { stroke: "#5F666D", strokeWidth: 0.3, title: "Heat sink of the brake resistor" }));
    for (let i = 0; i < 20; i++) F.shapes.push(rect(5.4 + i * 2.6, 23.2, 1.1, 82, "#8B9299"), rect(4.6 + i * 2.6, 23.2, 0.5, 82, "#E4E7EA"));
  },
};
// the two PROFINET sockets of the couplers
function profinet(F, y, ly) {
  [["X001", "IN", 15], ["X002", "OUT", 45]].forEach(([l, way, x]) => {
    F.bus.push(M12(x, y, { ro: 6.8, rr: 6, rg: 5.4, ri: 4.4, d: 2.1, dCoded: true, hex: 8.7 }));
    F.busPts.push([x, y, l, "m12net", `${l} — PROFINET ${way}, M12 socket, D-coded: 1 Tx+ · 2 Rx+ · 3 Tx− · 4 Rx−`, 6.8]);
    F.leds.push(led(x < 30 ? 5 : 55, ly, "live"));
    F.texts.push(txt(x, y - 9.4, 1.7, l), txt(x < 30 ? 5 : 55, ly - 2, 1.4, "L/A"));
  });
}

function drive7211(F, s) {
  // EP7211-003x: hardware enable X01 / X02, end-position inputs X03 / X04,
  // the OCT motor socket X20 and 7/8" power
  const tops = [20.5, 42.5];
  const io = [
    { x: 15, r: 0, name: "X01", t: "HWE", title: "X01 HWE — hardware enable (STO), M12 socket" },
    { x: 15, r: 1, name: "X02", t: "HWE", title: "X02 HWE — hardware enable (STO), M12 socket" },
    { x: 45, r: 0, name: "X03", t: "IN B", title: "X03 IN B — end-position input B, M12 socket", sig: [["di", null, 2]] },
    { x: 45, r: 1, name: "X04", t: "IN A", title: "X04 IN A — end-position input A, M12 socket", sig: [["di", null, 1]] },
  ];
  for (const o of io) {
    const top = tops[o.r], right = o.x > 30, ox = right ? 30 : 0;
    if (!o.r) F.cells.push({ x: right ? 30.5 : 1, y: tops[0], w: 28.5, h: 21 }, { x: right ? 30.5 : 1, y: tops[1], w: 28.5, h: 21 });
    F.socks.push({ ...M12(o.x, top + 12.5, { ro: 7.3, ri: 3.4, title: o.title }), sig: o.sig || [], ledAt: right ? [[56, top + 9]] : [] });
    F.leds.push(led(4.5 + ox, top + 9, null));
    if (!right) F.leds.push(led(26, top + 9, null));
    F.fields.push(fld(2 + ox, top + 2, 10, 4.5), fld(19 + ox, top + 2, 10, 4.5));
    F.texts.push(txt(right ? 55.5 : 5, top + 11.6, 1.4, o.t), txt(right ? 56 : 5, top + 18.6, 1.5, o.name));
  }
  F.cells.push({ x: 1, y: 64.5, w: 58, h: 38.5 });
  F.socks.push({ ...M12(45, 85.5, { ro: 7.6, rr: 6.8, rg: 6, ri: 5, ring: 8, hex: 9.8, ins: "orange",
    title: `X20 motor — One Cable Technology (power and feedback): ${PIN.oct}` }), sig: [], ledAt: [], octPin: true });
  F.texts.push(txt(34, 72.6, 2.7, "X20", "middle", 700));
  [["Drv OK", "live"], ["Rd OCT", "live"], ["Enable", "run"]].forEach(([t, src], i) => { F.leds.push(led(5, 81.5 + i * 3, src, "g", 0.95)); F.texts.push(txt(6.6, 82.1 + i * 3, 1.5, t, "start")); });
  [["Limit", "g"], ["Warning", "y"], ["Error", "r"]].forEach(([t, c], i) => { F.leds.push(led(15.5, 81.5 + i * 3, null, c, 0.95)); F.texts.push(txt(17.1, 82.1 + i * 3, 1.5, t, "start")); });
  F.leds.push(led(21.5, 111.5, "live"), led(37.5, 111.5, "live"));
  F.fields.push(fld(25, 109.4, 9.5, 4.2));
  F.texts.push(txt(19.8, 112.1, 1.4, "24 V Us", "end"), txt(39.2, 112.1, 1.4, "Up 50 V", "start"),
    txt(4, 116.2, 1.7, "X60", "start"), txt(56, 116.2, 1.7, "X61", "end"), txt(14, 144, 3, "IN", "middle", 700), txt(44.5, 144, 3, "OUT", "middle", 700));
  F.pwr.push(B78(14, 126, true, `X60 IN — supply, ${s.pwrPin} (plug)`, { ins: "red" }), B78(44.5, 126, false, `X61 OUT — supply onward, ${s.pwrPin} (socket)`, { ins: "red" }));
}

/* ---- stainless steel (EQ): 39 and 72 mm wide ----------------------------- */
function eq(F, s, id) {
  const W = s.w, narrow = W < 50;
  F.outline = narrow
    ? "M4 0 L35 0 C36.6 0 38.4 8.2 39 11.4 L39 148.6 C38.4 151.8 36.6 160 35 160 L4 160 C2.4 160 0.6 151.8 0 148.6 L0 11.4 C0.6 8.2 2.4 0 4 0 Z"
    : "M3.5 0 L68.5 0 C70.2 0 71.4 9.5 72 12.8 L72 147.2 C71.4 150.5 70.2 160 68.5 160 L3.5 160 C1.8 160 0.6 150.5 0 147.2 L0 12.8 C0.6 9.5 1.8 0 3.5 0 Z";
  if (narrow) {
    F.plates.push("M4 0 L35 0 C36.6 0 38.4 8.2 39 11.4 L0 11.4 C0.6 8.2 2.4 0 4 0 Z", "M0 148.6 L39 148.6 C38.4 151.8 36.6 160 35 160 L4 160 C2.4 160 0.6 151.8 0 148.6 Z");
    F.lines.push("M0 11.8 L39 11.8", "M0 148.2 L39 148.2");
    busPair(F, s, [12.4, 27.8], 24.8, 5.8);
    F.leds.push(led(17.9, 19.4, "live", "g", 1.1), led(22.4, 19.4, "live", "g", 1.1), led(20.1, 29.4, "live", "g", 1.1));
    F.texts.push(txt(20.1, 17.2, 1.6, "L/A"), txt(12.8, 18, 1.5, "IN", "middle", 700), txt(27.6, 18, 1.5, "OUT", "middle", 700), txt(20.1, 27.4, 1.2, "Run"));
    s.socks.forEach((so, i) => {
      const y = [40.8, 62.1, 83.2, 104.6][i], n = chNums(so);
      F.socks.push({ ...M12(25.6, y, { ro: 8.7, rr: 7.2, ri: 4.1, ins: "dark", title: so.pin }), sig: so.sig, ledAt: [[8.9, y], [13.9, y]] });
      F.texts.push(...(n.length === 2 ? [txt(16.3, y + 8.4, 1.9, String(n[0])), txt(34.9, y + 8.4, 1.9, String(n[1]))] : [txt(16.3, y + 8.4, 1.9, String(i + 1))]));
    });
    F.leds.push(led(24.9, 116.5, "live", "g", 1), led(29.3, 116.5, "live", "g", 1));
    F.texts.push(txt(22.6, 117, 1.3, "Us", "end"), txt(31.6, 117, 1.3, "Up", "start"), txt(19.8, 120.4, 1.3, "24 V"), txt(19.5, 141.6, 2, id), txt(19.5, 145, 2, "BECKHOFF", "middle", 800));
    feedM8(F, s, [13.2, 27.1], 126.9, 5.8, { ri: 3.2 });
    return;
  }
  F.plates.push("M3.5 0 L68.5 0 C70.2 0 71.4 9.5 72 12.8 L0 12.8 C0.6 9.5 1.8 0 3.5 0 Z", "M0 147.2 L72 147.2 C71.4 150.5 70.2 160 68.5 160 L3.5 160 C1.8 160 0.6 150.5 0 147.2 Z");
  F.lines.push("M0 13.3 L72 13.3", "M0 146.7 L72 146.7");
  F.holes.push({ x: 36, y: 9, r: 2.6, b: 0 }, { x: 36, y: 151, r: 2.6, b: 0 });
  F.bus.push(M8(21, 25.5, { ro: 6.4, ri: 3.2, ins: "green" }), M8(51, 25.5, { ro: 6.4, ri: 3.2, ins: "green" }));
  F.busPts.push([21, 25.5, "X40", "m8net", `X40 — EtherCAT IN, ${PIN.ecat}`, 6.4], [51, 25.5, "X41", "m8net", `X41 — EtherCAT OUT, ${PIN.ecat}`, 6.4]);
  F.leds.push(led(12, 30, "live", "g", 1.2), led(36, 30, "live", "g", 1.2), led(60, 30, "live", "g", 1.2));
  F.texts.push(txt(21, 17.6, 1.9, "IN", "middle", 700), txt(51, 17.6, 1.9, "OUT", "middle", 700), txt(12, 27.5, 1.4, "L/A"), txt(36, 27.5, 1.4, "Run"), txt(60, 27.5, 1.4, "L/A"));
  const ys = [49, 71.2, 93.3, 115.5];
  for (let k = 0; k < 8; k++) {
    const x = k < 4 ? 21 : 51, y = ys[k % 4], so = s.socks?.[k];
    // socket k: channel 2k on pin 4 (A), 2k + 1 on pin 2 (B); left column 0–7, right 8–15
    F.socks.push({ ...M12(x, y, { ro: 9, rr: 7.4, ri: 4.2, ins: "dark", title: so?.pin || PIN.dioEq }),
      sig: so?.sig || [[s.role, 4, 2 * k + 1], [s.role, 2, 2 * k + 2]], ledAt: [[x - 11, y - 5], [x + 10.5, y - 5]] });
    F.texts.push(txt(x - 11, y + 0.6, 1.9, String(2 * k)), txt(x + 10.5, y + 0.6, 1.9, String(2 * k + 1)));
  }
  F.leds.push(led(28, 128.5, "live", "g", 1.1), led(44, 128.5, "live", "g", 1.1));
  F.texts.push(txt(28, 126.2, 1.3, "Us"), txt(44, 126.2, 1.3, "Up"), txt(36, 141.8, 2, id), txt(36, 144.6, 2.1, "BECKHOFF", "middle", 800));
  feedM8(F, s, [21, 51], 135.5, 6.4, { ri: 3.4 });
}

/* ---- EP7402: for two motor rollers, mounted in a conveyor ----------------- */
function roller(F, s, id) {
  const branch = id !== "EP7402-0167", v48 = id !== "EP7402-0057", motor = v48 ? PIN.mdrMotor48 : PIN.mdrMotor;
  F.outline = "M1.5 0 L172.5 0 Q174 0 174 1.5 L174 58.5 Q174 60 172.5 60 L1.5 60 Q0 60 0 58.5 L0 1.5 Q0 0 1.5 0 Z";
  F.cells.push({ x: 40.7, y: 0.8, w: 92.3, h: 58.4 });
  F.lines.push("M40.7 0 L40.7 60", "M133 0 L133 60");
  F.holes.push({ x: 3.6, y: 3.6, r: 2.25, b: 3 }, { x: 170.4, y: 56.4, r: 2.25, b: 3 });
  // connectors on the end faces, seen side-on from the front
  F.stubs.push({ side: "L", y: 38.5, len: 9, d: 17, cap: "red", title: "X70 — EtherCAT + 24 V supply IN, B23 ENP hybrid connector" },
    { side: "R", y: 18.7, len: 9, d: 17, cap: "grey", title: "X71 — EtherCAT + 24 V supply OUT, B23 ENP hybrid connector" },
    { side: "L", y: 12.5, len: 5, d: 6, cap: "grey", title: `X20 motor channel 1 — ${motor}` },
    { side: "L", y: 20, len: 5, d: 6, cap: "grey", title: `X21 motor channel 2 — ${motor}` });
  if (branch) F.stubs.push({ side: "R", y: 39.5, len: 5, d: 6, cap: "grey", title: "X60 — 24 V supply OUT for the branch, M8" },
    { side: "R", y: 47, len: 5, d: 6, cap: "green", title: "X40 — EtherCAT junction OUT, M8" });
  F.busPts.push([1.6, 38.5, "X70", "b23", "X70 — EtherCAT + 24 V supply IN, B23 ENP hybrid connector (on the left end)", 8.5],
    [172.4, 18.7, "X71", "b23", "X71 — EtherCAT + 24 V supply OUT, B23 ENP hybrid connector (on the right end)", 8.5]);
  if (branch) F.busPts.push([172.4, 47, "X40", "m8net", "X40 — EtherCAT junction OUT, a branch line to further boxes, M8 (on the right end)", 3.6]);
  const ly = [12.9, 17.5, 22.2, 30, 37, 41.7, 46.4];
  ["Motor CH1", "Warning", "Motor CH2", "Run", "24V Us", "L/A", "24V Up"].forEach((t, i) => {
    F.leds.push(led(36.4, ly[i], i < 3 ? null : "live", i === 1 ? "y" : "g", 0.95));
    F.texts.push(txt(34.6, ly[i] + 0.55, 1.45, t, "end"));
  });
  [["L/A", "live"], ["", null], ["", null], ["", null], ...(branch ? [["24V Us' (X60)", "live"], ["L/A", "live"], ["24V Up' (X60)", "live"]] : [["", null], ["", null], ["", null]])].forEach(([t, src], i) => {
    F.leds.push(led(136.9, ly[i], src, "g", 0.95));
    if (t) F.texts.push(txt(138.6, ly[i] + 0.55, 1.45, t, "start"));
  });
  F.texts.push(txt(4.8, 13.3, 1.6, "X20", "start"), txt(4.8, 20.8, 1.6, "X21", "start"), txt(10.5, 39.4, 2.6, "X70", "middle", 700),
    txt(163.5, 19.6, 2.6, "X71", "middle", 700),
    txt(78, 37.9, 2.2, "BECKHOFF", "start", 800), txt(78, 40.4, 1.1, "Made in Germany", "start"), txt(86.5, 30.6, 1.5, id, "middle", 600, true));
  if (branch) F.texts.push(txt(169.2, 40.3, 1.6, "X60", "end"), txt(169.2, 47.8, 1.6, "X40", "end"));
  F.fields.push(fld(77, 25.7, 19, 8.6));
  const socks = [
    { x: 53.2, y: 16, name: "X01", ny: 9.2, lx: 62.2, a: v48 ? "DIO1" : "DI01", b: v48 ? "DIO2" : "DI02", sig: [["di", 4, 1], ["di", 2, 2]] },
    { x: 53.2, y: 44.8, name: "X02", ny: 53.6, lx: 62.2, a: "LC1", b: "LC2", sig: [["do", 4, 5], ["do", 2, 6]] },
    { x: 118.9, y: 16, name: "X05", ny: 9.2, lx: 110.3, a: v48 ? "DIO3" : "DI03", b: v48 ? "DIO4" : "DI04", sig: [["di", 4, 3], ["di", 2, 4]] },
    { x: 118.9, y: 44.8, name: "X06", ny: 53.6, lx: 110.3, a: "LC3", b: "LC4", sig: [["do", 4, 7], ["do", 2, 8]] },
  ];
  for (const o of socks) {
    const left = o.lx < o.x;
    F.socks.push({ ...M8(o.x, o.y, { ro: 4.3, ri: 2.6, d: 1.15, title: PIN.dioMdr }), sig: o.sig, ledAt: [[o.lx, o.y - 2.4], [o.lx, o.y + 2.3]] });
    F.texts.push(txt(o.lx + (left ? -1.7 : 1.7), o.y - 1.8, 1.6, o.a, left ? "end" : "start"), txt(o.lx + (left ? -1.7 : 1.7), o.y + 2.9, 1.6, o.b, left ? "end" : "start"),
      txt(o.x, o.ny, 2, o.name, "middle", 700));
  }
}

/* ---- EP741x: a flat bar with fixed cables --------------------------------- */
function bar(F, s, id) {
  const L = s.lead, W = s.w, H = s.h, quad = /7414/.test(id), safe = /9071/.test(id), X = (x) => L + x;
  F.outline = `M${X(0)} 0 L${X(W)} 0 L${X(W)} ${H} L${X(0)} ${H} Z`;
  // aluminium ends with the mounting holes, a black cover between
  F.shapes.push(rect(X(0), 0, 22.5, H, "#B9BEC3", METAL), rect(X(W - 22.5), 0, 22.5, H, "#B9BEC3", METAL), rect(X(22), 0, W - 44, H, "#1D2023", { stroke: "#0A0B0C", strokeWidth: 0.3, rx: 1 }),
    disc(X(7.6), 38, 3.25, "#F4F5F6", METAL), path(`M${X(W)} 34.7 L${X(W - 9.6)} 34.7 A5.4 5.4 0 1 0 ${X(W - 9.6)} 41.3 L${X(W)} 41.3 Z`, { fill: "#F4F5F6", ...METAL }),
    rect(X(146), 34, 20.6, 22.6, "#24282C", { stroke: "#3A4046", strokeWidth: 0.3 }), disc(X(156.3), 52, 1.9, "#8E959C", METAL));
  F.fields.push(fld(X(64.5), 10.6, 20, 9.6));
  // the cables: side, height, length outside the housing, colour, plug
  const leads = [
    ["L", 14, "X40", "EtherCAT IN", "#3C9E54", "m8"], ["L", 24, "X01", "DIO 1 / 2", "#2B2F33", "m12"], ["L", 33, "X02", "DIO 3 / 4", "#2B2F33", "m12"],
    ["L", 49, "X20", "Motor CH1", "#E8912A", "mot"], ["L", 61, "X21", "Motor CH2", "#E8912A", "mot"], ["L", 79, "X60", "Supply", "#2B2F33", "pwr"],
    ["R", 14, "X41", "EtherCAT OUT", "#3C9E54", "m8"], ["R", 79, "X61", "Supply", "#2B2F33", "pwr"],
    ...(quad ? [["R", 24, "X03", "DIO 5 / 6", "#2B2F33", "m12"], ["R", 33, "X04", "DIO 7 / 8", "#2B2F33", "m12"], ["R", 49, "X22", "Motor CH3", "#E8912A", "mot"], ["R", 61, "X23", "Motor CH4", "#E8912A", "mot"]] : []),
  ];
  const tips = { mot: "M8, 4-pin: 1 GND P · 2 U · 3 V · 4 W", pwr: "M12, L-coded: 1 +24 V US · 2 GND P · 3 GND S · 4 +48 V UP · 5 ⏚, 16 A" };
  const ioAt = {};
  for (const [side, y, name, what, col, kind] of leads) {
    const l = side === "L", dir = l ? -1 : 1, x0 = X(l ? 22 : W - 22), big = kind === "pwr", w = big ? 6.6 : 3.6;
    // plugs of neighbouring cables sit staggered so each has room
    const end = X(l ? 0 : W) + dir * (big ? 24 : kind === "m12" ? 22 : name === "X40" || name === "X41" ? 26 : 14), plug = big ? 17 : kind === "m12" ? 13 : 10, ph = big ? 11.6 : kind === "m12" ? 8.4 : 7;
    F.shapes.push(path(`M${x0} ${y} L${end} ${y}`, { stroke: col, strokeWidth: w }));
    const x1 = l ? end - plug : end;
    const title = `${name} — ${what}${kind === "m8" ? `, M8, 4-pin, on a fixed cable` : `, on a fixed cable, ${tips[kind] || s.socks[0].pin}`}`;
    F.shapes.push(rect(x1, y - ph / 2, plug * 0.62, ph, l ? "#AEB4BA" : "#23272B", { ...METAL, rx: 0.8, title }), rect(x1 + plug * 0.62, y - ph / 2 + (l ? 0 : 0), plug * 0.38, ph, l ? "#23272B" : "#AEB4BA", { ...METAL, rx: 0.8, title }));
    const tip = l ? x1 : end + plug; // the open end
    if (kind === "m8") F.busPts.push([tip - dir * 2.6, y, name, "m8net", `${name} — ${what}, M8, 4-pin, on a fixed cable (${l ? "1.5 m" : "0.5 m"})`, 3.6]);
    if (kind === "m12") ioAt[name] = [tip - dir * 3, y];
    F.texts.push(l ? txt(X(26), y + 0.9, 2.4, name, "start", 700) : txt(X(W - 26), y + 0.9, 2.4, name, "end", 700), l ? txt(X(33), y + 0.8, 1.7, what, "start") : txt(X(W - 33), y + 0.8, 1.7, what, "end"));
  }
  s.socks.forEach((so, i) => {
    const [x, y] = ioAt[`X0${i + 1}`];
    F.multi.push({ title: `${so.pin} (on a fixed cable, 0.8 m)`, sig: so.sig, name: `X0${i + 1}`, at: { 4: [x, y - 2], 2: [x, y + 2] }, r: 1.9, box: [x - 4, y - 4, 8, 8] });
  });
  const row = (x, names) => names.forEach((t, i) => { F.leds.push(led(X(x + i * 7), 11.6, /^(L\/A|RUN|US|UP)/.test(t) ? "live" : null, "g", 0.9)); F.texts.push({ ...txt(X(x + i * 7) + 0.6, 14, 1.5, t, "start"), rot: 90 }); });
  row(92, ["L/A X40", ...(safe ? ["RUN0"] : []), "RUN1", "DIO1", "DIO2", "DIO3", "DIO4", "CH1", "CH2", "US"]);
  row(166, ["UP", ...(quad ? ["CH3", "CH4", "DIO5", "DIO6", "DIO7", "DIO8"] : []), "L/A X41"]);
  F.texts.push(txt(X(87.5), 38, 2.6, id, "start"), txt(X(87.5), 42, 1.7, `${quad ? 4 : 2} × brushless motor, 48 V DC, 4 A`, "start"), txt(X(178), 41, 5.4, "BECKHOFF", "start", 800));
  if (safe) F.texts.push(txt(X(178), 58, 2.2, "Safety over EtherCAT", "start"), txt(X(178), 64.4, 2.6, "STO", "start", 700));
}

/* ---- the face: drawing data (mm) and connection points (px) ------------ */
const HOUSE = { h30, h30s, h60, h60l: h60, eq, epp: h30s, roller, bar };
const CACHE = new Map();
export function epFace(d) {
  const key = `${d.id}|${d.ioLabel || ""}`;
  if (CACHE.has(key)) return CACHE.get(key);
  const s = EP_SPEC[d.id];
  const F = { tone: s.tone, w: s.w, h: s.h, k: EP_PX_PER_MM, outline: "", plates: [], pockets: [], cells: [], lines: [], holes: [], fields: [],
    shapes: [], over: [], leds: [], texts: [], socks: [], multi: [], bus: [], pwr: [], stubs: [], busPts: [], spec: s };
  HOUSE[s.house](F, s, d.id);
  if (s.ids) idCap(F);
  // TwinSAFE SC: yellow label fields
  if (s.sc) for (const f of F.fields) if (!f.c && f.x !== 25) f.c = "#FFC421";

  const k = EP_PX_PER_MM, pts = [];
  F.busPts.forEach(([x, y, label, port, tip, r]) => pts.push({ x: x * k, y: y * k, label, port, size: 9, face: true, tip, hit: { c: [x * k, y * k], r: r * k } }));

  // signals: one point per channel, on its pin when a socket carries several
  const sigs = [];
  for (const so of F.socks) {
    const list = (so.sig || []).map(([role, pin, c]) => {
      const [dx, dy] = pin == null ? [0, 0] : pinXY(so.map, pin, so.pinD);
      return { so, role, pin, c, dx, dy };
    });
    const off = list.filter((g) => g.dx || g.dy);
    for (const g of list) {
      if (list.length === 1 || (off.length === 1 && g === off[0])) g.hit = { c: [so.x, so.y], r: so.ro };
      else if (!g.dx && !g.dy) g.hit = { c: [so.x, so.y], r: so.ro * 0.34 };
      else { // the half of the socket on this pin's side of the other pin
        const o = off.find((q) => q !== g);
        g.hit = { half: [so.x, so.y], r: so.ro, ang: Math.atan2(g.dy - o.dy, g.dx - o.dx) };
      }
      sigs.push(g);
    }
    so.drawnOnly = !list.length && !so.octPin;
    const src = (sg) => (!sg ? null : sg.role === "di" || sg.role === "do" ? sg.c : "live");
    so.ledAt?.forEach(([lx, ly], i) => {
      // one LED for a socket with two channels shows either
      const all = so.ledAt.length === 1 && list.length > 1 ? list.map(src) : src(list[i]);
      F.leds.push(led(lx, ly, all));
    });
  }
  // D-sub, M16 and spring-force plugs: each channel has its own contact
  for (const m of F.multi) for (const [role, pin, c] of m.sig || []) {
    const [x, y] = m.at[pin];
    sigs.push({ so: { x, y, title: m.title, name: m.name, word: m.word }, role, pin, c, dx: 0, dy: 0, hit: { c: [x, y], r: m.r } });
  }
  F.pwr.forEach((p) => { p.drawnOnly = true; });
  // IO-Link ports first, then the channels in order
  sigs.sort((a, b) => (a.role !== "iol") - (b.role !== "iol") || a.c - b.c);
  for (const g of sigs) {
    const { so, role, pin, c, dx, dy, hit } = g;
    const hpx = hit.half ? { half: [hit.half[0] * k, hit.half[1] * k], r: hit.r * k, ang: hit.ang } : { c: [hit.c[0] * k, hit.c[1] * k], r: hit.r * k };
    const x = (so.x + dx) * k, y = (so.y + dy) * k, on = pin != null ? ` — signal on ${so.word || "pin"} ${pin}` : "", where = so.name && !so.title.startsWith(so.name) ? `${so.name}, ` : "";
    if (role === "iol") pts.push({ x, y, label: `${c} C/Q`, size: 5.5, role: null, face: true, hit: hpx, tip: `IO-Link port ${c}, C/Q — ${where}${so.title}` });
    else {
      const R = { di: "DI", do: "DO", ai: "AI", ao: "AO" }[role];
      pts.push({ x, y, label: `${d.ioLabel || R}${c}`, size: 5.5, role, chn: c, face: true, hit: hpx, tip: `${R} channel ${c} — ${where}${so.title}${on}` });
    }
  }
  const oct = F.socks.find((so) => so.octPin);
  if (oct) pts.push({ x: oct.x * k, y: oct.y * k, label: "X20", port: "oct", size: 10, face: true, tip: `X20 — ${oct.title.split(" — ")[1]}`, hit: { c: [oct.x * k, oct.y * k], r: oct.hex * k } });
  const size = epSize(d.id);
  F.W = size.fw; F.H = size.fh; F.pts = pts;
  CACHE.set(key, F);
  return F;
}

/* geometry for freeGeom: size and connection points, px (copies: callers may annotate them) */
export function epLayout(d) {
  const F = epFace(d);
  return { W: F.W, H: F.H, pts: F.pts.map((p) => ({ ...p })), spec: F.spec };
}
