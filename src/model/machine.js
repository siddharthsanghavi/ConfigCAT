/* Machine animation (M5): a 2D conveyor bound to devices in the design.
 *   doc.machine = { motor, eyes: [infeed, end], pusher, feed }
 * motor: a contactor (its coil), a drive or motor (running), or a valve;
 * eyes: photo-eyes the parts block as they pass; pusher: a valve whose
 * cylinder kicks a part off at the end of the belt. */
export const EYE_X = [0.2, 0.8];     // eye positions, as a fraction of the belt
export const PART_W = 0.07;          // part length, same units
export const BELT_SPEED = 0.18;      // belt lengths per second
export const KICK_ZONE = [0.7, 0.9]; // where the pusher reaches

const ok = (v) => typeof v === "string" && /^[\w-]{1,40}$/.test(v);
export function sanitizeMachine(raw) {
  if (!raw || typeof raw !== "object") return null;
  const eyes = Array.isArray(raw.eyes) ? raw.eyes.slice(0, 2).map((e) => (ok(e) ? e : null)) : [null, null];
  const m = { motor: ok(raw.motor) ? raw.motor : null, eyes: [eyes[0] || null, eyes[1] || null], pusher: ok(raw.pusher) ? raw.pusher : null, feed: !!raw.feed };
  return m.motor || m.eyes[0] || m.eyes[1] || m.pusher ? m : null;
}

export const MOTOR_KINDS = ["contactor", "drive", "motor", "valve", "relay"];
export const EYE_KINDS = ["sensor", "limit"];
export const PUSHER_KINDS = ["valve"];

/* is the device driving? from the simulator's device view */
export function driving(dev, kind) {
  if (!dev) return false;
  if (kind === "contactor" || kind === "relay") return !!dev.coil;
  if (kind === "drive" || kind === "motor") return !!dev.run;
  if (kind === "valve") return !!dev.lit?.coil;
  return false;
}

/* One step of the belt. parts: [{ id, x }] (centre, 0 = infeed end).
 * Returns { parts, blocked: [bool, bool], kicked, fell }. */
export function stepBelt(parts, dt, { running, kick }) {
  let kicked = 0, fell = 0;
  let next = parts.map((p) => ({ ...p, x: running ? p.x + BELT_SPEED * dt : p.x }));
  if (kick) {
    const keep = next.filter((p) => !(p.x >= KICK_ZONE[0] && p.x <= KICK_ZONE[1]));
    kicked = next.length - keep.length; next = keep;
  }
  const kept = next.filter((p) => p.x - PART_W / 2 <= 1);
  fell = next.length - kept.length;
  const blocked = EYE_X.map((ex) => kept.some((p) => Math.abs(p.x - ex) < PART_W / 2));
  return { parts: kept, blocked, kicked, fell };
}

/* room for a new part at the infeed? */
export const canFeed = (parts) => !parts.some((p) => p.x < PART_W * 1.8);
