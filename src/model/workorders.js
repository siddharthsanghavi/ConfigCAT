/* Work orders (M5): a design, hidden faults, a symptom and a success
 * condition (every fault found). The faults live in doc.sim.faults as
 * usual; doc.workorder marks them hidden and keeps the score. A trainee
 * reports a fault (what kind, which wire or device); a right report
 * repairs it. Open / high-resistance and the two shorts look the same
 * from outside, so either name counts. */
import { BENCHES } from "./benches.js";
import { buildDoc } from "./build.js";

const SAME = { open: "open", hiR: "open", short0: "short", shortPE: "short" };
const norm = (k) => SAME[k] || k;

export const WORK_ORDERS = [
  { id: "wo1", bench: "lamps", title: "WO-101 · Stop lamp dead",
    symptom: "Operator reports the 'stopped' pilot lamp (lamp 2) never lights. The running lamp works.",
    faults: [{ kind: "open", wire: [["r1t3", "Out2"], ["l2", "X1"]] }] },
  { id: "wo2", bench: "conveyor", title: "WO-102 · Belt won't start",
    symptom: "Start is pressed, the stack light goes green, but the belt never runs. No part is on the belt.",
    faults: [{ kind: "stuckOn", uid: "pe2" }] },
  { id: "wo3", bench: "lamps", title: "WO-103 · Whole bench dark",
    symptom: "Nothing lights, no input responds, and the coupler LEDs are dark.",
    faults: [{ kind: "blown", uid: "s1" }] },
  { id: "wo4", bench: "conveyor", title: "WO-104 · Two faults on the conveyor",
    symptom: "The pusher never fires at the end of the belt, and the red light stays off when the belt is stopped.",
    faults: [{ kind: "open", wire: [["r1t3", "Out2"], ["y1", "+"]] }, { kind: "short0", wire: [["r1t3", "Out4"], ["h1", "R"]] }] },
  { id: "wo5", bench: "mains", loto: true, title: "WO-105 · Run lamp out (under lockout)",
    symptom: "The machine runs but the run lamp stays dark. Find the fault, then repair it under lockout: open Q1, lock it, prove dead, repair, restore.",
    faults: [{ kind: "open", wire: [["r1t4", "Out1"], ["l1", "X1"]] }] },
];

/* LOTO steps, in order. A step counts once, the first time it is seen. */
export const LOTO_STEPS = [
  ["isolated", "Isolate: open the main disconnect"],
  ["locked", "Lock off the disconnect"],
  ["proven", "Prove dead with the meter: live, dead, live"],
  ["repaired", "Repair: report every fault"],
  ["restored", "Restore: remove the lock and close the disconnect"],
];

/* the bench document with the work order's faults in, hidden */
export function workOrderDoc(wo, byId, now = new Date().toISOString()) {
  const bench = BENCHES.find((b) => b.id === wo.bench);
  const doc = buildDoc({ ...bench.spec, name: wo.title }, byId);
  const wireAt = ([[ua, la], [ub, lb]]) => {
    const spec = bench.spec.wires;
    const k = spec.findIndex(([[a1, l1], [b1, m1]]) => a1 === ua && l1 === la && b1 === ub && m1 === lb);
    if (k < 0) throw new Error(`${wo.id}: no wire ${ua} ${la} → ${ub} ${lb}`);
    return doc.wires[k].id;
  };
  const faults = wo.faults.map((f) => (f.wire ? { kind: f.kind, wire: wireAt(f.wire) } : { kind: f.kind, uid: f.uid }));
  return { ...doc, sim: { faults, probes: [] }, workorder: { id: wo.id, title: wo.title, symptom: wo.symptom, total: faults.length, found: 0, wrong: 0, startedAt: now,
    ...(wo.loto ? { loto: { steps: {}, flags: [] } } : {}) } };
}

/* a trainee's report: returns the remaining faults and the updated order.
 * On a lockout order, `safe` says the station is isolated, locked and proven
 * dead right now; repairing when it is not is flagged. */
export function reportFault(faults, wo, guess, now = new Date().toISOString(), safe = true) {
  const i = faults.findIndex((f) => norm(f.kind) === norm(guess.kind) &&
    (f.wire ? !!guess.wire && (f.wire === guess.wire || f.wire2 === guess.wire) : !!guess.uid && f.uid === guess.uid));
  if (i < 0) return { hit: false, faults, workorder: { ...wo, wrong: wo.wrong + 1 } };
  const rest = faults.filter((_, k) => k !== i);
  const found = wo.found + 1;
  if (wo.loto) {
    const flags = safe ? wo.loto.flags : [...wo.loto.flags, "Repaired without isolating, locking and proving dead"];
    const steps = found >= wo.total ? { ...wo.loto.steps, repaired: wo.loto.steps.repaired || now } : wo.loto.steps;
    return { hit: true, faults: rest, workorder: { ...wo, found, loto: { steps, flags } } };
  }
  return { hit: true, faults: rest, workorder: { ...wo, found, ...(found >= wo.total ? { doneAt: now } : {}) } };
}

/* Follow the lockout steps from the live state: { isolated, locked, proven }.
 * Returns the same order when nothing changed. */
export function lotoUpdate(wo, { isolated, locked, proven }, now = new Date().toISOString()) {
  if (!wo?.loto || wo.doneAt) return wo;
  const s = wo.loto.steps, n = { ...s };
  if (isolated && !s.isolated) n.isolated = now;
  if (isolated && locked && !s.locked) n.locked = now;
  if (isolated && locked && proven && !s.proven) n.proven = now;
  const done = s.repaired && !isolated && !locked;
  if (done) n.restored = now;
  if (Object.keys(n).length === Object.keys(s).length) return wo;
  return { ...wo, loto: { ...wo.loto, steps: n }, ...(done ? { doneAt: now } : {}) };
}

export function flagLoto(wo, msg) {
  if (!wo?.loto || wo.doneAt || wo.loto.flags.includes(msg)) return wo;
  return { ...wo, loto: { ...wo.loto, flags: [...wo.loto.flags, msg] } };
}

/* 100, less 25 per safety flag, 10 per lockout step skipped, 5 per wrong report */
export function lotoScore(wo) {
  if (!wo?.loto) return null;
  const skipped = LOTO_STEPS.filter(([k]) => !wo.loto.steps[k]).length;
  return Math.max(0, 100 - 25 * wo.loto.flags.length - 10 * (wo.doneAt ? skipped : 0) - 5 * wo.wrong);
}

/* make a work order of the faults injected now (authoring) */
export function authorWorkOrder(title, symptom, faults, now = new Date().toISOString()) {
  return { id: `wo-${now.slice(0, 19).replace(/\D/g, "")}`, title: title.slice(0, 80), symptom: symptom.slice(0, 400), total: faults.length, found: 0, wrong: 0, startedAt: now };
}

export function elapsed(wo, now = Date.now()) {
  const s = Math.max(0, Math.round(((wo.doneAt ? Date.parse(wo.doneAt) : now) - Date.parse(wo.startedAt)) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function sanitizeWorkOrder(raw) {
  if (!raw || typeof raw !== "object" || typeof raw.title !== "string") return null;
  const n = (v) => (Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), 999) : 0);
  const t = (v) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v.slice(0, 30) : null);
  return { id: String(raw.id || "wo").slice(0, 40), title: raw.title.slice(0, 80), symptom: String(raw.symptom || "").slice(0, 400),
    total: n(raw.total), found: n(raw.found), wrong: n(raw.wrong), startedAt: t(raw.startedAt) || new Date(0).toISOString(),
    ...(t(raw.doneAt) ? { doneAt: t(raw.doneAt) } : {}),
    ...(raw.loto && typeof raw.loto === "object" ? { loto: {
      steps: Object.fromEntries(LOTO_STEPS.map(([k]) => [k, t(raw.loto.steps?.[k])]).filter(([, v]) => v)),
      flags: (Array.isArray(raw.loto.flags) ? raw.loto.flags : []).filter((f) => typeof f === "string").slice(0, 20).map((f) => f.slice(0, 120)),
    } } : {}) };
}
