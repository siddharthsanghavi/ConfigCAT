import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { pointGeom, freeGeom } from "../src/model/geom.js";
import { wireById } from "../src/model/wires.js";
import { buildStation } from "../src/sim/station.js";
import { buildCircuit, solveCircuit, readCircuit } from "../src/sim/electrical.js";
import { applyFaults, faultedDoc } from "../src/sim/faults.js";
import { CELL, CELL_WIRES } from "../scripts/shots/scenes.mjs";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));

// the hero cell (README / docs shots) wired as the app's wire tool wires it
export function heroDoc() {
  const pos = {};
  CELL.rails.forEach((r, ri) => r.items.forEach((it) => {
    const d = byId[it.catId]; pos[it.uid] = { d, geom: pointGeom(d), ri, x: 0, y: 0 };
  }));
  CELL.free.forEach((f) => { const d = byId[f.catId]; pos[f.uid] = { d, geom: freeGeom(d), x: f.x, y: f.y }; });
  const pt = (uid, label) => {
    const i = pos[uid].geom.pts.findIndex((p) => p.label === label);
    if (i < 0) throw new Error(`${uid} has no point ${label}`);
    return { uid, pt: i, p: pos[uid].geom.pts[i] };
  };
  const wires = CELL_WIRES.map(([[ua, la], [ub, lb]], k) => {
    const a = pt(ua, la), b = pt(ub, lb);
    const type = a.p.port || b.p.port ? (la === "OCT" ? "oct" : "cat5e") : la === "+" ? "rd" : la === "−" ? "bk" : "bu";
    return { id: `w${k}`, type, a: { uid: a.uid, pt: a.pt }, b: { uid: b.uid, pt: b.pt }, la, lb };
  });
  return { doc: { ...CELL, wires }, pos };
}

describe("hero cell nets", () => {
  const { doc, pos } = heroDoc();
  const station = buildStation(doc, byId, pos, wireById, undefined);
  const cir = buildCircuit(doc, byId, pos, wireById, station);
  const sol = solveCircuit(cir, { act: {}, outputs: new Map() });
  const node = (e) => `${e.uid}:${e.pt}`;
  const field = doc.wires.filter((w) => !wireById[w.type].net);

  it("every field wire joins its two ends into one net", () => {
    expect(field.length).toBe(12); // 17 wires less 4 EtherCAT cables and the OCT motor cable
    expect(field.filter((w) => w.type === "rd")).toHaveLength(2);
    for (const w of field) expect(sol.find(node(w.a)), `${w.la} → ${w.lb}`).toBe(sol.find(node(w.b)));
  });
  it("network cables carry no electrical net", () => {
    for (const w of doc.wires.filter((x) => wireById[x.type].net)) expect(cir.wired.has(node(w.a))).toBe(false);
  });
  it("24 V feed wires sit at +24 V, 0 V wires at 0 V", () => {
    for (const w of field.filter((x) => x.type === "rd")) expect(sol.level(node(w.a))).toBe("p24");
    for (const w of field.filter((x) => x.type === "bk")) expect(sol.level(node(w.a))).toBe("gnd");
  });
  it("e-stop loop: clock outputs reach the safe inputs through the closed NC contacts", () => {
    const loops = field.filter((w) => w.a.uid === "u8" || w.b.uid === "u8");
    expect(loops).toHaveLength(4);
    for (const w of loops) expect(sol.level(node(w.a))).toBe("p24");
  });
  it("no shorts in the hero cell", () => {
    expect(sol.shorts).toHaveLength(0);
  });
});

describe("fault injection on the hero cell", () => {
  const { doc, pos } = heroDoc();
  const station = buildStation(doc, byId, pos, wireById, undefined);
  const clean = buildCircuit(doc, byId, pos, wireById, station);
  const run = (faults, st = {}) => {
    const d2 = faultedDoc(doc, faults);
    const cir = applyFaults(d2 === doc ? clean : buildCircuit(d2, byId, pos, wireById, station), faults);
    const sol = solveCircuit(cir, { act: {}, outputs: new Map(), ...st });
    return { cir, sol, rd: readCircuit(cir, sol) };
  };
  const wire = (ua, la, ub) => doc.wires.find((w) => w.a.uid === ua && w.la === la && w.b.uid === ub);
  const feed1 = wire("f1", "+", "u1");
  const node = (e) => `${e.uid}:${e.pt}`;

  it("clean: both couplers powered", () => {
    const { rd } = run([]);
    expect(rd.powered.u1).toBe(true);
    expect(rd.powered.u20).toBe(true);
  });
  it("open 24 V feed: station 1 coupler loses power, station 2 keeps it", () => {
    const { rd } = run([{ kind: "open", wire: feed1.id }]);
    expect(rd.powered.u1).toBe(false);
    expect(rd.powered.u20).toBe(true);
  });
  it("high-resistance joint acts as open under load", () => {
    expect(run([{ kind: "hiR", wire: feed1.id }]).rd.powered.u1).toBe(false);
  });
  it("short to 0 V on the 24 V feed overloads the supply", () => {
    const { sol } = run([{ kind: "short0", wire: feed1.id }]);
    expect(sol.overload.has("f1")).toBe(true);
    expect(sol.level(node(feed1.a))).not.toBe("p24");
  });
  it("short to PE behaves as short to 0 V", () => {
    expect(run([{ kind: "shortPE", wire: feed1.id }]).sol.overload.has("f1")).toBe(true);
  });
  it("blown supply fuse: nothing is powered", () => {
    const { rd } = run([{ kind: "blown", uid: "f1" }]);
    expect(rd.powered.u1).toBe(false);
    expect(rd.powered.u20).toBe(false);
  });
  it("sensor stuck on drives its input with no target; stuck off ignores the target", () => {
    const sw = wire("f4", "BK", "u21");
    expect(run([]).sol.level(node(sw.b))).not.toBe("p24");
    expect(run([{ kind: "stuckOn", uid: "f4" }]).sol.level(node(sw.b))).toBe("p24");
    expect(run([], { act: { f4: true } }).sol.level(node(sw.b))).toBe("p24");
    expect(run([{ kind: "stuckOff", uid: "f4" }], { act: { f4: true } }).sol.level(node(sw.b))).not.toBe("p24");
  });
  // the hero cell leaves station 2's Up and the stack light's common unwired; wire them for the output tests
  const upDoc = (() => {
    const pt = (uid, lb) => pos[uid].geom.pts.findIndex((p) => p.label === lb);
    const add = (id, type, a, b) => ({ id, type, a, b });
    return { ...doc, wires: [...doc.wires,
      add("up+", "rd", { uid: "f1", pt: pt("f1", "+") }, { uid: "u20", pt: pt("u20", "+") }),
      add("up-", "bk", { uid: "f1", pt: pt("f1", "−") }, { uid: "u20", pt: pt("u20", "−") }),
      add("tlC", "bk", { uid: "f7", pt: pt("f7", "C") }, { uid: "f1", pt: pt("f1", "−") })] };
  })();
  const runUp = (faults, st = {}) => {
    const d2 = faultedDoc(upDoc, faults);
    const cir = applyFaults(buildCircuit(d2, byId, pos, wireById, station), faults);
    const sol = solveCircuit(cir, { act: {}, outputs: new Map(), ...st });
    return { cir, sol, rd: readCircuit(cir, sol) };
  };
  const ch = (k) => clean.railDo.find((x) => x.uid === "u22" && x.key.endsWith(`:${k}`)) || clean.railDo.filter((x) => x.uid === "u22")[k - 1];

  it("missing Up feed: a commanded output on station 2 has no Up", () => {
    const outputs = new Map([[ch(1).key, true]]);
    expect(runUp([], { outputs }).sol.noUp).not.toContain(ch(1).key);
    expect(runUp([{ kind: "noUp", uid: "u20" }], { outputs }).sol.noUp).toContain(ch(1).key);
  });
  it("swapped wires move the stack-light colours", () => {
    const r = wire("u22", "1", "f7"), y = wire("u22", "2", "f7");
    const outputs = new Map([[ch(1).key, true]]);
    expect(runUp([], { outputs }).rd.lit.f7.R).toBe(true);
    const sw = runUp([{ kind: "swap", wire: r.id, wire2: y.id }], { outputs }).rd.lit.f7;
    expect(sw.R).toBeFalsy();
    expect(sw.Y).toBe(true);
  });
});

describe("load currents", async () => {
  const { loadCurrents, TYPICAL_A } = await import("../src/sim/loads.js");
  const { doc, pos } = heroDoc();
  const station = buildStation(doc, byId, pos, wireById, undefined);
  const pt = (uid, lb) => pos[uid].geom.pts.findIndex((p) => p.label === lb);
  const d2 = { ...doc, wires: [...doc.wires,
    { id: "up+", type: "rd", a: { uid: "f1", pt: pt("f1", "+") }, b: { uid: "u20", pt: pt("u20", "+") } },
    { id: "up-", type: "bk", a: { uid: "f1", pt: pt("f1", "−") }, b: { uid: "u20", pt: pt("u20", "−") } },
    { id: "tlC", type: "bk", a: { uid: "f7", pt: pt("f7", "C") }, b: { uid: "f1", pt: pt("f1", "−") } }] };
  const cir = buildCircuit(d2, byId, pos, wireById, station);
  const chans = cir.railDo.filter((x) => x.uid === "u22");

  it("nothing on: no load current", () => {
    const sol = solveCircuit(cir, { act: {}, outputs: new Map() });
    expect(loadCurrents(cir, sol).loads).toHaveLength(0);
  });
  it("two stack-light segments on: booked to the 24 V source through the outputs", () => {
    const sol = solveCircuit(cir, { act: {}, outputs: new Map([[chans[0].key, true], [chans[1].key, true]]) });
    const r = loadCurrents(cir, sol);
    expect(r.loads).toHaveLength(2);
    expect(r.unknown).toBe(0);
    expect(r.perSupply.f1).toBeCloseTo(2 * TYPICAL_A.stack);
  });
});

describe("bus faults", async () => {
  const { aliveSlaves, safeopStuck } = await import("../src/sim/faults.js");
  const { doc, pos } = heroDoc();
  const S = buildStation(doc, byId, pos, wireById, undefined);
  const cir = buildCircuit(doc, byId, pos, wireById, S);
  const rd = readCircuit(cir, solveCircuit(cir, { act: {}, outputs: new Map() }));
  const seg = S.segs.find((s) => s.head && s.items.length >= 3);
  const [, first, second] = seg.items;

  it("clean: every terminal of the station is on the bus", () => {
    const alive = aliveSlaves(S, cir, rd, []);
    for (const u of seg.items) expect(alive.has(u)).toBe(true);
  });
  it("an E-bus break drops that terminal and everything after it", () => {
    const alive = aliveSlaves(S, cir, rd, [{ kind: "ebusBreak", uid: second }]);
    expect(alive.has(seg.head)).toBe(true);
    expect(alive.has(first)).toBe(true);
    for (const u of seg.items.slice(seg.items.indexOf(second))) expect(alive.has(u)).toBe(false);
  });
  it("stuck in SAFEOP is per slave", () => {
    const f = [{ kind: "safeop", uid: first }];
    expect(safeopStuck(f, first)).toBe(true);
    expect(safeopStuck(f, second)).toBe(false);
  });
});
