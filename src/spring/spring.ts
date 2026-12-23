/** Exact solution of m x'' + c x' + k (x - 1) = 0. The target is always 1. */

export interface Spring {
  stiffness: number;
  damping: number;
  mass: number;
}

export interface Motion {
  position: number;
  velocity: number;
}

export const MAX_SECONDS = 10;
export const REST = 0.001;

/** Below 1 the spring overshoots, at 1 it is critical, above 1 it creeps in. */
export function dampingRatio({ stiffness, damping, mass }: Spring): number {
  return damping / (2 * Math.sqrt(stiffness * mass));
}

/** Position and velocity after `t` seconds, from any starting position and velocity. */
export function springAt(spring: Spring, t: number, from = 0, velocity = 0): Motion {
  const w0 = Math.sqrt(spring.stiffness / spring.mass);
  const zeta = dampingRatio(spring);
  const y0 = from - 1;
  if (t <= 0) return { position: from, velocity };

  // Close to critical the other two forms divide by almost zero.
  if (Math.abs(zeta - 1) < 1e-4) {
    const b = velocity + w0 * y0;
    const e = Math.exp(-w0 * t);
    return { position: 1 + e * (y0 + b * t), velocity: e * (b - w0 * (y0 + b * t)) };
  }

  if (zeta < 1) {
    const decay = zeta * w0;
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const b = (velocity + decay * y0) / wd;
    const e = Math.exp(-decay * t);
    const cos = Math.cos(wd * t);
    const sin = Math.sin(wd * t);
    const y = e * (y0 * cos + b * sin);
    return { position: 1 + y, velocity: e * wd * (b * cos - y0 * sin) - decay * y };
  }

  const root = w0 * Math.sqrt(zeta * zeta - 1);
  const r1 = -zeta * w0 + root;
  const r2 = -zeta * w0 - root;
  const a = (velocity - r2 * y0) / (r1 - r2);
  const b = y0 - a;
  const e1 = a * Math.exp(r1 * t);
  const e2 = b * Math.exp(r2 * t);
  return { position: 1 + e1 + e2, velocity: r1 * e1 + r2 * e2 };
}

/** Seconds until the spring stays within REST of the target, at most MAX_SECONDS. */
export function settleTime(spring: Spring, from = 0, velocity = 0): number {
  const step = 0.002;
  for (let i = Math.round(MAX_SECONDS / step); i > 0; i--) {
    if (Math.abs(springAt(spring, i * step, from, velocity).position - 1) >= REST) {
      return Math.min((i + 1) * step, MAX_SECONDS);
    }
  }
  return step;
}

/** How far past the target a spring released from rest travels, in percent. */
export function overshoot(spring: Spring): number {
  const zeta = dampingRatio(spring);
  if (zeta >= 1) return 0;
  return 100 * Math.exp((-zeta * Math.PI) / Math.sqrt(1 - zeta * zeta));
}
