/* Motors, lying flat and seen from the side like the side view in Beckhoff's
 * dimension drawings: shaft to the left, the housing behind the flange, the
 * connector on top, turned to point away from the shaft.
 *
 * Beckhoff AM8000 (100…480 V AC) and AM8100 (24…48 V DC):
 *  - sizes: the dimension drawing of each flange size in the AM8000 manual
 *    (mm, read off the vector drawings);
 *  - torque, current, speed, length, connector: the product page of each motor;
 *  - contacts: the manual's pin tables and pin views of the itec, M23 and M40
 *    connectors;
 *  - type plate: its layout from the manual, its place from photos;
 *  - shading, plug and the metal sleeve's details: by eye from pictures. The
 *    housing is dark grey, similar to RAL 7016 (product pages).
 * Motors of other makers get the same drawing with plain, typical sizes.
 *
 * Everything is in mm: X from the flange face to the rear (the shaft is
 * negative), Y down from the motor axis; `k` turns it into pixels. */
const RAD = Math.PI / 180;

/* f: flange square, r its corner radius, t its thickness · pilot: centring
 * collar [Ø, height] · bc, hole, holes: bolt circle, hole Ø and number ·
 * shaft [Ø, length] · key [width, length, gap to the shaft end, height] ·
 * con: connector centre from the rear · c / c2: height of the channels along
 * the corners, stator / rear housing [top, bottom], changing between step[0]
 * and step[1] from the rear · pocket [height, from, to]: deeper channel behind
 * the flange that leaves room for the screw heads · cap: rear cover · raise:
 * how much higher the rear housing is · eyes: lifting eyes [from the flange
 * face, from the rear] · k: px per mm (large motors are drawn smaller to stay
 * manageable) */
export const AM_FLANGE = {
  F1: { f: 40, r: 2, t: 5.5, pilot: [30, 2.5], bc: 46, hole: 4.3, holes: 2, shaft: [8, 25], key: [3, 12, 4, 1.2], con: 15, c: [0, 7.45], c2: [6, 5.4], step: [47, 41], cap: 1, raise: 6, k: 1.3 },
  F2: { f: 58, r: 3, t: 7, pilot: [40, 2], bc: 63, hole: 5.5, shaft: [9, 20], key: [3, 12, 4, 1.2], con: 23.5, c: [11.2, 11.2], c2: [9, 9], step: [45, 38], cap: 4, k: 1.2 },
  F3: { f: 72, r: 4, t: 7, pilot: [60, 2.5], bc: 75, hole: 6, shaft: [14, 30], key: [5, 20, 5, 2], con: 23.5, c: [11.9, 11.9], c2: [9.5, 9.5], step: [48.4, 41.4], pocket: [15.2, 19.1, 23], cap: 4, k: 1.1 },
  F4: { f: 87, r: 6, t: 8, pilot: [80, 3], bc: 100, hole: 7, shaft: [19, 40], key: [6, 30, 5, 2.5], con: 24.5, c: [14.1, 14.1], c2: [10.9, 10.9], step: [46, 39], cap: 4.9, k: 1 },
  F5: { f: 104, r: 8, t: 9, pilot: [95, 3.5], bc: 115, hole: 9, shaft: [24, 50], key: [8, 40, 5, 3], con: 24.5, c: [19.3, 19.3], c2: [15.2, 15.2], step: [46, 39], cap: 5, k: 0.9 },
  F6: { f: 142, r: 9, t: 12, pilot: [130, 3.5], bc: 165, hole: 11, shaft: [32, 58], key: [10, 45, 6.5, 3], con: 28.5, c: [22, 22], c2: [17.4, 17.4], step: [56.3, 49.4], cap: 5.4, k: 0.75 },
  F7: { f: 194, r: 10, t: 14, pilot: [180, 4], bc: 215, hole: 13.5, shaft: [38, 80], key: [10, 70, 5, 3], con: 29.5, c: [31.5, 31.5], c2: [27.7, 27.7], step: [57.5, 50.3], cap: 6.7, eyes: [44, 82.5], k: 0.62 },
};

/* The rotatable connector: an elbow on a square base. base [length, height] ·
 * foot [length, up to height]: the round foot of the itec elbow · cut [length,
 * from height]: corners cut out of the base for its screws · screw [length,
 * height] · d: barrel Ø · ax: height of its axis above the motor · fwd / back:
 * reach from its centre towards the cable / the other way · round: radius of
 * the elbow · ring [Ø, length] · plug: mating plug [Ø, length] (by eye) ·
 * pins: the manual's pin view as [number, x, y] in shares of the radius, plus
 * a place for the name where the contacts sit close together */
export const AM_CONN = {
  itec: {
    name: "itec", base: [25, 8], foot: [13, 13.1], screw: [4.5, 2], d: 20, ax: 15.1, fwd: 32.5, back: 9, round: 5.2, ring: [18, 11.5], plug: [19, 44],
    pins: { U: ["A", -0.5, -0.5], W: ["B", 0, -0.71], V: ["C", 0.5, -0.5], "BR+": ["1", 0.78, 0], "BR−": ["2", 0.55, 0.55], "OCT+": ["3", -0.55, 0.55], "OCT−": ["4", -0.78, 0], "⏚": ["⏚", 0, 0.78] },
    blind: [[0, 0]],
  },
  M23: {
    name: "M23 speedtec", base: [25, 15.3], cut: [6.3, 6.1], screw: [4.8, 2.1], d: 28.4, ax: 27.15, fwd: 24.5, back: 13, round: 9.8, ring: [22, 18.2], plug: [26, 52],
    // the four small contacts are spread a little so that each can be wired
    pins: { U: ["A", -0.66, -0.06], V: ["B", -0.34, -0.6], W: ["C", 0.34, -0.6], "⏚": ["D", 0.66, -0.06], "OCT−": ["E", 0.42, 0.46, 0.46, 0.27], "BR+": ["G", 0, -0.02, 0, -0.2], "OCT+": ["H", 0, 0.72, 0, 0.54], "BR−": ["L", -0.42, 0.46, -0.46, 0.27] },
    blind: [[0, 0.34]],
  },
  M40: {
    name: "M40 speedtec", base: [40.5, 16.2], cut: [9.4, 5.7], screw: [8.2, 4.9], d: 46, ax: 39.1, fwd: 48.7, back: 20.2, round: 2, ring: [38, 23.5], plug: [44, 62],
    pins: { U: ["U", -0.4, 0.42], V: ["V", 0.4, 0.42], W: ["W", 0.44, -0.24], "⏚": ["PE", 0, 0.06], "BR+": ["+", 0.62, -0.58, 0.7, -0.43], "BR−": ["−", 0.32, -0.72, 0.31, -0.57], "OCT+": ["H", 0, -0.78, -0.19, -0.6], "OCT−": ["L", 0, -0.42, -0.22, -0.42] },
    blind: [[-0.44, -0.24], [-0.32, -0.72], [-0.62, -0.58]],
  },
};

const AC = "100…480 V AC", AC2 = "100…230 V AC", DC = "24…48 V DC";
// flange, connector, length without / with brake, voltage, standstill torque
// (Nm), standstill current (A), rated speed (min⁻¹); convection-cooled versions
export const AM_MOTORS = {
  AM8011: ["F1", "itec", 97, 129, AC2, "0.20", "0.76", "8000"],
  AM8012: ["F1", "itec", 117, 149, AC2, "0.38", "1.30", "8000"],
  AM8013: ["F1", "itec", 137, 169, AC2, "0.52", "1.65", "8000"],
  AM8021: ["F2", "itec", 111.5, 146, AC, "0.50", "0.85…1.60", "8000…9000"],
  AM8022: ["F2", "itec", 133.5, 168, AC, "0.80", "1.50…2.44", "8000…9000"],
  AM8023: ["F2", "itec", 155.5, 190, AC, "1.20", "2.20…3.40", "8000…9000"],
  AM8031: ["F3", "itec", 129, 168, AC, "1.40", "1.00…3.20", "3000…9000"],
  AM8032: ["F3", "itec", 154, 194, AC, "2.38", "1.70…5.10", "3000…9000"],
  AM8033: ["F3", "itec", 180, 229, AC, "3.22", "2.10…6.80", "3000…9000"],
  AM8041: ["F4", "M23", 132, 179.5, AC, "2.45", "1.65…5.25", "3000…8000"],
  AM8042: ["F4", "M23", 162, 209.5, AC, "4.10", "2.15…6.90", "2500…8000"],
  AM8043: ["F4", "M23", 192, 239.5, AC, "5.65", "2.90…9.30", "2500…8000"],
  AM8044: ["F4", "M23", 222, 269.5, AC, "7.10", "3.60…6.80", "2500…5000"],
  AM8051: ["F5", "M23", 136.5, 183.5, AC, "4.90", "2.70…8.50", "2500…8000"],
  AM8052: ["F5", "M23", 169.5, 216.5, AC, "8.20", "3.30…11.3", "2000…7300"],
  AM8053: ["F5", "M23", 202.5, 251.5, AC, "11.4", "4.70…15.6", "2000…7000"],
  AM8054: ["F5", "M23", 235.5, 284.5, AC, "13.8", "6.50…12.4", "2000…4000"],
  AM8061: ["F6", "M23", 176, 228, AC, "12.8", "4.00…13.1", "1500…5000"],
  AM8062: ["F6", "M23", 216, 268, AC, "21.1", "6.20…20.3", "1500…5000"],
  AM8063: ["F6", "M23", 256, 315, AC, "29.0", "8.70…29.5", "1500…4000"],
  AM8064: ["F6", "M23", 296, 355, AC, "35.4", "10.8…35.0", "1500…4000"],
  AM8071: ["F7", "M40", 212, 284.5, AC, "32.6", "9.60…28.2", "1500…4000"],
  AM8072: ["F7", "M40", 269, 341.5, AC, "54.6", "11.1…39.0", "1000…3000"],
  AM8073: ["F7", "M40", 326, 398.5, AC, "72.6", "14.7…45.6", "1000…3000"],
  AM8074: ["F7", "M40", 398.5, 459.5, AC, "92.0", "17.9…49.8", "1000…2500"],
  AM8111: ["F1", "itec", 97, 129, DC, "0.20", "2.85", "4000"],
  AM8112: ["F1", "itec", 117, 149, DC, "0.38", "4.70", "4500"],
  AM8113: ["F1", "itec", 137, 169, DC, "0.52", "4.80", "3000"],
  AM8121: ["F2", "itec", 111.5, 146, DC, "0.50", "4.00…8.00", "3000…6000"],
  AM8122: ["F2", "itec", 133.5, 168, DC, "0.80", "4.00…14.0", "2000…8000"],
  AM8123: ["F2", "itec", 155.5, 190, DC, "1.20", "8.00…15.0", "3000…5000"],
  AM8131: ["F3", "itec", 129, 168, DC, "1.35", "5.00…15.4", "1000…4000"],
  AM8132: ["F3", "itec", 154, 194, DC, "2.40", "8.00…15.0", "1000…2500"],
  AM8133: ["F3", "M23", 180, 229, DC, "3.20", "14.0", "2000"],
  AM8141: ["F4", "itec", 132, 179.5, DC, "2.40", "8.00…16.0", "1000…2500"],
  AM8142: ["F4", "M23", 162, 209.5, DC, "3.90", "15.0", "1500"],
};
export const isAm = (d) => !!d && !!AM_MOTORS[d.id];

/* Other makers: typical sizes only. A servomotor with one connector on top,
 * or a NEMA 23 stepper: 56.4 mm face, holes 47.14 mm apart (a 66.7 mm bolt
 * circle), pilot 38.1 mm, shaft 6.35 mm with a flat; aluminium end caps around
 * a stack of black laminations, and leads instead of a connector. */
const SERVO = { f: 80, r: 5, t: 9, pilot: [70, 3], bc: 90, hole: 6.6, shaft: [19, 36], key: [6, 25, 5, 2.5], con: 24, c: [8, 8], c2: [8, 8], step: [47, 44], cap: 4, len: 132, conn: "itec", k: 1, plain: true };
const STEPPER = { f: 56.4, r: 4, t: 5, pilot: [38.1, 1.6], bc: 66.7, hole: 5.1, shaft: [6.35, 21], key: null, flat: 15, con: 16, c: [5, 5], c2: [5, 5], step: [18, 18], cap: 0, len: 76, conn: null, k: 1.25, plain: true, caps: 10 };
export const isStepper = (d) => /STEP|NEMA/i.test(`${d.id} ${d.name}`);

export function motorSpec(d) {
  const m = AM_MOTORS[d.id];
  if (m) return { ...AM_FLANGE[m[0]], flange: m[0], conn: m[1], len: m[2], lenBrake: m[3], volt: m[4], dc: m[4] === DC, plate: [["M0", `${m[5]} Nm`], ["nN", `${m[7]} min⁻¹`], ["I0", `${m[6]} A`], ["UN", m[4]]] };
  return isStepper(d) ? STEPPER : SERVO;
}

const n2 = (v) => +v.toFixed(2);
const path = (pts, close = true) => `M${pts.map(([x, y]) => `${n2(x)} ${n2(y)}`).join("L")}${close ? "Z" : ""}`;

const STEPS = 24;
/* the feather key while the shaft turns, clockwise seen from the shaft end, so
 * it comes over the top towards the viewer. Its outline (rounded ends) at each
 * step: `body` from where the flanks leave the shaft, `top` its outer face,
 * `near` while it is on the viewer's side. A stepper's flat works the same. */
function shaftSweep(g) {
  const R = g.shaft[0] / 2, sl = g.shaft[1];
  if (!g.key && !g.flat) return null;
  const [b, l, gap, up] = g.key || [R * 1.6, g.flat, 0, 0], r = b / 2, x1 = gap - sl, x0 = x1 + l;
  const base = g.key ? Math.sqrt(R * R - r * r) : R * 0.6, top = g.key ? R + up : R * 0.6;
  const ends = g.key ? [0, 30, 60, 90].map((a) => [r - r * Math.cos(a * RAD), r * Math.sin(a * RAD)]) : [[0, r]];
  const xs = [...ends.map(([dx, s]) => [x1 + dx, s]), ...ends.map(([dx, s]) => [x0 - dx, s]).reverse()];
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const a = (360 * i / STEPS + 62) * RAD, cos = Math.cos(a), sin = Math.sin(a), w = Math.abs(sin);
    const band = (p, q) => [...xs.map(([x, s]) => [x, Math.min(-p * cos, -q * cos) - s * w]), ...xs.map(([x, s]) => [x, Math.max(-p * cos, -q * cos) + s * w]).reverse()];
    return { body: band(base, top), top: band(top, top), near: sin > 0 };
  });
}

const CACHE = new Map();
/* everything there is to draw, in mm, plus the matrix to pixels and the
 * connection points */
export function motorFace(d) {
  const hit = CACHE.get(d.id);
  if (hit) return hit;
  const g = motorSpec(d), h = g.f / 2, L = g.len, k = g.k, C = g.conn ? AM_CONN[g.conn] : null;
  const s0 = L - g.step[0], s1 = L - g.step[1], raise = g.raise || 0, top = -h - raise, P = g.pocket;
  const [c, c2, sl] = [g.c, g.c2, g.shaft[1]];
  const F = { g, k, L, h, top, body: [], seams: [] };

  /* a length of housing: rows of [x, upper channel, lower channel, height
   * gained]. The side face stands proud of the two channels. */
  const strip = (rows, skin, inset = 0) => {
    const last = rows.length - 1, row = (y, cut = 0) => rows.map(([x, ...s], i) => [i === last ? x - cut : x, y(...s)]);
    const rim = row((ct, cb, up) => -h - up), foot = row(() => h), edge = row((ct, cb, up) => -h - up + ct, inset), low = row((ct, cb) => h - cb, inset);
    return { skin, hull: path([...rim, ...foot.reverse()]), side: path([...edge, ...[...low].reverse()]), edge: path(edge, false), low: path(low, false), rim: path(rim, false) };
  };
  if (g.caps) {
    const m = g.t + g.caps, flat = (a, b, x) => [[a, x, x, 0], [b, x, x, 0]];
    F.body.push(strip(flat(m, s0, c[0] + 0.8), "lam"), strip(flat(0, m, c[0]), "alu"), strip(flat(s0, L, c[0]), "alu"));
    for (let x = m + 1.6; x < s0 - 0.8; x += 1.6) F.seams.push({ x, o: 0.45 });
  } else {
    F.body.push(strip([
      ...(P ? [[g.t, P[0], P[0], 0], [P[1], P[0], P[0], 0], [P[2], ...c, 0]] : [[g.t, ...c, 0]]),
      [s0, ...c, 0], ...(raise ? [[s0, 2.3, c[1], 2.3]] : []), [s1, ...c2, raise], [L, ...c2, raise],
    ], "paint", Math.min(1, g.cap)));
    F.seams.push({ x: s0, o: 0.8 }, { x: s1, y: top, o: 0.3 });
    if (P) F.seams.push({ x: P[2], o: 0.5 });
    if (g.cap > 1) F.seams.push({ x: L - g.cap, y: top, o: 0.8 });
  }
  F.turn = shaftSweep(g);
  if (g.eyes) F.eyes = [g.eyes[0], L - g.eyes[1]];
  // type plate, on the side face right behind the flange (not on other makes)
  if (!g.plain) {
    const s = g.flange === "F1" ? 0.62 : 1, mid = (-h + c[0] + h - c[1]) / 2;
    F.plate = { x: (P ? P[2] : g.t) + 2.5 + (g.flange === "F3" ? 0 : 3), y: mid - 12.25 * s, s };
  }

  // connector. On the F1 motors the raised housing takes up part of its base.
  let mouth = null;
  if (C) {
    const sink = raise ? 5 : 0, x = L - g.con;
    F.conn = { C, x, y: top, sink, ax: C.ax - sink };
    mouth = [x + C.fwd + C.ring[1], top - F.conn.ax];
  }

  // pixels: the box around it all, with the contact view below the connector
  const M = 3, R = C && !g.plain ? { itec: 20, M23: 21, M40: 24 }[g.conn] : 0;
  const high = Math.max(h + raise, C ? -mouth[1] + C.d / 2 : 0, g.eyes ? h + 36.6 : 0);
  const X = (x) => (x + sl) * k + M, Y = (y) => (y + high) * k + M;
  F.matrix = [k, 0, 0, k, X(0), Y(0)].map((v) => +v.toFixed(4));
  const box = R ? { cx: Math.max(X(L) + R + 7, X(mouth[0])), cy: Math.max(Y(h) - R, Y(mouth[1] + C.ring[0] / 2) + R + 5) } : null;
  const row = C ? 4 : 5; // other makes: a row of points below the housing
  F.W = Math.ceil(Math.max(X(L), C ? X(mouth[0]) : 0, box ? box.cx + R : 0) + M);
  F.H = Math.ceil(Math.max(Y(h), box ? box.cy + R : Y(h) + 23) + M);

  // connection points. The order is fixed: saved wires refer to it.
  const pts = [], point = (x, y, o) => pts.push({ x: n2(x), y: n2(y), size: 5.5, ...o });
  const tips = { U: "motor phase U", V: "motor phase V", W: "motor phase W", "⏚": "PE — protective earth", "BR+": "holding brake +", "BR−": "holding brake −", "OCT+": "feedback OCT + (or temperature +)", "OCT−": "feedback OCT − (or temperature −)" };
  const order = ["U", "V", "W", "⏚"];
  if (C) {
    const len = C.ring[1] * k;
    point(X(mouth[0]), Y(mouth[1]), {
      label: "OCT", port: "oct", size: 9, face: true, sock: "mot", hit: { c: [n2(X(mouth[0]) - len / 2), n2(Y(mouth[1]))], r: n2(Math.max(9, C.ring[0] * 0.55 * k)) },
      // the mating plug, in line with the connector (see MotorPlug)
      mot: { d: n2(C.plug[0] * k), l: n2(C.plug[1] * k), over: n2(len * 0.86) },
      tip: g.plain ? "Motor connector — power and feedback in one cable to the drive" : `Motor connector (${C.name}) — One Cable Technology: power and feedback in one cable to the drive`,
    });
  } else {
    // a stepper has leads instead of a connector; the point stays for old wires
    point(X(L - g.con / 2), Y(0), { label: "OCT", port: "oct", size: 9, tip: "Motor cable to the drive" });
  }
  const below = (i) => [X(L) - 10 - (row - 1 - i) * 15, Y(h) + 14];
  if (!C) {
    // the first three were U, V, W once; B2 comes last to keep saved wires
    [["A1", 0], ["A2", 1], ["B1", 2], ["⏚", 4], ["B2", 3]].forEach(([lb, i]) => point(...below(i), { label: lb, role: lb === "⏚" ? "pe" : null, tip: lb === "⏚" ? `⏚ — ${tips[lb]}` : `${lb} — motor winding ${lb[0]}` }));
  } else if (!box) {
    order.forEach((lb, i) => point(...below(i), { label: lb, role: lb === "⏚" ? "pe" : "ac", tip: `${lb} — ${tips[lb]}` }));
  } else {
    const { cx, cy } = box, mx = X(mouth[0]) - 1.5, dx = mx - cx;
    F.pins = { cx: n2(cx), cy: n2(cy), r: R, name: C.name, lead: [[mx, Y(mouth[1] + C.ring[0] / 2) + 1], [mx, cy - Math.sqrt(R * R - dx * dx) - 1]].map((q) => q.map(n2)), blind: C.blind.map(([a, b]) => [n2(cx + a * R), n2(cy + b * R)]), list: [] };
    for (const lb of [...order, "BR+", "BR−", "OCT+", "OCT−"]) {
      const [no, a, b, lx, ly] = C.pins[lb], x = cx + a * R, y = cy + b * R;
      F.pins.list.push({ lb, no, x: n2(x), y: n2(y), big: order.includes(lb), at: lx === undefined ? null : [n2(cx + lx * R), n2(cy + ly * R)] });
      point(x, y, { label: lb, role: lb === "⏚" ? "pe" : order.includes(lb) ? "ac" : null, face: true, hit: { c: [n2(x), n2(y)], r: 5 }, tip: `Contact ${no} — ${tips[lb]}` });
    }
  }
  F.pts = pts;
  CACHE.set(d.id, F);
  return F;
}
/* geometry for freeGeom (copies: callers may annotate the points) */
export function motorLayout(d) {
  const F = motorFace(d);
  return { W: F.W, H: F.H, pts: F.pts.map((p) => ({ ...p })) };
}

/* catalog entries of the Beckhoff motors */
export const amCatalog = () => Object.entries(AM_MOTORS).map(([id, [fl, conn, len, lenB, volt, m0, i0, n]]) => {
  const F = motorFace({ id });
  return {
    id, name: `Servomotor ${m0} Nm, ${volt === DC ? "48 V DC" : volt === AC2 ? "230 V AC" : "400 V AC"}`, fn: "drv", free: true, kind: "motor", fw: F.W, fh: F.H,
    motion: true, motorDc: volt === DC, io: null, ch: 0, w: 0, ebus: 0,
    desc: `${id.startsWith("AM81") ? "AM8100 servomotor for compact drive technology" : "AM8000 synchronous servomotor"}, ${volt}: up to ${m0} Nm at standstill, ${i0} A, rated ${n} min⁻¹ by winding. Flange ${fl} (${AM_FLANGE[fl].f} mm, ${AM_FLANGE[fl].holes || 4} holes Ø ${AM_FLANGE[fl].hole} mm on a ${AM_FLANGE[fl].bc} mm circle), shaft Ø ${AM_FLANGE[fl].shaft[0]} × ${AM_FLANGE[fl].shaft[1]} mm, ${len} mm long (${lenB} mm with brake). ${AM_CONN[conn].name} connector: One Cable Technology, or open leads`,
  };
});
