/* Signal trace (M5): from one connection point, follow the wiring — and the
 * contacts of switches, buttons and relays, whatever their state — to every
 * point on the same conductor, the I/O channel(s) it lands on, and their
 * process-image address and tag. */
const PT = /^([^:]+):(\d+)$/;

export function traceSignal(cir, station, uid, pt) {
  return { ...traceNode(cir, station, `${uid}:${pt}`), start: { uid, pt } };
}

/* The same, from any circuit node (a channel node such as `ch:u3:2`). */
export function traceNode(cir, station, start) {
  const parent = {};
  const find = (x) => { while (parent[x] !== undefined && parent[x] !== x) x = parent[x]; return x; };
  const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[a] = b; };
  for (const [a, b] of cir.links) union(a, b);
  const through = [];
  for (const s of cir.switches) { union(s.a, s.b); through.push(s); }
  const root = find(start);
  const nodes = new Set();
  const seen = new Set([...Object.keys(parent), start]);
  for (const [a, b] of cir.links) { seen.add(a); seen.add(b); }
  for (const n of seen) if (find(n) === root) nodes.add(n);

  const wires = new Set(cir.links.filter(([a, , id]) => id && nodes.has(a)).map(([, , id]) => id));
  const points = [...nodes].map((n) => n.match(PT)).filter(Boolean).map((m) => ({ uid: m[1], pt: +m[2] }));
  const contacts = [...new Set(through.filter((s) => nodes.has(s.a)).map((s) => s.uid))];

  const keyAt = {};
  for (const k in cir.diNode) keyAt[cir.diNode[k]] = k;
  for (const k in cir.aiNode || {}) keyAt[cir.aiNode[k]] = k;
  for (const d of [...cir.railDo, ...cir.freeDo]) keyAt[d.node] = d.key;
  const keys = new Set([...nodes].map((n) => keyAt[n]).filter(Boolean));
  const chans = (station?.chans || []).filter((c) => keys.has(c.key));
  return { nodes, wires, points, contacts, chans };
}
