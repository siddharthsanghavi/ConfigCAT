/* Build a wired project document from a readable spec: devices by catalog
 * id, wires by clamp label. Used by the starter benches and work orders (M5).
 *   spec = { name, rails: [[catId…], …], free: [{ uid, catId, rail?, x?, y? }],
 *            wires: [[[uid, label], [uid, label], type?], …], plc? }
 * A rail terminal's I/O clamp can be named by channel: "In3" / "Out2" (the
 * clamp number differs, e.g. EL1008 clamp 2 is input 3).
 * Rail items get uids r<rail>t<n> unless given as { uid, catId }.
 * Free devices without x / y sit in a row right of their rail, bottom-aligned
 * with the terminals. */
import { pointGeom, freeGeom, PX_PER_MM, RAIL_PAD_X, RAIL_TOP, RAIL_GAP, TH } from "./geom.js";
import { railPointRole } from "../sim/station.js";

export function buildDoc(spec, byId) {
  const pos = {};
  const rails = spec.rails.map((items, ri) => ({
    id: `r${ri + 1}`,
    items: items.map((it, k) => {
      const o = typeof it === "string" ? { uid: `r${ri + 1}t${k + 1}`, catId: it } : it;
      const d = byId[o.catId];
      if (!d) throw new Error(`unknown part ${o.catId}`);
      pos[o.uid] = { d, geom: pointGeom(d) };
      return o;
    }),
  }));
  const railEnd = rails.map((r) => RAIL_PAD_X + r.items.reduce((s, it) => s + Math.round(byId[it.catId].w * PX_PER_MM), 0));
  const nextX = railEnd.map((x) => x + 70);
  const free = (spec.free || []).map((f) => {
    const d = byId[f.catId];
    if (!d) throw new Error(`unknown part ${f.catId}`);
    const ri = f.rail ?? 0, g = freeGeom(d);
    let { x, y } = f;
    if (x === undefined) { x = nextX[ri]; nextX[ri] += d.fw + 18; }
    if (y === undefined) y = RAIL_TOP + ri * (TH + RAIL_GAP) + TH - d.fh;
    pos[f.uid] = { d, geom: g };
    return { uid: f.uid, catId: f.catId, x, y };
  });
  const pt = (uid, label) => {
    const P = pos[uid];
    if (!P) throw new Error(`no device ${uid}`);
    const ch = /^(In|Out)(\d+)$/.exec(label);
    const i = ch
      ? P.geom.pts.findIndex((p) => { const r = railPointRole(P.d, p.label); return r && r.r === (ch[1] === "In" ? "di" : "do") && r.ch === +ch[2]; })
      : P.geom.pts.findIndex((p) => p.label === label);
    if (i < 0) throw new Error(`${uid} (${P.d.id}) has no point ${label}`);
    return { i, p: P.geom.pts[i] };
  };
  const wires = (spec.wires || []).map(([[ua, la], [ub, lb], type], k) => {
    const a = pt(ua, la), b = pt(ub, lb);
    const t = type || (a.p.port || b.p.port ? "cat5e" : la === "+" || la === "24V" ? "rd" : la === "\u2212" || la === "0V" ? "bk" : "bu");
    return { id: `w${k + 1}`, type: t, a: { uid: ua, pt: a.i }, b: { uid: ub, pt: b.i } };
  });
  return { name: spec.name, rails, free, wires, ...(spec.plc ? { plc: spec.plc } : {}), ...(spec.sim ? { sim: spec.sim } : {}), ...(spec.hmi ? { hmi: spec.hmi } : {}), ...(spec.machine ? { machine: spec.machine } : {}) };
}
