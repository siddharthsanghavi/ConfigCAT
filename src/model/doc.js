import { sanitizeCheckout } from "./checkout.js";
import { sanitizeWorkOrder } from "./workorders.js";
import { sanitizeHmi } from "./hmi.js";
import { sanitizeMachine } from "./machine.js";
/* The project document: { v, name, rails, wires, free, plc?, sim? }.
 *
 * sanitizeDoc accepts anything read from storage or a file and returns a
 * clean current-version doc (or null): unknown parts and dangling wires are
 * dropped, renamed parts follow their new id, and older versions migrate.
 *
 * Versions
 *   1 (v0.1, no `v` field): name, rails, wires, free, plc
 *   2 (v0.2): adds `v` and an optional `sim` block for saved simulation
 *     state (faults, meter probes); unknown keys inside it are dropped. */

import { CATALOG } from "../catalog";
import { wireById } from "./wires.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
export const DOC_V = 2;
export const DEF_NAME = "Untitled station";
export const cleanName = (s) => (typeof s === "string" ? s.trim().slice(0, 60) : "");

// ladder rungs: { id, comment, elements: [ { id, op, ops[] } | { id, type: "branch", paths: [[...]] } ] }
function sanitizeRungs(rs) {
  const node = (n, depth) => {
    if (!n || typeof n !== "object" || depth > 8) return null;
    const id = typeof n.id === "string" ? n.id.slice(0, 24) : null;
    if (!id) return null;
    if (n.type === "branch") return { id, type: "branch", paths: (Array.isArray(n.paths) ? n.paths : []).slice(0, 16).map((p) => list(p, depth + 1)) };
    if (typeof n.op !== "string" || !/^[A-Z_]{2,8}$/.test(n.op)) return null;
    return { id, op: n.op, ops: (Array.isArray(n.ops) ? n.ops : []).slice(0, 8).map((o) => String(o ?? "").slice(0, 64)) };
  };
  const list = (a, depth) => (Array.isArray(a) ? a : []).slice(0, 64).map((n) => node(n, depth)).filter(Boolean);
  return rs.slice(0, 500).filter((r) => r && typeof r.id === "string")
    .map((r) => ({ id: r.id.slice(0, 24), comment: typeof r.comment === "string" ? r.comment.slice(0, 200) : "", elements: list(r.elements, 0) }));
}

// SFC chart: { steps: [{ id, name, initial, actions: [{ q, target }] }], transitions: [{ id, from, to, cond }] }
function sanitizeChart(c) {
  const str = (v, n) => String(v ?? "").slice(0, n);
  const steps = (Array.isArray(c.steps) ? c.steps : []).slice(0, 300).filter((s) => s && typeof s.id === "string")
    .map((s) => ({ id: str(s.id, 24), name: str(s.name, 32), initial: !!s.initial,
      actions: (Array.isArray(s.actions) ? s.actions : []).slice(0, 32).filter((a) => a && ["N", "S", "R", "P", "C"].includes(a.q))
        .map((a) => ({ q: a.q, target: str(a.target, 64) })) }));
  const ids = new Set(steps.map((s) => s.id));
  const transitions = (Array.isArray(c.transitions) ? c.transitions : []).slice(0, 600)
    .filter((t) => t && typeof t.id === "string" && ids.has(t.from) && ids.has(t.to))
    .map((t) => ({ id: str(t.id, 24), from: t.from, to: t.to, cond: str(t.cond, 400) }));
  return { steps, transitions };
}

// FBD blocks: { id, type, x, y, tag, ins: { pin: { src: {b,p} | null, lit, inv } } }
function sanitizeBlocks(bs) {
  const str = (v, n) => String(v ?? "").slice(0, n);
  return bs.slice(0, 500).filter((b) => b && typeof b.id === "string" && /^[A-Z_]{2,8}$/.test(b.type || ""))
    .map((b) => ({ id: str(b.id, 24), type: b.type, x: Math.round(+b.x || 0), y: Math.round(+b.y || 0), tag: str(b.tag, 64),
      ...(Array.isArray(b.pins) ? { pins: b.pins.slice(0, 16).map((x) => str(x, 12)) } : {}),
      ins: Object.fromEntries(Object.entries(b.ins && typeof b.ins === "object" ? b.ins : {}).slice(0, 16).map(([pin, w]) => [str(pin, 12), {
        src: w?.src && typeof w.src.b === "string" ? { b: str(w.src.b, 24), p: str(w.src.p, 12) } : null,
        lit: str(w?.lit, 64), inv: !!w?.inv }])) }));
}

// saved simulation state: plain records only, capped so a corrupt file
// can't blow up memory
function sanitizeSim(raw, uids, wireIds) {
  if (!raw || typeof raw !== "object") return undefined;
  const list = (a) => (Array.isArray(a) ? a.slice(0, 500) : []);
  const faults = list(raw.faults).filter((f) => f && typeof f.kind === "string" &&
    ((f.wire && wireIds.has(f.wire)) || (f.uid && uids.has(f.uid))))
    .map((f) => ({ kind: f.kind.slice(0, 24), ...(f.wire ? { wire: f.wire, ...(f.wire2 && wireIds.has(f.wire2) ? { wire2: f.wire2 } : {}) } : { uid: f.uid }) }));
  const probes = list(raw.probes).filter((p) => p && uids.has(p.uid) && Number.isFinite(p.pt))
    .map((p) => ({ uid: p.uid, pt: p.pt, lead: p.lead === "com" ? "com" : "v" }));
  const locks = [...new Set(list(raw.locks).filter((u) => typeof u === "string" && uids.has(u)))];
  return faults.length || probes.length || locks.length ? { faults, probes, ...(locks.length ? { locks } : {}) } : undefined;
}

// accept only known parts / resolvable wire endpoints from stored or loaded JSON
// parts renamed after a catalog check (board 06): old id -> current id
const RENAMED = { EL7222: "EL7211-0010",
  // power supplies before the beckhoff.com check (2026-12-12): nearest real part
  "PS1011-2401": "PS1111-2402-0002", "PS1011-2405": "PS1021-2405-0000", "PS1011-2410": "PS1011-2410-0000",
  "PS1021-2420": "PS1011-2420-0000", "PS2001-4810": "PS2001-4810-0000", "PS3011-2410": "PS2031-2410-0000",
  "PS3021-2420": "PS3031-2420-0001", "PS3021-2440": "PS3031-2440-0000",
  // there is no AX8100: the 20 A supply module is the AX8620 (2026-12-16)
  AX8100: "AX8620",
  // general entries that became one drawn part, and phased-out ones (2026-12-18)
  "SIEMENS-3RT": "SIEMENS-3RT2015", "SIEMENS-3RV": "SIEMENS-3RV2011", "SIEMENS-3RW": "SIEMENS-3RW30", "SIEMENS-3RW44": "SIEMENS-3RW55",
  "SIEMENS-3NP": "SIEMENS-3NP1", "SIEMENS-3NP1-BASE": "SIEMENS-3NP1",
  "EATON-DILM-STD": { catId: "EATON-DILM", variant: "7" }, "EATON-FAZ-B": "EATON-FAZ", "EATON-FAZ-3P": { catId: "EATON-FAZ", variant: "3" },
  "ADC-FUJI-CONT": { catId: "ADC-FUJI-SC", variant: "09" } };
const renamed = (it) => { const to = it && RENAMED[it.catId]; return to ? (typeof to === "string" ? { ...it, catId: to } : { ...it, catId: to.catId, variant: it.variant ?? to.variant }) : it; };
export function sanitizeDoc(raw) {
  // a file from a newer version still loads; what this version does not
  // know about is dropped below
  if (!raw || !Array.isArray(raw.rails)) return null;
  const rails = raw.rails.map((r, i) => ({
    id: r?.id || `r${i + 1}`,
    items: (Array.isArray(r?.items) ? r.items : [])
      .map(renamed)
      .filter((it) => it && it.uid && byId[it.catId]),
  }));
  const free = (Array.isArray(raw.free) ? raw.free : []).map(renamed).filter(
    (f) => f && f.uid && byId[f.catId]?.free && Number.isFinite(f.x) && Number.isFinite(f.y)
  );
  const uids = new Set();
  rails.forEach((r) => r.items.forEach((it) => uids.add(it.uid)));
  free.forEach((f) => uids.add(f.uid));
  const wires = (Array.isArray(raw.wires) ? raw.wires : []).filter(
    (w) => w && w.id && w.a && w.b && wireById[w.type] && uids.has(w.a.uid) && uids.has(w.b.uid)
  );
  const plc = raw.plc && typeof raw.plc === "object" ? {
    code: typeof raw.plc.code === "string" ? raw.plc.code.slice(0, 200000) : undefined,
    runtime: typeof raw.plc.runtime === "string" ? raw.plc.runtime : undefined,
    lang: ["LD", "FBD", "SFC"].includes(raw.plc.lang) ? raw.plc.lang : undefined,
    sfc: raw.plc.sfc && typeof raw.plc.sfc === "object" && JSON.stringify(raw.plc.sfc).length < 400000 ? sanitizeChart(raw.plc.sfc) : undefined,
    fbd: Array.isArray(raw.plc.fbd) && JSON.stringify(raw.plc.fbd).length < 400000 ? sanitizeBlocks(raw.plc.fbd) : undefined,
    ld: Array.isArray(raw.plc.ld) && JSON.stringify(raw.plc.ld).length < 400000 ? sanitizeRungs(raw.plc.ld) : undefined,
  } : undefined;
  const sim = sanitizeSim(raw.sim, uids, new Set(wires.map((w) => w.id)));
  // panel: the enclosure chosen in the Panel view (an id string only)
  // panel: enclosure id, door positions (mm) of operators, operators kept off the door
  let panel = null;
  if (raw.panel && typeof raw.panel === "object") {
    const pr = raw.panel, door = {};
    const fuids = new Set(free.map((f) => f.uid));
    if (pr.door && typeof pr.door === "object")
      for (const [u, p] of Object.entries(pr.door))
        if (fuids.has(u) && Number.isFinite(p?.x) && Number.isFinite(p?.y)) door[u] = { x: Math.round(p.x), y: Math.round(p.y) };
    const off = Array.isArray(pr.off) ? pr.off.filter((u) => fuids.has(u)) : [];
    panel = {
      ...(typeof pr.encl === "string" ? { encl: pr.encl.slice(0, 40) } : {}),
      ...(Object.keys(door).length ? { door } : {}), ...(off.length ? { off } : {}),
    };
    if (!Object.keys(panel).length) panel = null;
  }
  // panels (v0.2 multi-panel): names, enclosure, rail ids, door positions, off-door list
  const railIdSet = new Set(rails.map((r) => r.id));
  const fu = new Set(free.map((f) => f.uid));
  const panels = (Array.isArray(raw.panels) ? raw.panels : []).filter((p) => p && typeof p.id === "string").slice(0, 50).map((p) => {
    const pos = (o) => {
      const out = {};
      if (o && typeof o === "object")
        for (const [u, q] of Object.entries(o))
          if (fu.has(u)) out[u] = q && Number.isFinite(q.x) && Number.isFinite(q.y) ? { x: Math.round(q.x), y: Math.round(q.y) } : null;
      return out;
    };
    const door = pos(p.door), plate = pos(p.plate);
    return {
      id: p.id.slice(0, 40), name: (typeof p.name === "string" && p.name.trim() ? p.name : "CP").slice(0, 24),
      ...(typeof p.encl === "string" ? { encl: p.encl.slice(0, 40) } : {}),
      rails: (Array.isArray(p.rails) ? p.rails : []).filter((r) => railIdSet.has(r)),
      door, ...(Object.keys(plate).length ? { plate } : {}),
      ...(p.glands && typeof p.glands === "object" ? { glands: Object.fromEntries(Object.entries(p.glands)
        .filter(([k, v]) => typeof k === "string" && k.length < 80 && /^M(12|16|20|25|32|40)$/.test(v)).slice(0, 500)) } : {}), off: (Array.isArray(p.off) ? p.off : []).filter((u) => fu.has(u)),
      ...(p.acc && typeof p.acc === "object" ? { acc: Object.fromEntries(Object.entries(p.acc)
        .filter(([k, n]) => /^\d{7}$/.test(k) && Number.isInteger(n) && n > 0 && n < 1000)) } : {}),
    };
  });
  if (panels.length) panel = null;
  const checkout = sanitizeCheckout(raw.checkout);
  const workorder = sanitizeWorkOrder(raw.workorder);
  const hmi = sanitizeHmi(raw.hmi);
  const machine = sanitizeMachine(raw.machine);
  return { v: DOC_V, name: cleanName(raw.name) || DEF_NAME, rails, wires, free, ...(plc ? { plc } : {}), ...(sim ? { sim } : {}), ...(panel ? { panel } : {}), ...(panels.length ? { panels } : {}), ...(checkout ? { checkout } : {}), ...(workorder ? { workorder } : {}), ...(hmi ? { hmi } : {}), ...(machine ? { machine } : {}) };
}

// counts what sanitizeDoc threw away, so an import can say so out loud
export function droppedBy(raw, clean) {
  if (!raw || !clean) return null;
  const rawItems = (Array.isArray(raw.rails) ? raw.rails : []).reduce((n, r) => n + (Array.isArray(r?.items) ? r.items.length : 0), 0);
  const items = clean.rails.reduce((n, r) => n + r.items.length, 0);
  const free = (Array.isArray(raw.free) ? raw.free : []).length - clean.free.length;
  const wires = (Array.isArray(raw.wires) ? raw.wires : []).length - clean.wires.length;
  const unknown = [...new Set([
    ...(Array.isArray(raw.rails) ? raw.rails : []).flatMap((r) => (Array.isArray(r?.items) ? r.items : [])),
    ...(Array.isArray(raw.free) ? raw.free : []),
  ].filter((x) => x?.catId && !byId[x.catId] && !RENAMED[x.catId]).map((x) => x.catId))];
  const n = (rawItems - items) + Math.max(0, free) + Math.max(0, wires);
  return n > 0 ? { n, unknown } : null;
}
