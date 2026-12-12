/* Function Block Diagram (FBD) editor docked in the Simulate panel. PLCSIM's
 * own canvas (@plcsim/fbd-render.js) draws the blocks and wires; this wraps it
 * in React with a block palette and a properties box. Wiring: click an output
 * pin, then an input pin. Click a wire to cut it. Drag a block by its header.
 * Values on the wires are drawn live while Simulate runs. */

import { useEffect, useMemo, useRef, useState } from "react";
import { renderFbd } from "@plcsim/fbd-render.js";
import { FBD_BLOCKS, makeBlock, insOf, addInput, deleteBlock, connect, seedFbdIds } from "@plcsim/fbd.js";

const GROUPS = [
  ["Variable", ["VAR_IN", "VAR_OUT"]],
  ["Boolean", ["AND", "OR", "XOR", "NOT"]],
  ["Compare", ["GT", "GE", "LT", "LE", "EQ", "NE"]],
  ["Math", ["ADD", "SUB", "MUL", "DIV", "LIMIT", "SEL", "MOVE", "SCALE"]],
  ["Function blocks", ["TON", "TOF", "TP", "CTU", "CTD", "R_TRIG", "F_TRIG", "RS", "SR"]],
];

const CSS = `
.ccfbd{--bg2:#fff;--canvas:#FCFCFD;--fg:#1d2329;--dim:#6b7480;--acc:#2f6fdb;--rail:#7d8794;--live:#16a34a;--warn:#b26a00;--err:#d92d20;--mono:ui-monospace,Consolas,monospace}
.ccfbd svg.fbd{display:block}
.ccfbd .fbox{fill:var(--bg2);stroke:var(--rail);stroke-width:1.4}
.ccfbd .fblk.sel .fbox{stroke:var(--acc);stroke-width:2}
.ccfbd .fsep{stroke:var(--rail);stroke-width:1}
.ccfbd .ftitle{fill:var(--fg);font:11px var(--mono);text-anchor:middle;pointer-events:none}
.ccfbd .finst{fill:var(--warn);font:10px var(--mono);text-anchor:middle;pointer-events:none}
.ccfbd .fpin{fill:var(--dim);font:9.5px var(--mono);pointer-events:none}
.ccfbd .flit{fill:var(--acc);font:10px var(--mono);pointer-events:none}
.ccfbd .fval{fill:var(--live);font:10px var(--mono);pointer-events:none}
.ccfbd .fwire{stroke:var(--rail);stroke-width:1.6;fill:none}
.ccfbd .fwire.hot{stroke:var(--live);stroke-width:2}
.ccfbd path.fwire{cursor:pointer}
.ccfbd path.fwire:hover{stroke:var(--err)}
.ccfbd .finv{fill:var(--canvas);stroke:var(--rail)}
.ccfbd .fpin-hit{fill:transparent;cursor:crosshair}
.ccfbd .fpin-hit:hover{fill:color-mix(in srgb, var(--acc) 35%, transparent)}
.ccfbd .pin-armed{fill:var(--acc);opacity:.8}
.ccfbd .fdrag{fill:transparent;cursor:move}
`;

const clone = (x) => JSON.parse(JSON.stringify(x));

export default function FbdEditor({ blocks, setBlocks, power, online, tags = [], C, btn, mono }) {
  const [selId, setSelId] = useState(null);
  const [linkFrom, setLinkFrom] = useState(null);
  const host = useRef(null);
  useMemo(() => seedFbdIds([{ lang: "FBD", blocks }]), []); // eslint-disable-line react-hooks/exhaustive-deps
  const edit = (fn) => { const r = { blocks: clone(blocks) }; fn(r); setBlocks(r.blocks); };
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const W = Math.max(900, ...blocks.map((b) => b.x + 240)), H = Math.max(420, ...blocks.map((b) => b.y + 160));
    el.replaceChildren(renderFbd({ name: "MAIN", lang: "FBD", blocks }, {
      power, online, selectedId: selId, linkFrom,
      onSelect: (b) => setSelId(b.id),
      onMove: (b, x, y) => setBlocks(blocksRef.current.map((q) => (q.id === b.id ? { ...q, x, y } : q))),
      onMoveEnd: () => {},
      onCutWire: (b, pin) => edit((r) => { const q = r.blocks.find((x) => x.id === b.id); if (q) q.ins[pin].src = null; }),
      onBackground: () => { setLinkFrom(null); setSelId(null); },
      onPinClick: (b, pin, dir) => {
        if (dir === "out") { setLinkFrom({ b: b.id, p: pin }); return; }
        if (linkFrom && linkFrom.b !== b.id) edit((r) => connect(r, linkFrom, { b: b.id, p: pin }));
        setLinkFrom(null);
      },
    }, W, H));
  });

  const add = (type) => edit((r) => {
    const n = r.blocks.length;
    const b = makeBlock(type, 40 + (n % 4) * 200, 30 + Math.floor(n / 4) * 120);
    r.blocks.push(b);
    setSelId(b.id);
  });
  const sel = blocks.find((b) => b.id === selId);
  const def = sel && FBD_BLOCKS[sel.type];
  const setSel = (fn) => edit((r) => { const q = r.blocks.find((x) => x.id === selId); if (q) fn(q); });
  const tb = { ...btn, padding: "2px 7px", fontFamily: mono, fontSize: 11 };
  const inp = { display: "block", width: "100%", fontFamily: mono, fontSize: 12, padding: "2px 4px" };

  return (
    <div className="ccfbd" style={{ display: "flex", height: "100%", minHeight: 0 }} data-testid="fbd">
      <style>{CSS}</style>
      <div style={{ flex: 1, overflow: "auto", background: "#FCFCFD" }} className="scroll">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center", padding: "8px 10px", position: "sticky", top: 0, left: 0, background: "#FCFCFD", zIndex: 1 }}>
          {GROUPS.map(([g, types]) => (
            <span key={g} style={{ display: "inline-flex", gap: 3, marginRight: 6 }} title={g}>
              {types.map((t) => <button key={t} style={tb} data-testid={`fbd-${t}`} title={FBD_BLOCKS[t].title} onClick={() => add(t)}>{t}</button>)}
            </span>
          ))}
          <button style={tb} disabled={!sel} onClick={() => { edit((r) => deleteBlock(r, selId)); setSelId(null); }}>Delete</button>
          {linkFrom && <span style={{ color: C.brand, fontSize: 12 }}>Wiring from {linkFrom.p}: click an input pin (or the background to cancel)</span>}
        </div>
        <div ref={host} />
      </div>
      <div style={{ width: 230, borderLeft: `1px solid ${C.line}`, padding: 10, overflow: "auto", fontSize: 12 }} className="scroll">
        {sel && def ? (
          <>
            <div style={{ fontFamily: mono, color: C.brand, marginBottom: 6 }}>{sel.type} · {def.title}</div>
            {(def.tagOperand || def.fb) && (
              <label style={{ display: "block", marginBottom: 8 }}>
                <span style={{ color: C.muted }}>{def.fb ? `Instance (a ${def.fb} variable)` : "Tag"}</span>
                <input list="fbd-tags" value={sel.tag || ""} data-testid="fbd-tag" onChange={(e) => { const v = e.target.value.trim(); setSel((q) => { q.tag = v; }); }} style={inp} />
              </label>
            )}
            {insOf(sel).map((pin) => {
              const w = sel.ins[pin] || {};
              return (
                <div key={pin} style={{ marginBottom: 6 }}>
                  <span style={{ color: C.muted }}>{pin}</span>{w.src ? <span style={{ color: C.ok }}> · wired</span> : null}
                  {!w.src && <input list="fbd-tags" value={w.lit || ""} placeholder="literal or tag" onChange={(e) => { const v = e.target.value.trim(); setSel((q) => { q.ins[pin] = { ...(q.ins[pin] || {}), lit: v }; }); }} style={inp} />}
                  {def.bool && (
                    <label style={{ fontSize: 11 }}><input type="checkbox" checked={!!w.inv} onChange={(e) => setSel((q) => { q.ins[pin] = { ...(q.ins[pin] || {}), inv: e.target.checked }; })} /> negate</label>
                  )}
                </div>
              );
            })}
            {def.expandable && <button style={tb} onClick={() => setSel((q) => addInput(q))}>+ input</button>}
            <datalist id="fbd-tags">{tags.map((t) => <option key={t} value={t} />)}</datalist>
          </>
        ) : <div style={{ color: C.muted, lineHeight: 1.45 }}>Add blocks from the palette. Wire them by clicking an output pin, then an input pin; click a wire to cut it. VAR_IN reads a tag, VAR_OUT writes one. Timers and counters need an instance variable declared in the Structured Text tab (e.g. <code>T1 : TON;</code>).</div>}
      </div>
    </div>
  );
}
