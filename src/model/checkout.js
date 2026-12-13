/* I/O checkout / commissioning sheet (M5): one row per mapped I/O channel,
 * with what its conductor reaches in the field, and a saved pass / fail
 * result and note per channel (doc.checkout, keyed by channel key). */
import { traceNode } from "../sim/trace.js";

const KIND = { di: "DI", do: "DO", ai: "AI", ao: "AO" };

export function chanNode(cir, key) {
  return cir.diNode[key] || cir.aiNode?.[key]
    || cir.railDo.find((d) => d.key === key)?.node || cir.freeDo.find((d) => d.key === key)?.node || null;
}

/* rows in process-image order; `pos` names devices and points */
export function checkoutRows(station, cir, pos) {
  if (!station) return [];
  const name = (uid, pt) => { const p = pos[uid]; return p ? `${p.d.id} ${p.geom?.pts?.[pt]?.label ?? pt}` : uid; };
  return station.chans.filter((c) => c.address).map((c) => {
    const node = cir && chanNode(cir, c.key);
    let field = [];
    if (node) {
      const t = traceNode(cir, station, node);
      // field side: points on a device other than the terminal itself
      field = t.points.filter((q) => q.uid !== c.uid).map((q) => name(q.uid, q.pt));
    }
    return { key: c.key, uid: c.uid, r: c.r, kind: KIND[c.r] || c.r, ch: c.ch, address: c.address, tag: c.tag,
      device: pos[c.uid]?.d.id || c.uid, field };
  });
}

export function checkoutSummary(rows, results = {}) {
  let pass = 0, fail = 0;
  for (const r of rows) { const x = results[r.key]?.res; if (x === "pass") pass++; else if (x === "fail") fail++; }
  return { total: rows.length, pass, fail, open: rows.length - pass - fail };
}

const q = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function checkoutCsv(rows, results = {}, project = "") {
  const head = ["Address", "Tag", "Kind", "Terminal", "Channel", "Wired to", "Result", "Note", "Checked"];
  const lines = [head.join(",")];
  for (const r of rows) {
    const x = results[r.key] || {};
    lines.push([r.address, r.tag, r.kind, r.device, r.ch, r.field.join(" / "), x.res || "", x.note || "", x.at || ""].map(q).join(","));
  }
  return `# I/O checkout${project ? ` — ${project}` : ""}\n` + lines.join("\n") + "\n";
}

/* doc.checkout as loaded from a file: only well-formed entries */
export function sanitizeCheckout(raw) {
  if (!raw || typeof raw !== "object") return null;
  const out = {};
  let n = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (n >= 4000 || typeof k !== "string" || k.length > 60 || !/^[\w-]+:\d+$/.test(k) || !v || typeof v !== "object") continue;
    const res = v.res === "pass" || v.res === "fail" ? v.res : null;
    const note = typeof v.note === "string" ? v.note.slice(0, 200) : "";
    if (!res && !note) continue;
    out[k] = { ...(res ? { res } : {}), ...(note ? { note } : {}), ...(typeof v.at === "string" ? { at: v.at.slice(0, 30) } : {}) };
    n++;
  }
  return n ? out : null;
}
