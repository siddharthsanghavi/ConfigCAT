/* AutomationML export: the EtherCAT side of a design in the format TwinCAT 3
 * (Build 4024 and later) and EPLAN P8 (2.7 and later) exchange.
 *
 * Format: CAEX 2.15 with the AutomationML application recommendation
 * "Automation Project Configuration" (AR APC 1.3). The nesting, the roles and
 * the type identifiers are the ones TwinCAT 3.1.4024 writes itself; channels
 * and PLC variables, which a TwinCAT export does not carry, follow the
 * association's own APC example (an EPLAN export with Beckhoff terminals).
 *
 * Beckhoff's rules for the exchange (Infosys, "AML data exchange with EPLAN"):
 *   - exactly one CPU per file;
 *   - every coupler heads a station with one rack, number 0, and the slots
 *     count from the head = 0;
 *   - terminals plugged onto a CX sit in the CPU's own rack and open an
 *     EtherCAT segment of their own;
 *   - a channel's name is the process object its variable is linked to;
 *   - EtherCAT and K-bus only.
 *
 * amlModel() reads the design into a plain structure, amlXml() writes it. */

import { resolveId } from "./bom.js";
import { ioChannels, freeSlaveChannels, isSlaveKind } from "../sim/station.js";

const NET = new Set(["eth", "fo"]);
const PLUGS = new Set(["rj45", "m12net", "m8net", "m8p", "b23", "b17", "axb", "fo"]);
const DIR = { di: "Input", ai: "Input", do: "Output", ao: "Output" };

/* ---- names of the process objects ------------------------------------ */

/* TwinCAT's name of a channel's process object ("Channel 3^Input"), by which
 * the import links a variable; null where the name is not known.
 * Checked against the links in public TwinCAT projects: EL10xx, EL18xx,
 * EL20xx, EL26xx, EL28xx, EK1818, EL30xx, EL31xx, EL3201, EL3202, EL3204,
 * EL3255, EL3314, EL3318, EL40xx, EL4104 and EL4132; and in the manuals:
 * EP23xx, EP31xx, EP3204 and EP4174. Other sizes of the same family are taken
 * to follow it. */
const ANALOG = [
  [/^EL3[01]\d\d|^EL3255|^E[PR]P?31\d\d/, (n) => `AI Standard Channel ${n}^Value`],
  [/^EL3201/, () => "RTD^Value"],
  [/^EL32(02|04|14)/, (n) => `RTD Inputs Channel ${n}^Value`],
  [/^E[PR]P?3204/, (n) => `RTD RTDInputs Channel ${n}^Value`],
  [/^EL331[24]/, (n) => `TC Inputs Channel ${n}^Value`],
  [/^EL3318/, (n) => `TC Channel ${n}^Value`],
  [/^EL40\d\d|^E[PR]P?4174/, (n) => `AO Outputs Channel ${n}^Analog output`],
  [/^EL4132/, (n) => `Channel ${n}^Output`],
  [/^EL41\d\d/, (n) => `AO Output Channel ${n}^Analog output`],
];
const DIGITAL = /^(EL|ED|EM|ELX|EP|EPP|EPX|EQ|ER|ERP|KL)[12]\d{3}|^EK18/;
// every channel of these is an input and an output at once: EP2338 reads
// channels 1 to 8 and drives 9 to 16, EP2339 1 to 16 and 17 to 32 (manual)
const COMBI = /^E[PQR]P?23(3[89]|49)/;
// time stamps, oversampling, counters and pulse outputs have PDOs of their own
const OWN_PDO = /^(EL|ED|EM|ELX|EP|EPP|EPX|EQ|ER|ERP)(12[56]|15|22[56]|25)/;

export function processObject(id, r, n, inputs = 0) {
  if (r === "di" || r === "do") {
    if (/^EL2068/.test(id)) return `DOS RxPDO-Map Outputs Ch.${n}^Output`;
    if (!DIGITAL.test(id) || OWN_PDO.test(id)) return null;
    // a terminal with both counts its outputs on after the inputs: EL1859 9 to 16
    return r === "di" ? `Channel ${n}^Input` : `Channel ${n + inputs}^Output`;
  }
  return ANALOG.find(([re]) => re.test(id))?.[1](n) ?? null;
}

/* ---- the design as stations, slots, cables and variables -------------- */

// what is printed at a socket: "X1 IN", "X2 OUT"; the drives' are X04 / X05
export function plugName(d, p, k) {
  if (d.ext || d.junction) return `${p.label === "OUT" ? "X1" : p.label} OUT`;
  if (d.kind === "switch8" || d.kind === "conv" || d.kind === "ipc" || d.cx) return p.label;
  if (p.port === "axb") return p.label;
  const plug = d.kind === "drive" && d.brand === "beckhoff" ? ["X04", "X05"][k] || p.label : p.label;
  return `${plug} ${k ? "OUT" : "IN"}`;
}

/**
 * `S` is the station of buildStation(); `fields` maps a channel key to the
 * devices it is wired to; `vars` picks the variables: "all", "wired", "none".
 */
export function amlModel(doc, byId, pos, wireById, S, { fields = {}, vars = "all", brandName = (d) => d.brand || "" } = {}) {
  const notes = [];
  const inst = {};
  (doc.rails || []).forEach((r) => r.items.forEach((x) => { inst[x.uid] = x; }));
  (doc.free || []).forEach((x) => { inst[x.uid] = x; });
  const D = (uid) => pos[uid]?.d || byId[inst[uid]?.catId];
  const unitOf = (uid) => (S.segOf[uid] !== undefined ? `s${S.segOf[uid]}` : `f${uid}`);
  const seg = (u) => (u[0] === "s" ? S.segs[+u.slice(1)] : null);
  const headOf = (u) => (u[0] === "s" ? seg(u).head : u.slice(1));

  // the CPU: the CX or IPC in the drawing, else the PC that runs TwinCAT
  const M = S.master;
  const cpuUnit = M && !M.virtual ? M.unit : null;

  const isStation = (u) => {
    const s = seg(u);
    if (s) return !!s.head && !s.headD.cx && !s.headD.fbc;
    const d = D(u.slice(1));
    return !!d && (isSlaveKind(d) || (d.etg && d.kind !== "switch8" && ecPlugs(u.slice(1)).length > 0));
  };
  // a part's EtherCAT sockets, as point numbers; on a terminal only where the
  // bus leaves it (EK1110, EK1122), not the port of an Ethernet terminal
  function ecPlugs(uid) {
    const d = D(uid);
    if (!d || (!d.free && !d.coupler && !d.ext && !d.junction)) return [];
    return (pos[uid]?.geom?.pts || []).flatMap((p, i) => (PLUGS.has(p.port) ? [i] : []));
  }

  // walk the cables outward from the master, in the simulator's order
  const cables = (doc.wires || []).filter((w) => NET.has(wireById[w.type]?.net) && inst[w.a.uid] && inst[w.b.uid] && unitOf(w.a.uid) !== unitOf(w.b.uid));
  const adj = {};
  for (const w of cables) {
    (adj[unitOf(w.a.uid)] ||= []).push({ to: unitOf(w.b.uid), near: w.a, far: w.b });
    (adj[unitOf(w.b.uid)] ||= []).push({ to: unitOf(w.a.uid), near: w.b, far: w.a });
  }
  const up = {}, below = {}, order = [];
  if (M) {
    const seen = new Set([M.unit]), queue = [M.unit];
    while (queue.length) {
      const u = queue.shift(); order.push(u);
      for (const e of adj[u] || []) if (!seen.has(e.to)) { seen.add(e.to); up[e.to] = { ...e, from: u }; (below[u] ||= []).push(e.to); queue.push(e.to); }
    }
  }
  // a switch or media converter belongs in the file when a slave hangs off it
  const serves = (u) => isStation(u) || (below[u] || []).some(serves);
  const reached = order.filter((u) => u !== cpuUnit && serves(u));
  const inFile = new Set(reached);

  // one EtherCAT network per way out of the CPU: the E-bus of a CX, each
  // Ethernet port, and each port of a CU2508 port multiplier
  const nets = [];
  const netAt = (key, plug) => {
    let n = nets.findIndex((x) => x.key === key);
    if (n < 0) { nets.push({ key, plug }); n = nets.length - 1; }
    return n;
  };
  const rackOf = (u) => seg(u).items.filter((uid) => { const d = D(uid); return d && !d.endcap && !d.blank && !d.cx; });
  if (cpuUnit?.[0] === "s" && rackOf(cpuUnit).length) netAt("ebus", null);
  const netOf = {};
  for (const u of reached) {
    const e = up[u];
    if (!e) netOf[u] = netAt("pc", { label: "Port_1" });
    else if (D(e.near.uid)?.id === "CU2508") netOf[u] = netAt(`mux${e.near.uid}:${e.near.pt}`, null);
    else if (e.from !== cpuUnit) netOf[u] = netOf[e.from];
    else if (e.near.uid !== headOf(cpuUnit)) netOf[u] = netAt("ebus", null);
    else netOf[u] = netAt(`port${e.near.pt}`, { uid: e.near.uid, pt: e.near.pt });
  }
  nets.forEach((n, i) => { n.name = nets.length > 1 ? `EtherCAT ${i + 1}` : "EtherCAT"; });

  // on the drawing, but no cable leads there: in the file without a link
  const loose = [];
  S.segs.forEach((s, i) => { if (isStation(`s${i}`) && !inFile.has(`s${i}`)) loose.push(`s${i}`); });
  (doc.free || []).forEach((f) => { const u = `f${f.uid}`; if (D(f.uid) && isStation(u) && !inFile.has(u) && u !== cpuUnit) loose.push(u); });

  const slave = new Map(S.slaves.map((s) => [s.uid, s.position]));
  let last = S.slaves.length;
  const mapped = {};
  for (const c of S.chans) (mapped[c.uid] ||= []).push(c);
  const cabled = {};
  for (const w of cables) if (wholeCable(w)) for (const e of [w.a, w.b]) (cabled[e.uid] ||= new Set()).add(e.pt);
  function wholeCable(w) { return [w.a, w.b].every((e) => { const u = unitOf(e.uid); return u === cpuUnit || inFile.has(u); }); }

  const tags = [];
  const left = { safe: 0, unnamed: [] };
  const used = new Set(["CPU", ...nets.map((n) => n.name)]);
  const single = (name) => { let s = name; for (let k = 2; used.has(s); k++) s = `${name} ${k}`; used.add(s); return s; };
  const part = (uid, slot) => {
    const d = D(uid), id = d.etg ? d.name : resolveId(d, inst[uid]), pts = pos[uid]?.geom?.pts || [];
    const own = ecPlugs(uid);
    const list = d.cx || d.kind === "ipc" ? [...(cabled[uid] || [])] : [...new Set([...own, ...(cabled[uid] || [])])];
    const plugs = list.filter((i) => pts[i]).map((i, k) => ({ pt: i, name: plugName(d, pts[i], own.length ? Math.max(own.indexOf(i), 0) : k) }));
    const no = d.cx || d.kind === "ipc" ? null : slave.get(uid) ?? (isStation(unitOf(uid)) ? ++last : null);
    const out = { uid, id, slot, d, plugs, chans: [], name: single(no === null ? id : `Term ${no} (${id})`), about: d.name, maker: brandName(d) };
    if (d.twinsafe || d.tsLogic) { left.safe++; return out; } // FSoE messages, linked by the safety project
    const chans = mapped[uid] || (d.free ? freeSlaveChannels(d, pts) : ioChannels(d)).map((c) => ({ ...c, key: null }));
    // on a free-standing part the channels are already counted through
    const inputs = COMBI.test(id) ? d.ch : d.free ? 0 : chans.filter((c) => c.r === "di").length;
    for (const c of chans) {
      const obj = processObject(id, c.r, c.ch, inputs);
      const ch = { r: c.r, n: c.r === "do" ? c.ch + inputs : c.ch, obj, bits: c.r[0] === "a" ? 16 : 1,
        name: `Channel_${c.r.toUpperCase()}_${obj || `Channel ${c.ch}`}` };
      out.chans.push(ch);
      const to = fields[c.key] || [];
      if (!c.tag || vars === "none" || (vars === "wired" && !to.length)) continue;
      tags.push({ name: c.tag, type: ch.bits > 1 ? "INT" : "BOOL", io: DIR[c.r], comment: to.join(", ").slice(0, 160), uid, chan: obj ? ch.name : null });
      if (!obj && !left.unnamed.includes(id)) left.unnamed.push(id);
    }
    return out;
  };
  const station = (u) => {
    const s = seg(u), uid = headOf(u), d = D(uid), head = part(uid, 0);
    const items = s ? rackOf(u).filter((x) => x !== uid).map((x, i) => part(x, i + 1)) : [];
    const kind = d.coupler ? "Coupler" : d.id === "CU2508" ? "PortMultiplier" : d.kind === "switch8" && d.id !== "CU1128" ? "Switch" : "Generic";
    return { unit: u, kind, head, items, net: netOf[u] ?? null };
  };
  // parts are numbered as they are read: the CPU's rack, the network, the rest
  const cpuUid = cpuUnit ? headOf(cpuUnit) : null;
  const cpu = cpuUid
    ? { ...part(cpuUid, 0), items: cpuUnit[0] === "s" ? rackOf(cpuUnit).filter((x) => x !== cpuUid).map((x, i) => part(x, i + 1)) : [] }
    : { uid: null, id: null, name: "CPU", slot: 0, plugs: [], chans: [], items: [], d: null };
  const stations = [...reached.map(station), ...loose.map((u) => ({ ...station(u), loose: true }))];

  // every cable between two parts of the file, upstream ones first; a ring's
  // closing cable is one of them
  const links = [];
  const root = reached.find((u) => !up[u]);
  if (root) {
    const x1 = ecPlugs(headOf(root))[0];
    if (x1 !== undefined) links.push({ a: { uid: headOf(root), pt: x1 }, b: null, net: netOf[root] });
  }
  const rank = new Map(order.map((u, i) => [u, i]));
  const ends = cables.filter(wholeCable).map((w) => {
    const ab = rank.get(unitOf(w.a.uid)) > rank.get(unitOf(w.b.uid)) ? [w.a, w.b] : [w.b, w.a];
    return { a: ab[0], b: ab[1], at: rank.get(unitOf(ab[0].uid)) };
  });
  ends.sort((x, y) => x.at - y.at).forEach(({ a, b }) => links.push({ a, b }));

  // what the reader has to know about the file
  if (!cpuUid) notes.push("No embedded PC or IPC in the drawing. The file has TwinCAT's placeholder CPU; choose the target in TwinCAT.");
  const extra = S.segs.filter((s, i) => s.headD?.cx && `s${i}` !== cpuUnit).map((s) => s.headD.id)
    .concat((doc.free || []).filter((f) => D(f.uid)?.kind === "ipc" && `f${f.uid}` !== cpuUnit).map((f) => f.catId));
  if (extra.length) notes.push(`One CPU per file: ${extra.join(", ")} left out.`);
  const fb = S.segs.filter((s) => s.headD?.fbc).map((s) => `${s.headD.id} (${s.headD.fbc.bus})`);
  if (fb.length) notes.push(`${fb.join(", ")} left out with their terminals: the exchange covers EtherCAT and K-bus only.`);
  if (loose.length) notes.push(`${stations.filter((s) => s.loose).map((s) => s.head.name).join(", ")}: no cable from the master, so in the file without a connection.`);
  const stray = S.segs.filter((s) => !s.head).reduce((n, s) => n + s.items.filter((u) => !D(u)?.psu && !D(u)?.endcap).length, 0);
  if (stray) notes.push(`${stray} terminal${stray > 1 ? "s" : ""} left out: no coupler ahead of ${stray > 1 ? "them" : "it"}.`);
  if (left.safe) notes.push("TwinSAFE parts are in the file without variables. Their safe signals are linked in the safety project.");
  if (left.unnamed.length) notes.push(`${left.unnamed.join(", ")}: variables without a link, because TwinCAT's name for the process data is not known here.`);
  const makers = [...new Set(stations.filter((s) => s.head.d && s.head.d.brand && s.head.d.brand !== "beckhoff").map((s) => s.head.id))];
  if (makers.length) notes.push(`${makers.join(", ")}: not made by Beckhoff. TwinCAT needs the maker's ESI file, and the type name may have to be adjusted.`);

  return { project: doc.name || "Project", cpu, nets, stations, links, tags, notes };
}

/* one row per station for the export window: what it holds, where its cable
 * comes from, how many variables it brings */
export function amlRows(m) {
  const all = [...m.cpu.items, ...m.stations.flatMap((s) => [s.head, ...s.items])];
  const at = (e) => {
    if (!e || e.uid === m.cpu.uid) return `${m.cpu.name}${e ? ` ${m.cpu.plugs.find((p) => p.pt === e.pt)?.name || ""}` : ""}`.trim();
    const it = all.find((x) => x.uid === e.uid);
    return it ? `${it.name} ${it.plugs.find((p) => p.pt === e.pt)?.name || ""}`.trim() : "";
  };
  const vars = (items) => m.tags.filter((t) => items.some((x) => x.uid === t.uid)).length;
  const count = (items) => Object.entries(items.reduce((n, x) => ({ ...n, [x.id]: (n[x.id] || 0) + 1 }), {})).map(([id, n]) => (n > 1 ? `${id} ×${n}` : id));
  return [
    { name: m.cpu.name, kind: "CPU", parts: count(m.cpu.items), n: m.cpu.items.length, from: "", net: "", vars: vars([m.cpu, ...m.cpu.items]) },
    ...m.stations.map((s) => {
      const l = m.links.find((x) => x.a.uid === s.head.uid);
      return { name: s.head.name, kind: s.kind, parts: count(s.items), n: s.items.length, from: l ? at(l.b) : "", net: s.net === null ? "" : m.nets[s.net].name, vars: vars([s.head, ...s.items]), loose: !!s.loose };
    }),
  ];
}

/* ---- XML --------------------------------------------------------------- */

// a UUID from a text (version 8): the same design gives the same IDs again,
// so a second export can be compared with the first
export function uuidOf(text) {
  const h = [0x9e3779b9, 0x243f6a88, 0xb7e15162, 0x71374491];
  const K = [2654435761, 1597334677, 3266489917, 668265263];
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    for (let k = 0; k < 4; k++) h[k] = Math.imul(h[k] ^ (c + k * 257), K[k]) ^ (h[(k + 1) & 3] >>> 15);
  }
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { h[k] = Math.imul(h[k] ^ (h[k] >>> 16), K[(k + r) & 3]); h[(k + 1) & 3] ^= h[k] >>> 13; }
  const x = h.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-8${x.slice(13, 16)}-${"89ab"[parseInt(x[16], 16) & 3]}${x.slice(17, 20)}-${x.slice(20, 32)}`;
}

// eslint-disable-next-line no-control-regex
const esc = (v) => String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// [tag, attributes, children or text] to indented XML
function render(n, pad = "") {
  const [tag, at, kids] = n;
  const open = `${pad}<${tag}${Object.entries(at || {}).map(([k, v]) => ` ${k}="${esc(v)}"`).join("")}`;
  if (typeof kids === "string") return `${open}>${esc(kids)}</${tag}>`;
  const list = (kids || []).filter(Boolean);
  return list.length ? `${open}>\n${list.map((k) => render(k, `${pad}  `)).join("\n")}\n${pad}</${tag}>` : `${open} />`;
}

const APC = "AutomationProjectConfiguration";
const ROLE = (r) => `${APC}RoleClassLib/${r}`;
const IF = { plug: `${APC}InterfaceClassLib/CommunicationPortInterface`, end: "CommunicationInterfaceClassLib/LogicalEndPoint", chan: `${APC}InterfaceClassLib/Channel`, tag: `${APC}InterfaceClassLib/Tag` };
const val = (name, v, type = "xs:string") => (v === "" || v === null || v === undefined ? null : ["Attribute", { Name: name, AttributeDataType: type }, [["Value", null, String(v)]]]);
const iface = (name, id, cls, kids) => ["ExternalInterface", { Name: name, ID: id, RefBaseClassPath: cls }, kids];
// the schema wants this order: attributes, interfaces, elements, role, links
const elem = (name, id, role, attrs, ifs = [], kids = [], links = []) =>
  ["InternalElement", { Name: name, ID: id }, [...attrs, ...ifs, ...kids, ["SupportedRoleClass", { RefRoleClassPath: ROLE(role) }], ...links]];
// a path part with one of @ . : / puts every part in brackets (AR APC 5.2.8)
const path = (id, name) => (/[@.:/[\]]/.test(name) ? `[${id}]:[${name.replace(/[[\]]/g, "\\$&")}]` : `${id}:${name}`);

export function amlXml(m, { writer = {}, date = new Date(), file = "station.aml" } = {}) {
  const id = (...p) => uuidOf([m.project, ...p].join("|"));
  const cpuKey = m.cpu.uid || "cpu";

  const channel = (it, c) => iface(c.name, id(it.uid || cpuKey, "ch", c.r, c.n), IF.chan, [
    val("Type", c.bits > 1 ? "Analog" : "Digital"), val("IoType", DIR[c.r]), val("Number", c.n, "xs:int"), val("Length", c.bits, "xs:int"),
  ]);
  // the EtherCAT interface of a part: a node on the network and its sockets
  const port = (key, p, k) => elem(p.name, id(key, "port", p.pt), "CommunicationPort",
    [val("PositionNumber", k + 1, "xs:int"), val("BuiltIn", "true", "xs:boolean"), val("Label", p.name)],
    [iface("CommunicationPortInterface", id(key, "port", p.pt, "if"), IF.plug)]);
  const node = (key) => elem("Node_1", id(key, "node"), "Node", [val("Type", "EtherCAT")], [iface("LogicalEndPoint", id(key, "node", "if"), IF.end)]);
  const face = (key, name, slot, kids) => elem(name, id(key, "if"), "CommunicationInterface",
    [val("PositionNumber", slot, "xs:int"), val("BuiltIn", "true", "xs:boolean"), val("Label", name), val("Type", "EtherCAT")],
    [iface("LogicalEndPoint", id(key, "if", "end"), IF.end)], kids);
  const item = (it, type, kids = []) => elem(it.name, id(it.uid || cpuKey), "DeviceItem",
    [val("DeviceItemType", type), val("PositionNumber", it.slot, "xs:int"), val("BuiltIn", "false", "xs:boolean"),
      val("TypeIdentifier", `OrderNumber:${it.id || "Cxxxx"}`), val("Manufacturer", it.maker), val("Comment", it.about)],
    it.chans.map((c) => channel(it, c)), kids);
  const slot = (it, type = null) => item(it, type, it.plugs.length ? [face(it.uid, "EtherCAT", 1, [node(it.uid), ...it.plugs.map((p, k) => port(it.uid, p, k))])] : []);
  const rack = (key, kids) => elem(`GenericRack_${id(key, "rack")}`, id(key, "rack"), "DeviceItem",
    [val("TypeName", "Rail"), val("PositionNumber", 0, "xs:int"), val("BuiltIn", "false", "xs:boolean"), val("TypeIdentifier", "System:Rack.Generic")], [], kids);
  const device = (key, name, kind, kids) => elem(name, id(key, "device"), "Device", [val("TypeIdentifier", `System:Device.${kind}`)], [], [rack(key, kids)]);

  // one interface of the CPU per network, each with the master (IoSystem)
  const netKey = (i) => `${cpuKey}|net${i}`;
  const cpuPlug = (n) => (!n.plug ? null : n.plug.uid ? m.cpu.plugs.find((p) => p.pt === n.plug.pt) : { pt: 0, name: n.plug.label });
  const cpuFaces = m.nets.map((n, i) => {
    const p = cpuPlug(n), k = netKey(i);
    return face(k, n.name, i + 1, [node(k),
      elem(n.name, id(k, "master"), "IoSystem", [val("Number", i + 1, "xs:int")], [iface("LogicalEndPoint", id(k, "master", "if"), IF.end)]),
      p && port(k, p, 0)].filter(Boolean));
  });
  const table = m.tags.length ? [elem("Variables", id("tags"), "TagTable", [val("AssignToDefault", "true", "xs:boolean")],
    m.tags.map((t) => iface(t.name, id("tag", t.name), IF.tag, [val("DataType", t.type), val("IoType", t.io), val("LogicalAddress", t.io === "Input" ? "I" : "Q"), val("Comment", t.comment)])))] : [];

  // where a cable ends: the port element of that socket
  const plugAt = (e) => {
    if (e.uid === m.cpu.uid) { const i = m.nets.findIndex((n) => n.plug?.uid === e.uid && n.plug.pt === e.pt); return i < 0 ? null : id(netKey(i), "port", e.pt); }
    return id(e.uid, "port", e.pt);
  };
  const links = [];
  const link = (kind, a, an, b, bn) => links.push(["InternalLink", { Name: `Link To ${kind}_${links.filter((l) => l[1].Name.startsWith(`Link To ${kind}_`)).length + 1}`, RefPartnerSideA: path(a, an), RefPartnerSideB: path(b, bn) }]);
  const END = "LogicalEndPoint", PLUG = "CommunicationPortInterface";
  const subnet = (i) => id("subnet", i);
  m.nets.forEach((n, i) => link("Subnet", subnet(i), END, id(netKey(i), "node"), END));
  const onNet = (uid, i) => link("Subnet", subnet(i), END, id(uid, "node"), END);
  m.cpu.items.filter((it) => it.plugs.length).forEach((it) => onNet(it.uid, 0));
  m.stations.filter((s) => s.net !== null).forEach((s) => [s.head, ...s.items].filter((it) => it.plugs.length).forEach((it) => onNet(it.uid, s.net)));
  m.stations.filter((s) => s.net !== null && s.head.plugs.length && !/Switch|PortMultiplier/.test(s.kind)).forEach((s) => link("IoSystem", id(s.head.uid, "if"), END, id(netKey(s.net), "master"), END));
  for (const l of m.links) {
    const a = plugAt(l.a), b = l.b ? plugAt(l.b) : id(netKey(l.net), "port", 0);
    if (a && b) link("Port2Port", a, PLUG, b, PLUG);
  }
  for (const t of m.tags) if (t.chan) link("Tag", id(t.uid), t.chan, id("tags"), t.name);

  const project = elem(m.project, id("project"), "AutomationProject",
    [val("ProjectManufacturer", writer.name), val("ProjectSign", m.project), val("ProjectInformation", m.project)], [], [
      device(cpuKey, "CPU", "Generic", [item(m.cpu, "CPU", [...cpuFaces, ...table]), ...m.cpu.items.map((it) => slot(it))]),
      ...m.nets.map((n, i) => elem(n.name, subnet(i), "Subnet", [val("Type", "EtherCAT")], [iface("LogicalEndPoint", id("subnet", i, "if"), IF.end)])),
      ...m.stations.map((s) => device(s.head.uid, s.head.name, s.kind, [slot(s.head, s.kind === "Coupler" ? "HeadModule" : null), ...s.items.map((it) => slot(it))])),
    ], links);

  const header = { WriterName: writer.name, WriterID: writer.id, WriterVendor: writer.vendor || writer.name, WriterVendorURL: writer.url, WriterVersion: writer.version, WriterRelease: writer.version,
    LastWritingDateTime: date.toISOString().replace(/\.\d+Z$/, "Z"), WriterProjectTitle: m.project, WriterProjectID: m.project };
  const root = ["CAEXFile", { FileName: file, SchemaVersion: "2.15", "xsi:noNamespaceSchemaLocation": "CAEX_ClassModel_V2.15.xsd", "xmlns:xsi": "http://www.w3.org/2001/XMLSchema-instance" }, [
    ["AdditionalInformation", { AutomationMLVersion: "2.0" }],
    ["AdditionalInformation", null, [["WriterHeader", null, Object.entries(header).map(([k, v]) => [k, null, v || "-"])]]],
    ["AdditionalInformation", { DocumentVersions: "Recommendations" }, [["Document", { DocumentIdentifier: "AR APC", Version: "1.3.0" }]]],
    ["InstanceHierarchy", { Name: "APC" }, [project]],
    ...libraries(),
  ]];
  return `<?xml version="1.0" encoding="utf-8"?>\n${render(root)}\n`;
}

/* ---- the standard's class libraries ------------------------------------ *
 * A file carries the classes it refers to. [name, base, attributes,
 * interfaces, child classes]; an attribute is a name, or [name, type, …]. */
function libraries() {
  const ML = "AutomationMLInterfaceClassLib/AutomationMLBaseInterface", XD = `${ML}/ExternalDataConnector`, PLC = `${XD}/PLCopenXMLInterface`;
  const BASE = "AutomationMLBaseRoleClassLib/AutomationMLBaseRole", COM = "CommunicationRoleClassLib";
  const list = (ref, kids) => ({ ref, kids });
  const CUSTOM = ["CustomAttributes", null, list("ListType", ["AttributeName1", "AttributeName2"])];
  const IEC = [["PlantDesignation IEC", "5.3 - Function-oriented structure"], ["LocationIdentifier IEC", "5.5 - Location-oriented structure"], ["ProductDesignation IEC", "5.4 - Product-oriented structure"]]
    .map(([n, s]) => [n, "xs:string", list(`IEC 81346-1:2009-07#${s}`)]);
  const ADDRESS = ["Address", null, list("OrderedListType", ["1", "2", "3"].map((n) => [n, null, list(null, [["StartAddress", "xs:int"], ["Length", "xs:int"], "IoType", ["BitOffset", "xs:int"]])]))];
  const CUSTOMIZED = list(null, [["Customized", "xs:boolean"]]), TEMPLATE = list(null, ["TemplateIdentifier"]);
  const END = ["LogicalEndPoint", IF.end];

  const interfaces = [
    ["AutomationMLInterfaceClassLib", "2.2.2", [["AutomationMLBaseInterface", null, [], [], [
      ["Order", ML, ["Direction"]], ["PortConnector", ML], ["InterlockingConnector", ML], ["PPRConnector", ML],
      ["ExternalDataConnector", ML, [["refURI", "xs:anyURI"]], [], [
        ["COLLADAInterface", XD, ["refType", ["target", "xs:token"]]],
        ["PLCopenXMLInterface", XD, [], [], [
          ["LogicInterface", PLC, [], [], ["SequencingLogicInterface", "BehaviourLogicInterface", "SequencingBehaviourLogicInterface", "InterlockingLogicInterface"].map((n) => [n, `${PLC}/LogicInterface`])],
          ["LogicElementInterface", PLC],
          ["VariableInterface", PLC, [], [], [["InterlockingVariableInterface", `${PLC}/VariableInterface`, [["SafeConditionEquals", "xs:boolean"]]]]]]]]],
      ["Communication", ML, [], [], [["SignalInterface", `${ML}/Communication`]]],
      ["AttachmentInterface", ML]]]]],
    ["CommunicationInterfaceClassLib", "1.0.0", ["PhysicalEndPoint", "LogicalEndPoint", "DatagrammObject"].map((n) => [n, `${ML}/Communication`])],
    [`${APC}InterfaceClassLib`, "1.3.0", [
      ["Tag", `${PLC}/VariableInterface`, [["DataType", "xs:string", CUSTOMIZED], "IoType", "LogicalAddress", "Comment"]],
      ...["CommunicationPortInterface", "PowerPortInterface", "SensorPortInterface"].map((n) => [n, "CommunicationInterfaceClassLib/PhysicalEndPoint"]),
      ["Channel", `${ML}/Communication/SignalInterface`, ["Type", "IoType", ["Number", "xs:int"], ["Length", "xs:int"], CUSTOM]],
      ["ModuleAssignment", IF.end]]],
  ];
  const ITEM = ["TypeName", ["DeviceItemType", "xs:string", CUSTOMIZED], ["PositionNumber", "xs:int"], ["BuiltIn", "xs:boolean"], ["TypeIdentifier", "xs:string", TEMPLATE], "Manufacturer", CUSTOM,
    "FirmwareVersion", ...IEC, ["InstallationDate", "xs:dateTime"], "Comment", ADDRESS];
  const roles = [
    ["AutomationMLBaseRoleClassLib", "2.2.2", [["AutomationMLBaseRole", null, [], [], [
      ["Group", BASE, ["AssociatedFacet"], [], [["InterlockingSourceGroup", `${BASE}/Group`], ["InterlockingTargetGroup", `${BASE}/Group`]]],
      ["Facet", BASE],
      ["Port", BASE, ["Direction", ["Cardinality", null, list(null, [["MinOccur", "xs:unsignedInt"], ["MaxOccur", "xs:unsignedInt"]])], "Category"], [["ConnectionPoint", `${ML}/PortConnector`]]],
      ["Resource", BASE], ["Product", BASE], ["Process", BASE],
      ["Structure", BASE, [], [], ["ProductStructure", "ProcessStructure", "ResourceStructure"].map((n) => [n, `${BASE}/Structure`])],
      ["PropertySet", BASE], ["Frame", BASE], ["LogicObject", BASE]]]]],
    [COM, "1.0.1", [
      ["PhysicalDevice", BASE, [], [], [["PhysicalEndpointlist", BASE], ["VariableList", BASE]]], ["PhysicalConnection", BASE], ["PhysicalNetwork", BASE],
      ["LogicalDevice", BASE, [], [], [["LogicalEndpointlist", BASE]]], ["LogicalConnection", BASE], ["LogicalNetwork", BASE], ["CommunicationPackage", BASE]]],
    [`${APC}RoleClassLib`, "1.3.0", [
      ["AutomationProject", `${BASE}/Structure`, ["ProjectManufacturer", "ProjectSign", "ProjectRevision", "ProjectInformation"]],
      ["DeviceUserFolder", `${BASE}/Structure`],
      ["Subnet", `${COM}/LogicalNetwork`, ["Type", CUSTOM], [END]],
      ["Device", `${COM}/PhysicalDevice`, [["TypeIdentifier", "xs:string", TEMPLATE], "Comment", "Manufacturer"]],
      ["DeviceItem", `${COM}/PhysicalDevice`, ITEM, [["ModuleAssignment", `${APC}InterfaceClassLib/ModuleAssignment`]]],
      ["TagTable", `${COM}/PhysicalDevice/VariableList`, [["AssignToDefault", "xs:boolean"]]],
      ["TagUserFolder", `${COM}/PhysicalDevice/VariableList`],
      ["ComplexTag", `${COM}/PhysicalDevice/VariableList`, ["DataType", "Comment"]],
      ["Node", `${COM}/LogicalDevice`, ["Type", "NetworkAddress", CUSTOM], [END]],
      ["CommunicationInterface", ROLE("DeviceItem"), ["Label", "Type"], [END]],
      ["IoSystem", `${COM}/LogicalDevice`, [["Number", "xs:int"], CUSTOM], [END]],
      ["CommunicationPort", ROLE("DeviceItem"), ["Label"], [["CommunicationPortInterface", IF.plug]]],
      ["PowerPort", `${COM}/PhysicalDevice`, ["Label"], [["PowerPortInterface", `${APC}InterfaceClassLib/PowerPortInterface`]]],
      ["SensorPort", `${COM}/PhysicalDevice`, ["Label"], [["SensorPortInterface", `${APC}InterfaceClassLib/SensorPortInterface`]]],
      ...["DeviceItemBusExtension", "NodeBusExtension", "CommunicationInterfaceBusExtension"].map((n) => [n, BASE])]],
  ];

  const attribute = (a) => {
    const [name, type, more] = Array.isArray(a) ? a : [a, "xs:string"];
    return ["Attribute", { Name: name, ...(type ? { AttributeDataType: type } : {}) }, [
      more?.ref && ["RefSemantic", { CorrespondingAttributePath: more.ref }], ...(more?.kids || []).map(attribute)]];
  };
  const cls = (tag, at) => ([name, base, attrs = [], ifs = [], kids = []]) => [tag, { Name: name, ...(base ? { RefBaseClassPath: base } : {}) }, [
    ...attrs.map(attribute), ...ifs.map(([n, b]) => iface(n, uuidOf(`lib|${at}/${name}/${n}`), b)), ...kids.map(cls(tag, `${at}/${name}`))]];
  const lib = (tag) => ([name, version, kids]) => [`${tag}Lib`, { Name: name }, [["Version", null, version], ...kids.map(cls(tag, name))]];
  return [...interfaces.map(lib("InterfaceClass")), ...roles.map(lib("RoleClass"))];
}
