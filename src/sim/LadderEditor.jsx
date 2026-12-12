/* Ladder (LD) editor docked in the Simulate panel. The rungs are drawn by
 * PLCSIM's own renderer (@plcsim/render.js, plain SVG DOM) mounted into a
 * React host; editing is a small toolbar plus an operand box. Power flow is
 * read from the running controller's `power` map, so energised contacts,
 * coils and wires light up while Simulate runs. */

import { useEffect, useMemo, useRef, useState } from "react";
import { renderRung } from "@plcsim/render.js";
import { INSTRUCTIONS } from "@plcsim/instructions.js";
import { makeElement, makeBranch, makeRung, locate, seedIds } from "@plcsim/ladder.js";

// the instructions offered in the toolbar, in groups
const PALETTE = [
  ["Bits", ["XIC", "XIO", "ONS", "OTE", "OTL", "OTU"]],
  ["Timers / counters", ["TON", "TOF", "TP", "CTU", "CTD"]],
  ["Compare", ["EQU", "NEQ", "GRT", "GEQ", "LES", "LEQ"]],
  ["Compute", ["MOV", "ADD", "SUB", "MUL", "DIV", "SCL"]],
];

// PLCSIM's ladder look, re-themed light to sit inside ConfigCAT
const CSS = `
.ccld{--bg2:#fff;--bg3:#eef0f3;--fg:#1d2329;--dim:#6b7480;--acc:#2f6fdb;--rail:#7d8794;--live:#16a34a;--mono:ui-monospace,Consolas,monospace}
.ccld .el{cursor:pointer}
.ccld .el .box{fill:var(--bg2);stroke:var(--rail);stroke-width:1.4}
.ccld .el.sel .box{stroke:var(--acc);stroke-width:2}
.ccld .el.sel .glyph{stroke:var(--acc)}
.ccld .el text{fill:var(--fg);font:11px var(--mono);text-anchor:middle;pointer-events:none}
.ccld .el text.sub{fill:var(--dim);font-size:9.5px}
.ccld .el .glyph{stroke:var(--fg);stroke-width:1.8;fill:none}
.ccld .wire{stroke:var(--rail);stroke-width:1.6;fill:none}
.ccld .wire.hot,.ccld .el.hot .glyph{stroke:var(--live)}
.ccld .el.hot .box{stroke:var(--live)}
.ccld .el.hot text{fill:var(--live)}
.ccld .rail{stroke:var(--rail);stroke-width:2.5}
.ccld .rail.hot{stroke:var(--live)}
.ccld .drop{fill:transparent;stroke:none}
`;

const clone = (x) => JSON.parse(JSON.stringify(x));

function RungHost({ rung, ctx }) {
  const ref = useRef(null);
  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    host.replaceChildren(renderRung(rung, { ...ctx, dropZones: [] }, 560));
  });
  return <div ref={ref} />;
}

export default function LadderEditor({ rungs, setRungs, power, online, tags = [], C, btn, mono }) {
  const [sel, setSel] = useState(null); // { rung: index, id }
  // keep PLCSIM's id counter past the ids already in the program
  useMemo(() => seedIds({ routines: [{ rungs }] }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const edit = (fn) => { const next = clone(rungs); fn(next); setRungs(next); };

  const selNode = sel && rungs[sel.rung] && sel.id ? (() => { const l = locate(rungs[sel.rung], sel.id); return l ? l.list[l.index] : null; })() : null;

  const add = (op) => edit((rs) => {
    if (!rs.length) rs.push(makeRung());
    const ri = sel && rs[sel.rung] ? sel.rung : rs.length - 1;
    const node = makeElement(op);
    const loc = sel?.id && locate(rs[ri], sel.id);
    if (loc) loc.list.splice(loc.index + 1, 0, node);
    else rs[ri].elements.push(node);
    setSel({ rung: ri, id: node.id });
  });
  const branch = () => edit((rs) => {
    const loc = sel?.id && locate(rs[sel.rung], sel.id);
    if (!loc) return;
    const b = makeBranch();
    b.paths[0] = [loc.list[loc.index]];
    loc.list.splice(loc.index, 1, b);
    setSel({ rung: sel.rung, id: b.id });
  });
  const remove = () => edit((rs) => {
    if (!sel) return;
    if (!sel.id) { rs.splice(sel.rung, 1); setSel(null); return; }
    const loc = locate(rs[sel.rung], sel.id);
    if (loc) loc.list.splice(loc.index, 1);
    setSel({ rung: sel.rung, id: null });
  });
  const setOp = (i, v) => edit((rs) => { const l = locate(rs[sel.rung], sel.id); if (l) l.list[l.index].ops[i] = v; });
  const addPath = (ri, node) => edit((rs) => { const l = locate(rs[ri], node.id); if (l) l.list[l.index].paths.push([]); });

  const def = selNode && INSTRUCTIONS[selNode.op];
  const tb = { ...btn, padding: "2px 7px", fontFamily: mono, fontSize: 11 };

  return (
    <div className="ccld" style={{ display: "flex", height: "100%", minHeight: 0 }} data-testid="ladder">
      <style>{CSS}</style>
      <div style={{ flex: 1, overflow: "auto", padding: "8px 10px", background: "#FCFCFD" }} className="scroll"
        onClick={() => setSel(null)}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center", marginBottom: 8 }} onClick={(e) => e.stopPropagation()}>
          <button style={tb} data-testid="ld-rung" onClick={() => edit((rs) => { rs.push(makeRung()); setSel({ rung: rs.length - 1, id: null }); })}>+ Rung</button>
          {PALETTE.map(([g, ops]) => (
            <span key={g} style={{ display: "inline-flex", gap: 3, marginLeft: 6 }} title={g}>
              {ops.map((op) => <button key={op} style={tb} data-testid={`ld-${op}`} title={INSTRUCTIONS[op]?.title} onClick={() => add(op)}>{op}</button>)}
            </span>
          ))}
          <button style={{ ...tb, marginLeft: 6 }} disabled={!selNode} onClick={branch} title="Put the selected element on a parallel branch">Branch</button>
          <button style={tb} disabled={!sel} onClick={remove} title="Delete the selected element (or rung)">Delete</button>
        </div>
        {!rungs.length && <div style={{ color: C.muted, fontSize: 12 }}>No rungs yet: add one, then pick instructions. They go after the selected element.</div>}
        {rungs.map((r, ri) => (
          <div key={r.id} onClick={(e) => { e.stopPropagation(); setSel({ rung: ri, id: null }); }}
            style={{ border: `1px solid ${sel?.rung === ri ? C.brand : C.line}`, borderRadius: 6, marginBottom: 6, background: "#fff" }}>
            <div style={{ fontFamily: mono, fontSize: 11, color: C.muted, padding: "2px 8px", borderBottom: `1px solid ${C.line}` }}>Rung {ri}</div>
            <RungHost rung={r} ctx={{ power, online, selectedId: sel?.rung === ri ? sel.id : null,
              onSelect: (n) => setSel({ rung: ri, id: n.id }), onAddPath: (n) => addPath(ri, n) }} />
          </div>
        ))}
      </div>
      <div style={{ width: 230, borderLeft: `1px solid ${C.line}`, padding: 10, overflow: "auto", fontSize: 12 }} className="scroll">
        {selNode && def ? (
          <>
            <div style={{ fontFamily: mono, color: C.brand, marginBottom: 6 }}>{selNode.op} · {def.title}</div>
            {def.ops.map((spec, i) => (
              <label key={i} style={{ display: "block", marginBottom: 6 }}>
                <span style={{ color: C.muted }}>{spec.name}</span>
                <input list="ld-tags" value={selNode.ops[i] || ""} onChange={(e) => setOp(i, e.target.value.trim())}
                  data-testid={`ld-op-${i}`} style={{ display: "block", width: "100%", fontFamily: mono, fontSize: 12, padding: "2px 4px" }} />
              </label>
            ))}
            <datalist id="ld-tags">{tags.map((t) => <option key={t} value={t} />)}</datalist>
          </>
        ) : <div style={{ color: C.muted, lineHeight: 1.45 }}>Select an instruction to set its tags. Click a rung to add after its last element; click an element to add after it. The small circle on a branch adds a parallel path.</div>}
      </div>
    </div>
  );
}
