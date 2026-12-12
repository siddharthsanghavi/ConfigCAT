import { CATALOG } from "../src/catalog";
import { pointGeom, freeGeom } from "../src/model/geom.js";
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
