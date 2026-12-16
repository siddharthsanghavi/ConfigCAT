import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { EP_SPEC, EP_PX_PER_MM, epFace, epLayout } from "../src/model/epbox.js";
import { freeGeom } from "../src/model/geom.js";
import { buildStation, freeSlaveChannels, isSlaveKind } from "../src/sim/station.js";
import { validateStation } from "../src/validate.js";
import { pointGeom } from "../src/model/geom.js";
import { WIRES } from "../src/model/wires.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const k = EP_PX_PER_MM;
const SIG = ["di", "do", "ai", "ao"];
const sigPts = (id) => epLayout(byId[id]).pts.filter((p) => SIG.includes(p.role));

// the first two sockets, by the kind of EtherCAT connection
const BUS = { m8: ["m8net", "X40", "X41"], d: ["m12net", "X40", "X41"], p: ["m8p", "X50", "X51"], "m8>p": ["m8net", "X40", "X50"],
  "p>m8": ["m8p", "X50", "X41"], b17: ["b17", "X70", "X71"], b23: ["b23", "X70", "X71"], pn: ["m8net", "X101", "X001"] };
const ODD = { "EP9128-0021": ["m8net", "X01", "X08"], "EP9521-0020": ["m8net", "X1", "X3"] };

describe.each(Object.keys(EP_SPEC))("%s", (id) => {
  const d = byId[id], s = EP_SPEC[id];
  it("is in the catalog at its real size (2.2 px / mm)", () => {
    expect(d?.kind).toBe("epbox");
    expect([d.fw, d.fh]).toEqual([Math.round((s.w + 2 * s.lead) * k), Math.round(s.h * k)]);
  });
  it("draws every socket inside the housing, with its pins inside the insert", () => {
    const F = epFace(d);
    for (const so of [...F.bus, ...F.pwr, ...F.socks]) {
      const r = Math.max(so.ro, so.hex || 0);
      expect(so.x - r).toBeGreaterThan(-0.01); expect(so.x + r).toBeLessThan(s.w + 0.01);
      expect(so.y - r).toBeGreaterThan(-0.01); expect(so.y + r).toBeLessThan(s.h + 0.01);
      for (const [dx, dy, pr] of so.pins) expect(Math.hypot(dx, dy) + pr).toBeLessThanOrEqual(so.ri + 1e-9);
    }
  });
  it("puts every connection point on the housing, EtherCAT IN / OUT first", () => {
    const g = freeGeom(d);
    for (const p of g.pts) {
      expect(p.face).toBe(true);
      expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(d.fw);
      expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(d.fh);
    }
    const bus = ODD[id] || BUS[s.bus];
    if (!bus) { expect(d.passive).toBe(true); expect(g.pts).toHaveLength(0); return; }
    expect(g.pts.slice(0, 2).map((p) => p.label)).toEqual(bus.slice(1));
    expect(g.pts[0].port).toBe(bus[0]);
  });
  it("gives the simulator one channel per signal point, numbered in order", () => {
    const chans = freeSlaveChannels(d, freeGeom(d).pts);
    const pts = sigPts(id);
    expect(chans).toHaveLength(pts.length);
    expect(pts.map((p) => p.chn)).toEqual(pts.map((_, i) => i + 1));
    if (SIG.includes(d.io)) expect(pts.filter((p) => p.role === d.io)).toHaveLength(d.ch);
  });
});

describe("pin faces", () => {
  const pins = (id, i, list = "socks") => epFace(byId[id])[list][i].pins.length;
  it("3-pin M8 for single-channel M8 I/O, 4-pin for EtherCAT and power", () => {
    expect(pins("EP1008-0001", 0)).toBe(3);
    expect(pins("EP2809-0021", 15)).toBe(3);
    expect(pins("EPP2334-0061", 3)).toBe(3);
    expect(pins("EP1008-0001", 0, "bus")).toBe(4);
    expect(pins("EP1008-0001", 1, "pwr")).toBe(4);
    expect(pins("EP7402-0057", 0)).toBe(4); // the roller box's I/O: 4-pin, two channels each
  });
  it("neighbouring 3-pin sockets are turned mirror-wise", () => {
    const F = epFace(byId["EP2809-0021"]);
    const low = (so) => so.pins.find(([, dy]) => dy > 0)[0];
    expect(Math.sign(low(F.socks[0]))).toBe(1);  // left socket: low pin on the right
    expect(Math.sign(low(F.socks[1]))).toBe(-1); // right socket: low pin on the left
  });
  it("5-pin M12, 8-pin encoder, 9-contact OCT", () => {
    expect(pins("EP2008-0002", 0)).toBe(5);
    expect(pins("EP5151-0002", 0)).toBe(8);
    expect(epFace(byId["EP7211-0034"]).socks.find((so) => so.octPin).pins).toHaveLength(9);
  });
});

describe("channel layout", () => {
  it("EP2809-0021 runs 0–7 down the left block and 8–15 down the right", () => {
    const p = sigPts("EP2809-0021");
    expect(p).toHaveLength(16);
    expect(p[0].x).toBeLessThan(30 * k); expect(p[7].x).toBeLessThan(30 * k);
    expect(p[8].x).toBeGreaterThan(30 * k);
    expect(p[0].y).toBeLessThan(p[2].y); expect(p[8].y).toBeLessThan(p[10].y);
  });
  it("EP2008-0002 / EQ2339-0022: two channels per M12, A on pin 4 and B on pin 2", () => {
    for (const id of ["EP2008-0002", "EQ2339-0022"]) {
      const F = epFace(byId[id]), [a, b] = sigPts(id), so = F.socks[0];
      expect(a.x).toBeGreaterThan(so.x * k); expect(a.y).toBeGreaterThan(so.y * k); // pin 4: lower right
      expect(b.x).toBeLessThan(so.x * k); expect(b.y).toBeLessThan(so.y * k);       // pin 2: upper left
      expect(a.hit.half && b.hit.half).toBeTruthy();
    }
  });
  it("EP3182-1002: two M12, each an analog input (pin 2) and a digital output (pin 3)", () => {
    const p = sigPts("EP3182-1002");
    expect(p.map((q) => q.role)).toEqual(["ai", "ai", "do", "do"]);
    expect(p[0].x).toBeLessThan(p[2].x); // pin 2 left of pin 3 on the same socket
  });
  it("EP7041-0002: inputs A / B and the output on the third socket, nothing on the motor sockets", () => {
    const p = sigPts("EP7041-0002");
    expect(p.map((q) => q.role)).toEqual(["di", "di", "do"]);
    expect(new Set(p.map((q) => q.y > 60 * k && q.y < 80 * k))).toEqual(new Set([true]));
  });
  it("EP7402-0057 is landscape with B23 IN / OUT, the X40 junction and 8 channels", () => {
    const L = epLayout(byId["EP7402-0057"]);
    expect(L.W).toBeGreaterThan(L.H);
    expect(L.pts.filter((p) => p.port).map((p) => p.label)).toEqual(["X70", "X71", "X40"]);
    expect(sigPts("EP7402-0057").map((p) => p.role)).toEqual(["di", "di", "di", "di", "do", "do", "do", "do"]);
  });
  it("EP6224-2022 has four IO-Link C/Q points and no plain I/O", () => {
    const pts = epLayout(byId["EP6224-2022"]).pts;
    expect(pts.filter((p) => /C\/Q$/.test(p.label))).toHaveLength(4);
    expect(sigPts("EP6224-2022")).toHaveLength(0);
  });
  it("EP7211-0034 has its OCT motor port and two end-position inputs", () => {
    const pts = epLayout(byId["EP7211-0034"]).pts;
    expect(pts.find((p) => p.port === "oct")?.label).toBe("X20");
    expect(sigPts("EP7211-0034")).toHaveLength(2);
  });
});

describe("the boxes on the network", () => {
  const wireById = Object.fromEntries(WIRES.map((w) => [w.id, w]));
  const rail = ["CX7000", "EL6631"].map((catId, i) => ({ uid: `r${i}`, catId }));
  const free = [["cp", "EP9300-0022"], ["b1", "EP1008-0001"], ["b2", "EP2008-0002"]].map(([uid, catId]) => ({ uid, catId, x: 0, y: 0 }));
  const pos = {};
  rail.forEach((x) => { pos[x.uid] = { d: byId[x.catId], geom: pointGeom(byId[x.catId]) }; });
  free.forEach((x) => { pos[x.uid] = { d: byId[x.catId], geom: freeGeom(byId[x.catId]), free: true }; });
  const pt = (uid, label) => pos[uid].geom.pts.findIndex((p) => p.label === label);
  const w = (type, a, la, b, lb) => ({ id: a + b, type, a: { uid: a, pt: pt(a, la) }, b: { uid: b, pt: pt(b, lb) } });
  const behind = [w("ecm8", "cp", "X101", "b1", "X40"), w("ecm8", "b1", "X41", "b2", "X40")];
  const parts = (wires) => buildStation({ name: "t", rails: [{ items: rail }], free, wires }, byId, pos, wireById).slaves.map((s) => s.part);
  it("boxes behind a PROFINET coupler run once the coupler is cabled to an EL6631", () => {
    expect(parts(behind)).not.toContain("EP1008-0001");
    const on = parts([...behind, { id: "pn", type: "ecm12rj", a: { uid: "r1", pt: 0 }, b: { uid: "cp", pt: pt("cp", "X001") } }]);
    expect(on.filter((id) => id.startsWith("EP"))).toEqual(["EP1008-0001", "EP2008-0002"]);
  });
  it("the power box and the PROFINET couplers are no EtherCAT slaves", () => {
    for (const id of ["EP9208-1035", "EP9300-0022", "ER9320-0022"]) expect(!!isSlaveKind(byId[id])).toBe(false);
    expect(isSlaveKind(byId["EP9224-0037"])).toBe(true);
  });
  it("a TwinSAFE box asks for a logic, and one with a logic inside satisfies it", () => {
    const msgs = (...ids) => validateStation([], [], byId, () => null, ids.map((catId, i) => ({ uid: `f${i}`, catId }))).filter((m) => /FSoE|TwinSAFE/.test(m.msg));
    expect(msgs("EP1908-0002")).toHaveLength(1);
    expect(msgs("EP1908-0002", "EP1918-0002")).toHaveLength(0);
  });
  it("the B17 sockets have their own hybrid cable", () => expect(wireById.ecb17.ec).toBe(true));
});
