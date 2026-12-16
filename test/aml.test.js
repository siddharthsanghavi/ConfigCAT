import { describe, it, expect } from "vitest";
import { CATALOG } from "../src/catalog.js";
import { wireById } from "../src/model/wires.js";
import { pointGeom, freeGeom } from "../src/model/geom.js";
import { buildStation } from "../src/sim/station.js";
import { buildCircuit } from "../src/sim/electrical.js";
import { checkoutRows } from "../src/model/checkout.js";
import { amlModel, amlRows, amlXml, plugName, processObject, uuidOf } from "../src/model/aml.js";
import { heroDoc } from "./hero.js";

const byId = Object.fromEntries(CATALOG.map((d) => [d.id, d]));
const writer = { name: "Sid's EtherCAT Configurator", id: "sids", url: "https://example.org", version: "0.1" };

function exported(doc, pos, opt = {}) {
  const st = buildStation(doc, byId, pos, wireById);
  const rows = checkoutRows(st, buildCircuit(doc, byId, pos, wireById, st), pos);
  const m = amlModel(doc, byId, pos, wireById, st, { fields: Object.fromEntries(rows.map((r) => [r.key, r.field])), ...opt });
  return { m, st, xml: amlXml(m, { writer, date: new Date("2026-12-16T08:00:00Z") }) };
}
// rails: [["uid", "part"], …] per rail; cables: [["uid", "label"], ["uid", "label"]]
function design(rails, free = [], cables = [], name = "Line 4") {
  const pos = {};
  const R = rails.map((items, i) => ({ id: `r${i + 1}`, items: items.map(([uid, catId]) => { pos[uid] = { d: byId[catId], geom: pointGeom(byId[catId]), ri: i }; return { uid, catId }; }) }));
  const F = free.map(([uid, catId]) => { pos[uid] = { d: byId[catId], geom: freeGeom(byId[catId]) }; return { uid, catId, x: 0, y: 0 }; });
  const pt = ([uid, label]) => { const i = pos[uid].geom.pts.findIndex((p) => p.label === label); if (i < 0) throw new Error(`${uid} has no ${label}`); return { uid, pt: i }; };
  return [{ name, rails: R, free: F, wires: cables.map(([a, b], i) => ({ id: `w${i}`, type: "cat5e", a: pt(a), b: pt(b) })) }, pos];
}

// a small reader for the written file: elements, attributes, text
function parse(xml) {
  const un = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  const root = { tag: "", at: {}, kids: [], text: "" }, stack = [root];
  for (const m of xml.matchAll(/<\?[^>]*\?>|<(\/?)([\w:]+)((?:\s+[\w:]+="[^"]*")*)\s*(\/?)>|([^<]+)/g)) {
    const top = stack[stack.length - 1];
    if (m[5] !== undefined) { if (m[5].trim()) top.text += un(m[5]); continue; }
    if (!m[2]) continue;
    if (m[1]) { if (top.tag !== m[2]) throw new Error(`</${m[2]}> closes <${top.tag}>`); stack.pop(); continue; }
    const n = { tag: m[2], at: {}, kids: [], text: "", up: top };
    for (const a of m[3].matchAll(/([\w:]+)="([^"]*)"/g)) n.at[a[1]] = un(a[2]);
    top.kids.push(n);
    if (!m[4]) stack.push(n);
  }
  if (stack.length !== 1) throw new Error(`<${stack.pop().tag}> is not closed`);
  return root.kids[0];
}
const all = (n, tag, out = []) => { for (const k of n.kids) { if (k.tag === tag) out.push(k); all(k, tag, out); } return out; };
const kid = (n, tag) => n.kids.filter((k) => k.tag === tag);
const attr = (n, name) => kid(kid(n, "Attribute").find((a) => a.at.Name === name) || { kids: [] }, "Value")[0]?.text;
const role = (n) => kid(n, "SupportedRoleClass")[0].at.RefRoleClassPath.split("/").pop();
const items = (x) => all(x, "InternalElement").filter((e) => role(e) === "DeviceItem" && attr(e, "TypeName") !== "Rail");

describe("AutomationML export", () => {
  const hero = heroDoc();
  const { m, st, xml } = exported(hero.doc, hero.pos);
  const root = parse(xml);

  it("resolves every class, every ID and every link", () => {
    for (const [d, pos] of [[hero.doc, hero.pos], design([[["p", "CX5140"], ["t", "EL1008"], ["j", "EK1122"]], [["c", "EK1100"], ["s", "EL2008"]]], [["b", "EP2338-0001"]], [[["j", "X1"], ["c", "X1"]], [["p", "X000"], ["b", "X40"]]])]) {
      const x = parse(exported(d, pos).xml);
      const ids = {};
      for (const tag of ["InternalElement", "ExternalInterface"]) for (const e of all(x, tag)) { expect(ids[e.at.ID]).toBeUndefined(); ids[e.at.ID] = e; }
      const classes = new Set();
      const walk = (n, at) => n.kids.forEach((k) => { if (/^(Role|Interface)Class$/.test(k.tag)) { classes.add(`${at}/${k.at.Name}`); walk(k, `${at}/${k.at.Name}`); } });
      x.kids.filter((k) => /ClassLib$/.test(k.tag)).forEach((l) => walk(l, l.at.Name));
      for (const e of [...all(x, "ExternalInterface"), ...all(x, "RoleClass"), ...all(x, "InterfaceClass")]) if (e.at.RefBaseClassPath) expect(classes).toContain(e.at.RefBaseClassPath);
      for (const e of all(x, "SupportedRoleClass")) expect(classes).toContain(e.at.RefRoleClassPath);
      const links = all(x, "InternalLink");
      expect(links.length).toBeGreaterThan(5);
      expect(new Set(links.map((l) => l.at.Name)).size).toBe(links.length);
      for (const l of links) for (const side of ["A", "B"]) {
        const [, id, name] = /^([0-9a-f-]{36}):(.+)$/.exec(l.at[`RefPartnerSide${side}`]);
        expect(kid(ids[id], "ExternalInterface").map((e) => e.at.Name)).toContain(name);
      }
      // the schema's order inside an element
      const rank = { Attribute: 0, ExternalInterface: 1, InternalElement: 2, SupportedRoleClass: 3, InternalLink: 4 };
      for (const e of all(x, "InternalElement")) { const r = e.kids.map((k) => rank[k.tag]); expect(r).toEqual([...r].sort((a, b) => a - b)); }
    }
  });

  it("gives the same IDs every time, and other ones to another project", () => {
    expect(exported(hero.doc, hero.pos).xml).toBe(xml);
    expect(uuidOf("a")).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    const many = new Set(); for (let i = 0; i < 20000; i++) many.add(uuidOf(`Cell|u${i}|port`));
    expect(many.size).toBe(20000);
  });

  it("has one CPU, TwinCAT's placeholder where the drawing has none", () => {
    const cpu = items(root).filter((e) => attr(e, "DeviceItemType") === "CPU");
    expect(cpu).toHaveLength(1);
    expect(attr(cpu[0], "TypeIdentifier")).toBe("OrderNumber:Cxxxx");
    expect(m.notes[0]).toMatch(/No embedded PC or IPC/);
  });

  it("puts each coupler in slot 0 and its terminals in order behind it", () => {
    const heads = items(root).filter((e) => attr(e, "DeviceItemType") === "HeadModule");
    expect(heads.map((e) => e.at.Name)).toEqual(["Term 1 (EK1100)", "Term 12 (EK1101-0010)"]);
    const rack = heads[0].up;
    const slots = items(rack);
    expect(slots.map((e) => attr(e, "PositionNumber"))).toEqual(slots.map((_, i) => String(i)));
    expect(slots.map((e) => attr(e, "TypeIdentifier").split(":")[1])).toEqual(["EK1100", "EL1008", "EL1008", "EL2008", "EL3004", "EL4004", "EL9410", "EL1904", "EL2904", "EL6910", "EK1110"]);
    expect(xml).not.toContain("EL9011"); // end caps are no EtherCAT devices
  });

  it("numbers the parts as the variables do", () => {
    for (const s of st.slaves) { const it = items(root).find((e) => e.at.Name.startsWith(`Term ${s.position} (`)); expect(attr(it, "TypeIdentifier")).toContain(s.part); }
  });

  it("follows every cable from plug to plug", () => {
    const ports = Object.fromEntries(all(root, "InternalElement").filter((e) => role(e) === "CommunicationPort").map((e) => [e.at.ID, `${e.up.up.at.Name} ${e.at.Name}`]));
    const p2p = all(root, "InternalLink").filter((l) => l.at.Name.startsWith("Link To Port2Port")).map((l) => [l.at.RefPartnerSideA, l.at.RefPartnerSideB].map((r) => ports[r.split(":")[0]]));
    expect(p2p).toEqual([
      ["Term 1 (EK1100) X1 IN", "CPU Port_1"],
      ["Term 12 (EK1101-0010) X1 IN", "Term 11 (EK1110) X1 OUT"],
      ["Term 15 (AX5103) X04 IN", "Term 12 (EK1101-0010) X2 OUT"],
      ["Term 16 (EP2338-0001) X40 IN", "Term 15 (AX5103) X05 OUT"],
      ["Term 17 (SMC-EX600) X1 IN", "Term 16 (EP2338-0001) X41 OUT"],
    ]);
  });

  it("gives every variable its channel and says what is wired to it", () => {
    const table = all(root, "InternalElement").find((e) => role(e) === "TagTable");
    const tags = kid(table, "ExternalInterface");
    expect(tags.map((t) => t.at.Name)).toEqual(st.chans.filter((c) => !hero.pos[c.uid].d.twinsafe).map((c) => c.tag));
    const prox = tags.find((t) => t.at.Name === "Term13_In1");
    expect(["DataType", "IoType", "LogicalAddress", "Comment"].map((a) => attr(prox, a))).toEqual(["BOOL", "Input", "I", "BANNER-QS18 BK"]);
    const ai = tags.find((t) => t.at.Name === "Term5_AI1");
    expect([attr(ai, "DataType"), attr(ai, "Comment")]).toEqual(["INT", undefined]);
    const link = all(root, "InternalLink").find((l) => l.at.RefPartnerSideB.endsWith(":Term13_In1"));
    expect(link.at.RefPartnerSideA).toMatch(/:Channel_DI_Channel 1\^Input$/);
    expect(exported(hero.doc, hero.pos, { vars: "wired" }).m.tags.map((t) => t.name)).toEqual(["Term13_In1", "Term14_Out1", "Term14_Out2", "Term14_Out3"]);
    expect(exported(hero.doc, hero.pos, { vars: "none" }).xml).not.toContain('Name="Variables"');
  });

  it("leaves a variable unlinked where the process data's name is not known", () => {
    const t = m.tags.find((x) => x.name === "Term17_Out1");
    expect(t.chan).toBeNull();
    expect(m.notes.some((n) => /^SMC-EX600: variables without a link/.test(n))).toBe(true);
    expect(m.notes.some((n) => /SMC-EX600: not made by Beckhoff/.test(n))).toBe(true);
    expect(m.notes.some((n) => /^TwinSAFE/.test(n))).toBe(true);
  });

  it("lists the stations for the window", () => {
    expect(amlRows(m).map((r) => [r.name, r.n, r.from, r.vars])).toEqual([
      ["CPU", 0, "", 0],
      ["Term 1 (EK1100)", 10, "CPU", 32],
      ["Term 12 (EK1101-0010)", 2, "Term 11 (EK1110) X1 OUT", 32],
      ["Term 15 (AX5103)", 0, "Term 12 (EK1101-0010) X2 OUT", 0],
      ["Term 16 (EP2338-0001)", 0, "Term 15 (AX5103) X05 OUT", 8],
      ["Term 17 (SMC-EX600)", 0, "Term 16 (EP2338-0001) X41 OUT", 8],
    ]);
    expect(amlRows(m)[1].parts).toContain("EL1008 ×2");
  });

  it("keeps a CX's own terminals in the CPU's rack, on their own network", () => {
    const { m: c, xml: x } = exported(...design([[["p", "CX5140"], ["t", "EL1008"], ["u", "EL2008"], ["e", "EL9011"]]], [["b", "EP2338-0001"]], [[["p", "X000"], ["b", "X40"]]]));
    expect(c.cpu.items.map((i) => [i.slot, i.id])).toEqual([[1, "EL1008"], [2, "EL2008"]]);
    expect(c.nets.map((n) => n.name)).toEqual(["EtherCAT 1", "EtherCAT 2"]);
    expect(c.stations.map((s) => [s.head.name, s.net])).toEqual([["Term 3 (EP2338-0001)", 1]]);
    const cpu = items(parse(x)).find((e) => attr(e, "DeviceItemType") === "CPU");
    expect(attr(cpu, "TypeIdentifier")).toBe("OrderNumber:CX5140");
    expect(kid(cpu, "InternalElement").map((e) => role(e))).toEqual(["CommunicationInterface", "CommunicationInterface", "TagTable"]);
  });

  it("starts an IPC's network at the port that is cabled", () => {
    const [doc, pos] = design([[["c", "EK1100"], ["t", "EL1008"]]], [["i", "C6015"]], []);
    const eth = pos.i.geom.pts.findIndex((p) => p.port === "rj45");
    doc.wires.push({ id: "w", type: "cat5e", a: { uid: "c", pt: pos.c.geom.pts.findIndex((p) => p.label === "X1") }, b: { uid: "i", pt: eth } });
    const { m: i } = exported(doc, pos);
    expect(i.cpu.name).toBe("C6015");
    expect(i.nets).toHaveLength(1);
    expect(amlRows(i)[1].from).toBe(`C6015 ${pos.i.geom.pts[eth].label}`);
  });

  it("keeps stations no cable reaches, without a connection", () => {
    const { m: l, xml: x } = exported(...design([[["p", "CX5140"], ["t", "EL1008"]], [["c", "EK1100"], ["s", "EL2008"]]]));
    expect(l.stations.map((s) => [s.head.name, s.loose, s.net])).toEqual([["Term 2 (EK1100)", true, null]]);
    expect(l.notes.some((n) => /^Term 2 \(EK1100\): no cable from the master/.test(n))).toBe(true);
    expect(all(parse(x), "InternalLink").filter((k) => /IoSystem|Port2Port/.test(k.at.Name))).toHaveLength(0);
  });

  it("leaves out a fieldbus coupler's station and stray terminals, and says so", () => {
    const { m: f } = exported(...design([[["p", "CX5140"], ["t", "EL1008"]], [["k", "EK9300"], ["d", "EL1008"]], [["x", "EL2008"]]]));
    expect(f.stations).toHaveLength(0);
    expect(f.notes.some((n) => /^EK9300 \(PROFINET RT\) left out/.test(n))).toBe(true);
    expect(f.notes.some((n) => /^1 terminal left out: no coupler/.test(n))).toBe(true);
  });

  it("writes one network per port of a port multiplier", () => {
    const [doc, pos] = design([[["a", "EK1100"], ["a1", "EL1008"]], [["b", "EK1100"], ["b1", "EL2008"]]], [["i", "C6015"], ["m", "CU2508"]]);
    const jack = (uid, n) => ({ uid, pt: pos[uid].geom.pts.map((p, i) => [p, i]).filter(([p]) => p.port === "rj45")[n][1] });
    const x1 = (uid) => ({ uid, pt: pos[uid].geom.pts.findIndex((p) => p.label === "X1") });
    doc.wires = [[jack("i", 0), jack("m", 0)], [jack("m", 1), x1("a")], [jack("m", 2), x1("b")]].map(([a, b], i) => ({ id: `w${i}`, type: "cat5e", a, b }));
    const { m: n } = exported(doc, pos);
    expect(n.stations.map((s) => s.kind)).toEqual(["PortMultiplier", "Coupler", "Coupler"]);
    expect(new Set(n.stations.map((s) => s.net)).size).toBe(3);
  });

  it("survives awkward project names", () => {
    const [doc, pos] = design([[["c", "EK1100"], ["t", "EL1008"]]], [], [], 'R&D <cell> "A.1"');
    const x = parse(exported(doc, pos).xml);
    expect(all(x, "InternalElement")[0].at.Name).toBe('R&D <cell> "A.1"');
  });

  it("names process data and plugs as TwinCAT does", () => {
    expect(processObject("EL1859", "do", 1, 8)).toBe("Channel 9^Output");
    expect(processObject("EL3204", "ai", 2)).toBe("RTD Inputs Channel 2^Value");
    expect(processObject("EP3204-0002", "ai", 2)).toBe("RTD RTDInputs Channel 2^Value");
    expect(processObject("EL4104", "ao", 3)).toBe("AO Output Channel 3^Analog output");
    expect(processObject("EL1252", "di", 1)).toBeNull();
    expect(processObject("EL3702", "ai", 1)).toBeNull();
    const { m: b } = exported(...design([[["c", "EK1100"], ["t", "EL1859"]]], [["b", "EP2338-0001"]], [[["c", "X2"], ["b", "X40"]]]));
    expect(b.stations[0].items[0].chans.map((c) => c.obj).slice(7, 9)).toEqual(["Channel 8^Input", "Channel 9^Output"]);
    expect(b.stations[1].head.chans.map((c) => c.obj)).toEqual(Array.from({ length: 8 }, (_, i) => `Channel ${i + 9}^Output`));
    expect(plugName(byId.EK1100, { label: "X2" }, 1)).toBe("X2 OUT");
    expect(plugName(byId.EK1122, { label: "X1" }, 0)).toBe("X1 OUT");
  });
});
