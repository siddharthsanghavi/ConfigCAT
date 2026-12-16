/* The motor drawings: sizes from Beckhoff's dimension drawings, contacts from
 * the manual's pin tables, and a point order that saved projects rely on. */
import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog.js";
import { freeGeom } from "../src/model/geom.js";
import { AM_CONN, AM_FLANGE, AM_MOTORS, isAm, isStepper, motorFace } from "../src/model/motors.js";
import { motorDrives } from "../src/model/motion.js";

const motors = CATALOG.filter((d) => d.kind === "motor");
const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const labels = (d) => freeGeom(d).pts.map((p) => p.label);

describe("motors", () => {
  it("has the whole AM8000 and AM8100 range and the other makers' motors", () => {
    expect(motors.filter(isAm).length).toBe(36);
    expect(motors.filter((d) => !isAm(d)).length).toBe(7);
  });

  it.each(motors.map((d) => [d.id, d]))("%s: drawing, size and points", (id, d) => {
    const F = motorFace(d), g = freeGeom(d);
    expect([d.fw, d.fh]).toEqual([F.W, F.H]);
    expect([g.W, g.H]).toEqual([F.W, F.H]);
    // saved wires refer to a point by its place in this list
    const want = isStepper(d) ? ["OCT", "A1", "A2", "B1", "⏚", "B2"] : ["OCT", "U", "V", "W", "⏚"];
    expect(labels(d).slice(0, want.length)).toEqual(want);
    for (const p of g.pts) {
      expect(p.tip).toBeTruthy();
      expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(g.W);
      expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(g.H);
    }
    // contacts stay far enough apart to be clicked one by one
    const small = g.pts.filter((p) => !p.port);
    small.forEach((a, i) => small.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(6)));
    // nothing in the drawing is undefined or NaN
    expect(JSON.stringify(F)).not.toMatch(/NaN|undefined/);
  });

  it.each(Object.entries(AM_MOTORS))("%s: data", (id, [fl, conn, len, lenBrake, volt, torque]) => {
    expect(AM_FLANGE[fl]).toBeTruthy();
    expect(id[4]).toBe(String(Number(fl[1]))[0]); // AM80x1: x is the flange size
    expect(lenBrake).toBeGreaterThan(len);
    expect(volt).toMatch(id.startsWith("AM81") ? /V DC/ : /V AC/);
    expect(byId[id].name).toContain(`${torque} Nm`);
    expect(labels(byId[id]).slice(5)).toEqual(["BR+", "BR−", "OCT+", "OCT−"]);
    expect(Object.keys(AM_CONN[conn].pins).length).toBe(8);
  });

  it("lies flat, seen from the side and to scale", () => {
    const F = motorFace(byId.AM8031), [a, b, c, d, x0, y0] = F.matrix, k = F.g.k;
    expect([a, b, c, d]).toEqual([k, 0, 0, k]); // no slant, no turn
    expect([F.g.f, F.L, F.g.shaft, F.g.pilot[0]]).toEqual([72, 129, [14, 30], 60]);
    // the 30 mm shaft sticks out to the left, level with the motor's middle
    expect(x0 - 30 * k).toBeGreaterThanOrEqual(0);
    expect(y0 + 36 * k).toBeLessThanOrEqual(F.H);
  });

  it.each(motors.filter(isAm).map((d) => [d.id, d]))("%s: connector and contact view stay clear of the housing", (id, d) => {
    const F = motorFace(d), [k, , , , x0, y0] = F.matrix, { C } = F.conn, P = F.pins;
    const rear = x0 + F.L * k, foot = y0 + F.h * k, oct = F.pts[0];
    // the cable plugs in from the right, above the housing and past its rear
    expect(oct.x).toBeGreaterThan(rear);
    expect(oct.y + (C.ring[0] / 2) * k).toBeLessThan(y0 + F.top * k + 1);
    // the round view sits in the corner below it, and ends where the motor ends
    expect(P.cx - P.r).toBeGreaterThan(rear);
    expect(P.cy - P.r).toBeGreaterThan(oct.y + (C.ring[0] / 2) * k);
    expect(P.cy + P.r).toBeCloseTo(foot, 0);
    // the cable comes down past it: it bends 22 px beyond the plug
    expect(oct.x + oct.mot.l + 22).toBeGreaterThan(P.cx + P.r + 4);
    // the type plate fits on the side face, between flange and rear housing
    const w = 53 * F.plate.s, h = 24.5 * F.plate.s;
    expect(F.plate.x).toBeGreaterThan(F.g.t);
    expect(F.plate.x + w).toBeLessThan(F.L - F.g.step[0]);
    expect(F.plate.y).toBeGreaterThan(-F.h + F.g.c[0]);
    expect(F.plate.y + h).toBeLessThan(F.h - F.g.c[1]);
  });

  it("turns the key all the way round: half of it facing the viewer", () => {
    const { turn } = motorFace(byId.AM8031), n = turn.length - 1, mid = (s) => s.top.reduce((t, p) => t + p[1], 0) / s.top.length;
    const flat = (s) => s.top.map((p) => p.map((v) => +v.toFixed(3) || 0));
    expect(flat(turn[n])).toEqual(flat(turn[0]));
    const near = turn.slice(0, -1).filter((s) => s.near).length;
    expect(near).toBeGreaterThanOrEqual(11); expect(near).toBeLessThanOrEqual(13);
    // seen from the shaft end it turns clockwise: down on the viewer's side, up behind
    turn.slice(0, -1).forEach((s, i) => { if (s.near === turn[i + 1].near) expect(mid(turn[i + 1]) > mid(s)).toBe(s.near); });
    // every step has the same number of points, or the animation would jump
    expect(new Set(turn.flatMap((s) => [s.top.length, s.body.length])).size).toBe(1);
  });

  it("a stepper follows the terminal its windings are wired to", () => {
    const pos = { t: { d: byId.EL7041, geom: { pts: [{ label: "A1" }] } }, m: { d: byId["ADC-SURESTEP-MOT"], geom: freeGeom(byId["ADC-SURESTEP-MOT"]), free: true } };
    expect([...(motorDrives([{ a: { uid: "t", pt: 0 }, b: { uid: "m", pt: 5 } }], pos).get("m") || [])]).toEqual(["t"]);
  });
});
