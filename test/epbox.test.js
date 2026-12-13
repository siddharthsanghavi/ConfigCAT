import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog";
import { EP_SPEC, EP_PX_PER_MM, epFace, epLayout } from "../src/model/epbox.js";
import { freeGeom } from "../src/model/geom.js";
import { freeSlaveChannels } from "../src/sim/station.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const k = EP_PX_PER_MM;
const SIG = ["di", "do", "ai", "ao"];
const sigPts = (id) => epLayout(byId[id]).pts.filter((p) => SIG.includes(p.role));

describe.each(Object.keys(EP_SPEC))("%s", (id) => {
  const d = byId[id], s = EP_SPEC[id];
  it("is in the catalog at its real size (2.2 px / mm)", () => {
    expect(d?.kind).toBe("epbox");
    expect([d.fw, d.fh]).toEqual([Math.round(s.w * k), Math.round(s.h * k)]);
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
    const bus = { epp: ["m8p", "X1", "X2"], roller: ["b23", "X70", "X71"] }[s.house] || ["m8net", "X40", "X41"];
    expect(g.pts.slice(0, 2).map((p) => p.label)).toEqual(bus.slice(1));
    expect(g.pts[0].port).toBe(bus[0]);
  });
  it("gives the simulator one channel per signal point, numbered in order", () => {
    const chans = freeSlaveChannels(d, freeGeom(d).pts);
    const pts = sigPts(id);
    expect(chans).toHaveLength(d.iolMaster ? 0 : pts.length);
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
