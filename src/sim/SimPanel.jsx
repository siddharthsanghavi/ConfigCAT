import LadderEditor from "./LadderEditor.jsx";
import FbdEditor from "./FbdEditor.jsx";
import SfcEditor, { emptyChart } from "./SfcEditor.jsx";
/* Docked panel shown while Simulate is on: runtime, EtherCAT state, the ST
 * program, live I/O with forcing, and what the simulator noticed. */

import { useState, useEffect } from "react";
import { MASTERS, FAMILY_LABEL } from "../plcsim/masters.js";
import { WIRE_FAULTS, DEVICE_FAULTS } from "./faults.js";
import { elapsed, LOTO_STEPS, lotoScore } from "../model/workorders.js";

const C = { ink: "#1C2126", muted: "#69727C", line: "#D9DDE1", panel: "#FFFFFF", bg: "#F6F7F8", brand: "#D71920", ok: "#1F7A4D", warn: "#9A6A00" };
const mono = "ui-monospace,Menlo,Consolas,monospace";
const btn = { border: `1px solid ${C.line}`, background: C.panel, color: C.ink, padding: "4px 10px", borderRadius: 7, fontSize: 12, cursor: "pointer", fontWeight: 500 };
const on = { background: C.ink, color: "#fff", border: `1px solid ${C.ink}` };
const head = { fontSize: 10.5, fontWeight: 700, color: C.muted, letterSpacing: 0.4, margin: "0 0 6px" };

export default function SimPanel({ sim, code, setCode, lang = "ST", setLang, rungs = [], setRungs, blocks = [], setBlocks, chart, setChart, runtimeId, setRuntime, onReset, faults = [], setFaults, faultTargets, workorder = null, onReport, onAuthor, onEndWorkOrder, locks = [], setLocks, disconnects = [], meterOn, toggleMeter, scopeOn, toggleScope, hmiOn, toggleHmi, machOn, toggleMachine }) {
  const [tab, setTab] = useState("io");
  const { station, view, errors } = sim;
  if (!station) return null;
  const mode = view?.plcMode || "STOP";
  const modeColor = mode === "RUN" ? C.ok : mode === "FAULT" ? C.brand : C.muted;
  const chans = station.chans.filter((c) => c.address);
  const issues = view?.issues || [];
  const nErr = issues.filter((i) => i.level === "error").length + errors.length;

  return (
    <div style={{ height: "min(300px, 42vh)", flex: "0 0 auto", borderTop: `1px solid ${C.line}`, background: C.panel, display: "flex", flexDirection: "column", minHeight: 0 }}>
      {/* toolbar */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", borderBottom: `1px solid ${C.line}`, flexWrap: "wrap" }}>
        <span style={{ fontSize: 11, fontWeight: 800, color: "#fff", background: modeColor, borderRadius: 5, padding: "3px 8px" }}>PLC {mode}</span>
        <select value={station.runtime.id} onChange={(e) => setRuntime(e.target.value)}
          title="EtherCAT master runtime — only controllers that master EtherCAT natively"
          style={{ ...btn, padding: "4px 6px", maxWidth: 210 }}>
          {Object.keys(FAMILY_LABEL).map((fam) => (
            <optgroup key={fam} label={FAMILY_LABEL[fam]}>
              {MASTERS.filter((m) => m.family === fam).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </optgroup>
          ))}
        </select>
        {runtimeId && <button style={btn} onClick={() => setRuntime(null)} title="Use the runtime of the master placed in the drawing">auto</button>}
        <span style={{ width: 1, height: 20, background: C.line }} />
        <span style={{ fontSize: 11, fontWeight: 700, color: C.muted }}>EtherCAT</span>
        {["INIT", "PREOP", "SAFEOP", "OP"].map((s) => (
          <button key={s} style={{ ...btn, padding: "4px 8px", ...(sim.esm === s ? on : null) }} onClick={() => sim.setEsm(s)}
            title={s === "OP" ? "Inputs and outputs exchanged" : s === "SAFEOP" ? "Inputs only — outputs held off" : "No process data"}>{s}</button>
        ))}
        <span style={{ width: 1, height: 20, background: C.line }} />
        <button style={{ ...btn, ...(sim.plcRun ? on : null) }} onClick={() => sim.setPlcRun(!sim.plcRun)}>{sim.plcRun ? "■ Stop PLC" : "▶ Run PLC"}</button>
        {mode === "FAULT" && <button style={btn} onClick={sim.clearFault}>Clear fault</button>}
        <button style={{ ...btn, ...(sim.dirty ? { borderColor: C.brand, color: C.brand, fontWeight: 700 } : null) }} onClick={sim.download}
          title="Compile the program and load it into the simulated controller">
          {sim.dirty ? "Download changes" : "Download"}
        </button>
        {toggleScope && <button style={{ ...btn, ...(scopeOn ? on : null) }} onClick={toggleScope} title="Trace points and PLC tags over time">Oscilloscope</button>}
        {toggleMachine && <button style={{ ...btn, ...(machOn ? on : null) }} onClick={toggleMachine} title="A conveyor bound to the motor, photo-eyes and pusher: something for the program to move">Machine</button>}
        {toggleHmi && <button style={{ ...btn, ...(hmiOn ? on : null) }} onClick={toggleHmi} title="An operator panel: buttons, lamps and numbers bound to PLC tags">HMI</button>}
        {toggleMeter && <button style={{ ...btn, ...(meterOn ? on : null) }} onClick={toggleMeter} title="Clip a multimeter's probes onto connection points">Multimeter</button>}
        <span style={{ flex: 1 }} />
        {(view?.supplies || []).map((x) => (
          <span key={x.uid} title={`${x.id}: live 24 V load, from typical per-load values${x.ratedA ? ` (rated ${x.ratedA} A)` : ""}`}
            style={{ fontSize: 11, fontFamily: mono, color: !x.on ? C.brand : x.ratedA && x.a > x.ratedA ? C.brand : C.ink }}>
            {x.id} {x.on ? `≈${x.a.toFixed(2)} A${x.ratedA ? ` / ${x.ratedA} A` : ""}` : "OFF"}
          </span>
        ))}
        <span style={{ fontSize: 11, color: C.muted, fontFamily: mono }}>
          {station.slaves.length} slaves · WKC {view?.wkc ?? 0}/{view?.expectWkc ?? 0} · cycle {station.runtime.periodMs} ms · scan {(view?.scanMs || 0).toFixed(3)} ms
        </span>
      </div>

      <div style={{ display: "flex", gap: 4, padding: "6px 12px 0" }}>
        {[["io", `I/O (${chans.length})`], ["prog", `Program (${lang})`], ["msg", `Messages${nErr ? ` · ${nErr}` : ""}`], ["flt", workorder ? `Work order · ${workorder.found}/${workorder.total}` : `Faults${faults.length ? ` · ${faults.length}` : ""}`]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)}
            style={{ ...btn, borderRadius: "7px 7px 0 0", borderBottom: "none", ...(tab === k ? { background: C.bg, fontWeight: 700 } : { color: C.muted }) }}>{l}</button>
        ))}
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 11, color: C.muted, alignSelf: "center" }}>
          Click push-buttons, switches and sensors on the canvas to operate them.
        </span>
      </div>

      <div style={{ flex: 1, minHeight: 0, background: C.bg, borderTop: `1px solid ${C.line}`, overflow: "auto" }} className="scroll">
        {tab === "io" && <IoTable chans={chans} station={station} view={view} sim={sim} />}
        {tab === "prog" && setLang && (
          <div style={{ display: "flex", gap: 6, alignItems: "center", padding: "4px 10px", borderBottom: `1px solid ${C.line}`, fontSize: 12 }}>
            <span style={{ color: C.muted }}>MAIN in</span>
            {[["ST", "Structured Text"], ["LD", "Ladder"], ["FBD", "FBD"], ["SFC", "SFC"]].map(([k, l]) => (
              <button key={k} data-testid={`lang-${k}`} onClick={() => { if (k === "SFC" && !chart) setChart(emptyChart()); setLang(k); }} style={{ ...btn, padding: "2px 8px", ...(lang === k ? { borderColor: C.brand, color: C.brand } : null) }}>{l}</button>
            ))}
            <button style={{ ...btn, padding: "2px 8px", marginLeft: "auto" }} data-testid="prog-download" onClick={() => sim.download()}>Download</button>
            <span style={{ color: errors.length ? C.brand : C.ok }}>
              {errors.length ? errors.map((e) => `${e.rung !== undefined ? `Rung ${e.rung}: ` : e.line ? `Line ${e.line}: ` : ""}${e.msg}`).join(" · ").slice(0, 160)
                : sim.dirty ? "Edited: Download to load it." : "Loaded and running."}
            </span>
          </div>
        )}
        {tab === "prog" && lang === "LD" && (
          <div style={{ height: "calc(100% - 31px)", minHeight: 0 }}>
            <LadderEditor rungs={rungs} setRungs={setRungs} power={sim.power} online={!!sim.power && sim.plcRun}
              tags={sim.tagNames || []} C={C} btn={btn} mono={mono} />
          </div>
        )}
        {tab === "prog" && lang === "FBD" && (
          <div style={{ height: "calc(100% - 31px)", minHeight: 0 }}>
            <FbdEditor blocks={blocks} setBlocks={setBlocks} power={sim.power} online={!!sim.power && sim.plcRun}
              tags={sim.tagNames || []} C={C} btn={btn} mono={mono} />
          </div>
        )}
        {tab === "prog" && lang === "SFC" && chart && (
          <div style={{ height: "calc(100% - 31px)", minHeight: 0 }}>
            <SfcEditor chart={chart} setChart={setChart} power={sim.power} online={!!sim.power && sim.plcRun} state={sim.plcState}
              tags={sim.tagNames || []} C={C} btn={btn} mono={mono} />
          </div>
        )}
        {tab === "prog" && lang === "ST" && (
          <div style={{ display: "flex", height: setLang ? "calc(100% - 31px)" : "100%", minHeight: 0 }}>
            <textarea value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false}
              onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); sim.download(); } }}
              style={{ flex: 1, resize: "none", border: "none", outline: "none", padding: "10px 12px", fontFamily: mono, fontSize: 12.5, lineHeight: 1.5, background: "#FCFCFD", color: C.ink, tabSize: 4 }} />
            <div style={{ width: 260, borderLeft: `1px solid ${C.line}`, padding: 10, overflow: "auto", fontSize: 12 }} className="scroll">
              <div style={head}>COMPILE</div>
              {errors.length ? errors.map((e, i) => (
                <div key={i} style={{ color: C.brand, marginBottom: 6 }}>{e.line ? `Line ${e.line}: ` : ""}{e.msg}</div>
              )) : <div style={{ color: C.ok }}>{sim.dirty ? "Edited — Download (Ctrl+Enter) to load it." : "Loaded and running."}</div>}
              <div style={{ ...head, marginTop: 12 }}>PROGRAM</div>
              <button style={btn} onClick={onReset} title="Replace the program with an I/O-check program for this station">Reset to I/O check</button>
              <div style={{ color: C.muted, marginTop: 10, lineHeight: 1.45 }}>
                Structured Text, IEC 61131-3. Timers (TON / TOF / TP), counters (CTU / CTD), R_TRIG / F_TRIG, RS / SR, IF / CASE / FOR / WHILE.
              </div>
            </div>
          </div>
        )}
        {tab === "flt" && setFaults && <FaultTab faults={faults} setFaults={setFaults} targets={faultTargets} workorder={workorder} onReport={onReport} onAuthor={onAuthor} onEndWorkOrder={onEndWorkOrder} />}
        {tab === "flt" && setLocks && disconnects.length > 0 && (
          <div style={{ padding: "6px 10px", borderTop: "1px solid #ddd", fontSize: 12 }} data-testid="loto">
            <b>Lockout / tagout</b> — a locked disconnect is held off and can't be switched on from the canvas.
            {disconnects.map((x) => {
              const on = locks.includes(x.uid);
              return (
                <div key={x.uid} style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>
                  <span style={{ minWidth: 120 }}>{x.label}</span>
                  <span style={{ color: on ? "#b42318" : "#667085" }}>{on ? "🔒 Locked off" : "Unlocked"}</span>
                  <button style={{ ...btn, padding: "2px 8px" }} data-testid={`loto-${x.uid}`}
                    onClick={() => setLocks(on ? locks.filter((u) => u !== x.uid) : [...locks, x.uid])}>{on ? "Remove lock" : "Lock off"}</button>
                </div>
              );
            })}
          </div>
        )}
        {tab === "msg" && (
          <div style={{ padding: 10, fontSize: 12.5 }}>
            {!issues.length && !errors.length && <div style={{ color: C.ok }}>Nothing to report — the station is running.</div>}
            {errors.map((e, i) => <Msg key={`e${i}`} level="error" msg={`Program${e.line ? `, line ${e.line}` : ""}: ${e.msg}`} />)}
            {issues.map((m, i) => <Msg key={i} {...m} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function Msg({ level, msg }) {
  const col = level === "error" ? C.brand : level === "warn" ? C.warn : C.muted;
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 6, lineHeight: 1.4 }}>
      <span style={{ color: col, fontWeight: 800, width: 14 }}>{level === "error" ? "✕" : level === "warn" ? "!" : "i"}</span>
      <span>{msg}</span>
    </div>
  );
}

function IoTable({ chans, station, view, sim }) {
  const part = Object.fromEntries(station.slaves.map((s) => [s.position, s.part]));
  if (!chans.length) return <div style={{ padding: 12, fontSize: 12.5, color: C.muted }}>No process data on the bus yet — add I/O terminals behind a coupler, or check the Messages tab.</div>;
  const cell = { padding: "4px 10px", borderBottom: `1px solid ${C.line}`, fontSize: 12, whiteSpace: "nowrap" };
  return (
    <table style={{ borderCollapse: "collapse", width: "100%" }}>
      <thead>
        <tr style={{ position: "sticky", top: 0, background: C.bg, textAlign: "left" }}>
          {["Variable", "Address", "Device", "Dir", "Value", "Force"].map((h) => <th key={h} style={{ ...cell, fontSize: 10.5, color: C.muted, fontWeight: 700 }}>{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {chans.map((c) => {
          const v = view?.io?.[c.key];
          const f = sim.forces[c.key];
          const digital = c.r === "di" || c.r === "do";
          return (
            <tr key={c.key} style={{ background: f !== undefined ? "#FFF6E0" : undefined }}>
              <td style={{ ...cell, fontFamily: mono, fontWeight: 600 }}>{c.tag}</td>
              <td style={{ ...cell, fontFamily: mono, color: C.muted }}>{c.address}</td>
              <td style={{ ...cell, color: C.muted }}>{c.name.split("_")[0]} · {part[c.slave]}</td>
              <td style={{ ...cell, color: C.muted }}>{c.r === "di" || c.r === "ai" ? "in" : "out"}</td>
              <td style={cell}>
                {digital ? (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: mono, fontWeight: 700, color: v ? C.ok : C.muted }}>
                    <span style={{ width: 9, height: 9, borderRadius: 5, background: v ? "#3DD16B" : "#C9CDD2", boxShadow: v ? "0 0 6px #3DD16B" : "none" }} />
                    {v ? "TRUE" : "FALSE"}
                    {c.r === "do" && v && view && !view.driven?.[c.key] && (
                      <span style={{ fontWeight: 500, color: C.warn }} title="Commanded, but the terminal is not putting out 24 V — see Messages (not in OP, no Up supply, or tripped)">· not driven</span>
                    )}
                  </span>
                ) : <span style={{ fontFamily: mono, fontWeight: 700 }}>{Number(v || 0)}</span>}
              </td>
              <td style={cell}>
                {digital ? (
                  <select value={f === undefined ? "" : f ? "1" : "0"} style={{ ...btn, padding: "2px 4px", fontSize: 11.5 }}
                    onChange={(e) => sim.setForce(c.key, e.target.value === "" ? null : e.target.value === "1")}>
                    <option value="">—</option><option value="1">TRUE</option><option value="0">FALSE</option>
                  </select>
                ) : (
                  <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                    <input type="range" min="0" max="32767" step="1" value={f ?? 0} style={{ width: 110 }}
                      onChange={(e) => sim.setForce(c.key, Number(e.target.value))} />
                    {f !== undefined && <button style={{ ...btn, padding: "1px 6px" }} onClick={() => sim.setForce(c.key, null)}>✕</button>}
                  </span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/* Fault injection. Puzzle mode hides which faults are in, so a trainee has
 * to find them from symptoms (and, later, with the multimeter). */
function FaultTab({ faults, setFaults, targets, workorder, onReport, onAuthor, onEndWorkOrder }) {
  const [kind, setKind] = useState("open");
  const [t1, setT1] = useState("");
  const [t2, setT2] = useState("");
  const [hide, setHide] = useState(false);
  const [woTitle, setWoTitle] = useState("");
  const [woSym, setWoSym] = useState("");
  const [last, setLast] = useState(null);
  const [, tick] = useState(0);
  useEffect(() => { if (!workorder || workorder.doneAt) return undefined; const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, [workorder]);
  const isWire = kind in WIRE_FAULTS || kind === "swap";
  const wires = targets?.wires || [];
  const devs = (targets?.devices || []).filter((d) => d.kinds.includes(kind));
  const opts = isWire ? wires : devs;
  const ok = t1 && opts.some((o) => o.id === t1) && (kind !== "swap" || (t2 && t2 !== t1));
  const add = () => {
    if (!ok) return;
    const f = kind === "swap" ? { kind, wire: t1, wire2: t2 } : isWire ? { kind, wire: t1 } : { kind, uid: t1 };
    setFaults([...faults, f]); setT1(""); setT2("");
  };
  const label = (f) => {
    const name = f.kind === "swap" ? "Swapped wires" : WIRE_FAULTS[f.kind] || DEVICE_FAULTS[f.kind] || f.kind;
    const w = (id) => wires.find((x) => x.id === id)?.label || id;
    const d = devs.find((x) => x.id === f.uid)?.label || (targets?.devices || []).find((x) => x.id === f.uid)?.label || f.uid;
    return `${name}: ${f.kind === "swap" ? `${w(f.wire)} ⇄ ${w(f.wire2)}` : f.wire ? w(f.wire) : d}`;
  };
  const sel = { ...btn, padding: "4px 6px", maxWidth: 280 };
  if (workorder) {
    const done = !!workorder.doneAt;
    const report = () => {
      if (!ok) return;
      const hit = onReport(isWire ? { kind, wire: t1 } : { kind, uid: t1 });
      setLast(hit ? "right" : "wrong"); setT1("");
    };
    return (
      <div style={{ padding: 10, fontSize: 12.5 }} data-testid="workorder">
        <div style={{ display: "flex", gap: 10, alignItems: "baseline", marginBottom: 4 }}>
          <b style={{ fontSize: 13.5 }}>{workorder.title}</b>
          <span style={{ color: C.muted }}>{workorder.found} of {workorder.total} found · {workorder.wrong} wrong report{workorder.wrong === 1 ? "" : "s"} · {elapsed(workorder)}</span>
          <span style={{ flex: 1 }} />
          <button style={btn} onClick={onEndWorkOrder}>{done ? "Close work order" : "Give up (show faults)"}</button>
        </div>
        <div style={{ background: "#FFF8E6", border: "1px solid #F2D58A", borderRadius: 6, padding: "6px 9px", marginBottom: 10 }}>{workorder.symptom}</div>
        {workorder.loto && (
          <div data-testid="loto" style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 10 }}>
            <div>
              {LOTO_STEPS.map(([k, l], i) => (
                <div key={k} style={{ display: "flex", gap: 6, alignItems: "center", color: workorder.loto.steps[k] ? C.ok : C.muted }}>
                  <span style={{ width: 16, fontWeight: 800 }}>{workorder.loto.steps[k] ? "\u2713" : `${i + 1}.`}</span>{l}
                </div>
              ))}
            </div>
            <div style={{ minWidth: 220 }}>
              <div style={{ fontWeight: 700 }}>Score {lotoScore(workorder)} / 100</div>
              {workorder.loto.flags.map((f) => <div key={f} style={{ color: C.brand, marginTop: 3 }}>{"\u26A0"} {f}</div>)}
              <div style={{ color: C.muted, marginTop: 4, fontSize: 11.5 }}>Lock the disconnect below. Prove dead in the meter: log a known live source, the circuit under test, then the known source again.</div>
            </div>
          </div>
        )}
        {done ? (
          <div style={{ color: C.ok, fontWeight: 700 }}>{workorder.loto ? `Score ${lotoScore(workorder)} / 100. ` : ""}Work order complete: {workorder.total} fault{workorder.total > 1 ? "s" : ""} found in {elapsed(workorder)} with {workorder.wrong} wrong report{workorder.wrong === 1 ? "" : "s"}. The design now runs as drawn.</div>
        ) : (
          <>
            <div style={{ color: C.muted, marginBottom: 6 }}>Find the fault with the meter, the trace and the I/O list, then report it. A right report repairs it.</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <select value={kind} onChange={(e) => { setKind(e.target.value); setT1(""); setLast(null); }} style={sel}>
                <optgroup label="Wire">{Object.entries(WIRE_FAULTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</optgroup>
                <optgroup label="Device">{Object.entries(DEVICE_FAULTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</optgroup>
              </select>
              <select value={t1} onChange={(e) => { setT1(e.target.value); setLast(null); }} style={sel}>
                <option value="">{isWire ? "Which wire…" : "Which device…"}</option>
                {opts.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
              <button style={{ ...btn, ...(ok ? on : { opacity: 0.5 }) }} disabled={!ok} onClick={report}>Report fault</button>
              {last && <span style={{ fontWeight: 700, color: last === "right" ? C.ok : C.warn }}>{last === "right" ? "Right: repaired." : "Not that. Keep looking."}</span>}
            </div>
          </>
        )}
      </div>
    );
  }
  return (
    <div style={{ padding: 10, fontSize: 12.5 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
        <select value={kind} onChange={(e) => { setKind(e.target.value); setT1(""); setT2(""); }} style={sel}>
          <optgroup label="Wire">{Object.entries(WIRE_FAULTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}<option value="swap">Swapped wires</option></optgroup>
          <optgroup label="Device">{Object.entries(DEVICE_FAULTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</optgroup>
        </select>
        <select value={t1} onChange={(e) => setT1(e.target.value)} style={sel}>
          <option value="">{isWire ? "Choose a wire…" : "Choose a device…"}</option>
          {opts.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        {kind === "swap" && (
          <select value={t2} onChange={(e) => setT2(e.target.value)} style={sel}>
            <option value="">…and the wire to swap with</option>
            {wires.filter((o) => o.id !== t1).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        )}
        <button style={{ ...btn, ...(ok ? on : { opacity: 0.5 }) }} disabled={!ok} onClick={add}>Inject</button>
        <span style={{ flex: 1 }} />
        <label style={{ fontSize: 12, color: C.muted, display: "flex", gap: 5, alignItems: "center" }}>
          <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} /> Puzzle mode (hide the list)
        </label>
        {!!faults.length && <button style={btn} onClick={() => setFaults([])}>Clear all</button>}
      </div>
      {!opts.length && <div style={{ color: C.muted, marginBottom: 8 }}>{isWire ? "Draw some wires first." : "No device in this design can take that fault."}</div>}
      {!faults.length ? <div style={{ color: C.ok }}>No faults injected — the design runs as drawn.</div>
        : hide ? <div style={{ color: C.warn }}>{faults.length} fault{faults.length > 1 ? "s" : ""} hidden. Find {faults.length > 1 ? "them" : "it"} from the symptoms.</div>
        : faults.map((f, i) => (
          <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 5 }}>
            <span style={{ color: C.brand, fontWeight: 800, width: 14 }}>⚡</span>
            <span style={{ flex: 1 }}>{label(f)}</span>
            <button style={{ ...btn, padding: "2px 8px" }} onClick={() => setFaults(faults.filter((_, k) => k !== i))}>Remove</button>
          </div>
        ))}
      {!!faults.length && onAuthor && (
        <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 10, flexWrap: "wrap" }}>
          <b>Make a work order of these faults:</b>
          <input value={woTitle} onChange={(e) => setWoTitle(e.target.value)} placeholder="Title (WO-201 · …)" style={{ ...sel, width: 180 }} />
          <input value={woSym} onChange={(e) => setWoSym(e.target.value)} placeholder="Symptom the operator reports" style={{ ...sel, width: 300, maxWidth: 300 }} />
          <button style={{ ...btn, ...(woTitle && woSym ? on : { opacity: 0.5 }) }} disabled={!woTitle || !woSym} onClick={() => { onAuthor(woTitle, woSym); setWoTitle(""); setWoSym(""); }}>Make work order</button>
        </div>
      )}
      <div style={{ color: C.muted, marginTop: 12, lineHeight: 1.45 }}>
        A high-resistance joint is treated as open under load. A short to PE acts as a short to 0 V, as 0 V is bonded to PE in a PELV 24 V system. Faults are saved with the project.
      </div>
    </div>
  );
}
