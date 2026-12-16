/* Motors, drawn at an angle from the front as in Beckhoff's pictures: flange
 * and shaft facing the viewer, the body running back, the connector on top.
 *
 * Beckhoff AM8000 (100…480 V AC) and AM8100 (24…48 V DC):
 *  - sizes: the dimension drawing of each flange size in the AM8000 manual
 *    (mm, read off the vector drawings);
 *  - torque, current, speed, length, connector: the product page of each motor;
 *  - contacts: the manual's pin tables and pin views of the itec, M23 and M40
 *    connectors;
 *  - seal, flange screws, warning label, shape of the connector elbow and
 *    colours: by eye from the product pictures.
 * Motors of other makers get the same drawing with plain, typical sizes.
 *
 * The drawing is a parallel projection of the measured body. X runs right
 * along the flange, Y down, Z from the flange face to the rear. Everything is
 * kept in flange millimetres: one mm of depth simply shifts a point by
 * (SX, SY), so discs stay circles and one matrix turns it all into pixels. */
const RAD = Math.PI / 180, AZ = 32 * RAD, EL = 18 * RAD;
const EX = [Math.cos(AZ), Math.sin(AZ) * Math.sin(EL)];
const EY = [0, Math.cos(EL)];
const EZ = [Math.sin(AZ), -Math.cos(AZ) * Math.sin(EL)];
export const SX = EZ[0] / EX[0], SY = (EZ[1] - EX[1] * SX) / EY[1];
const DEPTH = Math.hypot(EZ[0], EZ[1]); // length of one mm of depth on screen
const TILT = Math.cos(AZ) * Math.cos(EL); // how round a disc on the axis looks
// a surface whose normal points along (nx, ny) within the flange plane faces the viewer
export const facesViewer = (nx, ny) => nx * Math.sin(AZ) * Math.cos(EL) - ny * Math.sin(EL) > 0;

/* f: flange square, r its corner radius, t its thickness · pilot [Ø, height],
 * rim: inner Ø of its raised edge · bc, hole: bolt circle and hole Ø ·
 * shaft [Ø, length] · key [width, length, gap to the shaft end, height] ·
 * con: connector centre from the rear · c / c2: depth of the stepped corner
 * channels along the stator / the rear housing [top, bottom], changing between
 * step[0] and step[1] from the rear · pocket [depth, from, to]: deeper channel
 * behind the flange that leaves room for the screw heads · cap: rear cover ·
 * raise: how much higher the rear housing is · label: where the warning label
 * starts · k: px per mm (large motors are drawn smaller to stay manageable) */
export const AM_FLANGE = {
  F1: { f: 40, r: 2, t: 5.5, pilot: [30, 2.5], rim: 0, bc: 46, hole: 4.3, holes: 2, shaft: [8, 25], key: [3, 12, 4, 1.2], bore: 3, con: 15, c: [0, 7.45], c2: [6, 5.4], step: [47, 41], cap: 1, raise: 6, label: 8, k: 1.3 },
  F2: { f: 58, r: 3, t: 7, pilot: [40, 2], rim: 35.2, bc: 63, hole: 5.5, shaft: [9, 20], key: [3, 12, 4, 1.2], bore: 3, con: 23.5, c: [11.2, 11.2], c2: [9, 9], step: [45, 38], cap: 4, label: 14, k: 1.2 },
  F3: { f: 72, r: 4, t: 7, pilot: [60, 2.5], rim: 54.8, bc: 75, hole: 6, shaft: [14, 30], key: [5, 20, 5, 2], bore: 5, con: 23.5, c: [11.9, 11.9], c2: [9.5, 9.5], step: [48.4, 41.4], pocket: [15.2, 19.1, 23], cap: 4, label: 25, k: 1.1 },
  F4: { f: 87, r: 6, t: 8, pilot: [80, 3], rim: 74, bc: 100, hole: 7, shaft: [19, 40], key: [6, 30, 5, 2.5], bore: 6, con: 24.5, c: [14.1, 14.1], c2: [10.9, 10.9], step: [46, 39], cap: 4.9, label: 18, k: 1 },
  F5: { f: 104, r: 8, t: 9, pilot: [95, 3.5], rim: 88.8, bc: 115, hole: 9, shaft: [24, 50], key: [8, 40, 5, 3], bore: 8, con: 24.5, c: [19.3, 19.3], c2: [15.2, 15.2], step: [46, 39], cap: 5, label: 22, k: 0.9 },
  F6: { f: 142, r: 9, t: 12, pilot: [130, 3.5], rim: 123.6, bc: 165, hole: 11, shaft: [32, 58], key: [10, 45, 6.5, 3], bore: 12, con: 28.5, c: [22, 22], c2: [17.4, 17.4], step: [56.3, 49.4], cap: 5.4, label: 36, k: 0.75 },
  F7: { f: 194, r: 10, t: 14, pilot: [180, 4], rim: 171.6, bc: 215, hole: 13.5, shaft: [38, 80], key: [10, 70, 5, 3], bore: 12, con: 29.5, c: [31.5, 31.5], c2: [27.7, 27.7], step: [57.5, 50.3], cap: 6.7, label: 60, k: 0.62 },
};

/* The rotatable connector ("power box"): an elbow on a square base, turned to
 * point backwards. base [side, height] · neck [side, up to height] · w: half
 * width of the elbow's front · d: barrel Ø · ax: height of its axis above the
 * motor · fwd / back: reach from its centre towards the cable / the flange ·
 * ring [Ø, length] · plug: mating plug [Ø, length] (by eye) · pins: the
 * manual's pin view as [number, x, y] in shares of the radius, plus a place
 * for the name where the contacts sit close together */
export const AM_CONN = {
  itec: {
    name: "itec", base: [25, 8], w: 8.6, d: 20, ax: 15.1, fwd: 32.5, back: 9, ring: [18, 11.5], plug: [19, 44],
    pins: { U: ["A", -0.5, -0.5], W: ["B", 0, -0.71], V: ["C", 0.5, -0.5], "BR+": ["1", 0.78, 0], "BR−": ["2", 0.55, 0.55], "OCT+": ["3", -0.55, 0.55], "OCT−": ["4", -0.78, 0], "⏚": ["⏚", 0, 0.78] },
    blind: [[0, 0]],
  },
  M23: {
    name: "M23 speedtec", base: [25, 3], neck: [21, 10], w: 9.6, d: 28.4, ax: 27.15, fwd: 24.5, back: 13, ring: [22, 18.2], plug: [26, 52],
    // the four small contacts are spread a little so that each can be wired
    pins: { U: ["A", -0.66, -0.06], V: ["B", -0.34, -0.6], W: ["C", 0.34, -0.6], "⏚": ["D", 0.66, -0.06], "OCT−": ["E", 0.42, 0.46, 0.46, 0.27], "BR+": ["G", 0, -0.02, 0, -0.2], "OCT+": ["H", 0, 0.72, 0, 0.54], "BR−": ["L", -0.42, 0.46, -0.46, 0.27] },
    blind: [[0, 0.34]],
  },
  M40: {
    name: "M40 speedtec", base: [37.7, 5], neck: [32, 15.5], w: 15.6, d: 45.8, ax: 38.9, fwd: 48.5, back: 20.1, ring: [38, 23.4], plug: [44, 62],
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
 * circle), pilot 38.1 mm, shaft 6.35 mm; aluminium end caps around a stack of
 * black laminations, and leads instead of a connector. */
const SERVO = { f: 80, r: 5, t: 9, pilot: [70, 3], rim: 63, bc: 90, hole: 6.6, shaft: [19, 36], key: [6, 25, 5, 2.5], bore: 6, con: 24, c: [8, 8], c2: [8, 8], step: [47, 44], cap: 4, len: 132, conn: "itec", k: 1, seal: "#2A2D31", plain: true };
const STEPPER = { f: 56.4, r: 4, t: 5, pilot: [38.1, 1.6], rim: 0, bc: 66.7, hole: 5.1, shaft: [6.35, 21], key: null, flat: true, bore: 0, con: 16, c: [5, 5], c2: [5, 5], step: [18, 18], cap: 0, len: 76, conn: null, k: 1.25, seal: null, plain: true, caps: 10 };
export const isStepper = (d) => /STEP|NEMA/i.test(`${d.id} ${d.name}`);

export function motorSpec(d) {
  const m = AM_MOTORS[d.id];
  if (m) return { ...AM_FLANGE[m[0]], flange: m[0], conn: m[1], len: m[2], lenBrake: m[3], volt: m[4], dc: m[4] === DC, seal: m[0] === "F1" ? null : "#4A2419" };
  return isStepper(d) ? STEPPER : SERVO;
}

const n2 = (v) => +v.toFixed(2);
// a point of the motor, in flange millimetres
const Q = (x, y, z = 0) => [x + SX * z, y + SY * z];
const path = (pts, close = true) => `M${pts.map(([x, y]) => `${n2(x)} ${n2(y)}`).join("L")}${close ? "Z" : ""}`;
// a round bar along the motor axis: from depth z0 (nearer the viewer) to z1
const bar = (x, y, r, z0, z1) => {
  const [ax, ay] = Q(x, y, z0), [bx, by] = Q(x, y, z1), l = Math.hypot(bx - ax, by - ay) || 1;
  const nx = (-(by - ay) / l) * r, ny = ((bx - ax) / l) * r;
  return `M${n2(ax + nx)} ${n2(ay + ny)}L${n2(bx + nx)} ${n2(by + ny)}A${n2(r)} ${n2(r)} 0 0 0 ${n2(bx - nx)} ${n2(by - ny)}L${n2(ax - nx)} ${n2(ay - ny)}A${n2(r)} ${n2(r)} 0 0 0 ${n2(ax + nx)} ${n2(ay + ny)}Z`;
};
// outline of a convex solid: the hull of its corners
const hull = (pts) => {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const q of list) { while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop(); out.push(q); }
    return out.slice(0, -1);
  };
  return path([...half(p), ...half(p.reverse())]);
};
// an upright box standing on the motor: half sides a (across) and b (along)
const block = (a, b, yTop, yBot, z) => ({
  front: path([Q(-a, yTop, z - b), Q(a, yTop, z - b), Q(a, yBot, z - b), Q(-a, yBot, z - b)]),
  right: path([Q(a, yTop, z - b), Q(a, yTop, z + b), Q(a, yBot, z + b), Q(a, yBot, z - b)]),
  top: path([Q(-a, yTop, z - b), Q(a, yTop, z - b), Q(a, yTop, z + b), Q(-a, yTop, z + b)]),
});

const STEPS = 24;
/* the feather key while the shaft turns: its outline at each step, and whether
 * that side of the shaft faces the viewer */
function keySweep(g) {
  const [b, l, gap, up] = g.key, R = g.shaft[0] / 2, z1 = -(g.shaft[1] - gap), z0 = z1 + l;
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const a = (360 * i / STEPS + 14) * RAD, nx = Math.sin(a), ny = -Math.cos(a), tx = -ny, ty = nx;
    const at = (side, rad, z) => Q(nx * rad + tx * side, ny * rad + ty * side, z);
    const o = R + up, right = facesViewer(tx, ty) ? 1 : -1; // the flank that shows
    return {
      top: [at(-b / 2, o, z1), at(b / 2, o, z1), at(b / 2, o, z0), at(-b / 2, o, z0)],
      flank: [at((right * b) / 2, R * 0.94, z1), at((right * b) / 2, o, z1), at((right * b) / 2, o, z0), at((right * b) / 2, R * 0.94, z0)],
      end: [at(-b / 2, R * 0.9, z1), at(b / 2, R * 0.9, z1), at(b / 2, o, z1), at(-b / 2, o, z1)],
      near: facesViewer(nx, ny),
    };
  });
}

const CACHE = new Map();
/* everything there is to draw, in flange millimetres, plus the matrix to
 * pixels and the connection points */
export function motorFace(d) {
  const hit = CACHE.get(d.id);
  if (hit) return hit;
  const g = motorSpec(d), h = g.f / 2, L = g.len, k = g.k, C = g.conn ? AM_CONN[g.conn] : null;
  const s0 = L - g.step[0], s1 = L - g.step[1], raise = g.raise || 0;
  // the body from the front: [z, top channel, bottom channel, height gained]
  const P = g.pocket;
  const rows = [
    ...(P ? [[g.t, P[0], P[0], 0], [P[1], P[0], P[0], 0], [P[2], g.c[0], g.c[1], 0]] : [[g.t, g.c[0], g.c[1], 0]]),
    [s0, g.c[0], g.c[1], 0], [s1, g.c2[0], g.c2[1], raise], [L, g.c2[0], g.c2[1], raise],
  ];
  const strip = (st, skin = "paint") => {
    const row = (fn) => st.map((s) => fn(...s));
    const face = (A, B) => path([...row(A), ...row(B).reverse()]);
    // lines stop just short of the rear, or their square ends would stick out
    const line = (A) => path(st.map(([z, ...s], i) => A(i === st.length - 1 ? z - 0.8 : z, ...s)), false);
    const edge = (z, ct, cb, up) => Q(h, -h - up + ct, z), rim = (z, ct, cb, up) => Q(h - ct, -h - up, z), nook = (z, ct, cb, up) => Q(h - ct, -h - up + ct, z), foot = (z, ct, cb) => Q(h, h - cb, z);
    return {
      skin,
      under: face((z, ct, cb) => Q(h - cb, h - cb, z), (z, ct, cb) => Q(h - cb, h, z)),
      side: face(edge, foot), ledge: face(nook, edge), step: face(rim, nook),
      top: face((z, ct, cb, up) => Q(-h + ct, -h - up, z), rim),
      edge: line(edge), rim: line(rim), nook: line(nook), foot: line(foot),
    };
  };
  // a joint seen across the top, down the channel and down the side
  const ring = (z, ct, cb, up = 0) => path([Q(-h + ct, -h - up, z), Q(h - ct, -h - up, z), Q(h - ct, -h - up + ct, z), Q(h, -h - up + ct, z), Q(h, h - cb, z)], false);
  const F = { g, k, L, body: [], seams: [] };
  if (g.caps) {
    // stepper: end caps in bare aluminium, laminations between them
    const at = (z0, z1, c) => [[z0, c, c, 0], [z1, c, c, 0]], m = g.t + g.caps;
    F.body.push(strip(at(s0, L, g.c[0]), "alu"), strip(at(m, s0, g.c[0] + 0.8), "lam"), strip(at(g.t, m, g.c[0]), "alu"));
    for (let z = m + 2; z < s0 - 1; z += 2.4) F.seams.push({ d: ring(z, g.c[0] + 0.8, g.c[1] + 0.8), o: 0.35 });
  } else {
    F.body.push(strip(rows));
    F.seams.push({ d: ring(s0, g.c[0], g.c[1]), o: 0.35 });
    if (P) F.seams.push({ d: ring(P[2], g.c[0], g.c[1]), o: 0.25 });
    if (g.cap) F.seams.push({ d: ring(L - g.cap, g.c2[0], g.c2[1], raise), o: 0.55 });
  }

  // flange: the plate as a stack of outlines, its two straight edges on top
  F.flange = {
    depth: Array.from({ length: 5 }, (_, i) => Q(0, 0, g.t * (1 - i / 5))),
    edgeR: path([Q(h, -h + g.r, 0), Q(h, -h + g.r, g.t), Q(h, h - g.r, g.t), Q(h, h - g.r, 0)]),
    edgeT: path([Q(-h + g.r, -h, 0), Q(-h + g.r, -h, g.t), Q(h - g.r, -h, g.t), Q(h - g.r, -h, 0)]),
  };
  const at = (r, deg) => [r * Math.cos(deg * RAD), r * Math.sin(deg * RAD)];
  const two = g.holes === 2;
  F.holes = (two ? [225, 45] : [45, 135, 225, 315]).map((a) => at(g.bc / 2, a));
  F.screws = g.plain ? [] : (two ? [315, 135] : [45, 135, 225, 315].map((a) => a + 13)).map((a) => at((g.bc / 2) * (two ? 1 : 0.93), a));
  F.pilotZ = Q(0, 0, -g.pilot[1]);

  // shaft, with the collar it carries through the seal
  const [sd, sl] = g.shaft;
  F.shaft = { r: sd / 2, bar: bar(0, 0, sd / 2, -sl, 0), end: Q(0, 0, -sl), key: g.key ? keySweep(g) : null };
  if (g.seal) F.shaft.collar = { d: bar(0, 0, sd * 0.6, -g.pilot[1] - sd * 0.22, 0), c: Q(0, 0, -g.pilot[1] - sd * 0.22), r: sd * 0.6 };

  // connector
  const yTop = -h - raise;
  if (C) {
    const zc = L - g.con, p = C.base[0] / 2, r = C.d / 2, rr = C.ring[0] / 2;
    // on the F1 motors part of the base is the raised housing itself
    const yAx = -h - (raise ? 16 : C.ax), yB = yTop - (raise ? 3 : C.base[1]);
    const yN = C.neck ? yTop - C.neck[1] : yB, zf = zc - C.back, zm = zc + C.fwd, ze = zm + C.ring[1];
    const q = p - 2.7;
    // the elbow's front: upright sides and a rounded top, level with the barrel
    const w = C.w, yt = yAx - r * 0.94, flat = w * 0.34, drop = w * 0.95;
    const arch = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 90 * RAD; return [flat + (w - flat) * Math.sin(a), yt + drop * (1 - Math.cos(a))]; });
    const front = [...arch, [w, yN], [-w, yN], ...arch.map(([x, y]) => [-x, y]).reverse()];
    const zb = zc + C.back * 0.75; // rear of the upright part
    const z0 = zc - C.back * 0.42; // the barrel starts here, behind the elbow's front
    F.conn = {
      C, yAx, r, zf, yN,
      base: block(p, p, yB, yTop, zc),
      neck: C.neck ? block(C.neck[0] / 2, C.neck[0] / 2, yN, yB, zc) : null,
      // the base in front of the elbow, drawn again over the barrel
      apron: path([Q(-p, yB, zc - p), Q(p, yB, zc - p), Q(p, yB, zf), Q(-p, yB, zf)]),
      screws: [[1, 1], [-1, -1], [1, -1]].map(([a, b]) => Q(a * q, yB, zc + b * q)), sr: p * 0.14,
      elbow: hull([...front.map(([x, y]) => Q(x, y, zf)), ...front.map(([x, y]) => Q(x, y, zb))]),
      front: path(front.map(([x, y]) => Q(x, y, zf))), face: Q(0, yAx, zf),
      // the barrel, a little slimmer at the end that carries the ring
      tail: bar(0, yAx, Math.min(r, rr + 1.6), zc, zm), body: bar(0, yAx, r, z0, zm - C.fwd * 0.3),
      bodyEnd: [...Q(0, yAx, z0), r],
      ribs: [-8, 10, 28, 46, 64].map((a) => path([Q(r * Math.cos(a * RAD), yAx - r * Math.sin(a * RAD), z0 + C.fwd * 0.2), Q(r * Math.cos(a * RAD), yAx - r * Math.sin(a * RAD), zm - C.fwd * 0.34)], false)),
      ring: bar(0, yAx, rr, zm - 1, ze),
      notch: [0, 24, 48, 72].map((a) => path([Q(rr * Math.cos(a * RAD), yAx - rr * Math.sin(a * RAD), zm + C.ring[1] * 0.45), Q(rr * Math.cos(a * RAD), yAx - rr * Math.sin(a * RAD), ze - 0.6)], false)),
      mouth: Q(0, yAx, ze), mid: Q(0, yAx, (zm + ze) / 2),
    };
  }
  // the warning label on top: hot surface, and no hammering on the shaft
  if (!g.plain) {
    F.label = { z: g.label + 20, y: -h };
    if (g.flange === "F7") F.eyes = [Q(-50, -h, 44), Q(50, -h, L - 82.5)]; // threads for lifting eyes
  }

  // pixels: the box around it all
  const px = ([x, y]) => [x * EX[0] * k, (x * EX[1] + y * EY[1]) * k];
  const ext = [[-h, -h, 0], [-h, h, 0], [h, h, 0], [h, yTop, L], [h, h, L], [-h, yTop, L], [-sd / 2, sd / 2, -sl]].map((q) => px(Q(...q)));
  if (C) {
    const r = C.d / 2, [nx, ny] = F.conn.bodyEnd, [mx, my] = F.conn.mouth, rr = C.ring[0] / 2;
    ext.push(px([nx - r, ny - r]), px([nx, ny - r]), px([nx + r, ny - r]), px([mx, my - rr]), px([mx + rr * 0.7, my - rr * 0.7]), px([mx + rr, my]));
  }
  const R = C && !g.plain ? { itec: 20, M23: 21, M40: 24 }[g.conn] : 0; // contact view, px
  const pts = [];
  const pin0 = px(Q(h - g.c[1], h, g.t)); // where the lower edge of the body starts
  const base = px([h, h])[1];
  let box = null;
  if (R) {
    // below the body, clear of it: the body's lower edge rises to the right
    const cy = pin0[1] + R * 0.35, cx = pin0[0] + ((R + 3) * DEPTH - (cy - pin0[1]) * EZ[0]) / -EZ[1];
    box = { cx, cy, r: R };
    ext.push([cx + R, cy + R + 1]);
  } else {
    const cy = base + 13, cx = pin0[0] + 14;
    box = { cx, cy, row: true };
    ext.push([cx + (C ? 56 : 71), cy + 9]);
  }
  const M = 3, x0 = Math.min(...ext.map((q) => q[0])) - M, y0 = Math.min(...ext.map((q) => q[1])) - M;
  F.W = Math.ceil(Math.max(...ext.map((q) => q[0])) + M - x0);
  F.H = Math.ceil(Math.max(...ext.map((q) => q[1])) + M - y0);
  F.matrix = [EX[0] * k, EX[1] * k, 0, EY[1] * k, -x0, -y0].map((v) => +v.toFixed(4));
  const to = (q) => { const p = px(q); return [p[0] - x0, p[1] - y0]; };

  // connection points. The order is fixed: saved wires refer to it.
  const point = (x, y, o) => pts.push({ x: n2(x), y: n2(y), size: 5.5, ...o });
  const tips = { U: "motor phase U", V: "motor phase V", W: "motor phase W", "⏚": "PE — protective earth", "BR+": "holding brake +", "BR−": "holding brake −", "OCT+": "feedback OCT + (or temperature +)", "OCT−": "feedback OCT − (or temperature −)" };
  const order = ["U", "V", "W", "⏚"];
  if (C) {
    const [mx, my] = to(F.conn.mouth), [cx, cy] = to(F.conn.mid);
    point(mx, my, {
      label: "OCT", port: "oct", size: 9, face: true, sock: "mot", hit: { c: [n2(cx), n2(cy)], r: n2(Math.max(9, C.ring[0] * 0.55 * k)) },
      // the mating plug, in line with the connector (see MotorPlug)
      mot: { ux: EZ[0] / DEPTH, uy: EZ[1] / DEPTH, d: n2(C.plug[0] * k * 0.95), l: n2(C.plug[1] * k * DEPTH), over: n2(C.ring[1] * k * DEPTH * 0.6), tilt: TILT },
      tip: g.plain ? "Motor connector — power and feedback in one cable to the drive" : `Motor connector (${C.name}) — One Cable Technology: power and feedback in one cable to the drive`,
    });
  } else {
    // a stepper has leads instead of a connector; the point stays for old wires
    const [x, y] = to(Q(h, -h * 0.3, L - g.con));
    point(x, y, { label: "OCT", port: "oct", size: 9, tip: "Motor cable to the drive" });
  }
  if (!C) {
    // the first three were U, V, W once; B2 comes last to keep saved wires
    [["A1", 0], ["A2", 1], ["B1", 2], ["⏚", 4], ["B2", 3]].forEach(([lb, i]) => point(box.cx - x0 + i * 15, box.cy - y0, { label: lb, role: lb === "⏚" ? "pe" : null, tip: lb === "⏚" ? `⏚ — ${tips[lb]}` : `${lb} — motor winding ${lb[0]}` }));
  } else if (box.row) {
    order.forEach((lb, i) => point(box.cx - x0 + i * 15, box.cy - y0, { label: lb, role: lb === "⏚" ? "pe" : "ac", tip: `${lb} — ${tips[lb]}` }));
  } else {
    const cx = box.cx - x0, cy = box.cy - y0;
    F.pins = { cx: n2(cx), cy: n2(cy), r: R, name: C.name, blind: C.blind.map(([a, b]) => [n2(cx + a * R), n2(cy + b * R)]), list: [] };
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
    desc: `${id.startsWith("AM81") ? "AM8100 servomotor for compact drive technology" : "AM8000 synchronous servomotor"}, ${volt}: up to ${m0} Nm at standstill, ${i0} A, rated ${n} min⁻¹ by winding. Flange ${fl} (${AM_FLANGE[fl].f} mm), shaft Ø ${AM_FLANGE[fl].shaft[0]} × ${AM_FLANGE[fl].shaft[1]} mm, ${len} mm long (${lenB} mm with brake). ${AM_CONN[conn].name} connector: One Cable Technology, or open leads`,
  };
});
