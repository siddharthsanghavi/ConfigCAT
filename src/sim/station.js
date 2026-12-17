/* EtherCAT side of the simulation: which devices the master can reach, in
 * what order, and the process image their channels pack into.
 *
 * E-bus segments come from src/model/ebus.js, the rule set validation and
 * the topology view share. Terminals before any coupler are never on the bus.
 *
 * Reachability is a walk from the master along EtherCAT cabling: a CX masters
 * its own segment; an IPC masters whatever its Ethernet ports are cabled to.
 * With no master in the drawing, a TwinCAT runtime on the engineering PC is
 * assumed on the first coupler whose X1 is free — the usual bench setup. */

import { buildProcessImage, networkToDevice, pdoAddress, variableName } from "@plcsim/ecat/model.js";
import { masterForPart, getMaster } from "../plcsim/masters.js";

const NET_KINDS = new Set(["eth", "fo"]);
const FB_CABLES = new Set(["eth", "fo", "bus"]);
const FB_MASTERS = {
  "PROFINET RT": (d) => d.id === "EL6631",
  "EtherNet/IP": (d) => d.id === "EL6652",
  "PROFIBUS": (d) => ["EL6731", "CX8030", "CX2500-M310"].includes(d.id),
  "Modbus TCP/UDP": (d) => !!d.cx || d.kind === "ipc",
};
const FB_HINT = {
  "PROFINET RT": "an EL6631 PROFINET controller terminal",
  "EtherNet/IP": "an EL6652 EtherNet/IP scanner terminal",
  "PROFIBUS": "an EL6731 PROFIBUS master terminal (or a CX8030 / CX2500-M310)",
  "Modbus TCP/UDP": "the CX or IPC Ethernet port (Modbus TCP client)",
};

export { ebusSegments } from "../model/ebus.js";
import { ebusSegments } from "../model/ebus.js";

/* Channel number (1-based) and role behind a rail terminal's clamp point,
 * from the verified pinout where there is one. */
export function railPointRole(d, label) {
  const n = Number(label);
  // distribution terminals: each clamp's potential from the verified table;
  // b<k> is a free bridge inside the terminal, up / un the + / − contact
  // of an any-voltage part
  if (d.pins) {
    const p = d.pins[n - 1];
    if (!p) return null;
    if (p[0] === "b") return { r: "bridge", b: p };
    return { r: p === "up" ? "p24" : p === "un" ? "gnd" : p, any: p === "up" || p === "un" };
  }
  if (d.dist) return { r: d.dist === "24V" ? "p24" : "gnd" };
  if (!Number.isFinite(n)) return null;
  if (d.pinout) {
    const p = d.pinout[n - 1];
    return p && p.r ? { r: p.r, ch: p.ch, n: d.io === "mix" ? n : p.ch, to: p.to } : null;
  }
  // no pinout: clamp n is channel n, unless the clamp count differs (noSig)
  if (d.io && d.io !== "mix" && !d.noSig && n <= d.ch) return { r: d.io, ch: n, n };
  return null;
}

const SIGNAL = ["di", "do", "ai", "ao"];
/* The I/O channels of a rail terminal, in process-image order. `ch` numbers
 * a channel within its kind (In1, Out1…); `n` keys it within the terminal
 * (`uid:n`). They differ only on mixed terminals (io "mix", e.g. EL1859),
 * whose channels come from the pinout and are keyed by clamp number. */
export function ioChannels(d) {
  if (!d.io) return [];
  if (d.io === "mix") {
    const out = [];
    (d.pinout || []).forEach((p, i) => { if (p && SIGNAL.includes(p.r)) out.push({ r: p.r, ch: p.ch, n: i + 1 }); });
    return out;
  }
  return Array.from({ length: d.ch }, (_, i) => ({ r: d.io, ch: i + 1, n: i + 1 }));
}

// I/O channels a free-standing EtherCAT slave exposes, by connection point
export function freeSlaveChannels(d, pts) {
  const out = [];
  if (d.kind === "epbox") {
    let n = 0;
    pts.forEach((p, i) => { if (p.role && ["di", "do", "ai", "ao"].includes(p.role)) out.push({ pt: i, r: p.role, ch: ++n }); });
  } else if (d.kind === "valvebank" && d.netport) {
    let n = 0;
    pts.forEach((p, i) => { if (p.role === "do") out.push({ pt: i, r: "do", ch: ++n }); });
  }
  return out;
}

// a box without EtherCAT (EP9208-1035) is no slave, nor is a PROFINET coupler box
export const isSlaveKind = (d) => (d.kind === "epbox" && !d.passive && !d.fbc) || (d.kind === "drive" && !d.passive) || (d.kind === "valvebank" && d.netport);

/**
 * Build the EtherCAT view of a design.
 * `pos` is the canvas layout map (uid → { d, geom: { pts }, free }).
 * `runtimeId` overrides the master's runtime profile (must be an EtherCAT master).
 */
export function buildStation(doc, byId, pos, wireById, runtimeId) {
  const rails = doc.rails, free = doc.free || [], wires = doc.wires;
  const segs = ebusSegments(rails, byId);
  const segOf = {};
  segs.forEach((s, si) => s.items.forEach((u) => { segOf[u] = si; }));
  const notes = [];

  // units: an E-bus segment or a free device; EtherCAT cabling links them
  const unitOf = (uid) => (segOf[uid] !== undefined ? `s${segOf[uid]}` : `f${uid}`);
  const adj = {};
  const link = (a, b) => { (adj[a] ||= []).push(b); (adj[b] ||= []).push(a); };
  const netWired = new Set(); // `${uid}:${pt}` with an EtherCAT/Ethernet cable on it
  for (const w of wires) {
    if (!NET_KINDS.has(wireById[w.type]?.net)) continue;
    netWired.add(`${w.a.uid}:${w.a.pt}`); netWired.add(`${w.b.uid}:${w.b.pt}`);
    link(unitOf(w.a.uid), unitOf(w.b.uid));
  }

  // the master: a CX on a rail, else an IPC, else a PC-side runtime
  let master = null;
  const cxSeg = segs.findIndex((s) => s.headD?.cx);
  const ipc = free.find((f) => byId[f.catId]?.kind === "ipc");
  if (cxSeg >= 0) master = { uid: segs[cxSeg].head, part: segs[cxSeg].headD.id, unit: `s${cxSeg}` };
  else if (ipc) master = { uid: ipc.uid, part: ipc.catId, unit: `f${ipc.uid}` };
  else {
    // first coupler with a free X1 — where a laptop's Ethernet cable would go
    const si = segs.findIndex((s) => {
      if (!s.headD?.coupler || s.headD.fbc) return false; // fieldbus couplers: not EtherCAT
      const pts = pos[s.head]?.geom.pts || [];
      const x1 = pts.findIndex((p) => p.label === "X1");
      return x1 >= 0 && !netWired.has(`${s.head}:${x1}`);
    });
    if (si >= 0) {
      master = { uid: null, part: null, unit: `s${si}`, virtual: true };
      notes.push({ level: "info", msg: `No EtherCAT master in the drawing — simulating TwinCAT 3 on the engineering PC, cabled to ${segs[si].headD.id} X1 on rail ${segs[si].ri + 1}.` });
    } else notes.push({ level: "error", msg: "No EtherCAT master: add a CX embedded PC to a rail, or an IPC (C6015…) cabled to the coupler's X1." });
  }
  const placed = master && !master.virtual ? masterForPart(master.part) : null;
  const runtime = getMaster(runtimeId) || placed || getMaster("tc-um");
  if (placed && runtime.family !== placed.family)
    notes.push({ level: "info", msg: `${master.part} runs ${placed.name.split(" · ")[1]} — simulating ${runtime.name} instead, for its scan timing and memory.` });
  if (master && !master.virtual && !placed && !getMaster(runtimeId))
    notes.push({ level: "info", msg: `${master.part} has no runtime profile of its own yet — using ${runtime.name}.` });

  // a free-standing fieldbus coupler (EP9300, ER9320) ends the EtherCAT network:
  // what hangs off its EtherCAT port belongs to the other fieldbus's master
  const gateways = free.filter((f) => byId[f.catId]?.fbc && pos[f.uid]);
  const seen = new Set(gateways.map((f) => `f${f.uid}`));
  // walk outward in cabling order
  const walk = (queue) => {
    const out = [];
    queue = queue.filter((u) => !seen.has(u));
    queue.forEach((u) => seen.add(u));
    while (queue.length) {
      const u = queue.shift();
      out.push(u);
      for (const v of adj[u] || []) if (!seen.has(v)) { seen.add(v); queue.push(v); }
    }
    return out;
  };
  const order = master ? walk([master.unit]) : [];

  // slaves in ring order, each with its PDOs
  const slaves = [];
  const chans = []; // { key, uid, ch, r, slave, name }
  let position = 0;
  const addSlave = (uid, d, channels) => {
    position++;
    const name = `Term${position}`;
    const tx = [], rx = [];
    for (const c of channels) {
      const analog = c.r === "ai" || c.r === "ao";
      const ename = c.r === "di" ? `In${c.ch}` : c.r === "do" ? `Out${c.ch}` : `${c.r.toUpperCase()}${c.ch}`;
      const base = c.r === "di" || c.r === "ai" ? 0x6000 : 0x7000;
      const entry = { index: base + (c.ch - 1) * 0x10, subindex: analog ? 0x11 : 1, name: ename, bitLength: analog ? 16 : 1 };
      (c.r === "di" || c.r === "ai" ? tx : rx).push(entry);
      chans.push({ key: `${uid}:${c.n ?? c.ch}`, uid, ch: c.ch, r: c.r, slave: position, name: `${name}_${ename}` });
    }
    slaves.push({
      position, name, part: d.id, uid,
      txPdos: tx.length ? [{ index: 0x1a00, name: "Inputs", entries: tx }] : [],
      rxPdos: rx.length ? [{ index: 0x1600, name: "Outputs", entries: rx }] : [],
    });
  };
  const reachable = new Set();
  const addUnit = (u) => {
    if (u[0] === "s") {
      const s = segs[+u.slice(1)];
      if (s.headD?.fbc) return; // a fieldbus coupler's station is not on the EtherCAT bus
      for (const uid of s.items) {
        reachable.add(uid);
        const d = pos[uid]?.d;
        // a CX70xx's own I/O (CX7028 interface) is listed like a slave
        if (!d || (d.cx && !d.io) || d.endcap || d.blank) continue;
        addSlave(uid, d, ioChannels(d));
      }
    } else {
      const uid = u.slice(1);
      reachable.add(uid);
      const t = pos[uid]; if (!t) return;
      if (isSlaveKind(t.d)) addSlave(uid, t.d, freeSlaveChannels(t.d, t.geom.pts));
    }
  };
  order.forEach(addUnit);

  // fieldbus couplers (EK9xxx, EK3100): their station runs when a port is
  // cabled to a master of the same protocol that is itself on the bus (an
  // EL6631 / EL6652 / EL6731 terminal) or is the controller (Modbus TCP from
  // the CX / IPC Ethernet port; PROFIBUS from a CX8030 / CX2500-M310). The
  // terminals are then mapped into the process image behind that master.
  const fbLinks = [];
  for (const si in segs) {
    const s = segs[si];
    if (!s.head || !s.headD?.fbc) continue;
    const bus = s.headD.fbc.bus;
    const partners = wires.filter((w) => FB_CABLES.has(wireById[w.type]?.net) && (w.a.uid === s.head || w.b.uid === s.head))
      .map((w) => (w.a.uid === s.head ? w.b.uid : w.a.uid)).filter((u) => pos[u]);
    const isMaster = FB_MASTERS[bus];
    const m = isMaster && partners.find((u) => isMaster(pos[u].d));
    const ok = m && (reachable.has(m) || m === master?.uid);
    fbLinks.push({ si: +si, bus, master: m || null, ok: !!ok, partners });
    if (ok) {
      for (const uid of s.items) {
        reachable.add(uid);
        const d = pos[uid]?.d;
        if (!d || d.endcap || d.blank || d.fbc) continue;
        addSlave(uid, d, ioChannels(d));
      }
    }
  }

  // the same for a free-standing coupler box: the boxes cabled to its EtherCAT
  // port run behind the PROFINET controller on X001 / X002
  for (const f of gateways) {
    const { d, geom } = pos[f.uid], bus = d.fbc.bus, partners = [], behind = [];
    for (const w of wires) {
      const me = w.a.uid === f.uid ? w.a : w.b.uid === f.uid ? w.b : null;
      if (!me || !FB_CABLES.has(wireById[w.type]?.net)) continue;
      const other = me === w.a ? w.b.uid : w.a.uid;
      if (!pos[other]) continue;
      if (/^X00/.test(geom.pts[me.pt]?.label)) partners.push(other); else behind.push(unitOf(other));
    }
    const isMaster = FB_MASTERS[bus], m = partners.find((u) => isMaster(pos[u].d));
    if (m && reachable.has(m)) {
      reachable.add(f.uid);
      walk(behind).forEach(addUnit);
      notes.push({ level: "info", msg: `${d.id} runs over ${bus} from ${pos[m].d.id}; the boxes on its X101 are mapped into the process image behind that master.` });
    } else if (m) notes.push({ level: "warn", msg: `${d.id} is cabled to ${pos[m].d.id}, but that master is not on the EtherCAT bus, so the ${bus} network has no controller.` });
    else notes.push({ level: "warn", msg: `${d.id} is a ${bus} coupler ${partners.length ? `cabled to ${partners.map((u) => pos[u].d.id).join(", ")}, which is not a ${bus} master` : "with no cable to a master"}. Cable its X001 to ${FB_HINT[bus]}.` });
  }

  const network = { name: doc.name, master: runtime.name, cycleTimeUs: runtime.periodMs * 1000, slaves };
  const image = buildProcessImage(network);
  const device = { ...networkToDevice(network, image), name: runtime.name, family: runtime.family,
    overheadUs: runtime.overheadUs + slaves.length * 4, usPerElement: runtime.usPerElement,
    memPerElement: runtime.memPerElement, memPerTag: runtime.memPerTag, memBytes: runtime.memBytes,
    defaultPeriodMs: runtime.periodMs };

  // process-image address per channel
  const vars = [...image.inputs, ...image.outputs];
  for (const c of chans) {
    const ename = c.name.slice(c.name.indexOf("_") + 1);
    const v = vars.find((x) => x.slave === c.slave && x.name === ename);
    if (v) { c.address = pdoAddress(v); c.tag = variableName(v); c.analog = v.bitLength > 1; }
  }
  const strays = segs.filter((s) => !s.head).flatMap((s) => s.items);
  for (const [si, s] of segs.entries()) {
    const fl = fbLinks.find((x) => x.si === si);
    if (fl) {
      const where = `${s.headD.id} on rail ${s.ri + 1}`;
      if (fl.ok) notes.push({ level: "info", msg: `${where} runs over ${fl.bus} from ${pos[fl.master].d.id}; its terminals are mapped into the process image behind that master.` });
      else if (!FB_MASTERS[fl.bus]) notes.push({ level: "info", msg: `${where} is a ${fl.bus} coupler: it publishes to a broker / OPC UA client, which is not simulated, so its terminals are not in the process image.` });
      else if (fl.master) notes.push({ level: "warn", msg: `${where} is cabled to ${pos[fl.master].d.id}, but that master is not on the EtherCAT bus, so the ${fl.bus} network has no controller.` });
      else if (fl.partners.length) notes.push({ level: "warn", msg: `${where} is a ${fl.bus} coupler cabled to ${fl.partners.map((u) => pos[u].d.id).join(", ")}, which is not a ${fl.bus} master. Use ${FB_HINT[fl.bus]}.` });
      else notes.push({ level: "warn", msg: `${where} is a ${fl.bus} coupler with no cable to a master. Cable its X001 to ${FB_HINT[fl.bus]}.` });
    } else if (s.head && !reachable.has(s.head))
      notes.push({ level: "warn", msg: `${s.headD.id} on rail ${s.ri + 1} is not cabled to the master — its terminals are not on the bus. Cable its X1 from the previous station's EK1110 / X2.` });
  }
  const unitUids = (u) => (u[0] === "s" ? segs[+u.slice(1)].items : [u.slice(1)]);
  return { segs, segOf, master, runtime, slaves, chans, image, device, network, reachable, strays, notes, adj, unitUids };
}
