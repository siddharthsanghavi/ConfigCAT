/* Sim clock and sample buffer.
 *
 * The simulator ticks on a browser timer at the PLC task cycle (4 ms at
 * the shortest) and runs one PLC scan per tick; sim time advances by the
 * measured tick time (capped at 200 ms when the tab was in the background).
 * The scope samples once per tick, so it is a quasi-static logic scope, not
 * an analogue one, and its UI says so.
 *
 * Ring: fixed-size circular buffer of { t (ms), v: [ch0, ch1, …] }.
 */

export function createRing(size = 6000) {
  const t = new Float64Array(size);
  const v = [];
  let n = 0, head = 0, chans = 0;
  return {
    size,
    get length() { return n; },
    clear() { n = 0; head = 0; },
    push(time, values) {
      if (values.length !== chans) { chans = values.length; v.length = 0; for (let c = 0; c < chans; c++) v.push(new Float64Array(size)); n = 0; head = 0; }
      t[head] = time;
      for (let c = 0; c < chans; c++) v[c][head] = values[c];
      head = (head + 1) % size;
      if (n < size) n++;
    },
    // i = 0 is the oldest sample
    at(i) {
      const k = (head - n + i + size) % size;
      return { t: t[k], v: v.map((a) => a[k]) };
    },
    time(i) { return t[(head - n + i + size) % size]; },
    value(c, i) { return v[c] ? v[c][(head - n + i + size) % size] : NaN; },
    get chans() { return chans; },
  };
}

/** Index of the newest sample in [0, end) where channel c crosses level
 *  in the given direction ("rise" | "fall"), or -1. */
export function findTrigger(ring, c, level, edge = "rise", end = ring.length) {
  for (let i = end - 1; i > 0; i--) {
    const a = ring.value(c, i - 1), b = ring.value(c, i);
    if (edge === "rise" ? a < level && b >= level : a > level && b <= level) return i;
  }
  return -1;
}

/** Samples in a window of `span` ms ending at time tEnd: [{ t, v }] */
export function windowOf(ring, tEnd, span) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const t = ring.time(i);
    if (t >= tEnd - span && t <= tEnd) out.push(ring.at(i));
  }
  return out;
}

export function toCsv(ring, names) {
  const rows = [["t_ms", ...names].join(",")];
  for (let i = 0; i < ring.length; i++) {
    const s = ring.at(i);
    rows.push([s.t.toFixed(3), ...s.v.map((x) => (Number.isFinite(x) ? +x.toFixed(4) : ""))].join(","));
  }
  return rows.join("\n");
}
