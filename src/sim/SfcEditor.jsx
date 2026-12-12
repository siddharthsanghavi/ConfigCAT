/* Sequential Function Chart (SFC) editor docked in the Simulate panel.
 * PLCSIM's chart renderer (@plcsim/sfc-render.js) draws steps, transitions
 * and jumps; this adds a toolbar and a properties box. One step is active at
 * a time; it is highlighted live while Simulate runs. Actions use the IEC
 * qualifiers N / S / R / P (and C, which calls a routine: there is only MAIN
 * here, so it is left out). Transition conditions are ST expressions. */

import { useEffect, useMemo, useRef, useState } from "react";
import { renderSfc } from "@plcsim/sfc-render.js";
import { makeStep, makeTransition, deleteStep, seedSfcIds, activeStep } from "@plcsim/sfc.js";

const CSS = `
.ccsfc{--bg2:#fff;--fg:#1d2329;--dim:#6b7480;--acc:#2f6fdb;--rail:#7d8794;--live:#16a34a;--warn:#b26a00;--mono:ui-monospace,Consolas,monospace}
.ccsfc svg.sfc{display:block}
.ccsfc .sbox{fill:var(--bg2);stroke:var(--rail);stroke-width:1.6}
.ccsfc .sbox.inner{fill:none}
.ccsfc .sstep.active .sbox{stroke:var(--live);fill:color-mix(in srgb, var(--live) 18%, var(--bg2))}
.ccsfc .sstep.sel .sbox,.ccsfc .strans.sel .sbar{stroke:var(--acc);stroke-width:2.4}
.ccsfc .sstep,.ccsfc .strans,.ccsfc .sact{cursor:pointer}
.ccsfc .sname{fill:var(--fg);font:12px var(--mono);text-anchor:middle;pointer-events:none}
.ccsfc .swire{stroke:var(--rail);stroke-width:1.6;fill:none}
.ccsfc .swire.jump{stroke-dasharray:4 3}
.ccsfc .sbar{stroke:var(--fg);stroke-width:2.4}
.ccsfc .strans.hot .sbar{stroke:var(--live)}
.ccsfc .scond{fill:var(--acc);font:10.5px var(--mono);pointer-events:none}
.ccsfc .strans.hot .scond{fill:var(--live)}
.ccsfc .sjump{fill:var(--dim);font:10px var(--mono);pointer-events:none}
.ccsfc .sq{fill:var(--warn);font:11px var(--mono);text-anchor:middle;pointer-events:none}
.ccsfc .satarget{fill:var(--fg);font:11px var(--mono);pointer-events:none}
.ccsfc .sabox{fill:var(--bg2);stroke:var(--rail);stroke-width:1.2}
`;

const QUALS = ["N", "S", "R", "P"];
const clone = (x) => JSON.parse(JSON.stringify(x));
export const emptyChart = () => {
  const s0 = makeStep("Init", true), s1 = makeStep("Step_1");
  return { steps: [s0, s1], transitions: [makeTransition(s0.id, s1.id, "TRUE"), makeTransition(s1.id, s0.id, "FALSE")] };
};

export default function SfcEditor({ chart, setChart, power, online, state, tags = [], C, btn, mono }) {
  const [sel, setSel] = useState(null); // { kind: "step" | "transition", id }
  const host = useRef(null);
  useMemo(() => seedSfcIds([{ lang: "SFC", ...chart }]), []); // eslint-disable-line react-hooks/exhaustive-deps
  const edit = (fn) => { const r = clone(chart); fn(r); setChart(r); };

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const routine = { name: "MAIN", lang: "SFC", ...chart };
    el.replaceChildren(renderSfc(routine, {
      online, power, activeStep: state ? activeStep(state, "MAIN") : null, selected: sel,
      onSelect: (s) => setSel(s),
    }, Math.max(640, el.clientWidth - 20)));
  });

  const step = sel?.kind === "step" && chart.steps.find((s) => s.id === sel.id);
  const tr = sel?.kind === "transition" && chart.transitions.find((t) => t.id === sel.id);
  const tb = { ...btn, padding: "2px 7px", fontFamily: mono, fontSize: 11 };
  const inp = { display: "block", width: "100%", fontFamily: mono, fontSize: 12, padding: "2px 4px" };

  const addStep = () => edit((r) => {
    const s = makeStep(`Step_${r.steps.length}`);
    r.steps.push(s);
    // chain it after the selected step, else after the last one
    const from = (sel?.kind === "step" && sel.id) || r.steps[r.steps.length - 2]?.id;
    if (from) r.transitions.push(makeTransition(from, s.id, "FALSE"));
    setSel({ kind: "step", id: s.id });
  });
  const addTransition = () => edit((r) => {
    if (sel?.kind !== "step") return;
    const t = makeTransition(sel.id, r.steps.find((s) => s.initial)?.id || r.steps[0].id, "FALSE");
    r.transitions.push(t);
    setSel({ kind: "transition", id: t.id });
  });
  const remove = () => edit((r) => {
    if (sel?.kind === "step") deleteStep(r, sel.id);
    else if (sel?.kind === "transition") r.transitions = r.transitions.filter((t) => t.id !== sel.id);
    setSel(null);
  });
  const setStep = (fn) => edit((r) => { const s = r.steps.find((x) => x.id === sel.id); if (s) fn(s, r); });
  const setTr = (fn) => edit((r) => { const t = r.transitions.find((x) => x.id === sel.id); if (t) fn(t); });

  return (
    <div className="ccsfc" style={{ display: "flex", height: "100%", minHeight: 0 }} data-testid="sfc">
      <style>{CSS}</style>
      <div style={{ flex: 1, overflow: "auto", background: "#FCFCFD" }} className="scroll" onClick={() => setSel(null)}>
        <div style={{ display: "flex", gap: 4, alignItems: "center", padding: "8px 10px" }} onClick={(e) => e.stopPropagation()}>
          <button style={tb} data-testid="sfc-step" onClick={addStep}>+ Step</button>
          <button style={tb} disabled={sel?.kind !== "step"} onClick={addTransition} title="A new transition out of the selected step">+ Transition</button>
          <button style={tb} disabled={!sel} onClick={remove}>Delete</button>
          <span style={{ color: C.muted, fontSize: 12, marginLeft: 6 }}>One step is active at a time; a step's transitions are tried top to bottom.</span>
        </div>
        <div ref={host} />
      </div>
      <div style={{ width: 250, borderLeft: `1px solid ${C.line}`, padding: 10, overflow: "auto", fontSize: 12 }} className="scroll">
        <datalist id="sfc-tags">{tags.map((t) => <option key={t} value={t} />)}</datalist>
        {step ? (
          <>
            <label style={{ display: "block", marginBottom: 6 }}><span style={{ color: C.muted }}>Step name</span>
              <input value={step.name} onChange={(e) => { const v = e.target.value.replace(/[^\w]/g, "").slice(0, 32); setStep((s) => { s.name = v; }); }} style={inp} /></label>
            <label style={{ display: "block", marginBottom: 8 }}><input type="checkbox" checked={!!step.initial}
              onChange={(e) => setStep((s, r) => { if (e.target.checked) r.steps.forEach((x) => { x.initial = x.id === s.id; }); })} /> initial step</label>
            <div style={{ color: C.muted, marginBottom: 4 }}>Actions</div>
            {(step.actions || []).map((a, i) => (
              <div key={i} style={{ display: "flex", gap: 4, marginBottom: 4 }}>
                <select value={a.q} onChange={(e) => setStep((s) => { s.actions[i].q = e.target.value; })} style={{ fontFamily: mono, fontSize: 11.5 }}>
                  {QUALS.map((q) => <option key={q}>{q}</option>)}
                </select>
                <input list="sfc-tags" value={a.target} onChange={(e) => { const v = e.target.value.trim(); setStep((s) => { s.actions[i].target = v; }); }} style={{ ...inp, display: "inline-block", flex: 1 }} />
                <button style={tb} onClick={() => setStep((s) => { s.actions.splice(i, 1); })}>✕</button>
              </div>
            ))}
            <button style={tb} onClick={() => setStep((s) => { (s.actions ||= []).push({ q: "N", target: "" }); })}>+ action</button>
            <div style={{ color: C.muted, marginTop: 8, lineHeight: 1.4 }}>N: on while the step is active · S: set on entry · R: reset on entry · P: one-scan pulse on entry.</div>
          </>
        ) : tr ? (
          <>
            <label style={{ display: "block", marginBottom: 6 }}><span style={{ color: C.muted }}>From</span>
              <select value={tr.from} onChange={(e) => setTr((t) => { t.from = e.target.value; })} style={inp}>{chart.steps.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
            <label style={{ display: "block", marginBottom: 6 }}><span style={{ color: C.muted }}>To</span>
              <select value={tr.to} onChange={(e) => setTr((t) => { t.to = e.target.value; })} style={inp}>{chart.steps.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
            <label style={{ display: "block" }}><span style={{ color: C.muted }}>Condition (ST expression)</span>
              <input list="sfc-tags" value={tr.cond} data-testid="sfc-cond" onChange={(e) => { const v = e.target.value; setTr((t) => { t.cond = v; }); }} style={inp} /></label>
          </>
        ) : <div style={{ color: C.muted, lineHeight: 1.45 }}>Click a step to name it and give it actions, or a transition to set its condition (e.g. <code>Term13_In1 AND NOT Term13_In2</code>).</div>}
      </div>
    </div>
  );
}
