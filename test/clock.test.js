import { describe, it, expect } from "vitest";
import { createRing, findTrigger, windowOf, toCsv } from "../src/sim/clock.js";

describe("scope ring buffer", () => {
  it("keeps the newest samples, oldest first", () => {
    const r = createRing(4);
    for (let i = 0; i < 6; i++) r.push(i * 10, [i]);
    expect(r.length).toBe(4);
    expect(r.at(0)).toEqual({ t: 20, v: [2] });
    expect(r.at(3)).toEqual({ t: 50, v: [5] });
  });
  it("changing the channel count starts over", () => {
    const r = createRing(4);
    r.push(0, [1]); r.push(1, [1, 2]);
    expect(r.length).toBe(1);
    expect(r.chans).toBe(2);
  });
  it("finds the newest rising and falling edge", () => {
    const r = createRing(16);
    [0, 0, 24, 24, 0, 0, 24, 0].forEach((v, i) => r.push(i, [v]));
    expect(findTrigger(r, 0, 12, "rise")).toBe(6);
    expect(findTrigger(r, 0, 12, "fall")).toBe(7);
    expect(findTrigger(r, 0, 12, "rise", 6)).toBe(2);
  });
  it("windows by time and exports CSV", () => {
    const r = createRing(16);
    for (let i = 0; i < 10; i++) r.push(i * 16, [i % 2 ? 24 : 0, i]);
    expect(windowOf(r, 144, 48).map((s) => s.t)).toEqual([96, 112, 128, 144]);
    const csv = toCsv(r, ["A", "B"]).split("\n");
    expect(csv[0]).toBe("t_ms,A,B");
    expect(csv[2]).toBe("16.000,24,1");
  });
});
