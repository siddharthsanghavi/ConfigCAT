/* Simulation loop: electrical solve → inputs → PLC scan → outputs → solve,
 * once per task cycle, while Simulate is on.
 *
 * EtherCAT state gates the process data the way a master does: inputs are
 * exchanged from SAFEOP up, outputs only in OP, and nothing in INIT/PREOP.
 * A slave the master cannot reach — unpowered, or past a missing cable —
 * keeps its process data at zero whatever state the master asks for. */

import { useEffect, useMemo, useRef, useState } from "react";
import { buildStation, ioChannels } from "./station.js";
import { buildCircuit, solveCircuit, readCircuit } from "./electrical.js";
import { applyFaults, faultedDoc, aliveSlaves, safeopStuck } from "./faults.js";
import { loadCurrents } from "./loads.js";
import { readMeter, meterFuseBlows } from "./meter.js";
import { createRing } from "./clock.js";
import { createPlc, starterProgram } from "./plc.js";
import { canTrip } from "../model/switchgear.js";
import { axesOf, turningMotors } from "../model/motion.js";

// actuators: momentary buttons follow the pointer; everything else toggles
export const actuatorKind = (d) => {
  if (!d) return null;
  if (d.kind === "btn") return d.sel ? "toggle" : "momentary";
  if (["estop", "limit", "sensor", "curtain", "scanner", "breaker", "overload", "disconnect"].includes(d.kind)) return d.analogOut ? null : "toggle";
  // a starter with a fault contact can be tripped by a click
  if (d.kind === "contactor" && canTrip(d)) return "toggle";
  return null;
};

const ESM_RANK = { INIT: 0, PREOP: 1, SAFEOP: 2, OP: 3 };
const RUN_LED = { INIT: false, PREOP: "blink", SAFEOP: "flash", OP: true };

export function useSim({ enabled, doc, byId, pos, wireById, runtimeId, code, main = null, meter, scope }) {
  // scope: [{ src: "pt", uid, pt } | { src: "tag", key }]; sampled every tick into the ring
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const ring = useRef(null);
  if (!ring.current) ring.current = createRing(6000);
  const simTime = useRef(0);
  const [scopeRun, setScopeRun] = useState(true);
  const scopeRunRef = useRef(scopeRun);
  scopeRunRef.current = scopeRun;
  const meterRef = useRef(meter);
  meterRef.current = meter;
  // the tags the HMI shows, published every view update
  const hmiRef = useRef([]);
  hmiRef.current = (doc.hmi?.items || []).map((i) => i.tag);
  const station = useMemo(
    () => (enabled ? buildStation(doc, byId, pos, wireById, runtimeId) : null),
    [enabled, doc.rails, doc.free, doc.wires, pos, runtimeId] // eslint-disable-line react-hooks/exhaustive-deps
  );
  // injected faults (doc.sim.faults) sit on top of the clean design
  // keyed by content: a fresh [] every render must not rebuild the circuit
  // (that restarts the sim loop and resets its state)
  const faultsKey = JSON.stringify(doc.sim?.faults || []);
  const faults = useMemo(() => JSON.parse(faultsKey), [faultsKey]);
  const faultsRef = useRef(faults);
  faultsRef.current = faults;
  const circuit = useMemo(
    () => (station ? applyFaults(buildCircuit(faultedDoc(doc, faults), byId, pos, wireById, station), faults) : null),
    [station, faults] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const act = useRef({});
  const forces = useRef(new Map());
  const coil = useRef({});
  const plc = useRef(null);
  // no program saved yet → the I/O-check program, regenerated as the design changes
  const starter = useMemo(() => (station ? starterProgram(station) : ""), [station]);
  const effCode = code ?? starter;
  const codeRef = useRef(effCode);
  codeRef.current = effCode;
  // the program as loaded: ST code plus the MAIN language (LD rungs)
  const progKey = JSON.stringify([effCode, main]);
  const mainRef = useRef(main);
  mainRef.current = main;
  const [loadedCode, setLoadedCode] = useState(null);
  const [errors, setErrors] = useState([]);
  const [plcRun, setPlcRun] = useState(true);
  const [esm, setEsm] = useState("OP");
  const [view, setView] = useState(null);
  const [forceList, setForceList] = useState({});
  const runRef = useRef(plcRun), esmRef = useRef(esm);
  runRef.current = plcRun; esmRef.current = esm;

  const download = () => {
    if (!station) return;
    const p = createPlc(station, codeRef.current, mainRef.current);
    plc.current = p.errors.length ? null : p;
    setErrors(p.errors);
    setLoadedCode(JSON.stringify([codeRef.current, mainRef.current]));
  };
  // a changed design is a new configuration: reload the program against it
  useEffect(() => { if (station) download(); }, [station]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!enabled) { plc.current = null; setView(null); act.current = {}; coil.current = {}; setEsm("OP"); setPlcRun(true); }
  }, [enabled]);

  // lockout/tagout: a locked disconnect is held open and ignores clicks
  const locks = doc.sim?.locks || [];
  useEffect(() => {
    if (!locks.length) return;
    const a = { ...act.current };
    for (const u of locks) a[u] = true;
    act.current = a;
  }, [locks.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const actuate = (uid, d, down) => {
    const k = actuatorKind(d);
    if (!k) return false;
    if (locks.includes(uid)) return true;
    if (k === "momentary") act.current = { ...act.current, [uid]: down };
    else if (down) act.current = { ...act.current, [uid]: !act.current[uid] };
    return true;
  };
  // set a device's actuation directly (the machine animation's photo-eyes)
  const setAct = (uid, v) => { if (!locks.includes(uid) && !!act.current[uid] !== !!v) act.current = { ...act.current, [uid]: !!v }; };
  const releaseAll = () => {
    const a = { ...act.current };
    let changed = false;
    for (const uid in a) if (actuatorKind(pos[uid]?.d) === "momentary" && a[uid]) { a[uid] = false; changed = true; }
    if (changed) act.current = a;
  };
  // HMI writes go straight into a memory variable; the program reads it next scan
  const writeTag = (name, value) => {
    const t = plc.current?.project.tags.tags.get(name);
    if (!t || t.dir !== "mem") return false;
    t.value = t.type === "BOOL" ? !!value : Number(value);
    return true;
  };
  const tagInfo = (name) => { const t = plc.current?.project.tags.tags.get(name); return t ? { type: t.type, dir: t.dir } : null; };
  const setForce = (key, v) => {
    if (v === null || v === undefined) forces.current.delete(key); else forces.current.set(key, v);
    setForceList(Object.fromEntries(forces.current));
  };

  useEffect(() => {
    if (!station || !circuit) return undefined;
    const S = station, Cc = circuit;
    let last = performance.now(), lastPub = 0, lastSig = "";
    let cmd = new Map(); // what the PLC commanded last scan, per DO channel key
    let prevAlive = null;

    const aliveSet = (rd) => aliveSlaves(S, Cc, rd, faultsRef.current);

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(200, now - last);
      last = now;
      const st = esmRef.current, rank = ESM_RANK[st];
      const p = plc.current;

      // effective outputs from the previous scan
      const eff = new Map();
      const solve = (aliveGuess) => {
        eff.clear();
        for (const c of S.chans) {
          if (c.r !== "do" && c.r !== "ao") continue;
          const f = forces.current.get(c.key);
          const want = f !== undefined ? f : runRef.current && p ? cmd.get(c.key) : false;
          eff.set(c.key, !!want && rank === 3 && aliveGuess.has(c.uid) && !safeopStuck(faultsRef.current, c.uid));
        }
        const sol = solveCircuit(Cc, { act: act.current, outputs: eff }, coil.current);
        coil.current = sol.coil;
        return sol;
      };
      // who is on the bus depends on supply voltages, which outputs rarely
      // change — so the previous cycle's answer drives this cycle's outputs
      if (!prevAlive) prevAlive = aliveSet(readCircuit(Cc, solveCircuit(Cc, { act: act.current, outputs: new Map() }, coil.current)));
      let sol = solve(prevAlive);
      let rd = readCircuit(Cc, sol);
      const alive = aliveSet(rd);
      prevAlive = alive;

      // inputs → PLC
      const ioVal = {};
      for (const c of S.chans) {
        if (c.r !== "di" && c.r !== "ai") continue;
        const f = forces.current.get(c.key);
        const live = alive.has(c.uid) && rank >= 2;
        const v = f !== undefined ? f : live ? (c.r === "di" ? !!rd.di[c.key] : 0) : c.r === "di" ? false : 0;
        ioVal[c.key] = v;
        if (p && c.address) p.ctrl.io.inputs.set(c.address, v);
      }
      // scan
      let fault = null;
      if (p && runRef.current) {
        if (p.ctrl.mode === "FAULT") fault = p.ctrl.fault;
        else {
          p.ctrl.scan(dt);
          if (p.ctrl.mode === "FAULT") fault = p.ctrl.fault;
        }
      }
      // PLC outputs
      cmd = new Map();
      if (p) for (const c of S.chans) {
        if ((c.r === "do" || c.r === "ao") && c.address) cmd.set(c.key, p.ctrl.io.outputs.get(c.address));
      }
      if (fault) cmd = new Map();
      sol = solve(alive);
      rd = readCircuit(Cc, sol);
      for (const c of S.chans) if (c.r === "do" || c.r === "ao") {
        const f = forces.current.get(c.key);
        ioVal[c.key] = f !== undefined ? f : cmd.get(c.key) ?? (c.r === "ao" ? 0 : false);
      }

      // sim clock + scope sample (one per tick)
      simTime.current += dt;
      const sc = scopeRef.current;
      if (sc && sc.length && scopeRunRef.current) {
        const lvV = { p24: 24, gnd: 0, L: 230, N: 0, short: 0 };
        ring.current.push(simTime.current, sc.map((ch) => {
          if (!ch) return NaN;
          if (ch.src === "pt") {
            const n = `${ch.uid}:${ch.pt}`, l = sol.level(n);
            if (l in lvV) return lvV[l];
            // floating: a DI input or a load on the net pulls it to 0 V; else no trace
            const r = sol.find(n);
            const pulled = Object.values(Cc.diNode).some((x) => sol.find(x) === r) || Cc.loads.some((x) => sol.find(x.a) === r || sol.find(x.b) === r);
            return pulled ? 0 : NaN;
          }
          const x = ioVal[ch.key];
          return typeof x === "boolean" ? (x ? 1 : 0) : Number(x);
        }));
      }

      if (now - lastPub < 33) return;
      lastPub = now;
      const v = buildView({ S, Cc, sol, rd, alive, eff, ioVal, st, p, fault, pos, doc, wireById, act: act.current, plcRun: runRef.current });
      // live 24 V load per supply (typical per-load values, shown as ≈)
      const mt = meterRef.current;
      if (mt) v.meter = { ...readMeter(mt.mode, mt.red, mt.black, { cir: Cc, sol, wire: mt.wire }), blown: meterFuseBlows(mt.mode, mt.red, mt.black, sol) };
      const lc = loadCurrents(Cc, sol);
      v.supplies = Cc.supplies.map((x) => ({ uid: x.uid, id: pos[x.uid]?.d?.id, on: !!sol.supplyOn[x.uid], ratedA: pos[x.uid]?.d?.psuA || null, a: +(lc.perSupply[x.uid] || 0).toFixed(3) }));
      if (p && hmiRef.current.length) {
        const T = p.project.tags.tags;
        v.tags = {};
        for (const n of hmiRef.current) { const t = T.get(n); if (t && (typeof t.value === "boolean" || typeof t.value === "number")) v.tags[n] = t.value; }
      }
      const sig = JSON.stringify(v);
      if (sig !== lastSig) { lastSig = sig; setView(v); }
    };
    const timer = setInterval(tick, Math.max(4, station.runtime.periodMs));
    tick();
    return () => clearInterval(timer);
  }, [station, circuit]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    station, view, errors, download, code: effCode, dirty: loadedCode !== null && loadedCode !== progKey, power: plc.current?.ctrl?.power, plcState: plc.current?.ctrl?.state, tagNames: plc.current ? [...plc.current.project.tags.tags.keys()] : (station?.chans || []).map((c) => c.tag).filter(Boolean),
    plcRun, setPlcRun, esm, setEsm, actuate, releaseAll, forces: forceList, setForce, writeTag, tagInfo, setAct,
    clearFault: () => { plc.current?.ctrl.clearFault(); },
    scope: { ring: ring.current, now: () => simTime.current, run: scopeRun, setRun: setScopeRun, clear: () => ring.current.clear() },
  };
}

function buildView({ S, Cc, sol, rd, alive, eff, ioVal, st, p, fault, pos, doc, wireById, act, plcRun }) {
  const term = {}, dev = {}, wires = {}, issues = [...S.notes];
  const runLed = RUN_LED[st];
  const name = (uid) => pos[uid]?.d?.id || uid;
  const slaveOf = Object.fromEntries(S.slaves.map((s) => [s.uid, s]));
  const label = (uid) => (slaveOf[uid] ? `${slaveOf[uid].name} (${name(uid)})` : name(uid));
  const upOk = (g) => g !== null && g !== undefined && sol.level(`pc24:${g}`) === "p24" && sol.level(`pc0:${g}`) === "gnd";

  // rail terminals
  for (const seg of S.segs) for (const uid of seg.items) {
    const d = pos[uid]?.d; if (!d) continue;
    const on = alive.has(uid);
    const up = upOk(Cc.groupOf[uid]);
    const t = { alive: on, up, run: on ? runLed : false };
    if (d.coupler || d.cx) t.us = !!rd.powered[uid];
    // EL9410: E-bus supply on clamps 1 / 5
    if (d.feed && (d.ebus > 0 || d.uOut || d.sysFilter)) t.us = sol.level(`us24:${uid}`) === "p24" && sol.level(`us0:${uid}`) === "gnd";
    // AC / any-voltage feeds: Power LED follows the voltage on the L contact
    if (d.feed && (d.ac || d.anyV)) { const g = Cc.groupOf[uid], l = g == null ? null : sol.level(`pcL:${g}`); t.up = l === "L" || l === "p24"; }
    if (d.cx) t.plc = fault ? "FAULT" : plcRun && p ? "RUN" : "STOP";
    if (d.io) {
      t.ch = []; // indexed by channel key n - 1 (clamp number on mixed terminals)
      for (const c of ioChannels(d)) {
        const k = `${uid}:${c.n}`;
        t.ch[c.n - 1] = c.r === "di" ? !!rd.di[k] : c.r === "do" ? !!eff.get(k) : on;
      }
    }
    term[uid] = t;
  }

  // free devices
  for (const f of doc.free || []) {
    const d = pos[f.uid]?.d; if (!d) continue;
    const uid = f.uid, lit = rd.lit[uid] || {}, so = sol.sensorOut[uid];
    const v = { act: !!act[uid] };
    if (so) { v.powered = so.powered; v.out = so.on; }
    if (Object.keys(lit).length) v.lit = lit;
    if (d.kind === "relay" || d.kind === "contactor") { v.coil = !!sol.coil[uid] && !act[uid]; v.coil2 = !!sol.coil[`${uid}#2`]; }
    if (d.kind === "supplybox") { v.ok = !!sol.supplyOn[uid]; v.overload = sol.overload?.has(uid); }
    if (Cc.powerPins[uid]) v.powered = !!rd.powered[uid];
    if (d.kind === "drive" || d.kind === "epbox" || d.kind === "valvebank") v.alive = alive.has(uid);
    if (d.kind === "drive") v.esm = v.alive ? st : "";
    if (axesOf(d)) v.run = v.alive && v.powered !== false && st === "OP";
    if (d.kind === "epbox" || (d.kind === "valvebank" && d.netport)) {
      v.ch = {};
      S.chans.filter((c) => c.uid === uid).forEach((c) => { v.ch[c.ch] = c.r === "di" ? !!rd.di[c.key] : !!eff.get(c.key); });
    }
    if (d.kind === "fusebox") v.ok = sol.level(`${uid}:0`) === "p24";
    dev[uid] = v;
  }
  // motors and linear axes follow the drive, drive terminal or EtherCAT Box
  // their motor cable or U / V / W leads come from
  const runs = (uid) => (dev[uid] ? !!dev[uid].run : !!term[uid]?.alive && st === "OP");
  for (const uid of turningMotors(doc.wires, pos, runs)) if (dev[uid]) dev[uid].run = true;
  // rail PSUs
  for (const s of Cc.supplies) if (pos[s.uid]?.d?.psu) term[s.uid] = { ...(term[s.uid] || {}), ok: !!sol.supplyOn[s.uid], overload: sol.overload?.has(s.uid) };

  // wire levels, for the live glow
  for (const w of doc.wires) {
    const net = wireById[w.type]?.net;
    if (net) continue;
    wires[w.id] = sol.level(`${w.a.uid}:${w.a.pt}`);
  }

  // messages
  for (const sh of sol.shorts) {
    const who = sh.outs.length
      ? `${[...new Set(sh.outs.map((k) => `${label(k.split(":")[0])} output ${k.split(":")[1]}`))].join(", ")} tripped`
      : sh.sups.length ? `${sh.sups.map(name).join(", ")} in overload` : "";
    issues.push({ level: "error", msg: `Short circuit: +24 V meets 0 V${who ? ` — ${who}` : ""}.` });
  }
  sol.tripped?.forEach((k) => {
    if (!sol.shorts.some((s) => s.outs.includes(k))) issues.push({ level: "error", msg: `${label(k.split(":")[0])} output ${k.split(":")[1]} tripped on a short — switch it off to reset.` });
  });
  const noUp = {};
  sol.noUp.forEach((k) => { const [u, c] = k.split(":"); (noUp[u] ||= []).push(c); });
  for (const u in noUp) issues.push({ level: "warn", msg: `${label(u)} output ${noUp[u].join(", ")} is ON but its power contacts have no 24 V — wire + / − (Up) on the coupler or feed terminal to a supply.` });
  const dead = S.slaves.filter((s) => !alive.has(s.uid));
  if (S.master && dead.length) issues.push({ level: "error", msg: `${dead.length} of ${S.slaves.length} slaves are not responding (${dead.slice(0, 4).map((s) => s.name).join(", ")}${dead.length > 4 ? "…" : ""}) — no 24 V on their coupler, or the EtherCAT cable to them is missing.` });
  if (S.strays.length) issues.push({ level: "warn", msg: `${S.strays.map(name).join(", ")} ${S.strays.length > 1 ? "sit" : "sits"} before any coupler — not on the E-bus.` });
  const assumed = Object.entries(Cc.powerPins).filter(([, p]) => p.assumed).map(([u]) => name(u));
  if (assumed.length) issues.push({ level: "info", msg: `Supply not drawn for ${[...new Set(assumed)].join(", ")} — assumed fed from outside the drawing.` });
  if (fault) issues.push({ level: "error", msg: `PLC fault: ${fault.message}` });

  const expectWkc = S.slaves.filter((s) => s.txPdos.length || s.rxPdos.length).length;
  const wkc = S.slaves.filter((s) => (s.txPdos.length || s.rxPdos.length) && alive.has(s.uid)).length;
  return {
    esm: st, plcMode: fault ? "FAULT" : plcRun && p ? "RUN" : "STOP",
    scanMs: p?.ctrl.scanMs || 0, loadPct: p?.ctrl.loadPct || 0,
    wkc, expectWkc, term, dev, wires, io: ioVal, issues,
    // outputs that actually put 24 V on their terminal this cycle
    driven: Object.fromEntries(S.chans.filter((c) => c.r === "do").map((c) => [c.key, !!sol.doLive[c.key]])),
  };
}
