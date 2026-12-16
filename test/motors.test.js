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

  it("is drawn to scale: the AM8031's 72 mm flange and 129 mm body", () => {
    const F = motorFace(byId.AM8031), [a, b, , d] = F.matrix, k = F.g.k;
    // the flange's width and height on screen, undone by the viewing angles
    expect(Math.hypot(a, b) / k).toBeCloseTo(Math.hypot(Math.cos(0.5585), Math.sin(0.5585) * Math.sin(0.3142)), 3);
    expect(d / k).toBeCloseTo(Math.cos(0.3142), 3);
    expect([F.g.f, F.L, F.g.shaft, F.g.pilot[0]]).toEqual([72, 129, [14, 30], 60]);
  });

  it("turns the key all the way round: half of it facing the viewer", () => {
    const { key } = motorFace(byId.AM8031).shaft;
    expect(key[key.length - 1].top.map((p) => p.map((v) => +v.toFixed(3)))).toEqual(key[0].top.map((p) => p.map((v) => +v.toFixed(3))));
    const near = key.slice(0, -1).filter((s) => s.near).length;
    expect(near).toBeGreaterThanOrEqual(11); expect(near).toBeLessThanOrEqual(13);
  });

  it("a stepper follows the terminal its windings are wired to", () => {
    const pos = { t: { d: byId.EL7041, geom: { pts: [{ label: "A1" }] } }, m: { d: byId["ADC-SURESTEP-MOT"], geom: freeGeom(byId["ADC-SURESTEP-MOT"]), free: true } };
    expect([...(motorDrives([{ a: { uid: "t", pt: 0 }, b: { uid: "m", pt: 5 } }], pos).get("m") || [])]).toEqual(["t"]);
  });
});
