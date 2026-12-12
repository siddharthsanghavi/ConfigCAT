/* Oscilloscope, floating over the canvas while Simulate is on.
 * 4 channels. A source is a point (its voltage against 0 V) or a tag (a
 * PLC process-image channel, 0/1 or its analog value). Sampled once per sim
 * tick: a logic / quasi-static scope, not an analogue one. */

import { useEffect, useRef, useState } from "react";
import { findTrigger, toCsv } from "./clock.js";

const C = { ink: "#1C2126", muted: "#69727C", line: "#D9DDE1", panel: "#FFFFFF", brand: "#D71920" };
const btn = { border: `1px solid ${C.line}`, background: C.panel, color: C.ink, padding: "3px 7px", borderRadius: 6, fontSize: 11.5, cursor: "pointer", fontWeight: 500 };
const on = { background: C.ink, color: "#fff", border: `1px solid ${C.ink}` };
const CH_COL = ["#F2C200", "#2FB8E6", "#E0479E", "#43C46B"];
const TB = [10, 20, 50, 100, 200, 500, 1000]; // ms / div
const W = 400, H = 200, DIVX = 10, DIVY = 8;

export default function ScopePanel({ scope, setScope, sim, label, tags, onClose }) {
  const cv = useRef(null);
  const [cursors, setCursors] = useState(null); // { a, b } in div units
  const [stamp, setStamp] = useState(null);     // single-shot captured window end
  const set = (p) => setScope({ ...scope, ...p });
  const setCh = (i, p) => set({ chans: scope.chans.map((c, k) => (k === i ? (p === null ? null : { ...(c || {}), ...p }) : c)) });
  const span = scope.tb * DIVX;

  useEffect(() => {
    let raf;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const ctx = cv.current?.getContext("2d"); if (!ctx) return;
      const ring = sim.scope.ring;
      ctx.fillStyle = "#101418"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1;
      for (let i = 1; i < DIVX; i++) { ctx.beginPath(); ctx.moveTo((i * W) / DIVX + 0.5, 0); ctx.lineTo((i * W) / DIVX + 0.5, H); ctx.stroke(); }
      for (let i = 1; i < DIVY; i++) { ctx.beginPath(); ctx.moveTo(0, (i * H) / DIVY + 0.5); ctx.lineTo(W, (i * H) / DIVY + 0.5); ctx.stroke(); }
      if (!ring.length) return;
      // window end: trigger point (normal / single) or the newest sample (auto)
      const tr = scope.trig;
      let tEnd = ring.time(ring.length - 1);
      if (stamp !== null) tEnd = stamp;
      else if (tr.mode !== "auto" && scope.chans[tr.ch]) {
        const i = findTrigger(ring, tr.ch, tr.level, tr.edge);
        if (i < 0) { if (tr.mode === "normal") return; }
        else {
          // trigger at 2 divisions from the left
          tEnd = Math.min(ring.time(ring.length - 1), ring.time(i) + span * 0.8);
          if (tr.mode === "single" && ring.time(ring.length - 1) >= tEnd) setStamp(tEnd);
        }
      }
      const t0 = tEnd - span;
      scope.chans.forEach((ch, c) => {
        if (!ch) return;
        const vdiv = ch.vdiv || (ch.src === "pt" ? 5 : 0.25);
        const y = (v) => H - (v / vdiv) * (H / DIVY) - H / DIVY; // 0 one division up
        ctx.strokeStyle = CH_COL[c]; ctx.lineWidth = 1.6; ctx.beginPath();
        let pen = false, last = null;
        for (let i = 0; i < ring.length; i++) {
          const t = ring.time(i); if (t < t0 - scope.tb) continue; if (t > tEnd) break;
          const v = ring.value(c, i), x = ((t - t0) / span) * W;
          if (!Number.isFinite(v)) { pen = false; continue; }
          // step: the value holds until the next sample
          if (pen && last !== null) ctx.lineTo(x, y(last));
          pen ? ctx.lineTo(x, y(v)) : ctx.moveTo(x, y(v));
          pen = true; last = v;
        }
        if (pen && last !== null) ctx.lineTo(W, y(last));
        ctx.stroke();
      });
      if (cursors) {
        ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.setLineDash([4, 3]);
        [cursors.a, cursors.b].forEach((d) => { const x = (d / DIVX) * W; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); });
        ctx.setLineDash([]);
      }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [scope, sim.scope, span, cursors, stamp]);

  const csv = () => {
    const names = scope.chans.map((c, i) => (c ? `CH${i + 1} ${c.src === "pt" ? label.pt(c) : c.key}` : `CH${i + 1}`));
    const blob = new Blob([toCsv(sim.scope.ring, names)], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "sids-ethercat-scope.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const sel = { ...btn, padding: "2px 4px", maxWidth: 150 };

  return (
    <div style={{ width: W + 22, background: C.panel, border: `1px solid ${C.line}`, borderRadius: 10, boxShadow: "0 6px 24px rgba(0,0,0,.14)", padding: 10, fontSize: 11.5, color: C.ink }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
        <b style={{ fontSize: 12.5 }}>Oscilloscope</b>
        <span style={{ color: C.muted }}>sampled per sim tick (logic scope)</span>
        <span style={{ flex: 1 }} />
        <button style={btn} onClick={onClose}>Close</button>
      </div>
      <canvas ref={cv} width={W} height={H} style={{ display: "block", borderRadius: 4, cursor: "crosshair" }}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect(), d = ((e.clientX - r.left) / r.width) * DIVX;
          setCursors((c) => (!c ? { a: d, b: d } : { a: c.b, b: d }));
        }} />
      <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 6, flexWrap: "wrap" }}>
        <button style={{ ...btn, ...(sim.scope.run ? on : null) }} onClick={() => sim.scope.setRun(!sim.scope.run)}>{sim.scope.run ? "■ Stop" : "▶ Run"}</button>
        <select value={scope.tb} onChange={(e) => set({ tb: +e.target.value })} style={sel}>
          {TB.map((t) => <option key={t} value={t}>{t >= 1000 ? `${t / 1000} s` : `${t} ms`}/div</option>)}
        </select>
        <span style={{ color: C.muted }}>Trigger</span>
        <select value={scope.trig.mode} onChange={(e) => { setStamp(null); set({ trig: { ...scope.trig, mode: e.target.value } }); }} style={sel}>
          <option value="auto">auto</option><option value="normal">normal</option><option value="single">single</option>
        </select>
        <select value={scope.trig.ch} onChange={(e) => set({ trig: { ...scope.trig, ch: +e.target.value } })} style={sel}>
          {[0, 1, 2, 3].map((i) => <option key={i} value={i}>CH{i + 1}</option>)}
        </select>
        <select value={scope.trig.edge} onChange={(e) => set({ trig: { ...scope.trig, edge: e.target.value } })} style={sel}>
          <option value="rise">↑ rise</option><option value="fall">↓ fall</option>
        </select>
        <input type="number" value={scope.trig.level} step="0.5" onChange={(e) => set({ trig: { ...scope.trig, level: +e.target.value } })} style={{ ...sel, width: 52 }} title="Trigger level" />
        {scope.trig.mode === "single" && <button style={btn} onClick={() => { sim.scope.clear(); setStamp(null); }}>Arm</button>}
        <button style={btn} onClick={csv}>CSV</button>
      </div>
      {cursors && (
        <div style={{ marginTop: 4, color: C.muted, fontFamily: "ui-monospace,Menlo,Consolas,monospace" }}>
          Δt {(Math.abs(cursors.b - cursors.a) * scope.tb).toFixed(1)} ms <button style={{ ...btn, padding: "0 6px", marginLeft: 6 }} onClick={() => setCursors(null)}>clear cursors</button>
        </div>
      )}
      <div style={{ marginTop: 6 }}>
        {scope.chans.map((ch, i) => (
          <div key={i} style={{ display: "flex", gap: 5, alignItems: "center", marginBottom: 3 }}>
            <b style={{ color: CH_COL[i] === "#F2C200" ? "#B08C00" : CH_COL[i], width: 30 }}>CH{i + 1}</b>
            <button style={{ ...btn, ...(scope.pick === i ? on : null) }} onClick={() => set({ pick: scope.pick === i ? null : i })} title="Then click a connection point on the canvas">
              {scope.pick === i ? "click a point…" : "Point"}
            </button>
            <select value={ch?.src === "tag" ? ch.key : ""} onChange={(e) => setCh(i, e.target.value ? { src: "tag", key: e.target.value, uid: undefined, pt: undefined } : null)} style={sel}>
              <option value="">Tag…</option>
              {tags.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
            <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: ch ? C.ink : C.muted }}>
              {!ch ? "off" : ch.src === "pt" ? `${label.pt(ch)} vs 0 V` : tags.find((t) => t.key === ch.key)?.label || ch.key}
            </span>
            {ch && (
              <select value={ch.vdiv || (ch.src === "pt" ? 5 : 0.25)} onChange={(e) => setCh(i, { vdiv: +e.target.value })} style={{ ...sel, width: 70 }}>
                {(ch.src === "pt" ? [1, 2, 5, 10, 50] : [0.25, 0.5, 1, 2, 5]).map((v) => <option key={v} value={v}>{v}{ch.src === "pt" ? " V" : ""}/div</option>)}
              </select>
            )}
            {ch && <button style={{ ...btn, padding: "1px 6px" }} onClick={() => setCh(i, null)}>×</button>}
          </div>
        ))}
      </div>
    </div>
  );
}
